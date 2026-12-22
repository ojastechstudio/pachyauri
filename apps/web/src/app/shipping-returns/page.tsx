import type { Metadata } from 'next';
import { EditorialPage } from '@/components/EditorialPage';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Shipping & Returns' };

export default function Page() {
  return <EditorialPage slug="shipping-returns" fallbackTitle="Shipping & Returns" />;
}
