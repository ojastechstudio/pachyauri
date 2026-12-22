'use client';

import { useEffect, useState } from 'react';
import type { NewsletterSubscriberDto } from '@pachyauri/types';
import { adminFetch } from '@/lib/admin-api';

export default function AdminSubscribersPage() {
  const [subscribers, setSubscribers] = useState<NewsletterSubscriberDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminFetch<NewsletterSubscriberDto[]>('/admin/subscribers')
      .then(setSubscribers)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-border pb-5">
        <p className="text-[10px] uppercase tracking-[0.22em] text-brand">
          Newsletter
        </p>
        <h1 className="mt-1 font-serif text-4xl font-normal text-espresso">
          Letters from Pachhyauri Subscribers
        </h1>
      </div>

      {loading ? (
        <p className="text-sm text-stone-muted">Loading...</p>
      ) : (
        <div className="overflow-x-auto border border-stone-border bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-border bg-stone-linen/70 text-[10px] uppercase tracking-[0.16em] text-stone-muted">
              <tr>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Subscribed At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-border/70">
              {subscribers.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-medium text-espresso">{s.email}</td>
                  <td className="px-4 py-3 text-emerald-700">{s.status}</td>
                  <td className="px-4 py-3 text-stone-muted">
                    {new Date(s.subscribedAt).toLocaleString()}
                  </td>
                </tr>
              ))}
              {subscribers.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-stone-muted">
                    No subscribers yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
