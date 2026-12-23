import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { calculateDiscountPercent, formatNpr } from '@pachyauri/types';
import { CheckCircle2, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd } from '@/components/JsonLd';
import { ProductActions } from '@/components/ProductActions';
import { ProductCard } from '@/components/ProductCard';
import { ProductGallery } from '@/components/ProductGallery';
import { RichTextRenderer } from '@/components/RichTextRenderer';
import { fetchProductBySlug, getSiteUrl } from '@/lib/api';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);
  if (!product) return { title: 'Piece Not Found' };

  const image = product.ogImageUrl || product.images?.[0]?.url;
  const cleanTitle = (product.metaTitle || product.name).replace(
    /\s*\|\s*Pachhyauri\s*$/i,
    '',
  );
  return {
    title: cleanTitle,
    description:
      product.metaDescription ||
      product.shortDescription ||
      `Handwoven ${product.name} in Nepal. Authentic Nepali pashmina shawl priced at ${formatNpr(product.priceNpr)}.`,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: `${cleanTitle} | Pachhyauri`,
      description: product.shortDescription || undefined,
      images: image ? [{ url: image }] : undefined,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug);
  if (!product) notFound();

  const discount = calculateDiscountPercent(
    product.priceNpr,
    product.compareAtPriceNpr,
  );
  const savedAmount =
    product.compareAtPriceNpr && product.compareAtPriceNpr > product.priceNpr
      ? product.compareAtPriceNpr - product.priceNpr
      : 0;

  const siteUrl = getSiteUrl();
  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku || undefined,
    description: product.shortDescription || product.description,
    image: product.images.map((i) => i.url),
    brand: { '@type': 'Brand', name: 'Pachhyauri' },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'NPR',
      price: product.priceNpr,
      availability:
        product.stockCount > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      url: `${siteUrl}/products/${product.slug}`,
    },
  };

  const breadcrumbs = [
    { label: 'Collections', href: '/collections' },
    ...(product.collection
      ? [
          {
            label: product.collection.name,
            href: `/collections?collection=${product.collection.slug}`,
          },
        ]
      : []),
    { label: product.name },
  ];

  return (
    <div className="bg-ivory pb-24 pt-6 sm:py-10 lg:py-16">
      <JsonLd data={productJsonLd} />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={breadcrumbs} className="mb-5 sm:mb-8" />

        <div className="grid grid-cols-1 gap-7 sm:gap-12 lg:grid-cols-12">
          {/* Full Multi-Photo Gallery */}
          <div className="lg:col-span-6">
            <ProductGallery
              images={product.images}
              productName={product.name}
              editionBadge={product.editionBadge}
            />
          </div>

          {/* Product Details */}
          <div className="flex flex-col justify-center lg:col-span-6">
            <div className="flex flex-wrap items-center gap-3 text-[10px] uppercase tracking-[0.2em] text-brand">
              <span>{product.collection?.name || 'Handwoven Edit'}</span>
              {product.sku ? (
                <>
                  <span className="text-stone-border">•</span>
                  <span className="text-stone-muted">SKU: {product.sku}</span>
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
              <span className="font-serif text-3xl font-medium text-brand">
                {formatNpr(product.priceNpr)}
              </span>
              {product.unit ? (
                <span className="text-xs text-stone-muted">/ {product.unit}</span>
              ) : null}
              {product.compareAtPriceNpr &&
              product.compareAtPriceNpr > product.priceNpr ? (
                <>
                  <span className="text-lg text-stone-muted line-through">
                    {formatNpr(product.compareAtPriceNpr)}
                  </span>
                  <span className="bg-brand-soft px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-brand">
                    Save {discount}% ({formatNpr(savedAmount)})
                  </span>
                </>
              ) : null}
            </div>

            {product.colorsJson && product.colorsJson.length > 0 ? (
              <div className="mt-5">
                <p className="text-[10px] uppercase tracking-[0.18em] text-stone-muted">
                  Available Colors
                </p>
                <div className="mt-2 flex flex-wrap gap-2.5">
                  {product.colorsJson.map((color, idx) => (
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
                  ))}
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

            <ProductActions product={product} />

            {/* Specifications */}
            <dl className="mt-10 grid grid-cols-1 gap-4 border-t border-stone-border pt-6 text-xs sm:grid-cols-2">
              {product.material ? (
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.16em] text-stone-muted">
                    Material
                  </dt>
                  <dd className="mt-1 text-espresso">{product.material}</dd>
                </div>
              ) : null}
              {product.dimensions ? (
                <div>
                  <dt className="text-[10px] uppercase tracking-[0.16em] text-stone-muted">
                    Dimensions
                  </dt>
                  <dd className="mt-1 text-espresso">{product.dimensions}</dd>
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

        {/* Related Pieces */}
        {product.related && product.related.length > 0 ? (
          <section className="mt-14 border-t border-stone-border pt-10 sm:mt-24 sm:pt-16">
            <div className="mb-6 flex items-end justify-between sm:mb-8">
              <div>
                <h2 className="font-serif text-3xl font-normal text-espresso sm:text-4xl">
                  Companion Pieces
                </h2>
              </div>
              <Link href="/collections" className="text-xs text-brand hover:underline">
                View all
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
              {product.related.map((rel) => (
                <ProductCard key={rel.id} product={rel} variant="curated" />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
