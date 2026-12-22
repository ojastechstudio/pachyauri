import type { Metadata } from 'next';
import { EditorialPage } from '@/components/EditorialPage';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Terms & Conditions' };

export default function Page() {
  return <EditorialPage slug="terms" fallbackTitle="Terms & Conditions" />;
}
