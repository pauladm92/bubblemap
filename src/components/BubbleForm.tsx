import type { BubbleData, BubbleType, FillStyle } from '../types';
import { ColorPicker, Field, Segmented, ShapePicker } from './Pickers';
import RichTextEditor from './RichTextEditor';

interface Props {
  value: BubbleData;
  onChange: (patch: Partial<BubbleData>) => void;
  bubbleTypes: BubbleType[];
  autoFocusTitle?: boolean;
  onSubmitTitle?: () => void;
}

const FILLS: { id: FillStyle; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'soft', label: 'Soft' },
  { id: 'outline', label: 'Outline' },
];

export default function BubbleForm({ value, onChange, bubbleTypes, autoFocusTitle, onSubmitTitle }: Props) {
  return (
    <div className="form">
      <Field label="Title">
        <input
          className="text-input title-input"
          value={value.title}
          autoFocus={autoFocusTitle}
          placeholder="What is this bubble about?"
          onChange={(e) => onChange({ title: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && onSubmitTitle) onSubmitTitle();
          }}
        />
      </Field>

      <Field label="Bubble type">
        <Segmented
          label="Bubble type"
          value={value.typeId}
          options={bubbleTypes.map((t) => ({ id: t.id, label: t.name, title: `${t.name} (${t.size})` }))}
          onChange={(typeId) => {
            const t = bubbleTypes.find((bt) => bt.id === typeId);
            onChange(t ? { typeId, shape: t.shape, color: t.color } : { typeId });
          }}
        />
      </Field>

      <Field label="Shape">
        <ShapePicker value={value.shape} onChange={(shape) => onChange({ shape })} />
      </Field>

      <Field label="Colour">
        <ColorPicker value={value.color} onChange={(color) => onChange({ color })} />
      </Field>

      <Field label="Fill">
        <Segmented label="Fill" value={value.fill} options={FILLS} onChange={(fill) => onChange({ fill })} />
      </Field>

      <Field label="Notes">
        <RichTextEditor
          value={value.details}
          onChange={(details) => onChange({ details })}
          placeholder="Add more detail: lists, headings, links…"
        />
      </Field>
    </div>
  );
}
