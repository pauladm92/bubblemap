import type { BubbleType, LegendMeanings, LineStyle, Shape } from '../types';
import { ShapeIcon } from './Pickers';

export interface LegendEntry {
  key: string;
  kind: 'color' | 'shape' | 'line' | 'type';
  meaning: string;
  color?: string;
  shape?: Shape;
  line?: LineStyle;
  typeName?: string;
}

const DASH: Record<LineStyle, string | undefined> = { solid: undefined, dashed: '6 4', dotted: '1 4' };

/** Only properties the user has given a meaning to. */
export function legendEntries(legend: LegendMeanings, types: BubbleType[]): LegendEntry[] {
  const out: LegendEntry[] = [];
  for (const t of types) if (t.meaning?.trim()) out.push({ key: `t-${t.id}`, kind: 'type', meaning: t.meaning.trim(), typeName: t.name, color: t.color, shape: t.shape });
  for (const [c, m] of Object.entries(legend.colors)) if (m.trim()) out.push({ key: `c-${c}`, kind: 'color', meaning: m.trim(), color: c });
  for (const [s, m] of Object.entries(legend.shapes)) if (m?.trim()) out.push({ key: `s-${s}`, kind: 'shape', meaning: m.trim(), shape: s as Shape });
  for (const [l, m] of Object.entries(legend.lines)) if (m?.trim()) out.push({ key: `l-${l}`, kind: 'line', meaning: m.trim(), line: l as LineStyle });
  return out;
}

export function LegendSymbol({ e }: { e: LegendEntry }) {
  if (e.kind === 'color') return <span className="legend-dot" style={{ background: e.color }} />;
  if (e.kind === 'line')
    return (
      <svg width="30" height="12" aria-hidden>
        <line x1="2" y1="6" x2="28" y2="6" stroke="#475569" strokeWidth="2.2" strokeDasharray={DASH[e.line!]} strokeLinecap="round" />
      </svg>
    );
  return (
    <svg viewBox="0 0 28 26" width="24" height="22" aria-hidden style={{ color: e.kind === 'type' ? e.color : '#475569' }}>
      <ShapeIcon shape={e.shape!} filled={e.kind === 'type'} />
    </svg>
  );
}

interface Props {
  entries: LegendEntry[];
  open: boolean;
  onToggle: () => void;
  onEdit?: () => void;
}

export default function Legend({ entries, open, onToggle, onEdit }: Props) {
  return (
    <div className="legend-wrap">
      {open && (
        <div className="legend-card" role="region" aria-label="Legend">
          <div className="legend-head">
            <span>Legend</span>
            {onEdit && <button className="link-btn" onClick={onEdit}>Edit</button>}
          </div>
          {entries.length === 0 ? (
            <p className="legend-empty">
              {onEdit ? <>Nothing here yet. Use <strong>Edit</strong> to say what your colours, shapes and lines mean.</> : 'No meanings defined for this chart.'}
            </p>
          ) : (
            <ul className="legend-list">
              {entries.map((e) => (
                <li key={e.key}>
                  <span className="legend-sym"><LegendSymbol e={e} /></span>
                  <span>
                    {e.kind === 'type' && <strong>{e.typeName}: </strong>}
                    {e.meaning}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <button className={`legend-toggle ${open ? 'on' : ''}`} onClick={onToggle} aria-expanded={open} title={open ? 'Hide legend' : 'Show legend'}>
        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden>
          <circle cx="5" cy="5.5" r="2.2" fill="#2563eb" />
          <circle cx="5" cy="14.5" r="2.2" fill="#0d9488" />
          <path d="M9.5 5.5h7M9.5 14.5h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        Legend{entries.length ? ` (${entries.length})` : ''}
      </button>
    </div>
  );
}
