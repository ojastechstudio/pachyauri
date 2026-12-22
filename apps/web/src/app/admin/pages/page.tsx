'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import type { CollageImageDto, PageContentDto, ReelItemDto } from '@pachyauri/types';
import { Film, GripVertical, Plus, Trash2, Upload } from 'lucide-react';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { adminFetch } from '@/lib/admin-api';

export default function AdminPagesPage() {
  const router = useRouter();
  const toast = useAdminToast();
  const [pages, setPages] = useState<PageContentDto[]>([]);
  const [activeSlug, setActiveSlug] = useState('craftsmanship');
  const [draft, setDraft] = useState<PageContentDto | null>(null);
  const [collageDragIdx, setCollageDragIdx] = useState<number | null>(null);
  const [uploadingCollage, setUploadingCollage] = useState(false);
  const [uploadingReelIdx, setUploadingReelIdx] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    adminFetch<PageContentDto[]>('/admin/pages').then((data) => {
      setPages(data);
      const found = data.find((p) => p.slug === activeSlug) || data[0];
      if (found) {
        setActiveSlug(found.slug);
        setDraft({
          ...found,
          collageImagesJson: found.collageImagesJson ?? [],
          reelsJson: found.reelsJson ?? [],
        });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectPage = (slug: string) => {
    setActiveSlug(slug);
    setSavedMsg(null);
    const found = pages.find((p) => p.slug === slug);
    if (found) {
      setDraft({
        ...found,
        collageImagesJson: found.collageImagesJson ?? [],
        reelsJson: found.reelsJson ?? [],
      });
    }
  };

  const uploadMedia = async (file: File): Promise<string> => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await adminFetch<{ url: string }>('/media/upload', {
      method: 'POST',
      body: fd,
    });
    return res.url;
  };

  const handleUploadCollage = async (files: FileList) => {
    if (!draft) return;
    setUploadingCollage(true);
    try {
      const added: CollageImageDto[] = [];
      for (const file of Array.from(files)) {
        const url = await uploadMedia(file);
        added.push({ url, altText: file.name, caption: '' });
      }
      setDraft({
        ...draft,
        collageImagesJson: [...(draft.collageImagesJson ?? []), ...added],
      });
    } finally {
      setUploadingCollage(false);
    }
  };

  const handleCollageDrop = (targetIdx: number) => {
    if (!draft || collageDragIdx === null || collageDragIdx === targetIdx) {
      setCollageDragIdx(null);
      return;
    }
    const next = [...(draft.collageImagesJson ?? [])];
    const [moved] = next.splice(collageDragIdx, 1);
    next.splice(targetIdx, 0, moved);
    setDraft({ ...draft, collageImagesJson: next });
    setCollageDragIdx(null);
  };

  const handleUploadReelVideo = async (idx: number, file: File) => {
    if (!draft) return;
    setUploadingReelIdx(idx);
    try {
      const url = await uploadMedia(file);
      const next = [...(draft.reelsJson ?? [])];
      next[idx] = { ...next[idx], videoUrl: url };
      setDraft({ ...draft, reelsJson: next });
      toast.success('Reel video uploaded.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Video upload failed.');
    } finally {
      setUploadingReelIdx(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      const updated = await adminFetch<PageContentDto>(
        `/admin/pages/${draft.slug}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            title: draft.title,
            eyebrow: draft.eyebrow,
            subtitle: draft.subtitle,
            bodyMarkdown: draft.bodyMarkdown,
            heroImageUrl: draft.heroImageUrl,
            collageImagesJson: draft.collageImagesJson ?? [],
            reelsJson: draft.reelsJson ?? [],
            metaTitle: draft.metaTitle,
            metaDescription: draft.metaDescription,
          }),
        },
      );
      setPages((prev) => prev.map((p) => (p.slug === updated.slug ? updated : p)));
      setSavedMsg(`Saved "${updated.title}" & refreshed storefront cache.`);
      toast.success(`Saved "${updated.title}" & refreshed storefront.`);
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Save failed';
      setSavedMsg(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const isJourney =
    activeSlug === 'craftsmanship' || activeSlug === 'our-story';

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-border pb-5">
        <p className="text-[10px] uppercase tracking-[0.22em] text-brand">
          Editorial CMS
        </p>
        <h1 className="mt-1 font-serif text-4xl font-normal text-espresso">
          Pages, Photo Collage &amp; Reels
        </h1>
        <p className="mt-1 text-xs text-stone-muted">
          Write flexibly with rich text, brand colors, inline resizable photos between paragraphs, overlapping collage photos, and featured reels.
        </p>
      </div>

      {/* Page Tabs */}
      <div className="flex flex-wrap gap-2">
        {pages.map((p) => (
          <button
            key={p.slug}
            type="button"
            onClick={() => selectPage(p.slug)}
            className={`border px-4 py-2 text-xs uppercase tracking-[0.12em] transition ${
              activeSlug === p.slug
                ? 'border-brand bg-brand text-ivory'
                : 'border-stone-border bg-white text-espresso hover:border-brand'
            }`}
          >
            {p.title}
          </button>
        ))}
      </div>

      {draft ? (
        <form onSubmit={handleSave} className="space-y-6 text-xs">
          {savedMsg ? (
            <p className="border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-emerald-800">
              {savedMsg}
            </p>
          ) : null}

          <section className="grid grid-cols-1 gap-4 border border-stone-border bg-white p-6 sm:grid-cols-2">
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                Page Title
              </label>
              <input
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="mt-1 w-full border border-stone-border px-3 py-2"
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                SEO Meta Title
              </label>
              <input
                value={draft.metaTitle || ''}
                onChange={(e) => setDraft({ ...draft, metaTitle: e.target.value })}
                className="mt-1 w-full border border-stone-border px-3 py-2"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                Subtitle
              </label>
              <input
                value={draft.subtitle || ''}
                onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                className="mt-1 w-full border border-stone-border px-3 py-2"
              />
            </div>
          </section>

          {/* Overlapping Collage Photo Manager (Craftsmanship & Our Story) */}
          {isJourney ? (
            <section className="border border-stone-border bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-2xl text-espresso">
                    Overlapping Collage Photos (Top View)
                  </h2>
                  <p className="text-xs text-stone-muted">
                    Upload 4–5 photos and drag to reorder them. On the storefront they overlap artfully at the edges.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 bg-brand px-4 py-2 text-[11px] uppercase tracking-wider text-ivory hover:bg-brand-dark">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingCollage ? 'Uploading...' : 'Add Collage Photos'}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.length) handleUploadCollage(e.target.files);
                    }}
                  />
                </label>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {(draft.collageImagesJson ?? []).map((img, idx) => (
                  <div
                    key={`${img.url}-${idx}`}
                    draggable
                    onDragStart={() => setCollageDragIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleCollageDrop(idx)}
                    className="cursor-grab border border-stone-border bg-ivory/40 p-3"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden bg-stone-linen">
                      <img
                        src={img.url}
                        alt={img.altText || ''}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-2 top-2 inline-flex items-center gap-1 bg-espresso/75 px-1.5 py-0.5 text-[9px] text-ivory">
                        <GripVertical className="h-3 w-3" /> #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            collageImagesJson: (draft.collageImagesJson ?? []).filter(
                              (_, i) => i !== idx,
                            ),
                          })
                        }
                        className="absolute right-2 top-2 rounded-full bg-espresso/80 p-1 text-ivory hover:bg-brand"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                    <input
                      value={img.caption || ''}
                      placeholder="Short caption..."
                      onChange={(e) => {
                        const next = [...(draft.collageImagesJson ?? [])];
                        next[idx] = { ...next[idx], caption: e.target.value };
                        setDraft({ ...draft, collageImagesJson: next });
                      }}
                      className="mt-2 w-full border border-stone-border bg-white px-2 py-1 text-[11px]"
                    />
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Rich Text Story with Inline Resizable Photos */}
          <section className="border border-stone-border bg-white p-6">
            <h2 className="mb-1 font-serif text-2xl text-espresso">
              Story Content (Rich Text + Inline Resizable Photos)
            </h2>
            <p className="mb-4 text-xs text-stone-muted">
              Click <strong>Photo</strong> in the toolbar to insert images right between paragraphs. Click an inserted photo to resize (25% / 50% / 75% / 100%) and align it.
            </p>
            <RichTextEditor
              value={draft.bodyMarkdown}
              onChange={(html) => setDraft({ ...draft, bodyMarkdown: html })}
            />
          </section>

          {/* Reels Manager */}
          {isJourney ? (
            <section className="border border-stone-border bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 font-serif text-2xl text-espresso">
                    <Film className="h-5 w-5 text-brand" /> Featured Reels
                  </h2>
                  <p className="text-xs text-stone-muted">
                    Upload MP4 reels directly OR paste an Instagram Reel / YouTube Shorts link.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      reelsJson: [
                        ...(draft.reelsJson ?? []),
                        { title: 'New Reel', videoUrl: '', thumbnailUrl: '', caption: '' },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1.5 border border-brand px-3.5 py-2 text-[11px] uppercase tracking-wider text-brand hover:bg-brand hover:text-ivory"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Reel
                </button>
              </div>

              <div className="mt-5 space-y-4">
                {(draft.reelsJson ?? []).map((reel: ReelItemDto, idx: number) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-3 border border-stone-border bg-ivory/40 p-4 sm:grid-cols-12"
                  >
                    <div className="space-y-2 sm:col-span-11">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          value={reel.title}
                          placeholder="Reel Title"
                          onChange={(e) => {
                            const next = [...(draft.reelsJson ?? [])];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setDraft({ ...draft, reelsJson: next });
                          }}
                          className="border border-stone-border bg-white px-3 py-1.5"
                        />
                        <input
                          value={reel.caption || ''}
                          placeholder="Short caption"
                          onChange={(e) => {
                            const next = [...(draft.reelsJson ?? [])];
                            next[idx] = { ...next[idx], caption: e.target.value };
                            setDraft({ ...draft, reelsJson: next });
                          }}
                          className="border border-stone-border bg-white px-3 py-1.5"
                        />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <input
                          value={reel.videoUrl}
                          placeholder="MP4 URL, Cloudinary Video URL, Instagram Reel, or YouTube Shorts link"
                          onChange={(e) => {
                            const next = [...(draft.reelsJson ?? [])];
                            next[idx] = { ...next[idx], videoUrl: e.target.value };
                            setDraft({ ...draft, reelsJson: next });
                          }}
                          className="flex-1 border border-stone-border bg-white px-3 py-1.5"
                        />
                        <label className="inline-flex cursor-pointer items-center gap-1.5 border border-espresso px-3 py-1.5 text-[11px] hover:bg-espresso hover:text-ivory">
                          <Upload className="h-3.5 w-3.5" />
                          {uploadingReelIdx === idx ? 'Uploading...' : 'Upload Video'}
                          <input
                            type="file"
                            accept="video/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleUploadReelVideo(idx, file);
                            }}
                          />
                        </label>
                      </div>
                      <input
                        value={reel.thumbnailUrl || ''}
                        placeholder="Poster / Thumbnail image URL (optional)"
                        onChange={(e) => {
                          const next = [...(draft.reelsJson ?? [])];
                          next[idx] = { ...next[idx], thumbnailUrl: e.target.value };
                          setDraft({ ...draft, reelsJson: next });
                        }}
                        className="w-full border border-stone-border bg-white px-3 py-1.5"
                      />
                    </div>
                    <div className="flex items-start justify-end sm:col-span-1">
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            reelsJson: (draft.reelsJson ?? []).filter((_, i) => i !== idx),
                          })
                        }
                        className="p-2 text-stone-muted hover:text-red-700"
                        title="Remove reel"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="bg-brand px-8 py-3 text-xs uppercase tracking-[0.16em] text-ivory hover:bg-brand-dark disabled:opacity-60"
            >
              {saving ? 'Saving...' : `Save ${draft.title}`}
            </button>
          </div>
        </form>
      ) : (
        <p className="text-sm text-stone-muted">Loading pages...</p>
      )}
    </div>
  );
}
