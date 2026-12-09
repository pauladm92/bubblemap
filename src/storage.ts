import DOMPurify from 'dompurify';
import { nanoid } from 'nanoid';
import type { ViewMode } from './ChartContext';
import {
  DEFAULT_LINK,
  DEFAULT_TYPES,
  EMPTY_LEGEND,
  SHAPES,
  type BubbleNode,
  type BubbleType,
  type LayoutSettings,
  type LegendMeanings,
  type LinkEdge,
} from './types';

export interface SavedChart {
  id: string;
  title: string;
  nodes: BubbleNode[];
  edges: LinkEdge[];
  bubbleTypes: BubbleType[];
  view: ViewMode;
  layout: LayoutSettings;
  legend: LegendMeanings;
  showLegend: boolean;
  updatedAt?: number;
}

export interface ChartMeta {
  id: string;
  title: string;
  updatedAt: number;
  bubbles: number;
}

const INDEX_KEY = 'bubblemap:charts';
const CURRENT_KEY = 'bubblemap:current';
const chartKey = (id: string) => `bubblemap:chart:${id}`;
const LEGACY_KEY = 'flowmap:current';

const SHAPE_IDS = new Set(SHAPES.map((s) => s.id));
const isColor = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(c);

export function newChart(title = 'Untitled chart'): SavedChart {
  return {
    id: nanoid(10),
    title,
    nodes: [],
    edges: [],
    bubbleTypes: DEFAULT_TYPES,
    view: 'compact',
    layout: { strength: 50 },
    legend: EMPTY_LEGEND,
    showLegend: true,
  };
}

/**
 * Turn anything that claims to be a chart (from storage or an imported file) into a safe, complete
 * chart: unknown fields dropped, colours and shapes checked, notes HTML sanitised.
 */
export function normaliseChart(raw: unknown, keepId = true): SavedChart {
  const c = (raw ?? {}) as Partial<SavedChart>;
  const base = newChart();
  const types: BubbleType[] = Array.isArray(c.bubbleTypes) && c.bubbleTypes.length
    ? c.bubbleTypes
        .filter((t) => t && typeof t.id === 'string')
        .map((t) => ({
          id: String(t.id),
          name: String(t.name ?? 'Type'),
          size: (['large', 'medium', 'small'] as const).includes(t.size) ? t.size : 'medium',
          shape: SHAPE_IDS.has(t.shape) ? t.shape : 'rounded',
          color: isColor(t.color) ? t.color : '#475569',
          meaning: typeof t.meaning === 'string' ? t.meaning : undefined,
        }))
    : DEFAULT_TYPES;

  const nodes: BubbleNode[] = (Array.isArray(c.nodes) ? c.nodes : [])
    .filter((n) => n && typeof n.id === 'string' && n.data)
    .map((n) => ({
      id: n.id,
      type: 'bubble' as const,
      position: { x: Number(n.position?.x) || 0, y: Number(n.position?.y) || 0 },
      data: {
        title: String(n.data.title ?? ''),
        details: DOMPurify.sanitize(String(n.data.details ?? '')),
        typeId: types.some((t) => t.id === n.data.typeId) ? String(n.data.typeId) : types[0].id,
        shape: SHAPE_IDS.has(n.data.shape) ? n.data.shape : 'rounded',
        color: isColor(n.data.color) ? n.data.color : '#475569',
        fill: (['solid', 'soft', 'outline'] as const).includes(n.data.fill) ? n.data.fill : 'solid',
        pinned: !!n.data.pinned,
      },
    }));
  const ids = new Set(nodes.map((n) => n.id));

  const edges: LinkEdge[] = (Array.isArray(c.edges) ? c.edges : [])
    .filter((e) => e && typeof e.id === 'string' && ids.has(e.source) && ids.has(e.target))
    .map((e) => {
      const d = { ...DEFAULT_LINK, ...(e.data ?? {}) };
      return {
        id: e.id,
        type: 'link' as const,
        source: e.source,
        target: e.target,
        data: {
          lineStyle: (['solid', 'dashed', 'dotted'] as const).includes(d.lineStyle) ? d.lineStyle : 'solid',
          arrow: (['none', 'end', 'start', 'both'] as const).includes(d.arrow) ? d.arrow : 'end',
          curve: (['straight', 'curved', 'elbow'] as const).includes(d.curve) ? d.curve : 'straight',
          width: (['thin', 'normal', 'thick'] as const).includes(d.width) ? d.width : 'normal',
          color: isColor(d.color) ? d.color : DEFAULT_LINK.color,
          label: String(d.label ?? ''),
        },
      };
    });

  const strs = (o: unknown) =>
    Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => typeof v === 'string')) as Record<string, string>;
  const legend: LegendMeanings = {
    colors: Object.fromEntries(Object.entries(strs(c.legend?.colors)).filter(([k]) => isColor(k))),
    shapes: strs(c.legend?.shapes),
    lines: strs(c.legend?.lines),
  };

  return {
    id: keepId && typeof c.id === 'string' ? c.id : base.id,
    title: typeof c.title === 'string' ? c.title : base.title,
    nodes,
    edges,
    bubbleTypes: types,
    view: (['compact', 'detailed', 'full'] as const).includes(c.view as ViewMode) ? (c.view as ViewMode) : 'compact',
    layout: { strength: Math.max(0, Math.min(100, Number(c.layout?.strength ?? 50))) },
    legend,
    showLegend: c.showLegend ?? true,
    updatedAt: Number(c.updatedAt) || Date.now(),
  };
}

