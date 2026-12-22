'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import {
  buildWhatsAppUrl,
  formatNpr,
  type EnquiryDto,
  type EnquiryStatus,
  type EnquiryType,
} from '@pachyauri/types';
import {
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Package,
  Search,
  Trash2,
} from 'lucide-react';
import { adminFetch } from '@/lib/admin-api';

const STATUSES: EnquiryStatus[] = [
  'NEW',
  'CONTACTED',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
];

const STATUS_BADGE: Record<EnquiryStatus, string> = {
  NEW: 'bg-brand-soft text-brand',
  CONTACTED: 'bg-amber-50 text-amber-800 border border-amber-200',
  CONFIRMED: 'bg-blue-50 text-blue-800 border border-blue-200',
  COMPLETED: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  CANCELLED: 'bg-stone-100 text-stone-500',
};

export default function AdminEnquiriesPage() {
  const router = useRouter();
  const toast = useAdminToast();
  const [enquiries, setEnquiries] = useState<EnquiryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<'ALL' | EnquiryType>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | EnquiryStatus>('ALL');
  const [search, setSearch] = useState('');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await adminFetch<EnquiryDto[]>('/admin/enquiries');
      setEnquiries(data);
      const draft: Record<string, string> = {};
      data.forEach((e) => {
        draft[e.id] = e.adminNotes || '';
      });
      setNotesDraft(draft);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    const totalValue = enquiries.reduce(
      (sum, e) => sum + (Number(e.totalNpr) || 0),
      0,
    );
    return {
      total: enquiries.length,
      newCount: enquiries.filter((e) => e.status === 'NEW').length,
      bookings: enquiries.filter((e) => e.type === 'WHATSAPP_BOOKING').length,
      confirmed: enquiries.filter(
        (e) => e.status === 'CONFIRMED' || e.status === 'COMPLETED',
      ).length,
      totalValue,
    };
  }, [enquiries]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (typeFilter !== 'ALL' && e.type !== typeFilter) return false;
      if (statusFilter !== 'ALL' && e.status !== statusFilter) return false;
      if (!term) return true;
      const code = (e.orderCode || `PCH-${e.id.slice(0, 8)}`).toLowerCase();
      const itemNames = (e.itemsJson ?? [])
        .map((i) => `${i.name} ${i.sku || ''}`)
        .join(' ')
        .toLowerCase();
      return (
        code.includes(term) ||
        e.customerName.toLowerCase().includes(term) ||
        (e.phone || '').toLowerCase().includes(term) ||
        (e.email || '').toLowerCase().includes(term) ||
        (e.message || '').toLowerCase().includes(term) ||
        itemNames.includes(term)
      );
    });
  }, [enquiries, typeFilter, statusFilter, search]);

  const updateStatus = async (id: string, status: EnquiryStatus) => {
    try {
      await adminFetch(`/admin/enquiries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setEnquiries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, status } : e)),
      );
      toast.success(`Status updated to ${status}.`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const saveNotes = async (id: string) => {
    setSavingNoteId(id);
    try {
      const adminNotes = notesDraft[id] ?? '';
      await adminFetch(`/admin/enquiries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ adminNotes }),
      });
      setEnquiries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, adminNotes } : e)),
      );
      toast.success('Internal notes saved.');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save notes.');
    } finally {
      setSavingNoteId(null);
    }
  };

  const handleDelete = async (e: EnquiryDto) => {
    const code = e.orderCode || `PCH-${e.id.slice(0, 8).toUpperCase()}`;
    if (!confirm(`Delete enquiry ${code} from ${e.customerName}?`)) return;
    try {
      await adminFetch(`/admin/enquiries/${e.id}`, { method: 'DELETE' });
      setEnquiries((prev) => prev.filter((item) => item.id !== e.id));
      toast.success(`Deleted enquiry ${code}.`);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to delete enquiry.',
      );
    }
  };

  const handleCopySummary = (e: EnquiryDto) => {
    const code = e.orderCode || `PCH-${e.id.slice(0, 8).toUpperCase()}`;
    const lines = [
      `Order Ref: ${code}`,
      `Customer: ${e.customerName}`,
      e.phone ? `Phone: ${e.phone}` : null,
      e.deliveryAddress ? `Delivery: ${e.deliveryAddress}` : null,
      ...(e.itemsJson ?? []).map(
        (i, idx) =>
          `${idx + 1}. ${i.name} x${i.quantity} (${formatNpr(i.priceNpr * i.quantity)})${i.productUrl ? ` - ${i.productUrl}` : ''}`,
      ),
      e.totalNpr ? `Total: ${formatNpr(e.totalNpr)}` : null,
    ].filter(Boolean);
    navigator.clipboard.writeText(lines.join('\n')).catch(() => undefined);
    setCopiedId(e.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-stone-border pb-5">
        <p className="text-[10px] uppercase tracking-[0.22em] text-brand">
          Orders &amp; Messages
        </p>
        <h1 className="mt-1 font-serif text-3xl font-normal text-espresso sm:text-4xl">
          Enquiries &amp; WhatsApp Bookings
        </h1>
        <p className="mt-1 text-xs text-stone-muted">
          Track every order reference, booked product package with direct links, customer contact info, and internal notes.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="border border-stone-border bg-white p-4">
          <p className="text-[10px] uppercase tracking-wider text-stone-muted">Total</p>
          <p className="mt-1 font-serif text-2xl text-espresso">{stats.total}</p>
        </div>
        <div className="border border-stone-border bg-white p-4">
          <p className="text-[10px] uppercase tracking-wider text-brand">New</p>
          <p className="mt-1 font-serif text-2xl text-brand">{stats.newCount}</p>
        </div>
        <div className="border border-stone-border bg-white p-4">
          <p className="text-[10px] uppercase tracking-wider text-stone-muted">Bookings</p>
          <p className="mt-1 font-serif text-2xl text-espresso">{stats.bookings}</p>
        </div>
        <div className="border border-stone-border bg-white p-4">
          <p className="text-[10px] uppercase tracking-wider text-stone-muted">Confirmed</p>
          <p className="mt-1 font-serif text-2xl text-emerald-700">{stats.confirmed}</p>
        </div>
        <div className="col-span-2 border border-stone-border bg-white p-4 sm:col-span-1">
          <p className="text-[10px] uppercase tracking-wider text-stone-muted">Booking Value</p>
          <p className="mt-1 font-serif text-2xl text-espresso">{formatNpr(stats.totalValue)}</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 border border-stone-border bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'ALL', label: 'All' },
              { id: 'WHATSAPP_BOOKING', label: 'Bookings' },
              { id: 'CONTACT', label: 'Contact Enquiries' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`border px-3 py-1.5 text-[11px] uppercase tracking-wider transition ${
                typeFilter === tab.id
                  ? 'border-brand bg-brand text-ivory'
                  : 'border-stone-border bg-ivory/60 text-espresso hover:border-brand'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | EnquiryStatus)}
            className="border border-stone-border bg-ivory/60 px-2.5 py-1.5 text-xs"
          >
            <option value="ALL">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <div className="relative flex-1 sm:w-64 sm:flex-initial">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ref, name, product..."
              className="w-full border border-stone-border bg-ivory/60 py-1.5 pl-8 pr-3 text-xs focus:border-brand focus:outline-none"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-stone-muted">Loading enquiries...</p>
      ) : filtered.length === 0 ? (
        <div className="border border-stone-border bg-white p-12 text-center text-sm text-stone-muted">
          No matching enquiries or bookings found.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((enq) => {
            const code = enq.orderCode || `PCH-${enq.id.slice(0, 8).toUpperCase()}`;
            const itemCount = enq.itemsJson?.length ?? 0;
            const customerReplyUrl = enq.phone
              ? buildWhatsAppUrl(
                  enq.phone,
                  `Namaste ${enq.customerName}, thank you for your Pachhyauri order (${code}). Let us confirm your selected piece(s) and delivery details.`,
                )
              : enq.whatsappUrl;

            return (
              <article
                key={enq.id}
                className="border border-stone-border bg-white p-4 text-xs shadow-sm sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-border/70 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-semibold text-brand">
                        {code}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${STATUS_BADGE[enq.status]}`}
                      >
                        {enq.status}
                      </span>
                      {itemCount > 1 ? (
                        <span className="inline-flex items-center gap-1 bg-espresso px-2 py-0.5 text-[9px] uppercase tracking-wider text-gold-soft">
                          <Package className="h-3 w-3" /> Package ({itemCount} items)
                        </span>
                      ) : null}
                      <span className="text-[10px] text-stone-muted">
                        {new Date(enq.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-serif text-2xl text-espresso">
                      {enq.customerName}
                    </h2>
                    <p className="mt-0.5 text-stone-muted">
                      {[enq.phone, enq.email, enq.deliveryAddress]
                        .filter(Boolean)
                        .join(' · ') || 'No contact details provided'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={enq.status}
                      onChange={(e) =>
                        updateStatus(enq.id, e.target.value as EnquiryStatus)
                      }
                      className="border border-stone-border bg-ivory px-2.5 py-1.5 text-[11px]"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => handleCopySummary(enq)}
                      className="inline-flex items-center gap-1 border border-stone-border bg-white px-2.5 py-1.5 text-[11px] text-espresso hover:border-brand"
                      title="Copy order summary"
                    >
                      {copiedId === enq.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Copy
                        </>
                      )}
                    </button>

                    {customerReplyUrl ? (
                      <a
                        href={customerReplyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 bg-brand px-3 py-1.5 text-[11px] text-ivory hover:bg-brand-dark"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        {enq.phone ? 'Reply on WhatsApp' : 'Open Message'}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => handleDelete(enq)}
                      className="p-1.5 text-stone-muted hover:text-red-700"
                      title="Delete enquiry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Selected Products / Package Detail */}
                {enq.itemsJson && enq.itemsJson.length > 0 ? (
                  <div className="mt-4">
                    <p className="mb-2.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-muted">
                      Selected Products ({enq.itemsJson.length})
                    </p>
                    <div className="space-y-2">
                      {enq.itemsJson.map((item, idx) => {
                        const productHref =
                          item.productUrl ||
                          (item.slug ? `/products/${item.slug}` : '');
                        return (
                          <div
                            key={idx}
                            className="flex flex-wrap items-center justify-between gap-3 border border-stone-border/70 bg-ivory/40 p-2.5"
                          >
                            <div className="flex items-center gap-3">
                              {item.imageUrl ? (
                                <img
                                  src={item.imageUrl}
                                  alt={item.name}
                                  className="h-12 w-10 border border-stone-border object-cover bg-stone-linen"
                                />
                              ) : null}
                              <div>
                                <p className="font-medium text-espresso">
                                  {item.name}{' '}
                                  {item.sku ? (
                                    <span className="font-mono text-[10px] text-stone-muted">
                                      [{item.sku}]
                                    </span>
                                  ) : null}
                                </p>
                                <p className="text-[11px] text-stone-muted">
                                  Qty: {item.quantity} × {formatNpr(item.priceNpr)}
                                  {item.compareAtPriceNpr &&
                                  item.compareAtPriceNpr > item.priceNpr
                                    ? ` (MRP ${formatNpr(item.compareAtPriceNpr)})`
                                    : ''}
                                </p>
                                {productHref ? (
                                  <Link
                                    href={productHref}
                                    target="_blank"
                                    className="inline-flex items-center gap-1 text-[10px] text-brand hover:underline"
                                  >
                                    View product link <ExternalLink className="h-2.5 w-2.5" />
                                  </Link>
                                ) : null}
                              </div>
                            </div>
                            <span className="font-semibold text-espresso">
                              {formatNpr(item.priceNpr * item.quantity)}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {enq.totalNpr ? (
                      <p className="mt-3 text-right font-serif text-xl text-brand">
                        Estimated Total: {formatNpr(enq.totalNpr)}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {/* Customer Subject & Message */}
                {enq.subject || enq.message ? (
                  <div className="mt-4 rounded-sm border border-stone-border/60 bg-ivory/60 p-3 text-espresso/85">
                    <p className="text-[10px] uppercase tracking-wider text-stone-muted">
                      Customer Note
                    </p>
                    {enq.subject ? (
                      <p className="mt-1 font-medium">{enq.subject}</p>
                    ) : null}
                    {enq.message ? <p className="mt-1">{enq.message}</p> : null}
                  </div>
                ) : null}

                {/* Internal Admin Notes */}
                <div className="mt-4 flex flex-col gap-2 border-t border-stone-border/60 pt-3 sm:flex-row sm:items-center">
                  <input
                    value={notesDraft[enq.id] ?? ''}
                    onChange={(e) =>
                      setNotesDraft((prev) => ({ ...prev, [enq.id]: e.target.value }))
                    }
                    placeholder="Internal staff note (e.g. confirmed courier, payment received, follow-up date)..."
                    className="flex-1 border border-stone-border bg-white px-3 py-1.5 text-xs focus:border-brand focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => saveNotes(enq.id)}
                    disabled={savingNoteId === enq.id}
                    className="border border-espresso px-4 py-1.5 text-[11px] uppercase tracking-wider text-espresso hover:bg-espresso hover:text-ivory disabled:opacity-50"
                  >
                    {savingNoteId === enq.id ? 'Saving...' : 'Save Note'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
