import type { ArrowStyle, BubbleData, BubbleNode, BubbleType, CurveStyle, LineStyle, LineWidth, LinkData, LinkEdge } from '../types';
import BubbleForm from './BubbleForm';
import { ColorPicker, Field, Segmented } from './Pickers';

interface Props {
  node?: BubbleNode;
  edge?: LinkEdge;
  nodeTitle: (id: string) => string;
  bubbleTypes: BubbleType[];
  onClose: () => void;
  onNodeChange: (id: string, patch: Partial<BubbleData>) => void;
  onEdgeChange: (id: string, patch: Partial<LinkData>) => void;
  onDeleteNode: (id: string) => void;
  onDeleteEdge: (id: string) => void;
  onReverseEdge: (id: string) => void;
}

const LINE_STYLES: { id: LineStyle; label: React.ReactNode; title: string }[] = [
  { id: 'solid', label: <LineIcon dash={undefined} />, title: 'Solid' },
  { id: 'dashed', label: <LineIcon dash="6 4" />, title: 'Dashed' },
  { id: 'dotted', label: <LineIcon dash="1 4" />, title: 'Dotted' },
];
const ARROWS: { id: ArrowStyle; label: string; title: string }[] = [
  { id: 'none', label: '—', title: 'No arrow' },
  { id: 'end', label: '→', title: 'Arrow at end' },
  { id: 'start', label: '←', title: 'Arrow at start' },
  { id: 'both', label: '↔', title: 'Arrows both ways' },
];
const CURVES: { id: CurveStyle; label: string }[] = [
  { id: 'straight', label: 'Straight' },
  { id: 'curved', label: 'Curved' },
  { id: 'elbow', label: 'Elbow' },
];
const WIDTHS: { id: LineWidth; label: string }[] = [
  { id: 'thin', label: 'Thin' },
  { id: 'normal', label: 'Normal' },
  { id: 'thick', label: 'Thick' },
];

function LineIcon({ dash }: { dash?: string }) {
  return (
    <svg width="34" height="10" aria-hidden>
      <line x1="2" y1="5" x2="32" y2="5" stroke="currentColor" strokeWidth="2" strokeDasharray={dash} strokeLinecap="round" />
    </svg>
  );
}

export default function SidePanel(p: Props) {
  const open = !!(p.node || p.edge);
  return (
    <aside className={`side-panel ${open ? 'open' : ''}`} aria-hidden={!open}>
      {p.node && (
        <>
          <div className="panel-head">
            <h2>Bubble</h2>
            <button className="icon-btn" aria-label="Close panel" onClick={p.onClose}>✕</button>
          </div>
          <div className="panel-body">
            <BubbleForm
              key={p.node.id}
              value={p.node.data}
              bubbleTypes={p.bubbleTypes}
              onChange={(patch) => p.onNodeChange(p.node!.id, patch)}
            />
            <div className="panel-row">
              <label className="check">
                <input
                  type="checkbox"
                  checked={p.node.data.pinned}
                  onChange={(e) => p.onNodeChange(p.node!.id, { pinned: e.target.checked })}
                />
                Pin in place (auto-layout won't move it)
              </label>
            </div>
          </div>
          <div className="panel-foot">
            <button className="btn danger" onClick={() => p.onDeleteNode(p.node!.id)}>Delete bubble</button>
          </div>
        </>
      )}

      {p.edge && p.edge.data && (
        <>
          <div className="panel-head">
            <h2>Connection</h2>
            <button className="icon-btn" aria-label="Close panel" onClick={p.onClose}>✕</button>
          </div>
          <div className="panel-body">
            <p className="muted edge-ends">
              <strong>{p.nodeTitle(p.edge.source)}</strong> → <strong>{p.nodeTitle(p.edge.target)}</strong>
            </p>
            <div className="form">
              <Field label="Label">
                <input
                  className="text-input"
                  placeholder="Optional, e.g. leads to"
                  value={p.edge.data.label}
                  onChange={(e) => p.onEdgeChange(p.edge!.id, { label: e.target.value })}
                />
              </Field>
              <Field label="Line">
                <Segmented label="Line style" value={p.edge.data.lineStyle} options={LINE_STYLES} onChange={(lineStyle) => p.onEdgeChange(p.edge!.id, { lineStyle })} />
              </Field>
              <Field label="Arrows">
                <Segmented label="Arrows" value={p.edge.data.arrow} options={ARROWS} onChange={(arrow) => p.onEdgeChange(p.edge!.id, { arrow })} />
              </Field>
              <Field label="Path">
                <Segmented label="Path" value={p.edge.data.curve} options={CURVES} onChange={(curve) => p.onEdgeChange(p.edge!.id, { curve })} />
              </Field>
              <Field label="Thickness">
                <Segmented label="Thickness" value={p.edge.data.width} options={WIDTHS} onChange={(width) => p.onEdgeChange(p.edge!.id, { width })} />
              </Field>
              <Field label="Colour">
                <ColorPicker value={p.edge.data.color} onChange={(color) => p.onEdgeChange(p.edge!.id, { color })} />
              </Field>
            </div>
          </div>
          <div className="panel-foot">
            <button className="btn" onClick={() => p.onReverseEdge(p.edge!.id)}>Reverse direction</button>
            <button className="btn danger" onClick={() => p.onDeleteEdge(p.edge!.id)}>Delete</button>
          </div>
        </>
      )}
    </aside>
  );
}
