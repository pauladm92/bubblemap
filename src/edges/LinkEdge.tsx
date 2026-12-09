import { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  Position,
  useInternalNode,
  type EdgeProps,
  type InternalNode,
} from '@xyflow/react';
import type { BubbleNode, LinkEdge as LinkEdgeT } from '../types';
import { boundaryPoint, sideOf, type Box } from '../geometry';

const WIDTH = { thin: 1.25, normal: 2, thick: 3.5 };
const DASH = { solid: undefined, dashed: '8 6', dotted: '1.5 5' };
const SIDE_TO_POS = { left: Position.Left, right: Position.Right, top: Position.Top, bottom: Position.Bottom };

function toBox(n: InternalNode<BubbleNode>): Box {
  const w = n.measured.width ?? 150;
  const h = n.measured.height ?? 50;
  return {
    x: n.internals.positionAbsolute.x + w / 2,
    y: n.internals.positionAbsolute.y + h / 2,
    w,
    h,
    shape: n.data.shape,
  };
}

function LinkEdgeView({ id, source, target, data, selected, markerEnd, markerStart }: EdgeProps<LinkEdgeT>) {
  const sNode = useInternalNode<BubbleNode>(source);
  const tNode = useInternalNode<BubbleNode>(target);
  if (!sNode || !tNode || !data) return null;

  const a = toBox(sNode);
  const b = toBox(tNode);
  const p1 = boundaryPoint(a, b.x, b.y, 3);
  const p2 = boundaryPoint(b, a.x, a.y, data.arrow === 'end' || data.arrow === 'both' ? 4 : 3);

  let path: string;
  let lx: number;
  let ly: number;

  if (data.curve === 'elbow') {
    const sp = SIDE_TO_POS[sideOf(a, p1.x, p1.y)];
    const tp = SIDE_TO_POS[sideOf(b, p2.x, p2.y)];
    const sx = sp === Position.Left ? a.x - a.w / 2 : sp === Position.Right ? a.x + a.w / 2 : a.x;
    const sy = sp === Position.Top ? a.y - a.h / 2 : sp === Position.Bottom ? a.y + a.h / 2 : a.y;
    const tx = tp === Position.Left ? b.x - b.w / 2 : tp === Position.Right ? b.x + b.w / 2 : b.x;
    const ty = tp === Position.Top ? b.y - b.h / 2 : tp === Position.Bottom ? b.y + b.h / 2 : b.y;
    [path, lx, ly] = getSmoothStepPath({
      sourceX: sx, sourceY: sy, sourcePosition: sp,
      targetX: tx, targetY: ty, targetPosition: tp,
      borderRadius: 10,
    });
  } else if (data.curve === 'curved') {
    const mx = (p1.x + p2.x) / 2;
    const my = (p1.y + p2.y) / 2;
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    const bend = Math.min(60, len * 0.25);
    const cx = mx - (dy / len) * bend;
    const cy = my + (dx / len) * bend;
    path = `M ${p1.x},${p1.y} Q ${cx},${cy} ${p2.x},${p2.y}`;
    lx = (p1.x + 2 * cx + p2.x) / 4;
    ly = (p1.y + 2 * cy + p2.y) / 4;
  } else {
    path = `M ${p1.x},${p1.y} L ${p2.x},${p2.y}`;
    lx = (p1.x + p2.x) / 2;
    ly = (p1.y + p2.y) / 2;
  }

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        markerStart={markerStart}
        interactionWidth={18}
        style={{
          stroke: data.color,
          strokeWidth: WIDTH[data.width] + (selected ? 1.5 : 0),
          strokeDasharray: DASH[data.lineStyle],
          strokeLinecap: 'round',
          filter: selected ? 'drop-shadow(0 0 3px rgba(37,99,235,.55))' : undefined,
        }}
      />
      {data.label && (
        <EdgeLabelRenderer>
          <div
            className="edge-label nodrag nopan"
            style={{ transform: `translate(-50%, -50%) translate(${lx}px, ${ly}px)`, borderColor: data.color, color: data.color }}
          >
            {data.label}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

export default memo(LinkEdgeView);
