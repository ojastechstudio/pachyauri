import type { Metadata } from 'next';
import { EditorialPage } from '@/components/EditorialPage';

export const revalidate = 60;
export const metadata: Metadata = {
  title: 'Shipping & Returns',
  description:
    'Kathmandu Valley same-day/next-day delivery, nationwide Nepal courier, and worldwide shipping policies for Pachhyauri pashmina orders.',
  alternates: { canonical: '/shipping-returns' },
};

export default function Page() {
  return <EditorialPage slug="shipping-returns" fallbackTitle="Shipping & Returns" />;
}
