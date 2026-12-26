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
      // Brand & spelling variants
      'Pachhyauri',
      'Pachyauri',
      'Pachhyauri Nepal',
      'Pachyauri Nepal',
      'Pachhyauri Kathmandu',
      'Pachhyauri Pashmina',
      'Pachhyauri Shawl',
      'पछ्यौरी',
      'पछ्यौरी नेपाल',
      'पछ्यौरी पश्मिना',
      // Core pashmina & cashmere queries
      'Pashmina',
      'Pashmina in Nepal',
      'Pure Pashmina Nepal',
      '100% Pure Pashmina Shawl Nepal',
      'Chyangra Pashmina Nepal',
      'Chyangra Pashmina Shawl Kathmandu',
      'Nepali Pashmina',
      'Authentic Nepali Pashmina',
      'Handwoven Himalayan Pashmina',
      'Cashmere Shawl Nepal',
      'Pure Cashmere Shawl Kathmandu',
      'Cashmere Wrap Nepal',
      'Ring Pashmina Shawl Nepal',
      // Product types
      'Pashmina Shawl',
      'Pashmina Shawl Nepal',
      'Pashmina Shawl Price in Nepal',
      'Nepali Shawl',
      'Shawl in Nepal',
      'Handwoven Shawl Nepal',
      'Handloom Shawl Kathmandu',
      'Bridal Pashmina Shawl Nepal',
      'Bridal Wraps Nepal',
      'Wedding Pashmina Shawl Nepal',
      'Dulahi Odhne Nepal',
      'Pashmina Stole Nepal',
      'Daily Pashmina Stole',
      'Embroidered Pashmina Shawl Nepal',
      'Border Embroidery Shawl Nepal',
      'Hand Embroidered Shawl Kathmandu',
      'Mens Pashmina Shawl Nepal',
      'Mens Cashmere Wrap Kathmandu',
      'Pashmina Gift Box Nepal',
      'Pashmina Gift Set Kathmandu',
      'Heirloom Pashmina Wrap',
      '80/20 Pashmina Shawl Nepal',
      'Winter Shawl Nepal',
      'Soft Warm Shawl Nepal',
      // Commercial & local intent
      'Buy Pashmina Online Nepal',
      'Best Pashmina Brand in Nepal',
      'Pashmina Shop Kathmandu',
      'Nepali Handloom Online Store',
      'Handmade Gift Nepal',
      'Souvenir Pashmina Nepal',
      'Pashmina Worldwide Delivery Nepal',
      'Cashmere Scarf Nepal',
      'Luxury Shawl Nepal',
      // Devanagari search terms
      'नेपाली पश्मिना',
      'पश्मिना शल नेपाल',
      'शुद्ध पश्मिना शल',
      'दुलही शल नेपाल',
      'च्याङ्ग्रा पश्मिना',
      'ह्यान्ड्लुम शल काठमाडौं',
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
    '@id': `${siteUrl}/#organization`,
    name: siteConfig.brandNameEn,
    alternateName: ['Pachyauri', siteConfig.brandNameNp, 'Pachhyauri Nepal'],
    url: siteUrl,
    logo: {
      '@type': 'ImageObject',
      url: logoUrl,
    },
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
    '@id': `${siteUrl}/#store`,
    name: 'Pachhyauri',
    alternateName: ['Pachyauri', 'पछ्यौरी', 'Pachhyauri Nepal'],
    description:
      'Authentic handwoven Nepali pashmina shawls, bridal wraps, stoles, and heirloom gift sets crafted in Kathmandu, Nepal.',
    url: siteUrl,
    image: logoUrl,
    logo: logoUrl,
    telephone: siteConfig.contactPhone,
    email: siteConfig.contactEmail,
    priceRange: 'NPR',
    currenciesAccepted: 'NPR',
    parentOrganization: { '@id': `${siteUrl}/#organization` },
    hasMap: 'https://share.google/8tzae2TxgQYgw7k5t',
    areaServed: [
      {
        '@type': 'Country',
        name: 'Nepal',
      },
      {
        '@type': 'AdministrativeArea',
        name: 'Kathmandu Valley',
      },
    ],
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
    '@id': `${siteUrl}/#website`,
    name: siteConfig.brandNameEn,
    alternateName: ['Pachyauri', 'पछ्यौरी'],
    url: siteUrl,
    publisher: { '@id': `${siteUrl}/#organization` },
    inLanguage: ['en', 'ne'],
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
