'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatNpr, type AdminStatsDto } from '@pachyauri/types';
import { ArrowRight, ExternalLink, MessageCircle } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/ui/AdminPageHeader';
import { adminFetch } from '@/lib/admin-api';

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<AdminStatsDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminFetch<AdminStatsDto>('/admin/stats')
      .then(setStats)
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load'),
      );
  }, []);

  if (error) {
    return <p className="text-sm text-brand">Error: {error}</p>;
  }

  if (!stats) {
    return (
      <div className="space-y-6">
        <div className="h-16 animate-pulse border-b border-stone-border bg-white/50" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse border border-stone-border bg-white"
            />
          ))}
        </div>
      </div>
    );
  }

  const cards = [
    {
      label: 'Active Products',
      value: `${stats.activeProducts} / ${stats.totalProducts}`,
      href: '/admin/products',
    },
    {
      label: 'Collections',
      value: stats.totalCollections,
      href: '/admin/collections',
    },
    {
      label: 'WhatsApp Bookings',
      value: stats.whatsappBookings,
      href: '/admin/enquiries',
    },
    {
      label: 'New Enquiries',
      value: stats.newEnquiries,
      href: '/admin/enquiries',
    },
    {
      label: 'Subscribers',
      value: stats.totalSubscribers,
      href: '/admin/subscribers',
    },
  ];

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Dashboard"
        title="Pachhyauri Overview"
        subtitle="Jump straight into managing products, collections, bookings, pages, or storefront copy."
        actions={
          <>
            <Link
              href="/admin/settings"
              className="inline-flex items-center gap-2 border border-espresso bg-white px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-espresso hover:bg-espresso hover:text-ivory"
            >
              Site Settings
            </Link>
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-2 bg-brand px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-ivory hover:bg-brand-dark"
            >
              Manage Products <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((c) => (
          <Link
            key={c.label}
            href={c.href}
            className="border border-stone-border bg-white p-5 transition hover:border-brand"
          >
            <p className="text-[10px] uppercase tracking-[0.18em] text-stone-muted">
              {c.label}
            </p>
            <p className="mt-2 font-serif text-3xl text-espresso">{c.value}</p>
          </Link>
        ))}
      </div>

      <section className="border border-stone-border bg-white">
        <div className="flex items-center justify-between border-b border-stone-border px-6 py-4">
          <h2 className="font-serif text-2xl text-espresso">
            Recent WhatsApp Bookings &amp; Enquiries
          </h2>
          <Link
            href="/admin/enquiries"
            className="text-xs text-brand hover:underline"
          >
            View all
          </Link>
        </div>

        {stats.recentEnquiries.length === 0 ? (
          <p className="px-6 py-10 text-center text-xs text-stone-muted">
            No bookings or enquiries yet. When customers submit via WhatsApp or Contact, they appear here.
          </p>
        ) : (
          <div className="divide-y divide-stone-border/70">
            {stats.recentEnquiries.map((enq) => (
              <div
                key={enq.id}
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-espresso">
                      {enq.customerName}
                    </span>
                    <span className="bg-stone-linen px-2 py-0.5 text-[9px] uppercase tracking-wider text-brand">
                      {enq.type === 'WHATSAPP_BOOKING'
                        ? 'WhatsApp Booking'
                        : 'Contact'}
                    </span>
                    <span className="bg-ivory px-2 py-0.5 text-[9px] uppercase tracking-wider text-stone-muted">
                      {enq.status}
                    </span>
                  </div>
                  <p className="mt-1 text-stone-muted">
                    {enq.phone || enq.email || 'No contact info'}
                    {enq.totalNpr ? ` · ${formatNpr(enq.totalNpr)}` : ''}
                  </p>
                </div>

                {enq.whatsappUrl ? (
                  <a
                    href={enq.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 border border-brand px-3 py-1.5 text-[11px] text-brand hover:bg-brand hover:text-ivory"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Reply <ExternalLink className="h-3 w-3" />
                  </a>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
