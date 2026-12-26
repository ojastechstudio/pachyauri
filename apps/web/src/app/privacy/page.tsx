import type { Metadata } from 'next';
import { EditorialPage } from '@/components/EditorialPage';

export const revalidate = 60;
export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Privacy policy for Pachhyauri (www.pachhyauri.com) customers and enquiries.',
  alternates: { canonical: '/privacy' },
};

export default function Page() {
  return <EditorialPage slug="privacy" fallbackTitle="Privacy Policy" />;
}
