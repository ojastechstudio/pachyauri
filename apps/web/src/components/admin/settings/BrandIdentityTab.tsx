'use client';

import {
  BRAND_COLOR_SWATCHES,
  type SiteConfigDto,
  type SocialLinkDto,
} from '@pachyauri/types';
import { SocialLinksEditor } from './SocialLinksEditor';

export function BrandIdentityTab({
  site,
  onSiteChange,
  businessSocials,
  onSocialsChange,
}: {
  site: Partial<SiteConfigDto>;
  onSiteChange: (next: Partial<SiteConfigDto>) => void;
  businessSocials: SocialLinkDto[];
  onSocialsChange: (next: SocialLinkDto[]) => void;
}) {
  return (
    <div className="space-y-6">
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

      <section className="space-y-4 border border-stone-border bg-white p-5">
        <h2 className="font-serif text-2xl text-espresso">
          Brand, WhatsApp &amp; SEO Defaults
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Brand Name (English)
            </label>
            <input
              value={site.brandNameEn || ''}
              onChange={(e) =>
                onSiteChange({ ...site, brandNameEn: e.target.value })
              }
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Brand Name (Nepali)
            </label>
            <input
              value={site.brandNameNp || ''}
              onChange={(e) =>
                onSiteChange({ ...site, brandNameNp: e.target.value })
              }
              className="mt-1 w-full border border-stone-border px-3 py-2 font-nepali"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Tagline (English)
            </label>
            <input
              value={site.taglineEn || ''}
              onChange={(e) =>
                onSiteChange({ ...site, taglineEn: e.target.value })
              }
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Tagline (Nepali)
            </label>
            <input
              value={site.taglineNp || ''}
              onChange={(e) =>
                onSiteChange({ ...site, taglineNp: e.target.value })
              }
              className="mt-1 w-full border border-stone-border px-3 py-2 font-nepali"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              WhatsApp Number (with country code)
            </label>
            <input
              value={site.whatsappNumber || ''}
              onChange={(e) =>
                onSiteChange({ ...site, whatsappNumber: e.target.value })
              }
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Contact Phone
            </label>
            <input
              value={site.contactPhone || ''}
              onChange={(e) =>
                onSiteChange({ ...site, contactPhone: e.target.value })
              }
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Contact Email
            </label>
            <input
              value={site.contactEmail || ''}
              onChange={(e) =>
                onSiteChange({ ...site, contactEmail: e.target.value })
              }
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Address
            </label>
            <input
              value={site.address || ''}
              onChange={(e) =>
                onSiteChange({ ...site, address: e.target.value })
              }
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              English Logo URL
            </label>
            <input
              value={site.logoEnglishUrl || ''}
              onChange={(e) =>
                onSiteChange({ ...site, logoEnglishUrl: e.target.value })
              }
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Nepali Logo URL
            </label>
            <input
              value={site.logoNepaliUrl || ''}
              onChange={(e) =>
                onSiteChange({ ...site, logoNepaliUrl: e.target.value })
              }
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
            onChange={(e) =>
              onSiteChange({ ...site, defaultMetaTitle: e.target.value })
            }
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
              onSiteChange({ ...site, defaultMetaDescription: e.target.value })
            }
            className="mt-1 w-full border border-stone-border px-3 py-2"
          />
        </div>
      </section>

      <SocialLinksEditor
        title="Business Social Media Links"
        subtitle="Displayed in the Footer and Contact page."
        links={businessSocials}
        onChange={onSocialsChange}
        addLabel="Add Social"
      />
    </div>
  );
}
