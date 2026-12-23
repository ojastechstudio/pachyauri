'use client';

import { useState } from 'react';
import type { HeroSectionDto, HeroSlideDto } from '@pachyauri/types';
import { GripVertical, Plus, Trash2, Upload } from 'lucide-react';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import { adminFetch } from '@/lib/admin-api';

export function HeroSliderTab({
  hero,
  onHeroChange,
  slides,
  onSlidesChange,
}: {
  hero: Partial<HeroSectionDto>;
  onHeroChange: (next: Partial<HeroSectionDto>) => void;
  slides: HeroSlideDto[];
  onSlidesChange: (next: HeroSlideDto[]) => void;
}) {
  const toast = useAdminToast();
  const [slideDragIdx, setSlideDragIdx] = useState<number | null>(null);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);

  const uploadSlideImage = async (idx: number, file: File) => {
    setUploadingIdx(idx);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await adminFetch<{ url: string }>('/media/upload', {
        method: 'POST',
        body: fd,
      });
      const next = [...slides];
      next[idx] = { ...next[idx], imageUrl: res.url };
      onSlidesChange(next);
      toast.success('Slide image uploaded.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingIdx(null);
    }
  };

  const handleSlideDrop = (targetIdx: number) => {
    if (slideDragIdx === null || slideDragIdx === targetIdx) {
      setSlideDragIdx(null);
      return;
    }
    const next = [...slides];
    const [moved] = next.splice(slideDragIdx, 1);
    next.splice(targetIdx, 0, moved);
    onSlidesChange(next);
    setSlideDragIdx(null);
  };

  return (
    <section className="space-y-5 border border-stone-border bg-white p-6">
      <h2 className="font-serif text-2xl text-espresso">
        Hero Section (Writing Left + Portrait Slider Right)
      </h2>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label className="text-[10px] uppercase tracking-wider text-stone-muted">
            Eyebrow Text
          </label>
          <input
            value={hero.eyebrow || ''}
            onChange={(e) => onHeroChange({ ...hero, eyebrow: e.target.value })}
            className="mt-1 w-full border border-stone-border px-3 py-2"
          />
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-wider text-stone-muted">
            CTA Label
          </label>
          <input
            value={hero.ctaLabel || ''}
            onChange={(e) =>
              onHeroChange({ ...hero, ctaLabel: e.target.value })
            }
            className="mt-1 w-full border border-stone-border px-3 py-2"
          />
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-wider text-stone-muted">
            CTA Link
          </label>
          <input
            value={hero.ctaHref || ''}
            onChange={(e) => onHeroChange({ ...hero, ctaHref: e.target.value })}
            className="mt-1 w-full border border-stone-border px-3 py-2"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-[10px] uppercase tracking-wider text-stone-muted">
          Hero Headline (Rich Text — select words &amp; apply Primary Crimson #7D1010 or Brand Light #9B1B1B!)
        </label>
        <RichTextEditor
          value={hero.headlineHtml || hero.headlineLine1 || ''}
          onChange={(html) => onHeroChange({ ...hero, headlineHtml: html })}
          compact
          allowImages={false}
          darkPreview
        />
      </div>

      <div>
        <label className="mb-1.5 block text-[10px] uppercase tracking-wider text-stone-muted">
          Hero Subtitle (Rich Text)
        </label>
        <RichTextEditor
          value={hero.subtitleHtml || hero.subtitle || ''}
          onChange={(html) => onHeroChange({ ...hero, subtitleHtml: html })}
          compact
          allowImages={false}
          darkPreview
        />
      </div>

      <div className="border-t border-stone-border pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-xl text-espresso">
              Portrait Collection Slides ({slides.length})
            </h3>
            <p className="text-[11px] text-stone-muted">
              Drag slides to reorder how they appear in the right-side hero slider.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onSlidesChange([
                ...slides,
                {
                  id: `slide-${Date.now()}`,
                  imageUrl: '',
                  title: 'New Collection',
                  subtitle: '',
                  href: '/collections',
                },
              ])
            }
            className="inline-flex items-center gap-1.5 border border-brand px-3 py-1.5 text-[11px] uppercase tracking-wider text-brand hover:bg-brand hover:text-ivory"
          >
            <Plus className="h-3.5 w-3.5" /> Add Slide
          </button>
        </div>

        <div className="mt-4 space-y-3">
          {slides.map((slide, idx) => (
            <div
              key={slide.id || idx}
              draggable
              onDragStart={() => setSlideDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleSlideDrop(idx)}
              className={`flex flex-col gap-3 border border-stone-border bg-ivory/40 p-3 sm:flex-row sm:items-center ${
                slideDragIdx === idx ? 'opacity-50' : ''
              }`}
            >
              <div className="flex items-center gap-2">
                <GripVertical className="h-4 w-4 cursor-grab text-stone-muted" />
                {slide.imageUrl ? (
                  <img
                    src={slide.imageUrl}
                    alt={slide.title}
                    className="h-20 w-16 border border-stone-border bg-stone-linen object-cover"
                  />
                ) : (
                  <div className="h-20 w-16 border border-stone-border bg-stone-linen" />
                )}
              </div>
              <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  value={slide.title}
                  placeholder="Slide Title"
                  onChange={(e) => {
                    const next = [...slides];
                    next[idx] = { ...next[idx], title: e.target.value };
                    onSlidesChange(next);
                  }}
                  className="min-w-0 border border-stone-border bg-white px-2.5 py-1.5 focus:border-brand focus:outline-none"
                />
                <input
                  value={slide.href || ''}
                  placeholder="Link (e.g. /collections/bridal-wraps)"
                  onChange={(e) => {
                    const next = [...slides];
                    next[idx] = { ...next[idx], href: e.target.value };
                    onSlidesChange(next);
                  }}
                  className="min-w-0 border border-stone-border bg-white px-2.5 py-1.5 focus:border-brand focus:outline-none"
                />
                <input
                  value={slide.subtitle || ''}
                  placeholder="Subtitle"
                  onChange={(e) => {
                    const next = [...slides];
                    next[idx] = { ...next[idx], subtitle: e.target.value };
                    onSlidesChange(next);
                  }}
                  className="min-w-0 border border-stone-border bg-white px-2.5 py-1.5 focus:border-brand focus:outline-none sm:col-span-2"
                />
                <div className="flex min-w-0 gap-2 sm:col-span-2">
                  <input
                    value={slide.imageUrl}
                    placeholder="Portrait Image URL"
                    onChange={(e) => {
                      const next = [...slides];
                      next[idx] = { ...next[idx], imageUrl: e.target.value };
                      onSlidesChange(next);
                    }}
                    className="min-w-0 flex-1 border border-stone-border bg-white px-2.5 py-1.5 focus:border-brand focus:outline-none"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1 border border-brand px-2.5 py-1.5 text-brand hover:bg-brand hover:text-ivory">
                    <Upload className="h-3 w-3" />
                    {uploadingIdx === idx ? '...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) uploadSlideImage(idx, file);
                      }}
                    />
                  </label>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSlidesChange(slides.filter((_, i) => i !== idx))}
                aria-label="Remove slide"
                className="p-2 text-stone-muted hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
