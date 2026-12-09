import type { Edge, Node } from '@xyflow/react';

export type Shape = 'rounded' | 'rectangle' | 'pill' | 'ellipse' | 'circle' | 'diamond' | 'hexagon';
export type FillStyle = 'solid' | 'soft' | 'outline';

export type BubbleSize = 'large' | 'medium' | 'small';

export interface BubbleType {
  id: string;
  name: string;
  size: BubbleSize;
  shape: Shape;
  color: string;
  /** Optional meaning; when set, the type appears in the legend. */
  meaning?: string;
}

/** What the user says each visual property means. Only non-empty meanings show in the legend. */
export interface LegendMeanings {
  colors: Record<string, string>;
  shapes: Partial<Record<Shape, string>>;
  lines: Partial<Record<LineStyle, string>>;
}

export const EMPTY_LEGEND: LegendMeanings = { colors: {}, shapes: {}, lines: {} };

export interface BubbleData extends Record<string, unknown> {
  title: string;
  details: string; // HTML from the rich text editor
  typeId: string;
  shape: Shape;
  color: string;
  fill: FillStyle;
  pinned: boolean;
}

export type BubbleNode = Node<BubbleData, 'bubble'>;

export type LineStyle = 'solid' | 'dashed' | 'dotted';
export type ArrowStyle = 'none' | 'end' | 'start' | 'both';
export type CurveStyle = 'straight' | 'curved' | 'elbow';
export type LineWidth = 'thin' | 'normal' | 'thick';

export interface LinkData extends Record<string, unknown> {
  lineStyle: LineStyle;
  arrow: ArrowStyle;
  curve: CurveStyle;
  width: LineWidth;
  color: string;
  label: string;
}

export type LinkEdge = Edge<LinkData, 'link'>;

export interface LayoutSettings {
  /** 0 = off, 100 = strong */
  strength: number;
}

export const SHAPES: { id: Shape; label: string }[] = [
  { id: 'rounded', label: 'Rounded' },
  { id: 'rectangle', label: 'Rectangle' },
  { id: 'pill', label: 'Pill' },
  { id: 'ellipse', label: 'Ellipse' },
  { id: 'circle', label: 'Circle' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'hexagon', label: 'Hexagon' },
];

export const PALETTE = [
  '#2563eb', '#0d9488', '#16a34a', '#ca8a04', '#ea580c',
  '#dc2626', '#db2777', '#7c3aed', '#475569', '#0f172a',
];

export const DEFAULT_TYPES: BubbleType[] = [
  { id: 'topic', name: 'Topic', size: 'large', shape: 'rounded', color: '#2563eb' },
  { id: 'subtopic', name: 'Subtopic', size: 'medium', shape: 'pill', color: '#0d9488' },
  { id: 'detail', name: 'Detail', size: 'small', shape: 'rectangle', color: '#475569' },
];

export const DEFAULT_LINK: LinkData = {
  lineStyle: 'solid',
  arrow: 'end',
  curve: 'straight',
  width: 'normal',
  color: '#64748b',
  label: '',
};
