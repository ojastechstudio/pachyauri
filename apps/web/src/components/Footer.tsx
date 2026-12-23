'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  buildWhatsAppUrl,
  DEFAULT_SITE_COPY,
  type SiteConfigDto,
} from '@pachyauri/types';
import { ArrowRight } from 'lucide-react';
import { getPublicApiBase, resolveBrandLogo } from '@/lib/api';
import { RichTextRenderer } from './RichTextRenderer';
import { SocialLinksRow } from './SocialLinksRow';

export function Footer({ siteConfig }: { siteConfig: SiteConfigDto }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(
    null,
  );

  const copy = { ...DEFAULT_SITE_COPY, ...(siteConfig.copyJson ?? {}) };

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(`${getPublicApiBase()}/newsletter/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message || 'Unable to subscribe.');
      setFeedback({ text: data.message || 'Subscribed!', ok: true });
      setEmail('');
    } catch (err) {
      setFeedback({
        text: err instanceof Error ? err.message : 'Subscription failed.',
        ok: false,
      });
    } finally {
      setLoading(false);
    }
  };

  const whatsappDirectUrl = buildWhatsAppUrl(
    siteConfig.whatsappNumber,
    'Namaste Pachhyauri, I would like to enquire about your handwoven collection.',
  );

  return (
    <footer className="bg-espresso text-ivory">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-12">
          {/* Primary Transparent Wide Logo Column */}
          <div className="md:col-span-4">
            <Link
              href="/"
              aria-label={siteConfig.brandNameEn}
              className="inline-flex items-center transition opacity-95 hover:opacity-100"
            >
              <img
                src={resolveBrandLogo(siteConfig.logoEnglishUrl, 'dark')}
                alt={siteConfig.brandNameEn}
                className="h-11 w-auto object-contain sm:h-12 lg:h-14"
              />
            </Link>
            <div className="mt-5 text-xs leading-relaxed text-ivory/70">
              <RichTextRenderer html={copy.footerTaglineHtml} inline />
            </div>
            <SocialLinksRow
              links={siteConfig.socialLinksJson}
              variant="dark"
              className="mt-5"
            />
          </div>

          {/* Explore + Client Care side-by-side on mobile */}
          <div className="grid grid-cols-2 gap-6 md:contents">
          {/* Explore */}
          <div className="md:col-span-2">
            <h3 className="font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-ivory/50">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-ivory/80">
              <li>
                <Link href="/collections" className="transition hover:text-gold-soft">
                  Collections
                </Link>
              </li>
              <li>
                <Link href="/products" className="transition hover:text-gold-soft">
                  All Pieces
                </Link>
              </li>
              <li>
                <Link href="/craftsmanship" className="transition hover:text-gold-soft">
                  Craftsmanship
                </Link>
              </li>
              <li>
                <Link href="/our-story" className="transition hover:text-gold-soft">
                  Our Story
                </Link>
              </li>
            </ul>
          </div>

          {/* Client Care */}
          <div className="md:col-span-2">
            <h3 className="font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-ivory/50">
              Client Care
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-ivory/80">
              <li>
                <Link href="/care-guide" className="transition hover:text-gold-soft">
                  Care Guide
                </Link>
              </li>
              <li>
                <Link href="/shipping-returns" className="transition hover:text-gold-soft">
                  Shipping &amp; Returns
                </Link>
              </li>
              <li>
                <Link href="/contact" className="transition hover:text-gold-soft">
                  Contact
                </Link>
              </li>
              <li>
                <a
                  href={whatsappDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gold-soft transition hover:text-ivory"
                >
                  {copy.whatsappCtaLabel || 'Chat on WhatsApp'}
                </a>
              </li>
            </ul>
          </div>
          </div>

          {/* Newsletter */}
          <div className="md:col-span-4">
            <h3 className="font-sans text-[10px] font-medium uppercase tracking-[0.2em] text-ivory/50">
              {copy.footerNewsletterHeading}
            </h3>
            <p className="mt-3 text-xs leading-relaxed text-ivory/70">
              {copy.footerNewsletterSubtext}
            </p>
            <form onSubmit={handleSubscribe} className="mt-4 flex">
              <input
                type="email"
                required
                placeholder="Your email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-1 border border-ivory/20 bg-transparent px-3.5 py-2.5 text-xs text-ivory placeholder:text-ivory/40 focus:border-gold focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center gap-1.5 bg-brand px-4 py-2.5 text-xs font-medium text-ivory transition hover:bg-brand-light disabled:opacity-60"
              >
                {loading ? '...' : 'Subscribe'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
            {feedback ? (
              <p
                className={`mt-2 text-xs ${
                  feedback.ok ? 'text-gold-soft' : 'text-red-300'
                }`}
              >
                {feedback.text}
              </p>
            ) : null}
          </div>
        </div>

        {/* Bottom bar with Ojas Tech Studio credit */}
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-ivory/10 pt-5 text-[10px] uppercase tracking-[0.18em] text-ivory/50 sm:mt-14 sm:flex-row sm:gap-4 sm:pt-6">
          <p>&copy; {new Date().getFullYear()} {siteConfig.brandNameEn}</p>
          <p className="text-ivory/60">
            Crafted by{' '}
            <a
              href="https://ojastechstudio.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gold-soft underline decoration-gold/40 underline-offset-4 transition hover:text-ivory"
            >
              Ojas Tech Studio
            </a>
          </p>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="hover:text-ivory">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-ivory">
              Terms
            </Link>
            <Link href="/admin" className="hover:text-gold-soft">
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
