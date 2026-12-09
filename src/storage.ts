import type { ViewMode } from './ChartContext';
import type { BubbleNode, BubbleType, LayoutSettings, LinkEdge } from './types';

export interface SavedChart {
  id: string;
  title: string;
  nodes: BubbleNode[];
  edges: LinkEdge[];
  bubbleTypes: BubbleType[];
  view: ViewMode;
  layout: LayoutSettings;
}

const KEY = 'flowmap:current';

export function loadChart(): SavedChart | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const c = JSON.parse(raw) as SavedChart;
    // Strip transient React Flow state.
    c.nodes = c.nodes.map(({ id, type, position, data }) => ({ id, type, position, data }) as BubbleNode);
    c.edges = c.edges.map(({ id, type, source, target, data }) => ({ id, type, source, target, data }) as LinkEdge);
    return c;
  } catch {
    return null;
  }
}

export function saveChart(c: SavedChart) {
  try {
    const slim: SavedChart = {
      ...c,
      nodes: c.nodes.map(({ id, type, position, data }) => ({ id, type, position, data }) as BubbleNode),
      edges: c.edges.map(({ id, type, source, target, data }) => ({ id, type, source, target, data }) as LinkEdge),
    };
    localStorage.setItem(KEY, JSON.stringify(slim));
  } catch {
    /* storage full or unavailable */
  }
}
