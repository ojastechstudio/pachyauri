import type { Metadata } from 'next';
import { EditorialPage } from '@/components/EditorialPage';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Care Guide' };

export default function Page() {
  return <EditorialPage slug="care-guide" fallbackTitle="Care Guide" />;
}
