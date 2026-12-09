import { useEffect, useState } from 'react';
import { nanoid } from 'nanoid';
import { SHAPES, type BubbleSize, type BubbleType, type LegendMeanings, type LineStyle, type Shape } from '../types';
import { ShapeIcon, Segmented } from './Pickers';
import { LegendSymbol } from './Legend';

interface Props {
  open: boolean;
  onClose: () => void;
  legend: LegendMeanings;
  onLegendChange: (l: LegendMeanings) => void;
  bubbleTypes: BubbleType[];
  onTypesChange: (t: BubbleType[]) => void;
  usedColors: string[];
  usedShapes: Set<Shape>;
  usedLines: Set<LineStyle>;
  typeUsage: Record<string, number>;
}

type Tab = 'colors' | 'shapes' | 'lines' | 'types';

const LINES: { id: LineStyle; label: string }[] = [
  { id: 'solid', label: 'Solid line' },
  { id: 'dashed', label: 'Dashed line' },
  { id: 'dotted', label: 'Dotted line' },
];

const SIZES: { id: BubbleSize; label: string }[] = [
  { id: 'large', label: 'L' },
  { id: 'medium', label: 'M' },
  { id: 'small', label: 'S' },
];

export default function MeaningsDialog(p: Props) {
  const [tab, setTab] = useState<Tab>('colors');
  const [extraColor, setExtraColor] = useState('#f59e0b');

  useEffect(() => {
    if (!p.open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && p.onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [p]);

  if (!p.open) return null;

  const colors = Array.from(new Set([...p.usedColors, ...Object.keys(p.legend.colors)].map((c) => c.toLowerCase())));
  const setColor = (c: string, m: string) => p.onLegendChange({ ...p.legend, colors: { ...p.legend.colors, [c]: m } });
  const removeColor = (c: string) => {
    const next = { ...p.legend.colors };
    delete next[c];
    p.onLegendChange({ ...p.legend, colors: next });
  };
  const setType = (id: string, patch: Partial<BubbleType>) =>
    p.onTypesChange(p.bubbleTypes.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  return (
    <div className="modal-backdrop" onMouseDown={p.onClose}>
      <div className="modal wide" role="dialog" aria-modal="true" aria-label="Legend and meanings" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Legend &amp; meanings</h2>
          <button className="icon-btn" aria-label="Close" onClick={p.onClose}>✕</button>
        </div>
        <div className="modal-tabs">
          <Segmented
            label="Section"
            value={tab}
            onChange={setTab}
            options={[
              { id: 'colors', label: 'Colours' },
              { id: 'shapes', label: 'Shapes' },
              { id: 'lines', label: 'Lines' },
              { id: 'types', label: 'Bubble types' },
            ]}
          />
          <p className="muted small-print">Anything you give a meaning appears in the legend. Leave it blank to keep it out.</p>
        </div>

        <div className="modal-body meanings">
          {tab === 'colors' && (
            <>
              {colors.length === 0 && <p className="muted">No colours yet. Add bubbles, or pick a colour below.</p>}
              {colors.map((c) => (
                <div className="meaning-row" key={c}>
                  <span className="legend-dot big" style={{ background: c }} />
                  <input
                    className="text-input"
                    placeholder="What does this colour mean? e.g. Key word"
                    value={p.legend.colors[c] ?? ''}
                    onChange={(e) => setColor(c, e.target.value)}
                  />
                  {!p.usedColors.map((u) => u.toLowerCase()).includes(c) ? (
                    <button className="icon-btn" title="Remove" aria-label="Remove colour" onClick={() => removeColor(c)}>✕</button>
                  ) : (
                    <span className="row-spacer" />
                  )}
                </div>
              ))}
              <div className="meaning-add">
                <label className="swatch" style={{ background: extraColor }}>
                  <input type="color" value={extraColor} onChange={(e) => setExtraColor(e.target.value)} aria-label="Pick a colour" />
                </label>
                <button className="btn small" onClick={() => setColor(extraColor.toLowerCase(), p.legend.colors[extraColor.toLowerCase()] ?? '')}>
                  Add this colour
                </button>
              </div>
            </>
          )}

          {tab === 'shapes' &&
            SHAPES.map((s) => (
              <div className="meaning-row" key={s.id}>
                <svg viewBox="0 0 28 26" width="28" height="26" aria-hidden className="muted">
                  <ShapeIcon shape={s.id} />
                </svg>
                <input
                  className="text-input"
                  placeholder={`${s.label}${p.usedShapes.has(s.id) ? ' (in use)' : ''}: what does it mean?`}
                  value={p.legend.shapes[s.id] ?? ''}
                  onChange={(e) => p.onLegendChange({ ...p.legend, shapes: { ...p.legend.shapes, [s.id]: e.target.value } })}
                />
                <span className="row-spacer" />
              </div>
            ))}

          {tab === 'lines' &&
            LINES.map((l) => (
              <div className="meaning-row" key={l.id}>
                <LegendSymbol e={{ key: l.id, kind: 'line', line: l.id, meaning: '' }} />
                <input
                  className="text-input"
                  placeholder={`${l.label}${p.usedLines.has(l.id) ? ' (in use)' : ''}: what does it mean?`}
                  value={p.legend.lines[l.id] ?? ''}
                  onChange={(e) => p.onLegendChange({ ...p.legend, lines: { ...p.legend.lines, [l.id]: e.target.value } })}
                />
                <span className="row-spacer" />
              </div>
            ))}

          {tab === 'types' && (
            <>
              <div className="type-row type-head muted">
                <span>Name</span><span>Size</span><span>Default look</span><span>Meaning (for the legend)</span><span />
              </div>
              {p.bubbleTypes.map((t) => {
                const used = p.typeUsage[t.id] ?? 0;
                return (
                  <div className="type-row" key={t.id}>
                    <input className="text-input" value={t.name} onChange={(e) => setType(t.id, { name: e.target.value })} aria-label="Type name" />
                    <Segmented label="Size" value={t.size} options={SIZES} onChange={(size) => setType(t.id, { size })} />
                    <div className="type-look">
                      <label className="swatch" style={{ background: t.color }} title="Default colour">
                        <input type="color" value={t.color} onChange={(e) => setType(t.id, { color: e.target.value })} aria-label="Default colour" />
                      </label>
                      <select className="text-input" value={t.shape} onChange={(e) => setType(t.id, { shape: e.target.value as Shape })} aria-label="Default shape">
                        {SHAPES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                      </select>
                    </div>
                    <input
                      className="text-input"
                      placeholder="Optional"
                      value={t.meaning ?? ''}
                      onChange={(e) => setType(t.id, { meaning: e.target.value })}
                      aria-label="Meaning"
                    />
                    <button
                      className="icon-btn"
                      aria-label="Delete type"
                      title={used ? `In use by ${used} bubble${used > 1 ? 's' : ''}` : p.bubbleTypes.length === 1 ? 'You need at least one type' : 'Delete type'}
                      disabled={used > 0 || p.bubbleTypes.length === 1}
                      onClick={() => p.onTypesChange(p.bubbleTypes.filter((x) => x.id !== t.id))}
                    >
                      ✕
                    </button>
                  </div>
                );
              })}
              <button
                className="btn small"
                onClick={() =>
                  p.onTypesChange([...p.bubbleTypes, { id: nanoid(6), name: 'New type', size: 'medium', shape: 'rounded', color: '#7c3aed' }])
                }
              >
                + Add bubble type
              </button>
            </>
          )}
        </div>
        <div className="modal-foot">
          <button className="btn primary" onClick={p.onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}
