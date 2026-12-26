'use client';

import { useState } from 'react';
import {
  buildWhatsAppBookingMessage,
  buildWhatsAppUrl,
  formatNpr,
  type ProductDto,
} from '@pachyauri/types';
import { MessageCircle, Minus, Plus, X } from 'lucide-react';
import { getPublicApiBase, getSiteUrl } from '@/lib/api';

export function QuickOrderModal({
  product,
  whatsappNumber,
  onClose,
}: {
  product: ProductDto | null;
  whatsappNumber: string;
  onClose: () => void;
}) {
  const [qty, setQty] = useState(1);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  if (!product) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) return;
    setLoading(true);

    const siteUrl = getSiteUrl();
    const items = [
      {
        productId: product.id,
        slug: product.slug,
        productUrl: `${siteUrl}/products/${product.slug}`,
        name: product.name,
        sku: product.sku ?? undefined,
        quantity: qty,
        priceNpr: product.priceNpr,
        compareAtPriceNpr: product.compareAtPriceNpr,
        imageUrl: product.images?.[0]?.url,
      },
    ];

    let whatsappUrl = buildWhatsAppUrl(
      whatsappNumber,
      buildWhatsAppBookingMessage({
        items,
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
          items,
        }),
      });
      if (res.ok) {
        const saved = (await res.json()) as { whatsappUrl?: string };
        if (saved.whatsappUrl) whatsappUrl = saved.whatsappUrl;
      }
    } catch {
      // Allow direct WhatsApp launch even if backend unreachable
    } finally {
      setLoading(false);
    }

    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    setQty(1);
    setNote('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close order modal"
        onClick={onClose}
        className="absolute inset-0 bg-espresso-deep/70 backdrop-blur-[2px]"
      />
      <div className="animate-modal-in relative z-10 w-full max-w-md border border-gold/30 bg-ivory p-6 text-espresso shadow-2xl">
        <div className="flex items-start justify-between border-b border-stone-border pb-4">
          <div className="flex items-center gap-3">
            <img
              src={product.images?.[0]?.url || ''}
              alt={product.name}
              className="h-16 w-14 border border-stone-border object-cover bg-stone-linen"
            />
            <div>
              <p className="text-[10px] uppercase tracking-[0.18em] text-brand">
                Direct WhatsApp Order
              </p>
              <h2 className="font-serif text-2xl leading-tight text-espresso">
                {product.name}
              </h2>
              <div className="mt-0.5 flex items-baseline gap-2 text-xs">
                <span className="font-num font-semibold text-brand">
                  {formatNpr(product.priceNpr)}
                </span>
                {product.compareAtPriceNpr &&
                product.compareAtPriceNpr > product.priceNpr ? (
                  <span className="font-num text-stone-muted line-through">
                    {formatNpr(product.compareAtPriceNpr)}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-stone-muted hover:text-espresso"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
          <div className="flex items-center justify-between border border-stone-border bg-white px-3 py-2">
            <span className="text-[11px] uppercase tracking-[0.14em] text-stone-muted">
              Quantity
            </span>
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="border border-stone-border p-1 hover:border-brand"
                aria-label="Decrease"
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="font-num w-6 text-center font-medium">{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                className="border border-stone-border p-1 hover:border-brand"
                aria-label="Increase"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
            <span className="font-semibold text-espresso">
              {formatNpr(product.priceNpr * qty)}
            </span>
          </div>

          <input
            type="text"
            required
            placeholder="Your Full Name *"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="w-full border border-stone-border bg-white px-3 py-2.5 focus:border-brand focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="tel"
              placeholder="Phone / WhatsApp"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full border border-stone-border bg-white px-3 py-2.5 focus:border-brand focus:outline-none"
            />
            <input
              type="text"
              placeholder="City / Delivery Area"
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              className="w-full border border-stone-border bg-white px-3 py-2.5 focus:border-brand focus:outline-none"
            />
          </div>
          <input
            type="text"
            placeholder="Gift note or custom request (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full border border-stone-border bg-white px-3 py-2.5 focus:border-brand focus:outline-none"
          />

          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full items-center justify-center gap-2 bg-brand px-4 py-3 text-xs font-medium uppercase tracking-[0.14em] text-ivory transition hover:bg-brand-dark disabled:opacity-60"
          >
            <MessageCircle className="h-4 w-4" />
            {loading ? 'Preparing Order...' : 'Order Now on WhatsApp'}
          </button>
          <p className="text-center text-[10px] text-stone-muted">
            No advance payment needed. Confirm availability directly on WhatsApp.
          </p>
        </form>
      </div>
    </div>
  );
}
