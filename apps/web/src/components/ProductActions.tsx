'use client';

import { useState } from 'react';
import {
  buildWhatsAppBookingMessage,
  buildWhatsAppUrl,
  formatNpr,
  type ProductDto,
} from '@pachyauri/types';
import { MessageCircle, Minus, Plus, ShoppingBag } from 'lucide-react';
import { getPublicApiBase, getSiteUrl } from '@/lib/api';
import { useBag } from './BagProvider';

export function ProductActions({
  product,
  selectedColorName,
}: {
  product: ProductDto;
  selectedColorName?: string | null;
}) {
  const { addItem, openQuickOrder, whatsappNumber } = useBag();
  const [qty, setQty] = useState(1);
  const [showQuickForm, setShowQuickForm] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);

  const handleInstantWhatsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) return;
    setLoading(true);

    const siteUrl = getSiteUrl();
    const displayName = selectedColorName
      ? `${product.name} (${selectedColorName})`
      : product.name;
    const items = [
      {
        productId: product.id,
        slug: product.slug,
        productUrl: `${siteUrl}/products/${product.slug}`,
        name: displayName,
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
    setShowQuickForm(false);
  };

  return (
    <div className="mt-8 space-y-4">
      <div className="flex items-center gap-4">
        <span className="text-[11px] uppercase tracking-[0.16em] text-stone-muted">
          Quantity
        </span>
        <div className="inline-flex items-center border border-stone-border bg-white">
          <button
            type="button"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            className="px-3 py-2 text-stone-muted hover:text-espresso"
            aria-label="Decrease quantity"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="font-num px-4 text-sm font-medium">{qty}</span>
          <button
            type="button"
            onClick={() => setQty((q) => q + 1)}
            className="px-3 py-2 text-stone-muted hover:text-espresso"
            aria-label="Increase quantity"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
        <span className="text-xs text-stone-muted">
          Total:{' '}
          <strong className="font-num font-semibold text-espresso">
            {formatNpr(product.priceNpr * qty)}
          </strong>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setShowQuickForm((v) => !v)}
          className="inline-flex items-center justify-center gap-2 bg-brand px-6 py-3.5 text-xs font-medium uppercase tracking-[0.14em] text-ivory transition hover:bg-brand-dark"
        >
          <MessageCircle className="h-4 w-4" />
          Book on WhatsApp
        </button>

        <button
          type="button"
          onClick={() => addItem(product, qty)}
          className="inline-flex items-center justify-center gap-2 border border-espresso px-6 py-3.5 text-xs font-medium uppercase tracking-[0.14em] text-espresso transition hover:bg-espresso hover:text-ivory"
        >
          <ShoppingBag className="h-4 w-4" />
          Add to Bag
        </button>
      </div>

      {showQuickForm ? (
        <form
          onSubmit={handleInstantWhatsApp}
          className="border border-brand/30 bg-white p-5 shadow-sm"
        >
          <p className="font-serif text-xl text-espresso">Reserve via WhatsApp</p>
          <p className="mt-1 text-xs text-stone-muted">
            Enter your name and delivery area. We’ll save your booking reference and open WhatsApp with your piece details pre-filled.
          </p>
          <div className="mt-4 space-y-2.5">
            <input
              type="text"
              required
              placeholder="Your Full Name *"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full border border-stone-border bg-ivory/50 px-3 py-2.5 text-base focus:border-brand focus:outline-none sm:py-2 sm:text-xs"
            />
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                type="tel"
                placeholder="Phone / WhatsApp"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full border border-stone-border bg-ivory/50 px-3 py-2.5 text-base focus:border-brand focus:outline-none sm:py-2 sm:text-xs"
              />
              <input
                type="text"
                placeholder="City / Delivery Area"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                className="w-full border border-stone-border bg-ivory/50 px-3 py-2.5 text-base focus:border-brand focus:outline-none sm:py-2 sm:text-xs"
              />
            </div>
            <input
              type="text"
              placeholder="Gift packaging or enquiry note (optional)"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full border border-stone-border bg-ivory/50 px-3 py-2.5 text-base focus:border-brand focus:outline-none sm:py-2 sm:text-xs"
            />
          </div>
          <div className="mt-4 flex items-center gap-3">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 bg-brand px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-ivory hover:bg-brand-dark disabled:opacity-60"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              {loading ? 'Saving...' : 'Confirm & Open WhatsApp'}
            </button>
            <button
              type="button"
              onClick={() => setShowQuickForm(false)}
              className="text-xs text-stone-muted hover:text-espresso"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      {/* Sticky Mobile Bottom Order Bar (< lg) */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-stone-border bg-ivory/95 px-4 py-3 shadow-[0_-6px_24px_rgba(28,17,16,0.08)] backdrop-blur-md lg:hidden">
        <div className="min-w-0 flex-shrink-0">
          <p className="text-[10px] uppercase tracking-[0.12em] text-stone-muted">
            Total
          </p>
          <p className="font-num text-base font-semibold leading-none text-brand">
            {formatNpr(product.priceNpr * qty)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => openQuickOrder(product)}
          className="inline-flex flex-1 items-center justify-center gap-2 bg-brand px-4 py-3 text-[11px] font-medium uppercase tracking-[0.12em] text-ivory active:bg-brand-dark"
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span>Order Now</span>
        </button>
        <button
          type="button"
          onClick={() => addItem(product, qty)}
          aria-label="Add to Cart"
          className="flex h-11 w-11 flex-shrink-0 items-center justify-center border border-espresso bg-white text-espresso"
        >
          <ShoppingBag className="h-4 w-4" strokeWidth={1.6} />
        </button>
      </div>
    </div>
  );
}
