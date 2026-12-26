import type { Metadata } from 'next';
import {
  Cormorant_Garamond,
  Inter,
  Noto_Serif_Devanagari,
} from 'next/font/google';
import { JsonLd } from '@/components/JsonLd';
import { StorefrontShell } from '@/components/StorefrontShell';
import { fetchSiteConfig, getSiteUrl } from '@/lib/api';
import './globals.css';

export const revalidate = 60;

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const devanagari = Noto_Serif_Devanagari({
  subsets: ['devanagari'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-nepali',
  display: 'swap',
});

function resolveAbsoluteUrl(siteUrl: string, maybeRelative: string): string {
  if (/^https?:\/\//i.test(maybeRelative)) return maybeRelative;
  return `${siteUrl}${maybeRelative.startsWith('/') ? '' : '/'}${maybeRelative}`;
}

export async function generateMetadata(): Promise<Metadata> {
  const siteConfig = await fetchSiteConfig();
  const siteUrl = getSiteUrl();
  const ogImage = siteConfig.ogImageUrl
    ? resolveAbsoluteUrl(siteUrl, siteConfig.ogImageUrl)
    : undefined;

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: siteConfig.defaultMetaTitle,
      template: `%s | ${siteConfig.brandNameEn}`,
    },
    description: siteConfig.defaultMetaDescription,
    applicationName: 'Pachhyauri',
    authors: [{ name: 'Pachhyauri' }],
    creator: 'Pachhyauri',
    publisher: 'Pachhyauri',
    keywords: [
      'Pachhyauri',
      'Pachyauri',
      'Pachhyauri Nepal',
      'Pachyauri in Nepal',
      'Pachhyauri in Nepal',
      'Pashmina',
      'Pashmina in Nepal',
      'Nepali Pashmina',
      'Pashmina Shawl',
      'Pashmina Shawl Nepal',
      'Nepali Shawl',
      'Shawl in Nepal',
      'Handwoven Shawl Nepal',
      'Pure Himalayan Pashmina',
      'Cashmere Shawl Kathmandu',
      'Bridal Wraps Nepal',
      'Pashmina Stoles Nepal',
      'Pashmina Gift Box Nepal',
      'Pashmina Price in Nepal',
      'पछ्यौरी',
      'नेपाली पश्मिना',
      'पश्मिना शल नेपाल',
    ],
    alternates: {
      canonical: '/',
    },
    verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
      ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
      : undefined,
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
    openGraph: {
      type: 'website',
      locale: 'en_NP',
      siteName: siteConfig.brandNameEn,
      title: siteConfig.defaultMetaTitle,
      description: siteConfig.defaultMetaDescription,
      url: siteUrl,
      images: ogImage ? [{ url: ogImage, alt: siteConfig.brandNameEn }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: siteConfig.defaultMetaTitle,
      description: siteConfig.defaultMetaDescription,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const siteConfig = await fetchSiteConfig();
  const siteUrl = getSiteUrl();
  const logoCandidate =
    !siteConfig.logoEnglishUrl ||
    siteConfig.logoEnglishUrl.includes('logo_english.jpeg')
      ? '/images/logo-square-en.png'
      : siteConfig.logoEnglishUrl;
  const logoUrl = resolveAbsoluteUrl(siteUrl, logoCandidate);
  const sameAs = (siteConfig.socialLinksJson ?? [])
    .map((s) => s.url)
    .filter((u): u is string => Boolean(u && u.trim()));

  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: siteConfig.brandNameEn,
    alternateName: ['Pachyauri', siteConfig.brandNameNp, 'Pachhyauri Nepal'],
    url: siteUrl,
    logo: logoUrl,
    email: siteConfig.contactEmail,
    telephone: siteConfig.contactPhone,
    sameAs: sameAs.length > 0 ? sameAs : undefined,
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Kathmandu',
      addressRegion: 'Bagmati',
      addressCountry: 'NP',
    },
  };

  const storeJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ClothingStore',
    name: 'Pachhyauri',
    alternateName: ['Pachyauri', 'पछ्यौरी'],
    description:
      'Authentic handwoven Nepali pashmina shawls, bridal wraps, stoles, and heirloom gift sets crafted in Kathmandu, Nepal.',
    url: siteUrl,
    image: logoUrl,
    telephone: siteConfig.contactPhone,
    email: siteConfig.contactEmail,
    priceRange: 'NPR',
    currenciesAccepted: 'NPR',
    areaServed: {
      '@type': 'Country',
      name: 'Nepal',
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Kathmandu',
      addressRegion: 'Bagmati',
      addressCountry: 'NP',
    },
    sameAs: sameAs.length > 0 ? sameAs : undefined,
  };

  const websiteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteConfig.brandNameEn,
    alternateName: ['Pachyauri', 'पछ्यौरी'],
    url: siteUrl,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteUrl}/collections?search={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${inter.variable} ${devanagari.variable}`}
    >
      <body>
        <JsonLd data={orgJsonLd} />
        <JsonLd data={storeJsonLd} />
        <JsonLd data={websiteJsonLd} />
        <StorefrontShell siteConfig={siteConfig}>{children}</StorefrontShell>
      </body>
    </html>
  );
}
