import type { Metadata } from 'next';
import { EditorialPage } from '@/components/EditorialPage';

export const revalidate = 60;
export const metadata: Metadata = {
  title: 'Pashmina Care Guide',
  description:
    'How to wash, dry, fold, and store pure handwoven Nepali pashmina shawls and cashmere wraps so they last for decades.',
  alternates: { canonical: '/care-guide' },
};

export default function Page() {
  return <EditorialPage slug="care-guide" fallbackTitle="Care Guide" />;
}
