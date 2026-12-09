import { memo } from 'react';
import { Handle, Position, useConnection, type NodeProps } from '@xyflow/react';
import type { BubbleNode as BubbleNodeT, BubbleSize, Shape } from '../types';
import { readableText } from '../geometry';
import { useChart } from '../ChartContext';

const SIZE: Record<BubbleSize, { w: number; minH: number; font: number; weight: number }> = {
  large: { w: 200, minH: 64, font: 17, weight: 700 },
  medium: { w: 160, minH: 48, font: 15, weight: 600 },
  small: { w: 128, minH: 36, font: 13, weight: 500 },
};

/** Width multiplier and inner padding per shape, so text stays inside the outline. */
function shapeBox(shape: Shape, size: BubbleSize) {
  const s = SIZE[size];
  switch (shape) {
    case 'circle':
      return { width: s.w * 0.75, height: s.w * 0.75, pad: '0 14%' };
    case 'ellipse':
      return { width: s.w * 1.15, minHeight: s.minH * 1.35, pad: '10px 16%' };
    case 'diamond':
      return { width: s.w * 1.4, minHeight: s.minH * 1.7, pad: '18px 24%' };
    case 'hexagon':
      return { width: s.w * 1.15, minHeight: s.minH * 1.1, pad: '8px 17%' };
    default:
      return { width: s.w, minHeight: s.minH, pad: '8px 14px' };
  }
}

const RADIUS: Partial<Record<Shape, string>> = {
  rectangle: '3px',
  rounded: '14px',
  pill: '999px',
  ellipse: '50%',
  circle: '50%',
};

function BubbleNodeView({ id, data, selected: isSelected }: NodeProps<BubbleNodeT>) {
  const { bubbleTypes, view, readingId } = useChart();
  const selected = isSelected || readingId === id;
  const connecting = useConnection((c) => c.inProgress);
  const type = bubbleTypes.find((t) => t.id === data.typeId);
  const size = type?.size ?? 'medium';
  const s = SIZE[size];
  const box = shapeBox(data.shape, size);

  const fill =
    data.fill === 'solid' ? data.color : data.fill === 'soft' ? `color-mix(in srgb, ${data.color} 18%, var(--panel))` : 'var(--panel)';
  const stroke = data.color;
  const text = data.fill === 'solid' ? readableText(data.color) : 'var(--ink)';
  const isPolygon = data.shape === 'diamond' || data.shape === 'hexagon';
  const hasDetails = data.details && data.details.replace(/<[^>]*>/g, '').trim().length > 0;

  return (
    <div
      className={`bubble ${selected ? 'is-selected' : ''}`}
      style={{
        width: view === 'full' && hasDetails ? Math.max(box.width, 240) : box.width,
        height: 'height' in box ? box.height : undefined,
        minHeight: 'minHeight' in box ? box.minHeight : undefined,
        padding: box.pad,
        color: text,
        fontSize: s.font,
        fontWeight: s.weight,
        ['--bubble-color' as string]: data.color,
      }}
    >
      {isPolygon ? (
        <svg className="bubble-outline" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          <polygon
            points={data.shape === 'diamond' ? '50,1 99,50 50,99 1,50' : '22,1 78,1 99,50 78,99 22,99 1,50'}
            style={{ fill, stroke }}
            strokeWidth={selected ? 3.5 : 2}
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
          />
        </svg>
      ) : (
        <div
          className="bubble-outline"
          style={{
            background: fill,
            border: `${selected ? 3 : 2}px solid ${stroke}`,
            borderRadius: RADIUS[data.shape],
          }}
        />
      )}

      <div className="bubble-content">
        <div className="bubble-title">{data.title || 'Untitled'}</div>
        {view !== 'compact' && hasDetails && (
          <div className={`bubble-preview ${view === 'full' ? 'full' : ''}`} dangerouslySetInnerHTML={{ __html: data.details }} />
        )}
      </div>

      {(hasDetails || data.pinned) && (
        <div className="bubble-badges" style={{ color: stroke }}>
          {hasDetails && view === 'compact' && <span title="Has notes">≡</span>}
          {data.pinned && <span title="Pinned in place">📌</span>}
        </div>
      )}

      <Handle
        type="target"
        position={Position.Top}
        className="handle-cover"
        isConnectableStart={false}
        style={{ pointerEvents: connecting ? 'all' : 'none' }}
      />
      <Handle type="source" position={Position.Right} className="handle-knob" title="Drag to connect" />
    </div>
  );
}

export default memo(BubbleNodeView);
