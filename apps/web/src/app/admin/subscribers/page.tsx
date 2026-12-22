'use client';

import { useEffect, useMemo, useState } from 'react';
import type { NewsletterSubscriberDto } from '@pachyauri/types';
import { Download, Search, X } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/ui/AdminPageHeader';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import { adminFetch } from '@/lib/admin-api';

export default function AdminSubscribersPage() {
  const toast = useAdminToast();
  const [subscribers, setSubscribers] = useState<NewsletterSubscriberDto[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminFetch<NewsletterSubscriberDto[]>('/admin/subscribers')
      .then(setSubscribers)
      .catch(() => toast.error('Failed to load subscribers.'))
      .finally(() => setLoading(false));
  }, [toast]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return subscribers;
    return subscribers.filter(
      (s) =>
        s.email.toLowerCase().includes(term) ||
        s.status.toLowerCase().includes(term),
    );
  }, [subscribers, search]);

  const exportCsv = () => {
    const rows = [
      ['Email', 'Status', 'Subscribed At'].join(','),
      ...filtered.map((s) =>
        [
          JSON.stringify(s.email),
          JSON.stringify(s.status),
          JSON.stringify(new Date(s.subscribedAt).toISOString()),
        ].join(','),
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pachhyauri-subscribers.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} subscribers to CSV.`);
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Newsletter"
        title="Letters from Pachhyauri Subscribers"
        subtitle="Search newsletter sign-ups and export them anytime."
        actions={
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 border border-espresso bg-white px-4 py-2 text-xs uppercase tracking-wider text-espresso hover:bg-espresso hover:text-ivory disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border border-stone-border bg-white p-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by email or status..."
            className="w-full border border-stone-border bg-ivory/60 py-2 pl-9 pr-8 text-xs focus:border-brand focus:outline-none"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-muted hover:text-brand"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
        <p className="text-[11px] text-stone-muted">
          Showing <strong className="text-espresso">{filtered.length}</strong> of{' '}
          <strong className="text-espresso">{subscribers.length}</strong>
        </p>
      </div>

      {loading ? (
        <div className="h-40 animate-pulse border border-stone-border bg-white" />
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
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-medium text-espresso">
                    {s.email}
                  </td>
                  <td className="px-4 py-3 text-emerald-700">{s.status}</td>
                  <td className="px-4 py-3 text-stone-muted">
                    {new Date(s.subscribedAt).toLocaleString()}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-8 text-center text-stone-muted"
                  >
                    No matching subscribers found.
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
