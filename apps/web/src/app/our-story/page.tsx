import type { Metadata } from 'next';
import { JourneyPage } from '@/components/JourneyPage';
import { fetchPageBySlug } from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const p = await fetchPageBySlug('our-story');
  const title = (p?.metaTitle || 'Our Story').replace(/\s*\|\s*Pachhyauri\s*$/i, '');
  return {
    title,
    description: p?.metaDescription || undefined,
  };
}

export default function Page() {
  return <JourneyPage slug="our-story" fallbackTitle="Our Story" />;
}
