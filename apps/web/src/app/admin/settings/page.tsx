'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  DEFAULT_BUSINESS_SOCIALS,
  DEFAULT_OWNER_PROFILE,
  DEFAULT_SITE_COPY,
  type CraftsmanshipStepDto,
  type HeroSectionDto,
  type HeroSlideDto,
  type HomePayloadDto,
  type OwnerProfileDto,
  type SiteConfigDto,
  type SiteCopyDto,
  type SocialLinkDto,
} from '@pachyauri/types';
import { BrandIdentityTab } from '@/components/admin/settings/BrandIdentityTab';
import { FounderProfileTab } from '@/components/admin/settings/FounderProfileTab';
import { HeroSliderTab } from '@/components/admin/settings/HeroSliderTab';
import { SiteCopyTab } from '@/components/admin/settings/SiteCopyTab';
import { AdminPageHeader } from '@/components/admin/ui/AdminPageHeader';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import { adminFetch } from '@/lib/admin-api';
import { getPublicApiBase } from '@/lib/api';

type SettingsTab = 'brand' | 'hero' | 'copy' | 'founder';

const TABS: Array<{ key: SettingsTab; label: string }> = [
  { key: 'brand', label: 'Brand & Socials' },
  { key: 'hero', label: 'Hero Slider' },
  { key: 'copy', label: 'Site Copy & Steps' },
  { key: 'founder', label: 'Founder & About' },
];

export default function AdminSettingsPage() {
  const router = useRouter();
  const toast = useAdminToast();

  const [activeTab, setActiveTab] = useState<SettingsTab>('brand');
  const [loading, setLoading] = useState(true);
  const [site, setSite] = useState<Partial<SiteConfigDto>>({});
  const [copy, setCopy] = useState<SiteCopyDto>(DEFAULT_SITE_COPY);
  const [businessSocials, setBusinessSocials] = useState<SocialLinkDto[]>(
    DEFAULT_BUSINESS_SOCIALS,
  );
  const [owner, setOwner] = useState<OwnerProfileDto>(DEFAULT_OWNER_PROFILE);
  const [craftSteps, setCraftSteps] = useState<CraftsmanshipStepDto[]>([]);
  const [hero, setHero] = useState<Partial<HeroSectionDto>>({});
  const [slides, setSlides] = useState<HeroSlideDto[]>([]);
  const [saving, setSaving] = useState(false);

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
      .catch(() => toast.error('Failed to load site settings.'))
      .finally(() => setLoading(false));
  }, [toast]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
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
      toast.success('All settings saved & storefront cache refreshed.');
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save settings.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-5xl space-y-6 text-xs">
      <AdminPageHeader
        eyebrow="Full Site CMS"
        title="Site Copy, Brand & Hero Slider"
        subtitle="Manage every storefront heading, CTA, hero slide, founder profile, and social link."
        actions={
          <button
            type="submit"
            disabled={saving || loading}
            className="bg-brand px-6 py-2.5 text-xs uppercase tracking-[0.14em] text-ivory hover:bg-brand-dark disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save All Changes'}
          </button>
        }
      />

      {/* Responsive Tab Bar */}
      <div className="flex flex-wrap gap-1.5 border-b border-stone-border pb-3">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`border px-4 py-2 text-[11px] uppercase tracking-[0.12em] transition ${
              activeTab === tab.key
                ? 'border-brand bg-brand text-ivory'
                : 'border-stone-border bg-white text-espresso hover:border-brand hover:text-brand'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3 border border-stone-border bg-white p-6">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-12 animate-pulse rounded bg-stone-linen/70"
            />
          ))}
        </div>
      ) : (
        <>
          {activeTab === 'brand' ? (
            <BrandIdentityTab
              site={site}
              onSiteChange={setSite}
              businessSocials={businessSocials}
              onSocialsChange={setBusinessSocials}
            />
          ) : null}
          {activeTab === 'hero' ? (
            <HeroSliderTab
              hero={hero}
              onHeroChange={setHero}
              slides={slides}
              onSlidesChange={setSlides}
            />
          ) : null}
          {activeTab === 'copy' ? (
            <SiteCopyTab
              copy={copy}
              onCopyChange={setCopy}
              craftSteps={craftSteps}
              onCraftStepsChange={setCraftSteps}
            />
          ) : null}
          {activeTab === 'founder' ? (
            <FounderProfileTab owner={owner} onChange={setOwner} />
          ) : null}
        </>
      )}
    </form>
  );
}
