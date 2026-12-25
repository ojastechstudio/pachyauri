'use client';

import { useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Color from '@tiptap/extension-color';
import TextStyle from '@tiptap/extension-text-style';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import { BRAND_COLOR_SWATCHES } from '@pachyauri/types';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Palette,
  Underline as UnderlineIcon,
  Undo2,
  Redo2,
} from 'lucide-react';
import { uploadAdminMedia } from '@/lib/admin-api';

const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      style: {
        default: 'width: 75%; margin: 1.25rem auto; display: block;',
        parseHTML: (el) => el.getAttribute('style'),
        renderHTML: (attrs) => (attrs.style ? { style: attrs.style } : {}),
      },
    };
  },
});

export function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write editorial content here...',
  compact = false,
  allowImages = true,
  darkPreview = false,
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  compact?: boolean;
  allowImages?: boolean;
  darkPreview?: boolean;
}) {
  const [showColors, setShowColors] = useState(false);
  const colorPopoverRef = useRef<HTMLDivElement>(null);
  const [uploading, setUploading] = useState(false);
  const [showInsertPhoto, setShowInsertPhoto] = useState(false);
  const [draftPhotoUrl, setDraftPhotoUrl] = useState('');
  const [draftPhotoAlt, setDraftPhotoAlt] = useState('');
  const [draftPhotoWidth, setDraftPhotoWidth] = useState('75%');
  const [draftPhotoAlign, setDraftPhotoAlign] = useState<'left' | 'center' | 'right'>('center');
  const [selectedWidth, setSelectedWidth] = useState('75%');
  const [selectedAlign, setSelectedAlign] = useState<'center' | 'left' | 'right'>('center');
  const lastEmittedHtmlRef = useRef<string>(value || '');

  useEffect(() => {
    if (!showColors) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        colorPopoverRef.current &&
        !colorPopoverRef.current.contains(e.target as Node)
      ) {
        setShowColors(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowColors(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [showColors]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      TextStyle,
      Color,
      Underline,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Link.configure({ openOnClick: false }),
      ResizableImage,
    ],
    content: value || '',
    editorProps: {
      attributes: {
        class: `prose-sm focus:outline-none rich-text-content ${
          compact ? 'min-h-[76px] p-3 text-sm' : 'min-h-[240px] p-4 text-sm'
        } ${darkPreview ? 'bg-espresso text-ivory' : 'bg-white text-espresso'}`,
      },
    },
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML();
      lastEmittedHtmlRef.current = html;
      onChange(html);
    },
    onSelectionUpdate: ({ editor: ed }) => {
      if (ed.isActive('image')) {
        const styleAttr = String(ed.getAttributes('image').style || '');
        const wMatch = styleAttr.match(/width:\s*([0-9]+%)/i);
        if (wMatch) setSelectedWidth(wMatch[1]);
        if (/margin:\s*[^;]*auto\s+[^;]*0;/i.test(styleAttr)) {
          setSelectedAlign('left');
        } else if (/margin:\s*[^;]*0\s+[^;]*auto;/i.test(styleAttr)) {
          setSelectedAlign('right');
        } else {
          setSelectedAlign('center');
        }
      }
    },
  });

  useEffect(() => {
    if (!editor) return;
    const nextValue = value || '';
    if (nextValue === lastEmittedHtmlRef.current) return;
    lastEmittedHtmlRef.current = nextValue;
    if (nextValue !== editor.getHTML()) {
      editor.commands.setContent(nextValue, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, editor]);

  if (!editor) {
    return (
      <div className="border border-stone-border bg-white p-4 text-xs text-stone-muted">
        Loading editor...
      </div>
    );
  }

  const applyColor = (hex: string) => {
    editor.chain().focus().setColor(hex).run();
    setShowColors(false);
  };

  const buildImageStyle = (width: string, align: 'left' | 'center' | 'right') => {
    const marginStyle =
      align === 'left'
        ? 'margin: 1rem auto 1rem 0;'
        : align === 'right'
          ? 'margin: 1rem 0 1rem auto;'
          : 'margin: 1.25rem auto;';
    return `width: ${width}; ${marginStyle} display: block;`;
  };

  const applyImageStyle = (width: string, align: 'left' | 'center' | 'right') => {
    setSelectedWidth(width);
    setSelectedAlign(align);
    editor
      .chain()
      .focus()
      .updateAttributes('image', {
        style: buildImageStyle(width, align),
      })
      .run();
  };

  const handleUploadInlineImage = async (file: File) => {
    setUploading(true);
    try {
      const uploaded = await uploadAdminMedia(file);
      setDraftPhotoUrl(uploaded.url);
      if (!draftPhotoAlt) setDraftPhotoAlt(file.name.replace(/\.[^.]+$/, ''));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const confirmInsertPhoto = () => {
    const url = draftPhotoUrl.trim();
    if (!url) return;
    editor
      .chain()
      .focus()
      .insertContent({
        type: 'image',
        attrs: {
          src: url,
          alt: draftPhotoAlt.trim() || undefined,
          style: buildImageStyle(draftPhotoWidth, draftPhotoAlign),
        },
      })
      .run();
    setDraftPhotoUrl('');
    setDraftPhotoAlt('');
    setShowInsertPhoto(false);
  };

  const setLink = () => {
    const prev = editor.getAttributes('link').href as string | undefined;
    const url = prompt('Enter URL (leave empty to remove):', prev || 'https://');
    if (url === null) return;
    if (url === '') {
      editor.chain().focus().unsetLink().run();
      return;
    }
    editor.chain().focus().setLink({ href: url }).run();
  };

  const btnCls = (active: boolean) =>
    `inline-flex h-7 w-7 items-center justify-center rounded-sm border text-xs transition ${
      active
        ? 'border-brand bg-brand text-ivory'
        : 'border-transparent text-espresso/80 hover:border-stone-border hover:bg-ivory'
    }`;

  return (
    <div className="border border-stone-border bg-white">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 border-b border-stone-border bg-stone-linen/70 p-2">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={btnCls(editor.isActive('bold'))}
          title="Bold"
        >
          <Bold className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={btnCls(editor.isActive('italic'))}
          title="Italic"
        >
          <Italic className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={btnCls(editor.isActive('underline'))}
          title="Underline"
        >
          <UnderlineIcon className="h-3.5 w-3.5" />
        </button>

        <span className="mx-1 h-4 w-px bg-stone-border" />

        {!compact ? (
          <>
            <button
              type="button"
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 2 }).run()
              }
              className={btnCls(editor.isActive('heading', { level: 2 }))}
              title="Heading 2"
            >
              <Heading2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                editor.chain().focus().toggleHeading({ level: 3 }).run()
              }
              className={btnCls(editor.isActive('heading', { level: 3 }))}
              title="Heading 3"
            >
              <Heading3 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              className={btnCls(editor.isActive('bulletList'))}
              title="Bullet List"
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              className={btnCls(editor.isActive('orderedList'))}
              title="Numbered List"
            >
              <ListOrdered className="h-3.5 w-3.5" />
            </button>
            <span className="mx-1 h-4 w-px bg-stone-border" />
          </>
        ) : null}

        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
          className={btnCls(editor.isActive({ textAlign: 'left' }))}
          title="Align Left"
        >
          <AlignLeft className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
          className={btnCls(editor.isActive({ textAlign: 'center' }))}
          title="Align Center"
        >
          <AlignCenter className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
          className={btnCls(editor.isActive({ textAlign: 'right' }))}
          title="Align Right"
        >
          <AlignRight className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={setLink}
          className={btnCls(editor.isActive('link'))}
          title="Insert Link"
        >
          <Link2 className="h-3.5 w-3.5" />
        </button>

        {/* Website Brand Color Picker */}
        <div className="relative" ref={colorPopoverRef}>
          <button
            type="button"
            onClick={() => setShowColors((v) => !v)}
            className="inline-flex h-7 items-center gap-1 rounded-sm border border-stone-border bg-white px-2 text-[10px] font-medium text-espresso transition hover:border-brand focus:border-brand focus:outline-none"
            title="Website Colors"
          >
            <Palette className="h-3.5 w-3.5 text-brand" />
            <span>Color</span>
          </button>

          {showColors ? (
            <div className="absolute right-0 top-8 z-30 w-64 max-w-[calc(100vw-2rem)] border border-stone-border bg-white p-3 shadow-xl sm:left-0 sm:right-auto">
              <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-stone-muted">
                Pachhyauri Brand Colors
              </p>
              <div className="mt-2 space-y-1.5">
                {BRAND_COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    onClick={() => applyColor(sw.hex)}
                    className="flex w-full items-center justify-between rounded-sm border border-stone-border/60 px-2 py-1 text-[11px] hover:border-brand hover:bg-ivory"
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-stone-border"
                        style={{ backgroundColor: sw.hex }}
                      />
                      <span>{sw.name}</span>
                    </span>
                    <code className="text-[10px] text-stone-muted">{sw.hex}</code>
                  </button>
                ))}
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-stone-border/60 pt-2">
                <label className="text-[10px] text-stone-muted">Custom:</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    onChange={(e) => applyColor(e.target.value)}
                    className="h-6 w-8 cursor-pointer border border-stone-border"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      editor.chain().focus().unsetColor().run();
                      setShowColors(false);
                    }}
                    className="text-[10px] text-brand hover:underline"
                  >
                    Reset
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Inline Photo Insert + Resize */}
        {allowImages ? (
          <>
            <span className="mx-1 h-4 w-px bg-stone-border" />
            <button
              type="button"
              onClick={() => setShowInsertPhoto((v) => !v)}
              className={`inline-flex h-7 items-center gap-1 rounded-sm border px-2 text-[10px] font-medium transition ${
                showInsertPhoto
                  ? 'border-brand bg-brand text-ivory'
                  : 'border-brand/40 bg-white text-brand hover:bg-brand hover:text-ivory'
              }`}
              title="Insert & resize photo between text"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              <span>Photo</span>
            </button>
          </>
        ) : null}

        <div className="ml-auto flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            className={btnCls(false)}
            title="Undo"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            className={btnCls(false)}
            title="Redo"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Inline Insert Photo Panel with Resize & Alignment BEFORE Inserting */}
      {allowImages && showInsertPhoto ? (
        <div className="space-y-3 border-b border-stone-border bg-ivory/80 p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand">
              Insert Photo &amp; Choose Size
            </span>
            <button
              type="button"
              onClick={() => setShowInsertPhoto(false)}
              className="text-[10px] text-stone-muted hover:text-espresso"
            >
              Close
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="url"
              value={draftPhotoUrl}
              onChange={(e) => setDraftPhotoUrl(e.target.value)}
              placeholder="Paste image URL (https://...) or upload a file"
              className="min-w-0 flex-1 border border-stone-border bg-white px-2.5 py-1.5 text-xs focus:border-brand focus:outline-none"
            />
            <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 border border-brand bg-white px-3 py-1.5 text-[11px] text-brand hover:bg-brand hover:text-ivory">
              <ImagePlus className="h-3.5 w-3.5" />
              {uploading ? 'Uploading...' : 'Upload'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleUploadInlineImage(file);
                  e.target.value = '';
                }}
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[10px]">
            <div className="flex items-center gap-1">
              <span className="font-medium uppercase tracking-wider text-stone-muted">
                Width:
              </span>
              {['25%', '50%', '75%', '100%'].map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setDraftPhotoWidth(w)}
                  className={`rounded-sm border px-2 py-0.5 ${
                    draftPhotoWidth === w
                      ? 'border-brand bg-brand text-ivory'
                      : 'border-stone-border bg-white text-espresso hover:border-brand'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              <span className="font-medium uppercase tracking-wider text-stone-muted">
                Align:
              </span>
              {(['left', 'center', 'right'] as const).map((a) => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setDraftPhotoAlign(a)}
                  className={`rounded-sm border px-2 py-0.5 capitalize ${
                    draftPhotoAlign === a
                      ? 'border-brand bg-brand text-ivory'
                      : 'border-stone-border bg-white text-espresso hover:border-brand'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>

          {draftPhotoUrl.trim() ? (
            <div className="border border-stone-border bg-white p-2">
              <img
                src={draftPhotoUrl.trim()}
                alt={draftPhotoAlt || 'Preview'}
                style={{
                  width: draftPhotoWidth,
                  margin:
                    draftPhotoAlign === 'left'
                      ? '0 auto 0 0'
                      : draftPhotoAlign === 'right'
                        ? '0 0 0 auto'
                        : '0 auto',
                  display: 'block',
                }}
                className="max-h-48 object-contain"
              />
            </div>
          ) : null}

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={draftPhotoAlt}
              onChange={(e) => setDraftPhotoAlt(e.target.value)}
              placeholder="Alt text (optional)"
              className="min-w-0 flex-1 border border-stone-border bg-white px-2.5 py-1.5 text-xs focus:border-brand focus:outline-none"
            />
            <button
              type="button"
              disabled={!draftPhotoUrl.trim() || uploading}
              onClick={confirmInsertPhoto}
              className="bg-brand px-4 py-1.5 text-[11px] uppercase tracking-wider text-ivory hover:bg-brand-dark disabled:opacity-50"
            >
              Insert Photo
            </button>
          </div>
        </div>
      ) : null}

      {/* Contextual resize toolbar when an inline image is selected */}
      {allowImages && editor.isActive('image') ? (
        <div className="flex flex-wrap items-center gap-2 border-b border-stone-border bg-brand-soft px-3 py-1.5 text-[10px]">
          <span className="font-semibold uppercase tracking-wider text-brand">
            Resize Photo:
          </span>
          {['25%', '50%', '75%', '100%'].map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => applyImageStyle(w, selectedAlign)}
              className={`rounded-sm border px-2 py-0.5 ${
                selectedWidth === w
                  ? 'border-brand bg-brand text-ivory'
                  : 'border-brand/30 bg-white text-brand'
              }`}
            >
              {w}
            </button>
          ))}
          <span className="mx-1 h-3 w-px bg-brand/30" />
          {(['left', 'center', 'right'] as const).map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => applyImageStyle(selectedWidth, a)}
              className={`rounded-sm border px-2 py-0.5 capitalize ${
                selectedAlign === a
                  ? 'border-brand bg-brand text-ivory'
                  : 'border-brand/30 bg-white text-brand'
              }`}
            >
              {a}
            </button>
          ))}
        </div>
      ) : null}

      <EditorContent editor={editor} aria-placeholder={placeholder} />
    </div>
  );
}
