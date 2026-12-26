import type { Metadata } from 'next';
import { JourneyPage } from '@/components/JourneyPage';
import { fetchPageBySlug } from '@/lib/api';

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const p = await fetchPageBySlug('our-story');
  const title = (p?.metaTitle || 'Our Story').replace(/\s*\|\s*Pachhyauri\s*$/i, '');
  return {
    title,
    description:
      p?.metaDescription ||
      'The story of Pachhyauri (पछ्यौरी) — authentic Nepali pashmina, Chyangra cashmere heritage, and handloom warmth from Kathmandu.',
    alternates: { canonical: '/our-story' },
  };
}

export default function Page() {
  return <JourneyPage slug="our-story" fallbackTitle="Our Story" />;
}
