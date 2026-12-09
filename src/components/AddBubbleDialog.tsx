import { useEffect, useState } from 'react';
import type { BubbleData, BubbleType } from '../types';
import BubbleForm from './BubbleForm';

interface Props {
  open: boolean;
  bubbleTypes: BubbleType[];
  onCancel: () => void;
  onCreate: (data: BubbleData) => void;
}

function fresh(types: BubbleType[]): BubbleData {
  const t = types[0];
  return {
    title: '',
    details: '',
    typeId: t?.id ?? 'topic',
    shape: t?.shape ?? 'rounded',
    color: t?.color ?? '#2563eb',
    fill: 'solid',
    pinned: false,
  };
}

export default function AddBubbleDialog({ open, bubbleTypes, onCancel, onCreate }: Props) {
  const [draft, setDraft] = useState<BubbleData>(() => fresh(bubbleTypes));

  useEffect(() => {
    if (open) setDraft((d) => ({ ...fresh(bubbleTypes), typeId: d.typeId, shape: d.shape, color: d.color, fill: d.fill }));
  }, [open, bubbleTypes]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;
  const create = () => onCreate({ ...draft, title: draft.title.trim() || 'Untitled' });

  return (
    <div className="modal-backdrop" onMouseDown={onCancel}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Add a bubble" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Add a bubble</h2>
          <button className="icon-btn" aria-label="Close" onClick={onCancel}>✕</button>
        </div>
        <div className="modal-body">
          <BubbleForm
            value={draft}
            onChange={(p) => setDraft((d) => ({ ...d, ...p }))}
            bubbleTypes={bubbleTypes}
            autoFocusTitle
            onSubmitTitle={create}
          />
        </div>
        <div className="modal-foot">
          <button className="btn" onClick={onCancel}>Cancel</button>
          <button className="btn primary" onClick={create}>Add bubble</button>
        </div>
      </div>
    </div>
  );
}
