'use client';

import { useEffect, useState } from 'react';
import {
  BRAND_COLOR_SWATCHES,
  DEFAULT_BUSINESS_SOCIALS,
  DEFAULT_OWNER_PROFILE,
  DEFAULT_SITE_COPY,
  SOCIAL_PLATFORM_OPTIONS,
  type CraftsmanshipStepDto,
  type HeroSectionDto,
  type HeroSlideDto,
  type HomePayloadDto,
  type OwnerProfileDto,
  type SiteConfigDto,
  type SiteCopyDto,
  type SocialLinkDto,
} from '@pachyauri/types';
import { GripVertical, Plus, Trash2, Upload } from 'lucide-react';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { adminFetch } from '@/lib/admin-api';
import { getPublicApiBase } from '@/lib/api';

export default function AdminSettingsPage() {
  const [site, setSite] = useState<Partial<SiteConfigDto>>({});
  const [copy, setCopy] = useState<SiteCopyDto>(DEFAULT_SITE_COPY);
  const [businessSocials, setBusinessSocials] = useState<SocialLinkDto[]>(
    DEFAULT_BUSINESS_SOCIALS,
  );
  const [owner, setOwner] = useState<OwnerProfileDto>(DEFAULT_OWNER_PROFILE);
  const [craftSteps, setCraftSteps] = useState<CraftsmanshipStepDto[]>([]);
  const [uploadingOwnerPhoto, setUploadingOwnerPhoto] = useState(false);
  const [hero, setHero] = useState<Partial<HeroSectionDto>>({});
  const [slides, setSlides] = useState<HeroSlideDto[]>([]);
  const [slideDragIdx, setSlideDragIdx] = useState<number | null>(null);
  const [uploadingIdx, setUploadingIdx] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${getPublicApiBase()}/home`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((data: HomePayloadDto) => {
        if (data.siteConfig) {
          setSite(data.siteConfig);
          setCopy({ ...DEFAULT_SITE_COPY, ...(data.siteConfig.copyJson ?? {}) });
          setBusinessSocials(
            data.siteConfig.socialLinksJson ?? DEFAULT_BUSINESS_SOCIALS,
          );
          setOwner({
            ...DEFAULT_OWNER_PROFILE,
            ...(data.siteConfig.ownerProfileJson ?? {}),
          });
        }
        if (data.hero) {
          setHero(data.hero);
          setSlides(data.hero.slidesJson ?? []);
        }
        if (data.craftsmanshipSteps) {
          setCraftSteps(data.craftsmanshipSteps);
        }
      })
      .catch(() => undefined);
  }, []);

  const uploadOwnerPhoto = async (file: File) => {
    setUploadingOwnerPhoto(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await adminFetch<{ url: string }>('/media/upload', {
        method: 'POST',
        body: fd,
      });
      setOwner((prev) => ({ ...prev, photoUrl: res.url }));
    } finally {
      setUploadingOwnerPhoto(false);
    }
  };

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
      setSlides(next);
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
    setSlides(next);
    setSlideDragIdx(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      await Promise.all([
        adminFetch('/admin/site-config', {
          method: 'PATCH',
          body: JSON.stringify({
            brandNameEn: site.brandNameEn,
            brandNameNp: site.brandNameNp,
            taglineEn: site.taglineEn,
            taglineNp: site.taglineNp,
            logoEnglishUrl: site.logoEnglishUrl,
            logoNepaliUrl: site.logoNepaliUrl,
            whatsappNumber: site.whatsappNumber,
            contactEmail: site.contactEmail,
            contactPhone: site.contactPhone,
            address: site.address,
            defaultMetaTitle: site.defaultMetaTitle,
            defaultMetaDescription: site.defaultMetaDescription,
            copyJson: copy,
            socialLinksJson: businessSocials,
            ownerProfileJson: owner,
          }),
        }),
        adminFetch('/admin/hero', {
          method: 'PATCH',
          body: JSON.stringify({
            eyebrow: hero.eyebrow,
            headlineLine1: hero.headlineLine1,
            headlineLine2Italic: hero.headlineLine2Italic,
            headlineHtml: hero.headlineHtml,
            subtitle: hero.subtitle,
            subtitleHtml: hero.subtitleHtml,
            ctaLabel: hero.ctaLabel,
            ctaHref: hero.ctaHref,
            slidesJson: slides,
          }),
        }),
        adminFetch('/admin/craftsmanship-steps', {
          method: 'PATCH',
          body: JSON.stringify({
            steps: craftSteps.map((s, idx) => ({
              stepNumber: String(idx + 1).padStart(2, '0'),
              title: s.title,
              description: s.description || null,
            })),
          }),
        }),
      ]);
      setSavedMsg('All site copy, hero slider, and colors saved & Redis cache refreshed.');
    } catch (err) {
      setSavedMsg(err instanceof Error ? err.message : 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-5xl space-y-8 text-xs">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-border pb-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-brand">
            Full Site CMS
          </p>
          <h1 className="mt-1 font-serif text-4xl font-normal text-espresso">
            Site Copy, Brand Colors &amp; Hero Slider
          </h1>
          <p className="mt-1 text-xs text-stone-muted">
            Every heading, blurb, CTA, and hero slide on the storefront is managed right here.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="bg-brand px-7 py-2.5 uppercase tracking-[0.14em] text-ivory hover:bg-brand-dark disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save All Changes'}
        </button>
      </div>

      {savedMsg ? (
        <p className="border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-emerald-800">
          {savedMsg}
        </p>
      ) : null}

      {/* Brand Color Reference Card */}
      <section className="border border-stone-border bg-white p-5">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brand">
          Pachhyauri Website Color Palette Reference
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          {BRAND_COLOR_SWATCHES.map((sw) => (
            <div
              key={sw.hex}
              className="flex items-center gap-2 border border-stone-border px-2.5 py-1.5"
            >
              <span
                className="h-4 w-4 rounded-full border border-stone-border"
                style={{ backgroundColor: sw.hex }}
              />
              <span className="font-medium text-espresso">{sw.name}</span>
              <code className="text-[10px] text-stone-muted">{sw.hex}</code>
            </div>
          ))}
        </div>
      </section>

      {/* Hero Writing & Portrait Slider */}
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
              onChange={(e) => setHero({ ...hero, eyebrow: e.target.value })}
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              CTA Label
            </label>
            <input
              value={hero.ctaLabel || ''}
              onChange={(e) => setHero({ ...hero, ctaLabel: e.target.value })}
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              CTA Link
            </label>
            <input
              value={hero.ctaHref || ''}
              onChange={(e) => setHero({ ...hero, ctaHref: e.target.value })}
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
            onChange={(html) => setHero({ ...hero, headlineHtml: html })}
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
            onChange={(html) => setHero({ ...hero, subtitleHtml: html })}
            compact
            allowImages={false}
            darkPreview
          />
        </div>

        {/* Portrait Collection Slides Manager */}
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
                setSlides([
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
                className="flex flex-col gap-3 border border-stone-border bg-ivory/40 p-3 sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-2">
                  <GripVertical className="h-4 w-4 cursor-grab text-stone-muted" />
                  <img
                    src={slide.imageUrl || ''}
                    alt={slide.title}
                    className="h-20 w-16 border border-stone-border bg-stone-linen object-cover"
                  />
                </div>
                <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    value={slide.title}
                    placeholder="Slide Title"
                    onChange={(e) => {
                      const next = [...slides];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setSlides(next);
                    }}
                    className="border border-stone-border bg-white px-2.5 py-1.5"
                  />
                  <input
                    value={slide.href || ''}
                    placeholder="Link (e.g. /collections/bridal-wraps)"
                    onChange={(e) => {
                      const next = [...slides];
                      next[idx] = { ...next[idx], href: e.target.value };
                      setSlides(next);
                    }}
                    className="border border-stone-border bg-white px-2.5 py-1.5"
                  />
                  <input
                    value={slide.subtitle || ''}
                    placeholder="Subtitle"
                    onChange={(e) => {
                      const next = [...slides];
                      next[idx] = { ...next[idx], subtitle: e.target.value };
                      setSlides(next);
                    }}
                    className="border border-stone-border bg-white px-2.5 py-1.5 sm:col-span-2"
                  />
                  <div className="flex gap-2 sm:col-span-2">
                    <input
                      value={slide.imageUrl}
                      placeholder="Portrait Image URL"
                      onChange={(e) => {
                        const next = [...slides];
                        next[idx] = { ...next[idx], imageUrl: e.target.value };
                        setSlides(next);
                      }}
                      className="flex-1 border border-stone-border bg-white px-2.5 py-1.5"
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
                  onClick={() => setSlides(slides.filter((_, i) => i !== idx))}
                  className="p-2 text-stone-muted hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* All Homepage & Storefront Rich-Text Copy */}
      <section className="space-y-5 border border-stone-border bg-white p-6">
        <h2 className="font-serif text-2xl text-espresso">
          Homepage &amp; Storefront Copy (Rich Text)
        </h2>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[10px] uppercase tracking-wider text-stone-muted">
              Collections Heading
            </label>
            <RichTextEditor
              value={copy.collectionsHeadingHtml}
              onChange={(v) => setCopy({ ...copy, collectionsHeadingHtml: v })}
              compact
              allowImages={false}
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] uppercase tracking-wider text-stone-muted">
              Collections Subtitle
            </label>
            <RichTextEditor
              value={copy.collectionsSubtitleHtml}
              onChange={(v) => setCopy({ ...copy, collectionsSubtitleHtml: v })}
              compact
              allowImages={false}
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] uppercase tracking-wider text-stone-muted">
              Craftsmanship Heading
            </label>
            <RichTextEditor
              value={copy.craftsmanshipHeadingHtml}
              onChange={(v) => setCopy({ ...copy, craftsmanshipHeadingHtml: v })}
              compact
              allowImages={false}
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] uppercase tracking-wider text-stone-muted">
              Craftsmanship Blurb
            </label>
            <RichTextEditor
              value={copy.craftsmanshipBlurbHtml}
              onChange={(v) => setCopy({ ...copy, craftsmanshipBlurbHtml: v })}
              compact
              allowImages={false}
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] uppercase tracking-wider text-stone-muted">
              Signature Heading
            </label>
            <RichTextEditor
              value={copy.signatureHeadingHtml}
              onChange={(v) => setCopy({ ...copy, signatureHeadingHtml: v })}
              compact
              allowImages={false}
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] uppercase tracking-wider text-stone-muted">
              Signature Blurb
            </label>
            <RichTextEditor
              value={copy.signatureBlurbHtml}
              onChange={(v) => setCopy({ ...copy, signatureBlurbHtml: v })}
              compact
              allowImages={false}
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] uppercase tracking-wider text-stone-muted">
              Curated Editions Heading
            </label>
            <RichTextEditor
              value={copy.curatedHeadingHtml}
              onChange={(v) => setCopy({ ...copy, curatedHeadingHtml: v })}
              compact
              allowImages={false}
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] uppercase tracking-wider text-stone-muted">
              Curated Editions Subtitle
            </label>
            <RichTextEditor
              value={copy.curatedSubtitleHtml}
              onChange={(v) => setCopy({ ...copy, curatedSubtitleHtml: v })}
              compact
              allowImages={false}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-stone-border pt-4 sm:grid-cols-3">
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Order Button Text
            </label>
            <input
              value={copy.orderNowLabel}
              onChange={(e) => setCopy({ ...copy, orderNowLabel: e.target.value })}
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Add to Cart Label
            </label>
            <input
              value={copy.addToCartLabel}
              onChange={(e) => setCopy({ ...copy, addToCartLabel: e.target.value })}
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              WhatsApp Button Label
            </label>
            <input
              value={copy.whatsappCtaLabel}
              onChange={(e) => setCopy({ ...copy, whatsappCtaLabel: e.target.value })}
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Signature Section Link Text
            </label>
            <input
              value={copy.signatureCtaLabel}
              onChange={(e) => setCopy({ ...copy, signatureCtaLabel: e.target.value })}
              placeholder="Explore Signature Pieces"
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Craftsmanship Link Text
            </label>
            <input
              value={copy.craftsmanshipCtaLabel}
              onChange={(e) =>
                setCopy({ ...copy, craftsmanshipCtaLabel: e.target.value })
              }
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Curated Editions Link Text
            </label>
            <input
              value={copy.curatedCtaLabel}
              onChange={(e) => setCopy({ ...copy, curatedCtaLabel: e.target.value })}
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Newsletter Heading
            </label>
            <input
              value={copy.footerNewsletterHeading}
              onChange={(e) =>
                setCopy({ ...copy, footerNewsletterHeading: e.target.value })
              }
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Newsletter Subtext
            </label>
            <input
              value={copy.footerNewsletterSubtext}
              onChange={(e) =>
                setCopy({ ...copy, footerNewsletterSubtext: e.target.value })
              }
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Footer Tagline (below logo)
            </label>
            <input
              value={copy.footerTaglineHtml}
              onChange={(e) =>
                setCopy({ ...copy, footerTaglineHtml: e.target.value })
              }
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
        </div>

        {/* Editable Homepage Craftsmanship Bullet Highlights */}
        <div className="border-t border-stone-border pt-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-serif text-xl text-espresso">
              Homepage Craftsmanship Highlights
            </h3>
            <button
              type="button"
              onClick={() =>
                setCraftSteps([
                  ...craftSteps,
                  {
                    id: `step-${Date.now()}`,
                    stepNumber: String(craftSteps.length + 1).padStart(2, '0'),
                    title: '',
                    displayOrder: craftSteps.length + 1,
                  },
                ])
              }
              className="inline-flex items-center gap-1 border border-brand px-3 py-1.5 text-[10px] uppercase tracking-wider text-brand hover:bg-brand hover:text-ivory"
            >
              <Plus className="h-3 w-3" /> Add Bullet
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {craftSteps.map((step, idx) => (
              <div key={step.id || idx} className="flex items-center gap-2">
                <input
                  value={step.title}
                  placeholder={`Highlight #${idx + 1}`}
                  onChange={(e) => {
                    const next = [...craftSteps];
                    next[idx] = { ...next[idx], title: e.target.value };
                    setCraftSteps(next);
                  }}
                  className="flex-1 border border-stone-border px-3 py-2"
                />
                <button
                  type="button"
                  onClick={() =>
                    setCraftSteps(craftSteps.filter((_, i) => i !== idx))
                  }
                  className="p-2 text-stone-muted hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Who Runs This Business / About the Owner */}
      <section className="space-y-5 border border-stone-border bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl text-espresso">
              About Us / Who Runs This Business
            </h2>
            <p className="text-[11px] text-stone-muted">
              Manage the founder profile, rich-text bio (with brand colors), portrait photo, and personal social links.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Eyebrow
            </label>
            <input
              value={owner.eyebrow || ''}
              onChange={(e) => setOwner({ ...owner, eyebrow: e.target.value })}
              placeholder="Behind the Loom"
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Owner / Founder Name
            </label>
            <input
              value={owner.name}
              onChange={(e) => setOwner({ ...owner, name: e.target.value })}
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Role / Title
            </label>
            <input
              value={owner.role}
              onChange={(e) => setOwner({ ...owner, role: e.target.value })}
              placeholder="Founder & Creative Director"
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <img
            src={owner.photoUrl || ''}
            alt={owner.name}
            className="h-24 w-20 flex-shrink-0 border border-stone-border bg-stone-linen object-cover"
          />
          <div className="flex-1 space-y-2">
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Founder Portrait Photo
            </label>
            <div className="flex gap-2">
              <input
                value={owner.photoUrl}
                onChange={(e) => setOwner({ ...owner, photoUrl: e.target.value })}
                placeholder="https://..."
                className="flex-1 border border-stone-border px-3 py-2"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 border border-brand px-3 py-2 text-brand hover:bg-brand hover:text-ivory">
                <Upload className="h-3.5 w-3.5" />
                {uploadingOwnerPhoto ? 'Uploading...' : 'Upload'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadOwnerPhoto(file);
                  }}
                />
              </label>
            </div>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-[10px] uppercase tracking-wider text-stone-muted">
            Section Heading (Rich Text)
          </label>
          <RichTextEditor
            value={owner.headingHtml}
            onChange={(html) => setOwner((prev) => ({ ...prev, headingHtml: html }))}
            compact
            allowImages={false}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[10px] uppercase tracking-wider text-stone-muted">
            About the Owner Bio (Rich Text — supports brand colors &amp; inline photos)
          </label>
          <RichTextEditor
            value={owner.bioHtml}
            onChange={(html) => setOwner((prev) => ({ ...prev, bioHtml: html }))}
          />
        </div>

        {/* Owner Personal Social Media Links */}
        <div className="border-t border-stone-border pt-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-serif text-xl text-espresso">
              Owner’s Personal Social Links
            </h3>
            <button
              type="button"
              onClick={() =>
                setOwner({
                  ...owner,
                  socials: [
                    ...(owner.socials ?? []),
                    { platform: 'Instagram', url: '', label: 'Instagram' },
                  ],
                })
              }
              className="inline-flex items-center gap-1 border border-brand px-3 py-1.5 text-[10px] uppercase tracking-wider text-brand hover:bg-brand hover:text-ivory"
            >
              <Plus className="h-3 w-3" /> Add Link
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {(owner.socials ?? []).map((link, idx) => (
              <div key={idx} className="flex flex-col gap-2 sm:flex-row">
                <select
                  value={link.platform}
                  onChange={(e) => {
                    const next = [...(owner.socials ?? [])];
                    next[idx] = { ...next[idx], platform: e.target.value };
                    setOwner({ ...owner, socials: next });
                  }}
                  className="border border-stone-border bg-white px-2.5 py-2 sm:w-36"
                >
                  {SOCIAL_PLATFORM_OPTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
                <input
                  value={link.url}
                  placeholder="https://instagram.com/..."
                  onChange={(e) => {
                    const next = [...(owner.socials ?? [])];
                    next[idx] = { ...next[idx], url: e.target.value };
                    setOwner({ ...owner, socials: next });
                  }}
                  className="flex-1 border border-stone-border px-3 py-2"
                />
                <input
                  value={link.label || ''}
                  placeholder="Label (optional)"
                  onChange={(e) => {
                    const next = [...(owner.socials ?? [])];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setOwner({ ...owner, socials: next });
                  }}
                  className="border border-stone-border px-3 py-2 sm:w-36"
                />
                <button
                  type="button"
                  onClick={() =>
                    setOwner({
                      ...owner,
                      socials: (owner.socials ?? []).filter((_, i) => i !== idx),
                    })
                  }
                  className="p-2 text-stone-muted hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Business Social Media Links */}
      <section className="space-y-4 border border-stone-border bg-white p-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-serif text-2xl text-espresso">
              Business Social Media Links
            </h2>
            <p className="text-[11px] text-stone-muted">
              Displayed in the Footer and Contact page.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setBusinessSocials([
                ...businessSocials,
                { platform: 'Instagram', url: '', label: '' },
              ])
            }
            className="inline-flex items-center gap-1 border border-brand px-3 py-1.5 text-[10px] uppercase tracking-wider text-brand hover:bg-brand hover:text-ivory"
          >
            <Plus className="h-3 w-3" /> Add Social
          </button>
        </div>

        <div className="space-y-2">
          {businessSocials.map((link, idx) => (
            <div key={idx} className="flex flex-col gap-2 sm:flex-row">
              <select
                value={link.platform}
                onChange={(e) => {
                  const next = [...businessSocials];
                  next[idx] = { ...next[idx], platform: e.target.value };
                  setBusinessSocials(next);
                }}
                className="border border-stone-border bg-white px-2.5 py-2 sm:w-36"
              >
                {SOCIAL_PLATFORM_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input
                value={link.url}
                placeholder="https://instagram.com/pachhyauri"
                onChange={(e) => {
                  const next = [...businessSocials];
                  next[idx] = { ...next[idx], url: e.target.value };
                  setBusinessSocials(next);
                }}
                className="flex-1 border border-stone-border px-3 py-2"
              />
              <input
                value={link.label || ''}
                placeholder="Label (e.g. @pachhyauri)"
                onChange={(e) => {
                  const next = [...businessSocials];
                  next[idx] = { ...next[idx], label: e.target.value };
                  setBusinessSocials(next);
                }}
                className="border border-stone-border px-3 py-2 sm:w-40"
              />
              <button
                type="button"
                onClick={() =>
                  setBusinessSocials(businessSocials.filter((_, i) => i !== idx))
                }
                className="p-2 text-stone-muted hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Brand, WhatsApp & SEO */}
      <section className="space-y-4 border border-stone-border bg-white p-6">
        <h2 className="font-serif text-2xl text-espresso">Brand, WhatsApp &amp; SEO</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              WhatsApp Number (with country code)
            </label>
            <input
              value={site.whatsappNumber || ''}
              onChange={(e) => setSite({ ...site, whatsappNumber: e.target.value })}
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Contact Phone
            </label>
            <input
              value={site.contactPhone || ''}
              onChange={(e) => setSite({ ...site, contactPhone: e.target.value })}
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Contact Email
            </label>
            <input
              value={site.contactEmail || ''}
              onChange={(e) => setSite({ ...site, contactEmail: e.target.value })}
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Address
            </label>
            <input
              value={site.address || ''}
              onChange={(e) => setSite({ ...site, address: e.target.value })}
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              English Logo URL
            </label>
            <input
              value={site.logoEnglishUrl || ''}
              onChange={(e) => setSite({ ...site, logoEnglishUrl: e.target.value })}
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Nepali Logo URL
            </label>
            <input
              value={site.logoNepaliUrl || ''}
              onChange={(e) => setSite({ ...site, logoNepaliUrl: e.target.value })}
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-wider text-stone-muted">
            Default SEO Meta Title
          </label>
          <input
            value={site.defaultMetaTitle || ''}
            onChange={(e) => setSite({ ...site, defaultMetaTitle: e.target.value })}
            className="mt-1 w-full border border-stone-border px-3 py-2"
          />
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-wider text-stone-muted">
            Default SEO Meta Description
          </label>
          <textarea
            rows={2}
            value={site.defaultMetaDescription || ''}
            onChange={(e) =>
              setSite({ ...site, defaultMetaDescription: e.target.value })
            }
            className="mt-1 w-full border border-stone-border px-3 py-2"
          />
        </div>
      </section>
    </form>
  );
}