function readIndex(): ChartMeta[] {
  try {
    const v = JSON.parse(localStorage.getItem(INDEX_KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

function writeIndex(list: ChartMeta[]) {
  localStorage.setItem(INDEX_KEY, JSON.stringify(list));
}

/** Move a chart saved by the first version (single chart) into the multi-chart store. */
function migrate() {
  const legacy = localStorage.getItem(LEGACY_KEY);
  if (!legacy) return;
  try {
    const c = normaliseChart(JSON.parse(legacy));
    saveChart(c);
    localStorage.setItem(CURRENT_KEY, c.id);
  } catch {
    /* ignore */
  }
  localStorage.removeItem(LEGACY_KEY);
}

export function listCharts(): ChartMeta[] {
  migrate();
  return readIndex().sort((a, b) => b.updatedAt - a.updatedAt);
}

export function loadChart(id: string): SavedChart | null {
  try {
    const raw = localStorage.getItem(chartKey(id));
    return raw ? normaliseChart(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveChart(c: SavedChart) {
  try {
    const now = Date.now();
    const slim: SavedChart = {
      ...c,
      updatedAt: now,
      nodes: c.nodes.map(({ id, type, position, data }) => ({ id, type, position, data }) as BubbleNode),
      edges: c.edges.map(({ id, type, source, target, data }) => ({ id, type, source, target, data }) as LinkEdge),
    };
    localStorage.setItem(chartKey(c.id), JSON.stringify(slim));
    const list = readIndex().filter((m) => m.id !== c.id);
    list.push({ id: c.id, title: c.title || 'Untitled chart', updatedAt: now, bubbles: c.nodes.length });
    writeIndex(list);
  } catch {
    /* storage full or unavailable */
  }
}

export function deleteChart(id: string) {
  localStorage.removeItem(chartKey(id));
  writeIndex(readIndex().filter((m) => m.id !== id));
}

export function getCurrentId(): string | null {
  return localStorage.getItem(CURRENT_KEY);
}

export function setCurrentId(id: string) {
  localStorage.setItem(CURRENT_KEY, id);
}

/** Open the last chart, or create one if there are none. */
export function openInitialChart(): SavedChart {
  const list = listCharts();
  const id = getCurrentId();
  const c = (id && loadChart(id)) || (list[0] && loadChart(list[0].id));
  if (c) {
    setCurrentId(c.id);
    return c;
  }
  const fresh = newChart('My first map');
  saveChart(fresh);
  setCurrentId(fresh.id);
  return fresh;
}

export function chartToFile(c: SavedChart): Blob {
  const slim = normaliseChart(c);
  return new Blob([JSON.stringify({ format: 'bubblemap', version: 1, chart: slim }, null, 2)], { type: 'application/json' });
}

export async function chartFromFile(file: File): Promise<SavedChart> {
  const text = await file.text();
  const parsed = JSON.parse(text);
  const raw = parsed?.format === 'bubblemap' ? parsed.chart : parsed;
  if (!raw || !Array.isArray(raw.nodes)) throw new Error('This file is not a Bubblemap chart.');
  // Always a new id so importing never overwrites an existing chart.
  return normaliseChart(raw, false);
}

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const safeFilename = (s: string) => (s.trim() || 'chart').replace(/[^\w\- ]+/g, '').replace(/\s+/g, '-').slice(0, 60);
