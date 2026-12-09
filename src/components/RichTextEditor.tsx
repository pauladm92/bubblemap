import { useEffect } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';

interface Props {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}

export default function RichTextEditor({ value, onChange, placeholder, autoFocus }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true },
      }),
    ],
    content: value,
    autofocus: autoFocus ? 'end' : false,
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? '' : editor.getHTML()),
    editorProps: { attributes: { class: 'rte-content', 'data-placeholder': placeholder ?? '' } },
  });

  // Load new content when switching to a different bubble.
  useEffect(() => {
    if (editor && value !== editor.getHTML() && !(value === '' && editor.isEmpty)) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [value, editor]);

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            bold: e.isActive('bold'),
            italic: e.isActive('italic'),
            underline: e.isActive('underline'),
            strike: e.isActive('strike'),
            h2: e.isActive('heading', { level: 2 }),
            h3: e.isActive('heading', { level: 3 }),
            bullet: e.isActive('bulletList'),
            ordered: e.isActive('orderedList'),
            quote: e.isActive('blockquote'),
            link: e.isActive('link'),
            empty: e.isEmpty,
          }
        : null,
  });

  if (!editor) return null;
  const c = () => editor.chain().focus();

  const setLink = () => {
    const prev = editor.getAttributes('link').href as string | undefined;
    const url = window.prompt('Link address', prev ?? 'https://');
    if (url === null) return;
    if (url === '' || url === 'https://') c().extendMarkRange('link').unsetLink().run();
    else c().extendMarkRange('link').setLink({ href: url }).run();
  };

  const Btn = ({ on, label, title, run }: { on?: boolean; label: React.ReactNode; title: string; run: () => void }) => (
    <button
      type="button"
      className={`rte-btn ${on ? 'on' : ''}`}
      title={title}
      aria-label={title}
      aria-pressed={on}
      onMouseDown={(e) => e.preventDefault()}
      onClick={run}
    >
      {label}
    </button>
  );

  return (
    <div className={`rte ${state?.empty ? 'is-empty' : ''}`}>
      <div className="rte-toolbar" role="toolbar" aria-label="Text formatting">
        <Btn on={state?.bold} title="Bold" label={<b>B</b>} run={() => c().toggleBold().run()} />
        <Btn on={state?.italic} title="Italic" label={<i>I</i>} run={() => c().toggleItalic().run()} />
        <Btn on={state?.underline} title="Underline" label={<u>U</u>} run={() => c().toggleUnderline().run()} />
        <Btn on={state?.strike} title="Strikethrough" label={<s>S</s>} run={() => c().toggleStrike().run()} />
        <span className="rte-sep" />
        <Btn on={state?.h2} title="Heading" label="H1" run={() => c().toggleHeading({ level: 2 }).run()} />
        <Btn on={state?.h3} title="Subheading" label="H2" run={() => c().toggleHeading({ level: 3 }).run()} />
        <span className="rte-sep" />
        <Btn on={state?.bullet} title="Bullet list" label="•≡" run={() => c().toggleBulletList().run()} />
        <Btn on={state?.ordered} title="Numbered list" label="1≡" run={() => c().toggleOrderedList().run()} />
        <Btn on={state?.quote} title="Quote" label="❝" run={() => c().toggleBlockquote().run()} />
        <Btn on={state?.link} title="Link" label="🔗" run={setLink} />
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
