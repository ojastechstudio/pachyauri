import type { Metadata } from 'next';
import { EditorialPage } from '@/components/EditorialPage';

export const revalidate = 60;
export const metadata: Metadata = { title: 'Privacy Policy' };

export default function Page() {
  return <EditorialPage slug="privacy" fallbackTitle="Privacy Policy" />;
}
