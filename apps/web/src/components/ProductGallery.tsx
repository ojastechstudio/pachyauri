'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { optimizeImageUrl, type ProductImageDto } from '@pachyauri/types';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';

export function ProductGallery({
  images,
  productName,
  editionBadge,
  activeIdx: controlledActiveIdx,
  onActiveIdxChange,
  preloadUrls = [],
}: {
  images: ProductImageDto[];
  productName: string;
  editionBadge?: string | null;
  activeIdx?: number;
  onActiveIdxChange?: (idx: number) => void;
  preloadUrls?: string[];
}) {
  const safeImages: ProductImageDto[] =
    images.length > 0
      ? images
      : [
          {
            id: 'fallback',
            productId: 'fallback',
            url: 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=1000&q=85',
            altText: productName,
            displayOrder: 1,
          },
        ];

  const [internalActiveIdx, setInternalActiveIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const isControlled = controlledActiveIdx !== undefined;
  const rawIdx = isControlled ? controlledActiveIdx : internalActiveIdx;
  const activeIdx = rawIdx >= 0 && rawIdx < safeImages.length ? rawIdx : 0;

  const setActiveIdx = useCallback(
    (nextIdx: number | ((prev: number) => number)) => {
      const resolved =
        typeof nextIdx === 'function' ? nextIdx(activeIdx) : nextIdx;
      if (!isControlled) setInternalActiveIdx(resolved);
      onActiveIdxChange?.(resolved);
    },
    [activeIdx, isControlled, onActiveIdxChange],
  );

  const active = safeImages[activeIdx] ?? safeImages[0];
  const prev = useCallback(
    () => setActiveIdx((i) => (i - 1 + safeImages.length) % safeImages.length),
    [safeImages.length, setActiveIdx],
  );
  const next = useCallback(
    () => setActiveIdx((i) => (i + 1) % safeImages.length),
    [safeImages.length, setActiveIdx],
  );

  // Reset active image if the product gallery changes (uncontrolled mode only)
  useEffect(() => {
    if (!isControlled) setInternalActiveIdx(0);
  }, [images, isControlled]);

  // Preload all gallery images + any linked-color photos on mount so switching is instant (0ms)
  useEffect(() => {
    const urls = new Set<string>();
    safeImages.forEach((img) => {
      if (img.url) urls.add(img.url);
    });
    preloadUrls.forEach((u) => {
      if (u) urls.add(u);
    });
    urls.forEach((url) => {
      const mainLoader = new window.Image();
      mainLoader.src = optimizeImageUrl(url, 1200);
      const thumbLoader = new window.Image();
      thumbLoader.src = optimizeImageUrl(url, 240);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images, preloadUrls]);

  // Keyboard navigation for lightbox and gallery
  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      else if (e.key === 'ArrowLeft' && safeImages.length > 1) prev();
      else if (e.key === 'ArrowRight' && safeImages.length > 1) next();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, next, prev, safeImages.length]);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartX.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartX.current = null;
    if (startX === null || endX === null) return;
    const delta = endX - startX;
    if (Math.abs(delta) > 40) {
      if (delta < 0) next();
      else prev();
    }
  };

  return (
    <div>
      <div
        className="group relative aspect-[4/4.4] overflow-hidden border border-stone-border bg-stone-linen"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {safeImages.map((img, idx) => {
          const isCurrent = idx === activeIdx;
          return (
            <img
              key={img.id || `${img.url}-${idx}`}
              src={optimizeImageUrl(img.url, 1200)}
              alt={img.altText || `${productName} view ${idx + 1}`}
              loading="eager"
              fetchPriority={idx === 0 ? 'high' : 'auto'}
              decoding="async"
              aria-hidden={!isCurrent}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${
                isCurrent ? 'z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'
              }`}
            />
          );
        })}

        {editionBadge ? (
          <span className="absolute left-4 top-4 z-20 bg-brand px-3 py-1 text-[10px] font-medium uppercase tracking-[0.18em] text-ivory">
            {editionBadge}
          </span>
        ) : null}

        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          aria-label="Zoom image"
          className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center border border-ivory/40 bg-espresso/60 text-ivory opacity-90 backdrop-blur-sm transition hover:bg-brand"
        >
          <Expand className="h-4 w-4" />
        </button>

        {safeImages.length > 1 ? (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center border border-ivory/40 bg-espresso/55 text-ivory backdrop-blur-sm transition hover:bg-brand"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next image"
              className="absolute right-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center border border-ivory/40 bg-espresso/55 text-ivory backdrop-blur-sm transition hover:bg-brand"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="font-num absolute bottom-3 right-3 z-20 rounded-sm bg-espresso/65 px-2.5 py-1 text-[11px] font-medium text-ivory backdrop-blur-sm">
              {activeIdx + 1} / {safeImages.length}
            </span>
          </>
        ) : null}
      </div>

      {safeImages.length > 1 ? (
        <>
          {/* Mobile Dot Indicators */}
          <div className="mt-3 flex items-center justify-center gap-1.5 sm:hidden">
            {safeImages.map((img, idx) => (
              <button
                key={img.id || idx}
                type="button"
                onClick={() => setActiveIdx(idx)}
                aria-label={`View photo ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === activeIdx ? 'w-6 bg-brand' : 'w-1.5 bg-stone-border'
                }`}
              />
            ))}
          </div>

          <div className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto pb-1 sm:mt-4 sm:grid sm:grid-cols-5 sm:gap-3 sm:overflow-visible sm:pb-0">
            {safeImages.map((img, idx) => (
              <button
                key={img.id || idx}
                type="button"
                onClick={() => setActiveIdx(idx)}
                aria-label={`Select photo ${idx + 1}`}
                className={`h-16 w-16 flex-shrink-0 overflow-hidden border bg-stone-linen transition sm:aspect-square sm:h-auto sm:w-auto ${
                  idx === activeIdx
                    ? 'border-brand ring-1 ring-brand'
                    : 'border-stone-border opacity-75 hover:opacity-100'
                }`}
              >
                <img
                  src={optimizeImageUrl(img.url, 240)}
                  alt={img.altText || `${productName} view ${idx + 1}`}
                  loading="eager"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </button>
            ))}
          </div>
        </>
      ) : null}

      {lightboxOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-deep/90 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxOpen(false);
          }}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Close zoom"
            className="absolute right-6 top-6 rounded-full border border-ivory/30 p-2 text-ivory hover:bg-brand"
          >
            <X className="h-5 w-5" />
          </button>
          {safeImages.length > 1 ? (
            <>
              <button
                type="button"
                onClick={prev}
                aria-label="Previous image"
                className="absolute left-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-ivory/30 bg-espresso/60 text-ivory hover:bg-brand sm:left-6"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next image"
                className="absolute right-4 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-ivory/30 bg-espresso/60 text-ivory hover:bg-brand sm:right-6"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <span className="font-num absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-espresso/70 px-3 py-1 text-xs font-medium text-ivory">
                {activeIdx + 1} / {safeImages.length}
              </span>
            </>
          ) : null}
          <img
            src={optimizeImageUrl(active.url, 1200)}
            alt={active.altText || productName}
            loading="eager"
            decoding="sync"
            className="max-h-[90vh] max-w-[92vw] object-contain"
          />
        </div>
      ) : null}
    </div>
  );
}
