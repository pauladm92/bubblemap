import { useEffect } from 'react';
import type { BubbleNode, BubbleType, LinkEdge } from '../types';
import { readableText } from '../geometry';

interface Props {
  node: BubbleNode;
  nodes: BubbleNode[];
  edges: LinkEdge[];
  bubbleTypes: BubbleType[];
  colorMeaning?: string;
  onNavigate: (id: string) => void;
  onClose: () => void;
}

/** Read-only, comfortable view of one bubble's notes and its connections. */
export default function NoteReader({ node, nodes, edges, bubbleTypes, colorMeaning, onNavigate, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const d = node.data;
  const type = bubbleTypes.find((t) => t.id === d.typeId);
  const title = (id: string) => nodes.find((n) => n.id === id)?.data.title || 'Untitled';
  const colorOf = (id: string) => nodes.find((n) => n.id === id)?.data.color ?? '#64748b';
  const outgoing = edges.filter((e) => e.source === node.id);
  const incoming = edges.filter((e) => e.target === node.id);
  const hasNotes = d.details.replace(/<[^>]*>/g, '').trim().length > 0;

  const Link = ({ id, label, dir }: { id: string; label?: string; dir: 'in' | 'out' }) => (
    <li>
      <button className="reader-link" onClick={() => onNavigate(id)}>
        <span className="legend-dot" style={{ background: colorOf(id) }} />
        <span className="reader-link-title">{title(id)}</span>
        {label && <span className="reader-link-label">{dir === 'out' ? label : `${label} (from)`}</span>}
      </button>
    </li>
  );

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <article className="reader" role="dialog" aria-modal="true" aria-label={d.title} onMouseDown={(e) => e.stopPropagation()}>
        <header className="reader-head" style={{ background: d.color, color: readableText(d.color) }}>
          <div className="reader-tags">
            {type && <span className="reader-tag">{type.name}</span>}
            {colorMeaning && <span className="reader-tag">{colorMeaning}</span>}
          </div>
          <h1>{d.title || 'Untitled'}</h1>
          <button className="reader-close" aria-label="Close" onClick={onClose}>✕</button>
        </header>
        <div className="reader-body">
          {hasNotes ? (
            <div className="reader-notes" dangerouslySetInnerHTML={{ __html: d.details }} />
          ) : (
            <p className="muted">No notes for this bubble yet.</p>
          )}
          {(outgoing.length > 0 || incoming.length > 0) && (
            <div className="reader-links">
              {outgoing.length > 0 && (
                <section>
                  <h2>Leads to</h2>
                  <ul>{outgoing.map((e) => <Link key={e.id} id={e.target} label={e.data?.label} dir="out" />)}</ul>
                </section>
              )}
              {incoming.length > 0 && (
                <section>
                  <h2>Comes from</h2>
                  <ul>{incoming.map((e) => <Link key={e.id} id={e.source} label={e.data?.label} dir="in" />)}</ul>
                </section>
              )}
            </div>
          )}
        </div>
      </article>
    </div>
  );
}
