import type { Metadata } from 'next';
import { EditorialPage } from '@/components/EditorialPage';

export const revalidate = 60;
export const metadata: Metadata = { title: 'Shipping & Returns' };

export default function Page() {
  return <EditorialPage slug="shipping-returns" fallbackTitle="Shipping & Returns" />;
}
