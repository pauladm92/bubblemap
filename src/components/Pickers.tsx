import { PALETTE, SHAPES, type Shape } from '../types';
import { useChart } from '../ChartContext';

export function ColorPicker({ value, onChange }: { value: string; onChange: (c: string) => void }) {
  const { legend } = useChart();
  const v = value.toLowerCase();
  const meaningful = Object.entries(legend.colors).filter(([, m]) => m.trim());
  const swatches = Array.from(new Set([...meaningful.map(([c]) => c.toLowerCase()), ...PALETTE]));
  const isCustom = !swatches.includes(v);
  return (
    <div className="color-picker">
      {meaningful.length > 0 && (
        <div className="meaning-chips" aria-label="Colours with a meaning">
          {meaningful.map(([c, m]) => (
            <button
              key={c}
              type="button"
              className={`meaning-chip ${v === c.toLowerCase() ? 'on' : ''}`}
              onClick={() => onChange(c)}
              title={`Use ${m}`}
            >
              <span className="legend-dot" style={{ background: c }} />
              {m}
            </button>
          ))}
        </div>
      )}
      <div className="swatches" role="radiogroup" aria-label="Colour">
        {swatches.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={v === c}
            aria-label={legend.colors[c] || c}
            title={legend.colors[c] || c}
            className={`swatch ${v === c ? 'on' : ''}`}
            style={{ background: c }}
            onClick={() => onChange(c)}
          />
        ))}
        <label className={`swatch swatch-custom ${isCustom ? 'on' : ''}`} title="Custom colour" style={{ background: isCustom ? value : undefined }}>
          <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label="Custom colour" />
          {!isCustom && <span>+</span>}
        </label>
      </div>
    </div>
  );
}

export function ShapeIcon({ shape, filled }: { shape: Shape; filled?: boolean }) {
  const common = { fill: filled ? 'currentColor' : 'none', stroke: 'currentColor', strokeWidth: 1.6 };
  switch (shape) {
    case 'rectangle':
      return <rect x="3" y="6" width="22" height="14" rx="1" {...common} />;
    case 'rounded':
      return <rect x="3" y="6" width="22" height="14" rx="4.5" {...common} />;
    case 'pill':
      return <rect x="2" y="7" width="24" height="12" rx="6" {...common} />;
    case 'ellipse':
      return <ellipse cx="14" cy="13" rx="12" ry="7.5" {...common} />;
    case 'circle':
      return <circle cx="14" cy="13" r="9" {...common} />;
    case 'diamond':
      return <polygon points="14,2 26,13 14,24 2,13" {...common} />;
    case 'hexagon':
      return <polygon points="8,4 20,4 26,13 20,22 8,22 2,13" {...common} />;
  }
}

export function ShapePicker({ value, onChange }: { value: Shape; onChange: (s: Shape) => void }) {
  return (
    <div className="shape-grid" role="radiogroup" aria-label="Shape">
      {SHAPES.map((s) => (
        <button
          key={s.id}
          type="button"
          role="radio"
          aria-checked={value === s.id}
          title={s.label}
          className={`shape-btn ${value === s.id ? 'on' : ''}`}
          onClick={() => onChange(s.id)}
        >
          <svg viewBox="0 0 28 26" width="28" height="26" aria-hidden>
            <ShapeIcon shape={s.id} />
          </svg>
          <span>{s.label}</span>
        </button>
      ))}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { id: T; label: React.ReactNode; title?: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          title={o.title}
          className={value === o.id ? 'on' : ''}
          onClick={() => onChange(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="field">
      <div className="field-label">{label}</div>
      {children}
    </div>
  );
}
