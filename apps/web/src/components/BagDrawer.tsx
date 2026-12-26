'use client';

import { useEffect, useState } from 'react';
import {
  buildWhatsAppBookingMessage,
  buildWhatsAppUrl,
  formatNpr,
} from '@pachyauri/types';
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { getPublicApiBase, getSiteUrl } from '@/lib/api';
import { useBag } from './BagProvider';

export function BagDrawer() {
  const {
    items,
    isOpen,
    totalNpr,
    whatsappNumber,
    closeBag,
    updateQty,
    removeItem,
    clearBag,
  } = useBag();

  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeBag();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, closeBag]);

  if (!isOpen) return null;

  const handleBookOnWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    if (!customerName.trim()) {
      setErrorMessage('Please enter your name so we can reserve your piece.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    const siteUrl = getSiteUrl();
    const enrichedItems = items.map((item) => ({
      ...item,
      productUrl:
        item.productUrl ||
        (item.slug ? `${siteUrl}/products/${item.slug}` : undefined),
    }));

    let whatsappUrl = buildWhatsAppUrl(
      whatsappNumber,
      buildWhatsAppBookingMessage({
        items: enrichedItems,
        siteUrl,
        customerName: customerName.trim(),
        phone: phone.trim() || undefined,
        deliveryAddress: deliveryAddress.trim() || undefined,
        note: note.trim() || undefined,
      }),
    );

    try {
      const res = await fetch(`${getPublicApiBase()}/enquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'WHATSAPP_BOOKING',
          customerName: customerName.trim(),
          phone: phone.trim() || undefined,
          deliveryAddress: deliveryAddress.trim() || undefined,
          message: note.trim() || undefined,
          items: enrichedItems,
        }),
      });
      if (res.ok) {
        const saved = (await res.json()) as {
          whatsappUrl?: string;
          id?: string;
          orderCode?: string;
        };
        if (saved.whatsappUrl) whatsappUrl = saved.whatsappUrl;
        const ref = saved.orderCode || (saved.id ? `PCH-${saved.id.slice(0, 8).toUpperCase()}` : '');
        setStatusMessage(
          `Booking saved${ref ? ` (${ref})` : ''}. Opening WhatsApp...`,
        );
      }
    } catch {
      // Even if API is offline, still allow customer to open WhatsApp directly
    } finally {
      setSubmitting(false);
    }

    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    clearBag();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Close booking bag"
        onClick={closeBag}
        className="absolute inset-0 bg-espresso-deep/65 backdrop-blur-[2px]"
      />
      <aside className="relative z-10 flex h-[100dvh] w-full max-w-md flex-col overflow-hidden bg-ivory text-espresso shadow-2xl">
        <div className="flex flex-shrink-0 items-center justify-between border-b border-stone-border px-5 py-4 sm:px-6 sm:py-5">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-brand" />
            <h2 className="font-serif text-2xl font-normal tracking-tight">
              Your Selection
            </h2>
          </div>
          <button
            type="button"
            onClick={closeBag}
            className="p-1.5 text-stone-muted transition hover:text-espresso"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleBookOnWhatsApp}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:py-5">
            {items.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center py-12 text-center">
                <ShoppingBag className="mb-3 h-10 w-10 text-stone-border" strokeWidth={1.2} />
                <p className="font-serif text-xl">Your bag is quiet for now</p>
                <p className="mt-1.5 max-w-xs text-xs text-stone-muted">
                  Add handwoven pashmina pieces to reserve them directly with our atelier on WhatsApp.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.productId || item.name}
                      className="flex gap-3.5 border-b border-stone-border/70 pb-4 sm:gap-4"
                    >
                      <div className="h-24 w-20 flex-shrink-0 overflow-hidden border border-stone-border bg-stone-linen">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-serif text-lg leading-tight">{item.name}</h3>
                            <button
                              type="button"
                              onClick={() => removeItem(item.productId || '')}
                              className="flex-shrink-0 text-stone-muted transition hover:text-brand"
                              aria-label={`Remove ${item.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="mt-1 flex items-baseline gap-2 text-xs">
                            <span className="font-medium text-brand">
                              {formatNpr(item.priceNpr)}
                            </span>
                            {item.compareAtPriceNpr && item.compareAtPriceNpr > item.priceNpr ? (
                              <span className="text-stone-muted line-through">
                                {formatNpr(item.compareAtPriceNpr)}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="inline-flex items-center border border-stone-border bg-white">
                            <button
                              type="button"
                              onClick={() =>
                                updateQty(item.productId || '', item.quantity - 1)
                              }
                              className="px-2 py-1 text-stone-muted hover:text-espresso"
                              aria-label="Decrease quantity"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="px-3 text-xs font-medium">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQty(item.productId || '', item.quantity + 1)
                              }
                              className="px-2 py-1 text-stone-muted hover:text-espresso"
                              aria-label="Increase quantity"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="text-xs font-medium text-espresso">
                            {formatNpr(item.priceNpr * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-2.5 border border-stone-border bg-white p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-muted">
                    Booking Details
                  </p>
                  <input
                    type="text"
                    required
                    placeholder="Your Full Name *"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full border border-stone-border bg-ivory/60 px-3 py-2.5 text-base text-espresso placeholder:text-stone-muted focus:border-brand focus:outline-none sm:py-2 sm:text-xs"
                  />
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="tel"
                      placeholder="Phone / WhatsApp"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full border border-stone-border bg-ivory/60 px-3 py-2.5 text-base text-espresso placeholder:text-stone-muted focus:border-brand focus:outline-none sm:py-2 sm:text-xs"
                    />
                    <input
                      type="text"
                      placeholder="City / Delivery Area"
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      className="w-full border border-stone-border bg-ivory/60 px-3 py-2.5 text-base text-espresso placeholder:text-stone-muted focus:border-brand focus:outline-none sm:py-2 sm:text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Gift note or custom request (optional)"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full border border-stone-border bg-ivory/60 px-3 py-2.5 text-base text-espresso placeholder:text-stone-muted focus:border-brand focus:outline-none sm:py-2 sm:text-xs"
                  />

                  {errorMessage ? (
                    <p className="text-xs text-brand">{errorMessage}</p>
                  ) : null}
                  {statusMessage ? (
                    <p className="text-xs text-emerald-700">{statusMessage}</p>
                  ) : null}
                </div>
              </div>
            )}
          </div>

          {items.length > 0 ? (
            <div className="flex-shrink-0 border-t border-stone-border bg-white px-5 py-4 sm:px-6">
              <div className="mb-3 flex items-baseline justify-between">
                <span className="text-[11px] uppercase tracking-[0.16em] text-stone-muted">
                  Estimated Total
                </span>
                <span className="font-num text-xl font-semibold text-espresso">
                  {formatNpr(totalNpr)}
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 bg-brand px-4 py-3 text-xs font-medium uppercase tracking-[0.14em] text-ivory transition hover:bg-brand-dark disabled:opacity-60"
              >
                <MessageCircle className="h-4 w-4" />
                {submitting ? 'Preparing Booking...' : 'Book via WhatsApp'}
              </button>
              <p className="mt-2 text-center text-[10px] text-stone-muted">
                No online payment needed. Confirm availability &amp; delivery directly with our team.
              </p>
            </div>
          ) : null}
        </form>
      </aside>
    </div>
  );
}
