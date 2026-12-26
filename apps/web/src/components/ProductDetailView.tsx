'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  formatNpr,
  optimizeImageUrl,
  type ProductColorActionMode,
  type ProductColorOptionDto,
  type ProductDto,
  type ProductImageDto,
} from '@pachyauri/types';
import { CheckCircle2, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { ProductActions } from './ProductActions';
import { ProductGallery } from './ProductGallery';
import { RichTextRenderer } from './RichTextRenderer';

function resolveColorMode(color: ProductColorOptionDto): ProductColorActionMode {
  if (color.mode === 'photo' || color.mode === 'link' || color.mode === 'display') {
    return color.mode;
  }
  if (color.imageUrl && !color.linkedProductSlug) return 'photo';
  if (color.linkedProductSlug) return 'link';
  return 'display';
}

export function ProductDetailView({
  product,
  discount,
  savedAmount,
}: {
  product: ProductDto;
  discount: number;
  savedAmount: number;
}) {
  // Base gallery: product photos + any photo-mode color images
  const baseGalleryImages = useMemo<ProductImageDto[]>(() => {
    const base = [...(product.images ?? [])];
    const seen = new Set(base.map((img) => img.url));
    (product.colorsJson ?? []).forEach((color, idx) => {
      const mode = resolveColorMode(color);
      const url = color.imageUrl?.trim();
      if (mode === 'photo' && url && !seen.has(url)) {
        seen.add(url);
        base.push({
          id: `color-${idx}`,
          productId: product.id,
          url,
          altText: `${product.name} — ${color.name}`,
          displayOrder: base.length + 1,
        });
      }
    });
    return base;
  }, [product.colorsJson, product.id, product.images, product.name]);

  // Default active color: the current product's own linked color entry if present
  const defaultSelectedColorIdx = useMemo(() => {
    const colors = product.colorsJson ?? [];
    const idx = colors.findIndex(
      (c) =>
        resolveColorMode(c) === 'link' &&
        (c.linkedProductId === product.id ||
          c.linkedProductSlug === product.slug),
    );
    return idx >= 0 ? idx : null;
  }, [product.colorsJson, product.id, product.slug]);

  const [selectedColorIdx, setSelectedColorIdx] = useState<number | null>(
    defaultSelectedColorIdx,
  );
  const [activeImgIdx, setActiveImgIdx] = useState(0);

  // Preload every photo across the product and all linked/photo colors for 0ms instant switching
  const allPreloadUrls = useMemo<string[]>(() => {
    const urls = new Set<string>();
    baseGalleryImages.forEach((img) => {
      if (img.url) urls.add(img.url);
    });
    (product.colorsJson ?? []).forEach((color) => {
      if (color.imageUrl) urls.add(color.imageUrl);
      if (color.linkedProductImageUrl) urls.add(color.linkedProductImageUrl);
      (color.linkedProductImages ?? []).forEach((img) => {
        if (img.url) urls.add(img.url);
      });
    });
    return Array.from(urls);
  }, [baseGalleryImages, product.colorsJson]);

  const selectedColor =
    selectedColorIdx !== null
      ? (product.colorsJson ?? [])[selectedColorIdx] ?? null
      : null;

  // Determine active gallery image list: if a linked color with its own photos is selected,
  // display all photos of that linked color in place (keeping title/description/details unchanged).
  const activeGalleryImages = useMemo<ProductImageDto[]>(() => {
    if (selectedColor && resolveColorMode(selectedColor) === 'link') {
      if (
        selectedColor.linkedProductImages &&
        selectedColor.linkedProductImages.length > 0
      ) {
        return selectedColor.linkedProductImages;
      }
      if (selectedColor.linkedProductImageUrl) {
        return [
          {
            id: `linked-${selectedColorIdx}`,
            productId: selectedColor.linkedProductId || product.id,
            url: selectedColor.linkedProductImageUrl,
            altText: `${product.name} — ${selectedColor.name}`,
            displayOrder: 1,
          },
        ];
      }
    }
    return baseGalleryImages;
  }, [
    baseGalleryImages,
    product.id,
    product.name,
    selectedColor,
    selectedColorIdx,
  ]);

  const activeImgUrl = activeGalleryImages[activeImgIdx]?.url;

  const hasInteractiveColors = useMemo(
    () =>
      (product.colorsJson ?? []).some((c) => {
        const mode = resolveColorMode(c);
        return (
          (mode === 'link' &&
            Boolean(
              c.linkedProductSlug ||
                c.linkedProductImageUrl ||
                c.linkedProductImages?.length,
            )) ||
          (mode === 'photo' && Boolean(c.imageUrl))
        );
      }),
    [product.colorsJson],
  );

  const handleSelectColorPhoto = (idx: number, url: string) => {
    setSelectedColorIdx(idx);
    const imgIdx = baseGalleryImages.findIndex((img) => img.url === url);
    setActiveImgIdx(imgIdx !== -1 ? imgIdx : 0);
  };

  const handleSelectLinkedColor = (idx: number) => {
    setSelectedColorIdx(idx);
    setActiveImgIdx(0);
  };

  return (
    <div className="grid grid-cols-1 gap-7 sm:gap-12 lg:grid-cols-12">
      {/* Full Multi-Photo Gallery (all product & linked-color photos preloaded) */}
      <div className="lg:col-span-6">
        <ProductGallery
          images={activeGalleryImages}
          productName={
            selectedColor ? `${product.name} — ${selectedColor.name}` : product.name
          }
          editionBadge={product.editionBadge}
          activeIdx={activeImgIdx}
          onActiveIdxChange={setActiveImgIdx}
          preloadUrls={allPreloadUrls}
        />
      </div>

      {/* Product Details (title, price, description stay fixed when switching colors) */}
      <div className="flex flex-col justify-center lg:col-span-6">
        <div className="flex flex-wrap items-center gap-3 text-[10px] uppercase tracking-[0.2em] text-brand">
          <span>{product.collection?.name || 'Handwoven Edit'}</span>
          {product.sku ? (
            <>
              <span className="text-stone-border">•</span>
              <span className="font-num text-stone-muted">SKU: {product.sku}</span>
            </>
          ) : null}
        </div>

        <h1 className="mt-3 font-serif text-4xl font-normal text-espresso sm:text-5xl">
          {product.name}
        </h1>
        {product.nameNp ? (
          <p className="mt-1 font-nepali text-base text-brand/80">
            {product.nameNp}
          </p>
        ) : null}

        {/* NPR Price + Cutted Discounted Price */}
        <div className="mt-6 flex flex-wrap items-baseline gap-3 border-y border-stone-border py-4">
          <span className="font-num text-2xl font-semibold tracking-tight text-brand sm:text-3xl">
            {formatNpr(product.priceNpr)}
          </span>
          {product.unit ? (
            <span className="text-xs text-stone-muted">/ {product.unit}</span>
          ) : null}
          {product.compareAtPriceNpr &&
          product.compareAtPriceNpr > product.priceNpr ? (
            <>
              <span className="font-num text-base text-stone-muted line-through sm:text-lg">
                {formatNpr(product.compareAtPriceNpr)}
              </span>
              <span className="font-num bg-brand-soft px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-brand">
                Save {discount}% ({formatNpr(savedAmount)})
              </span>
            </>
          ) : null}
        </div>

        {product.colorsJson && product.colorsJson.length > 0 ? (
          <div className="mt-5">
            <p className="text-[10px] uppercase tracking-[0.18em] text-stone-muted">
              {hasInteractiveColors
                ? selectedColor
                  ? `Color: ${selectedColor.name}`
                  : 'Available Colors — Select to preview'
                : 'Available Colors'}
            </p>
            <div className="mt-2 flex flex-wrap gap-2.5">
              {product.colorsJson.map((color, idx) => {
                const mode = resolveColorMode(color);

                if (mode === 'photo' && color.imageUrl) {
                  const isActivePhoto =
                    selectedColorIdx === idx ||
                    (selectedColorIdx === null && activeImgUrl === color.imageUrl);
                  return (
                    <button
                      key={`${color.hex}-${color.name}-${idx}`}
                      type="button"
                      onClick={() => handleSelectColorPhoto(idx, color.imageUrl!)}
                      aria-pressed={isActivePhoto}
                      title={`Preview ${color.name}`}
                      className={`inline-flex items-center gap-2 border px-2 py-1.5 text-xs transition ${
                        isActivePhoto
                          ? 'border-brand bg-brand-soft/40 font-medium text-brand ring-1 ring-brand'
                          : 'border-stone-border bg-white text-espresso hover:border-brand hover:text-brand'
                      }`}
                    >
                      <span
                        className={`h-5 w-5 flex-shrink-0 rounded-full border border-stone-border/80 ${
                          isActivePhoto
                            ? 'ring-2 ring-brand ring-offset-1'
                            : 'ring-1 ring-black/5'
                        }`}
                        style={{ backgroundColor: color.hex }}
                        aria-hidden="true"
                      />
                      <img
                        src={optimizeImageUrl(color.imageUrl, 80)}
                        alt={color.name}
                        loading="eager"
                        decoding="async"
                        className="h-5 w-5 flex-shrink-0 rounded-sm border border-stone-border/60 object-cover"
                      />
                      <span>{color.name}</span>
                    </button>
                  );
                }

                if (mode === 'link') {
                  const hasInPlacePhotos = Boolean(
                    (color.linkedProductImages &&
                      color.linkedProductImages.length > 0) ||
                      color.linkedProductImageUrl,
                  );
                  const isCurrent = selectedColorIdx === idx;
                  const thumbUrl =
                    color.linkedProductImages?.[0]?.url ||
                    color.linkedProductImageUrl ||
                    null;

                  if (hasInPlacePhotos) {
                    return (
                      <button
                        key={`${color.hex}-${color.name}-${idx}`}
                        type="button"
                        onClick={() => handleSelectLinkedColor(idx)}
                        aria-pressed={isCurrent}
                        title={`Switch to ${color.name}`}
                        className={`inline-flex items-center gap-2 border px-2 py-1.5 text-xs transition ${
                          isCurrent
                            ? 'border-brand bg-brand-soft/40 font-medium text-brand ring-1 ring-brand'
                            : 'border-stone-border bg-white text-espresso hover:border-brand hover:text-brand'
                        }`}
                      >
                        <span
                          className={`h-5 w-5 flex-shrink-0 rounded-full border border-stone-border/80 ${
                            isCurrent
                              ? 'ring-2 ring-brand ring-offset-1'
                              : 'ring-1 ring-black/5'
                          }`}
                          style={{ backgroundColor: color.hex }}
                          aria-hidden="true"
                        />
                        {thumbUrl ? (
                          <img
                            src={optimizeImageUrl(thumbUrl, 80)}
                            alt={color.name}
                            loading="eager"
                            decoding="async"
                            className="h-5 w-5 flex-shrink-0 rounded-sm border border-stone-border/60 object-cover"
                          />
                        ) : null}
                        <span>{color.name}</span>
                      </button>
                    );
                  }

                  if (color.linkedProductSlug) {
                    return (
                      <Link
                        key={`${color.hex}-${color.name}-${idx}`}
                        href={`/products/${color.linkedProductSlug}`}
                        prefetch={true}
                        title={
                          color.linkedProductName
                            ? `View ${color.linkedProductName}`
                            : `Switch to ${color.name}`
                        }
                        aria-current={isCurrent ? 'page' : undefined}
                        className={`inline-flex items-center gap-2 border px-2 py-1.5 text-xs transition ${
                          isCurrent
                            ? 'border-brand bg-brand-soft/40 font-medium text-brand ring-1 ring-brand'
                            : 'border-stone-border bg-white text-espresso hover:border-brand hover:text-brand'
                        }`}
                      >
                        <span
                          className={`h-5 w-5 flex-shrink-0 rounded-full border border-stone-border/80 ${
                            isCurrent
                              ? 'ring-2 ring-brand ring-offset-1'
                              : 'ring-1 ring-black/5'
                          }`}
                          style={{ backgroundColor: color.hex }}
                          aria-hidden="true"
                        />
                        <span>{color.name}</span>
                      </Link>
                    );
                  }
                }

                return (
                  <span
                    key={`${color.hex}-${color.name}-${idx}`}
                    className="inline-flex items-center gap-2 border border-stone-border bg-white px-2.5 py-1.5 text-xs text-espresso"
                  >
                    <span
                      className="h-5 w-5 flex-shrink-0 rounded-full border border-stone-border/80 ring-1 ring-black/5"
                      style={{ backgroundColor: color.hex }}
                      aria-hidden="true"
                    />
                    <span>{color.name}</span>
                  </span>
                );
              })}
            </div>
          </div>
        ) : null}

        {product.variantsJson && product.variantsJson.length > 0 ? (
          <div className="mt-5 space-y-3">
            {product.variantsJson.map((variant) => (
              <div key={variant.name}>
                <p className="text-[10px] uppercase tracking-[0.18em] text-stone-muted">
                  {variant.name}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {variant.values.map((val) => (
                    <span
                      key={val}
                      className="border border-stone-border bg-white px-3 py-1 text-xs text-espresso"
                    >
                      {val}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {product.shortDescription ? (
          <p className="mt-5 text-sm leading-relaxed text-espresso/90">
            {product.shortDescription}
          </p>
        ) : null}
        {product.description ? (
          <div className="mt-4 text-sm text-espresso/85">
            <RichTextRenderer html={product.description} />
          </div>
        ) : null}

        <ProductActions
          product={product}
          selectedColorName={selectedColor?.name ?? null}
        />

        {/* Specifications */}
        <dl className="mt-10 grid grid-cols-1 gap-4 border-t border-stone-border pt-6 text-xs sm:grid-cols-2">
          {product.material ? (
            <div>
              <dt className="text-[10px] uppercase tracking-[0.16em] text-stone-muted">
                Material
              </dt>
              <dd className="font-num mt-1 text-espresso">{product.material}</dd>
            </div>
          ) : null}
          {product.dimensions ? (
            <div>
              <dt className="text-[10px] uppercase tracking-[0.16em] text-stone-muted">
                Dimensions
              </dt>
              <dd className="font-num mt-1 text-espresso">{product.dimensions}</dd>
            </div>
          ) : null}
          {product.colorway ? (
            <div>
              <dt className="text-[10px] uppercase tracking-[0.16em] text-stone-muted">
                Shade / Colorway
              </dt>
              <dd className="mt-1 text-espresso">{product.colorway}</dd>
            </div>
          ) : null}
          {product.origin ? (
            <div>
              <dt className="text-[10px] uppercase tracking-[0.16em] text-stone-muted">
                Origin
              </dt>
              <dd className="mt-1 text-espresso">{product.origin}</dd>
            </div>
          ) : null}
          {product.attributesJson?.map((attr) => (
            <div key={attr.key}>
              <dt className="text-[10px] uppercase tracking-[0.16em] text-stone-muted">
                {attr.key}
              </dt>
              <dd className="mt-1 text-espresso">{attr.value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-8 grid grid-cols-2 gap-3 border-t border-stone-border pt-6 text-[11px] text-stone-muted">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-brand" />
            <span>
              {product.stockCount > 0 ? 'In Stock' : 'Out of Stock'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-brand" />
            <span>Kathmandu &amp; worldwide delivery</span>
          </div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand" />
            <span>Hand-finished fringe &amp; drape</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-brand" />
            <span>Direct atelier authenticity</span>
          </div>
        </div>
      </div>
    </div>
  );
}
