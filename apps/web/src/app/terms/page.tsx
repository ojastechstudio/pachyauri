import type { Metadata } from 'next';
import { EditorialPage } from '@/components/EditorialPage';

export const revalidate = 60;
export const metadata: Metadata = { title: 'Terms & Conditions' };

export default function Page() {
  return <EditorialPage slug="terms" fallbackTitle="Terms & Conditions" />;
}
