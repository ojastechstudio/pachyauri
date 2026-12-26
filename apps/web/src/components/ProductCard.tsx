'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  calculateDiscountPercent,
  formatNpr,
  optimizeImageUrl,
  type ProductColorActionMode,
  type ProductColorOptionDto,
  type ProductDto,
} from '@pachyauri/types';
import { ShoppingBag } from 'lucide-react';
import { useBag } from './BagProvider';

function resolveColorMode(color: ProductColorOptionDto): ProductColorActionMode {
  if (color.mode === 'photo' || color.mode === 'link' || color.mode === 'display') {
    return color.mode;
  }
  if (color.imageUrl && !color.linkedProductSlug) return 'photo';
  if (color.linkedProductSlug) return 'link';
  return 'display';
}

export function ProductCard({
  product,
  variant = 'signature',
  className = '',
}: {
  product: ProductDto;
  variant?: 'signature' | 'curated';
  className?: string;
}) {
  const { addItem, openQuickOrder, siteCopy } = useBag();
  const [activePhotoUrl, setActivePhotoUrl] = useState<string | null>(null);
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const defaultImageUrl =
    product.images?.[0]?.url ||
    'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=900&q=80';
  const imageUrl = activePhotoUrl || defaultImageUrl;
  const targetSlug = activeSlug || product.slug;
  const discountPercent = calculateDiscountPercent(
    product.priceNpr,
    product.compareAtPriceNpr,
  );

  return (
    <article
      className={`group flex h-full flex-col border border-stone-border bg-white transition duration-300 hover:-translate-y-0.5 hover:border-brand/45 hover:shadow-md ${className}`}
    >
      <Link
        href={`/products/${targetSlug}`}
        className={`relative block overflow-hidden bg-stone-linen ${
          variant === 'curated'
            ? 'aspect-[4/4.2]'
            : 'aspect-[4/4.1] sm:aspect-[4/3.6]'
        }`}
      >
        <img
          src={optimizeImageUrl(imageUrl, 700)}
          alt={product.images?.[0]?.altText || product.name}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.045]"
        />

        {product.editionBadge ? (
          <span className="absolute left-2 top-2 bg-brand px-1.5 py-0.5 text-[8px] font-medium uppercase tracking-[0.12em] text-ivory sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-[9px] sm:tracking-[0.16em]">
            {product.editionBadge}
          </span>
        ) : null}

        {discountPercent > 0 ? (
          <span className="font-num absolute right-2 top-2 bg-espresso/90 px-1.5 py-0.5 text-[8px] font-medium tracking-[0.06em] text-gold-soft sm:right-3 sm:top-3 sm:px-2 sm:text-[9px] sm:tracking-[0.08em]">
            -{discountPercent}%
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col justify-between p-2.5 sm:p-4">
        <div>
          <Link href={`/products/${targetSlug}`}>
            <h3 className="truncate font-serif text-[15px] font-normal leading-snug text-espresso transition group-hover:text-brand sm:text-[20px]">
              {product.name}
            </h3>
          </Link>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-1.5 sm:mt-1 sm:gap-2">
            <span className="font-num text-[11px] font-semibold text-brand sm:text-xs">
              {formatNpr(product.priceNpr)}
            </span>
            {product.compareAtPriceNpr && product.compareAtPriceNpr > product.priceNpr ? (
              <span className="font-num text-[10px] text-stone-muted line-through sm:text-[11px]">
                {formatNpr(product.compareAtPriceNpr)}
              </span>
            ) : null}
          </div>
          {product.colorsJson && product.colorsJson.length > 0 ? (
            <div
              className="mt-1.5 flex flex-wrap items-center gap-1.5"
              aria-label="Available colors"
            >
              {product.colorsJson.slice(0, 5).map((color, idx) => {
                const mode = resolveColorMode(color);
                if (mode === 'photo' && color.imageUrl) {
                  const isActive = activePhotoUrl === color.imageUrl;
                  return (
                    <button
                      key={`${color.hex}-${idx}`}
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setActivePhotoUrl(isActive ? null : color.imageUrl!);
                      }}
                      title={`Preview ${color.name}`}
                      aria-label={`Preview ${color.name} photo`}
                      className={`h-3.5 w-3.5 flex-shrink-0 rounded-full border border-stone-border transition ${
                        isActive
                          ? 'ring-2 ring-brand ring-offset-1'
                          : 'ring-1 ring-black/10 hover:scale-110 hover:ring-brand'
                      }`}
                      style={{ backgroundColor: color.hex }}
                    />
                  );
                }

                if (mode === 'link') {
                  if (color.linkedProductImageUrl) {
                    const isActiveColor = activePhotoUrl
                      ? activePhotoUrl === color.linkedProductImageUrl
                      : color.linkedProductSlug === product.slug;
                    return (
                      <button
                        key={`${color.hex}-${idx}`}
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          setActivePhotoUrl(color.linkedProductImageUrl!);
                          setActiveSlug(color.linkedProductSlug || product.slug);
                        }}
                        title={`Preview ${color.name}`}
                        aria-label={`Preview ${color.name}`}
                        className={`h-3.5 w-3.5 flex-shrink-0 rounded-full border border-stone-border transition ${
                          isActiveColor
                            ? 'ring-2 ring-brand ring-offset-1'
                            : 'ring-1 ring-black/10 hover:scale-110 hover:ring-brand'
                        }`}
                        style={{ backgroundColor: color.hex }}
                      />
                    );
                  }
                  if (color.linkedProductSlug) {
                    const isActiveColor = color.linkedProductSlug === targetSlug;
                    return (
                      <Link
                        key={`${color.hex}-${idx}`}
                        href={`/products/${color.linkedProductSlug}`}
                        title={
                          color.linkedProductName
                            ? `${color.name} — View ${color.linkedProductName}`
                            : color.name
                        }
                        aria-label={`View ${color.name} variant`}
                        className={`h-3.5 w-3.5 flex-shrink-0 rounded-full border border-stone-border transition ${
                          isActiveColor
                            ? 'ring-2 ring-brand ring-offset-1'
                            : 'ring-1 ring-black/10 hover:scale-110 hover:ring-brand'
                        }`}
                        style={{ backgroundColor: color.hex }}
                      />
                    );
                  }
                }

                return (
                  <span
                    key={`${color.hex}-${idx}`}
                    title={color.name}
                    className="h-3.5 w-3.5 flex-shrink-0 rounded-full border border-stone-border ring-1 ring-black/5"
                    style={{ backgroundColor: color.hex }}
                  />
                );
              })}
              {product.colorsJson.length > 5 ? (
                <span className="font-num text-[9px] text-stone-muted">
                  +{product.colorsJson.length - 5}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="mt-2.5 flex items-center gap-1.5 border-t border-stone-border/60 pt-2 sm:mt-3.5 sm:gap-2">
          <button
            type="button"
            onClick={() => openQuickOrder(product)}
            className="flex-1 bg-brand px-2 py-2 text-[10px] font-medium uppercase tracking-[0.08em] text-ivory transition hover:bg-brand-dark sm:px-3 sm:text-[11px] sm:tracking-[0.14em]"
          >
            {siteCopy.orderNowLabel || 'Order Now'}
          </button>

          <button
            type="button"
            onClick={() => addItem(product, 1)}
            aria-label={`${siteCopy.addToCartLabel || 'Add to Cart'}: ${product.name}`}
            title={siteCopy.addToCartLabel || 'Add to Cart'}
            className="flex h-[32px] w-[32px] flex-shrink-0 items-center justify-center border border-stone-border text-espresso transition hover:border-brand hover:bg-brand hover:text-ivory sm:h-[34px] sm:w-[38px]"
          >
            <ShoppingBag className="h-3.5 w-3.5" strokeWidth={1.6} />
          </button>
        </div>
      </div>
    </article>
  );
}
