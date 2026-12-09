import { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3-force';
import type { Dispatch, SetStateAction } from 'react';
import type { BubbleNode, LinkEdge } from '../types';

interface SimNode extends SimulationNodeDatum {
  id: string;
  w: number;
  h: number;
  r: number;
}

type SimLink = SimulationLinkDatum<SimNode>;

const DEFAULT_W = 160;
const DEFAULT_H = 50;

function dims(n: BubbleNode) {
  const w = n.measured?.width ?? n.width ?? DEFAULT_W;
  const h = n.measured?.height ?? n.height ?? DEFAULT_H;
  return { w, h };
}

/**
 * Live force-directed layout: bubbles repel each other, links pull connected bubbles together,
 * and a collision force keeps outlines from overlapping. `strength` 0 turns it off.
 * Pinned bubbles stay exactly where the user put them.
 */
export function useForceLayout(
  nodes: BubbleNode[],
  edges: LinkEdge[],
  setNodes: Dispatch<SetStateAction<BubbleNode[]>>,
  strength: number,
) {
  const simRef = useRef<Simulation<SimNode, SimLink> | null>(null);
  const simNodes = useRef(new Map<string, SimNode>());
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  const draggingId = useRef<string | null>(null);
  const frame = useRef<number | null>(null);
  const strengthRef = useRef(strength);
  strengthRef.current = strength;

  if (!simRef.current) {
    simRef.current = forceSimulation<SimNode, SimLink>().stop().alphaDecay(0.03).velocityDecay(0.45);
  }

  const loop = useCallback(() => {
    const sim = simRef.current!;
    frame.current = null;
    if (strengthRef.current <= 0) return;
    sim.tick();
    const moved = new Map<string, { x: number; y: number }>();
    for (const sn of simNodes.current.values()) {
      if (sn.id === draggingId.current) continue;
      moved.set(sn.id, { x: (sn.x ?? 0) - sn.w / 2, y: (sn.y ?? 0) - sn.h / 2 });
    }
    setNodes((nds) =>
      nds.map((n) => {
        const p = moved.get(n.id);
        if (!p) return n;
        if (Math.abs(p.x - n.position.x) < 0.05 && Math.abs(p.y - n.position.y) < 0.05) return n;
        return { ...n, position: p };
      }),
    );
    if (sim.alpha() > sim.alphaMin() || draggingId.current) {
      frame.current = requestAnimationFrame(loop);
    }
  }, [setNodes]);

  const kick = useCallback(
    (alpha = 0.5) => {
      const sim = simRef.current!;
      if (strengthRef.current <= 0) return;
      sim.alpha(Math.max(sim.alpha(), alpha));
      if (frame.current == null) frame.current = requestAnimationFrame(loop);
    },
    [loop],
  );

  // Rebuild the simulation when the graph's structure, bubble sizes, pins or strength change.
  const structureKey = useMemo(
    () =>
      nodes
        .map((n) => {
          const { w, h } = dims(n);
          return `${n.id}:${Math.round(w)}x${Math.round(h)}:${n.data.pinned ? 1 : 0}`;
        })
        .join('|') +
      '#' +
      edges.map((e) => `${e.source}>${e.target}`).join('|'),
    [nodes, edges],
  );

  useEffect(() => {
    const sim = simRef.current!;
    const s = strength / 100;
    const map = simNodes.current;
    const current = nodesRef.current;
    const seen = new Set<string>();

    for (const n of current) {
      const { w, h } = dims(n);
      const cx = n.position.x + w / 2;
      const cy = n.position.y + h / 2;
      let sn = map.get(n.id);
      if (!sn) {
        sn = { id: n.id, w, h, r: 0, x: cx, y: cy };
        map.set(n.id, sn);
      }
      sn.w = w;
      sn.h = h;
      sn.r = Math.hypot(w, h) / 2;
      // React Flow is the source of truth for positions (ticks write into it).
      sn.x = cx;
      sn.y = cy;
      if (n.data.pinned || n.id === draggingId.current) {
        sn.fx = cx;
        sn.fy = cy;
      } else {
        sn.fx = null;
        sn.fy = null;
      }
      seen.add(n.id);
    }
    for (const id of [...map.keys()]) if (!seen.has(id)) map.delete(id);

    const list = [...map.values()];
    const links: SimLink[] = edges
      .filter((e) => map.has(e.source) && map.has(e.target) && e.source !== e.target)
      .map((e) => ({ source: e.source, target: e.target }));

    const centre = list.reduce((acc, n) => ({ x: acc.x + (n.x ?? 0), y: acc.y + (n.y ?? 0) }), { x: 0, y: 0 });
    const cx = list.length ? centre.x / list.length : 0;
    const cy = list.length ? centre.y / list.length : 0;

    sim
      .nodes(list)
      .force(
        'link',
        forceLink<SimNode, SimLink>(links)
          .id((d) => d.id)
          .distance((l) => {
            const a = l.source as SimNode;
            const b = l.target as SimNode;
            return a.r + b.r + 30 + 90 * s;
          })
          .strength(0.35),
      )
      .force('charge', forceManyBody<SimNode>().strength(-(120 + 900 * s)).distanceMax(700))
      .force('collide', forceCollide<SimNode>((d) => d.r * 0.9 + 12 + 28 * s).strength(0.95).iterations(2))
      .force('x', forceX<SimNode>(cx).strength(0.015 + 0.02 * s))
      .force('y', forceY<SimNode>(cy).strength(0.015 + 0.02 * s));

    if (strength > 0) kick(0.6);
    else if (frame.current != null) {
      cancelAnimationFrame(frame.current);
      frame.current = null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [structureKey, strength, kick]);

  useEffect(() => () => {
    if (frame.current != null) cancelAnimationFrame(frame.current);
  }, []);

  const onNodeDragStart = useCallback(
    (_: unknown, node: BubbleNode) => {
      draggingId.current = node.id;
      const sn = simNodes.current.get(node.id);
      if (sn) {
        sn.fx = node.position.x + sn.w / 2;
        sn.fy = node.position.y + sn.h / 2;
      }
      simRef.current!.alphaTarget(0.2);
      kick(0.3);
    },
    [kick],
  );

  const onNodeDrag = useCallback((_: unknown, node: BubbleNode) => {
    const sn = simNodes.current.get(node.id);
    if (sn) {
      sn.fx = node.position.x + sn.w / 2;
      sn.fy = node.position.y + sn.h / 2;
    }
  }, []);

  const onNodeDragStop = useCallback(
    (_: unknown, node: BubbleNode) => {
      draggingId.current = null;
      simRef.current!.alphaTarget(0);
      // Keep the bubble where it was dropped.
      setNodes((nds) => nds.map((n) => (n.id === node.id ? { ...n, data: { ...n.data, pinned: true } } : n)));
    },
    [setNodes],
  );

  return { onNodeDragStart, onNodeDrag, onNodeDragStop, kick };
}
