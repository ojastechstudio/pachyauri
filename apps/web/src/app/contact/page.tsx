import type { Metadata } from 'next';
import { MapPin } from 'lucide-react';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { ContactForm } from '@/components/ContactForm';
import { fetchSiteConfig } from '@/lib/api';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Contact — Order Nepali Pashmina in Kathmandu',
  description:
    'Contact Pachhyauri in Kathmandu, Nepal for pure pashmina shawls, bridal wraps, bulk wedding gifting, or international orders via WhatsApp.',
  alternates: { canonical: '/contact' },
};

export default async function ContactPage() {
  const siteConfig = await fetchSiteConfig();

  return (
    <div className="bg-ivory py-8 sm:py-12 lg:py-20">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'Contact' }]} />

        <div className="mx-auto mb-8 mt-6 max-w-2xl text-center sm:mb-14 sm:mt-8">
          <h1 className="font-serif text-4xl font-normal text-espresso sm:text-5xl lg:text-6xl">
            Contact Us
          </h1>
          <p className="mt-3 text-xs text-stone-muted sm:mt-4 sm:text-sm">
            Questions about weaves, shades, bridal orders, or international shipping? We are one message away.
          </p>
          <a
            href="https://share.google/8tzae2TxgQYgw7k5t"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-1.5 border border-stone-border bg-white px-4 py-2 text-xs font-medium text-espresso transition hover:border-brand hover:text-brand"
          >
            <MapPin className="h-3.5 w-3.5 text-brand" />
            <span>Find Pachhyauri on Google Maps</span>
          </a>
        </div>

        <ContactForm siteConfig={siteConfig} />
      </div>
    </div>
  );
}
