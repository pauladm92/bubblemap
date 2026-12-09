import { useEffect, useRef, useState } from 'react';
import type { ChartMeta } from '../storage';

interface Props {
  currentId: string;
  list: () => ChartMeta[];
  onOpen: (id: string) => void;
  onNew: () => void;
  onDuplicate: () => void;
  onDelete: (id: string) => void;
  onImport: (file: File) => void;
  onExportFile: () => void;
  onExportImage: () => void;
}

function ago(t: number) {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return new Date(t).toLocaleDateString();
}

/** Small popover menu that closes on outside click or Escape. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return { open, setOpen, ref };
}

export function ChartsMenu(p: Props) {
  const charts = usePopover();
  const exp = usePopover();
  const fileInput = useRef<HTMLInputElement>(null);
  const items = charts.open ? p.list() : [];

  return (
    <>
      <div className="menu-anchor" ref={charts.ref}>
        <button className="btn small" aria-haspopup="menu" aria-expanded={charts.open} onClick={() => charts.setOpen((o) => !o)}>
          My charts ▾
        </button>
        {charts.open && (
          <div className="menu charts-menu" role="menu">
            <div className="menu-actions">
              <button className="btn small primary" onClick={() => { charts.setOpen(false); p.onNew(); }}>+ New chart</button>
              <button className="btn small" onClick={() => { charts.setOpen(false); p.onDuplicate(); }}>Duplicate this one</button>
              <button className="btn small" onClick={() => fileInput.current?.click()}>Open file…</button>
            </div>
            <ul className="chart-list">
              {items.map((c) => (
                <li key={c.id} className={c.id === p.currentId ? 'current' : ''}>
                  <button className="chart-item" onClick={() => { charts.setOpen(false); if (c.id !== p.currentId) p.onOpen(c.id); }}>
                    <span className="chart-name">{c.title || 'Untitled chart'}</span>
                    <span className="chart-meta">{c.bubbles} bubble{c.bubbles === 1 ? '' : 's'} · {ago(c.updatedAt)}</span>
                  </button>
                  <button
                    className="icon-btn"
                    title="Delete chart"
                    aria-label={`Delete ${c.title}`}
                    onClick={() => {
                      if (window.confirm(`Delete "${c.title || 'Untitled chart'}"? This can't be undone.`)) p.onDelete(c.id);
                    }}
                  >
                    🗑
                  </button>
                </li>
              ))}
            </ul>
            <p className="menu-note">Charts are saved in this browser. Use Export → Chart file to back one up or move it to another device.</p>
          </div>
        )}
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) {
              charts.setOpen(false);
              p.onImport(f);
            }
          }}
        />
      </div>

      <div className="menu-anchor" ref={exp.ref}>
        <button className="btn small" aria-haspopup="menu" aria-expanded={exp.open} onClick={() => exp.setOpen((o) => !o)}>
          Export ▾
        </button>
        {exp.open && (
          <div className="menu export-menu" role="menu">
            <button className="menu-item" role="menuitem" onClick={() => { exp.setOpen(false); p.onExportImage(); }}>
              <strong>Image (PNG)</strong>
              <span>A picture of the whole chart, in the current view</span>
            </button>
            <button className="menu-item" role="menuitem" onClick={() => { exp.setOpen(false); p.onExportFile(); }}>
              <strong>Chart file (.json)</strong>
              <span>A backup you can open again later or on another device</span>
            </button>
          </div>
        )}
      </div>
    </>
  );
}
