'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatNpr, type AdminStatsDto } from '@pachyauri/types';
import { ArrowRight, ExternalLink, MessageCircle } from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';

export default function AdminOverviewPage() {
  const [stats, setStats] = useState<AdminStatsDto | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminFetch<AdminStatsDto>('/admin/stats')
      .then(setStats)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load'));
  }, []);

  if (error) {
    return <p className="text-sm text-brand">Error: {error}</p>;
  }

  if (!stats) {
    return <p className="text-sm text-stone-muted">Loading overview...</p>;
  }

  const cards = [
    { label: 'Active Products', value: `${stats.activeProducts} / ${stats.totalProducts}` },
    { label: 'Collections', value: stats.totalCollections },
    { label: 'WhatsApp Bookings', value: stats.whatsappBookings },
    { label: 'New Enquiries', value: stats.newEnquiries },
    { label: 'Subscribers', value: stats.totalSubscribers },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-border pb-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-brand">
            Dashboard
          </p>
          <h1 className="mt-1 font-serif text-4xl font-normal text-espresso">
            Pachhyauri Overview
          </h1>
        </div>
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-2 bg-brand px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-ivory hover:bg-brand-dark"
        >
          Manage Products <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className="border border-stone-border bg-white p-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-stone-muted">
              {c.label}
            </p>
            <p className="mt-2 font-serif text-3xl text-espresso">{c.value}</p>
          </div>
        ))}
      </div>

      <section className="border border-stone-border bg-white">
        <div className="flex items-center justify-between border-b border-stone-border px-6 py-4">
          <h2 className="font-serif text-2xl text-espresso">
            Recent WhatsApp Bookings &amp; Enquiries
          </h2>
          <Link href="/admin/enquiries" className="text-xs text-brand hover:underline">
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
                    <span className="font-medium text-espresso">{enq.customerName}</span>
                    <span className="bg-stone-linen px-2 py-0.5 text-[9px] uppercase tracking-wider text-brand">
                      {enq.type === 'WHATSAPP_BOOKING' ? 'WhatsApp Booking' : 'Contact'}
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
