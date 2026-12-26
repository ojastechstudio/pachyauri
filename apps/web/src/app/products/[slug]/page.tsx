import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { calculateDiscountPercent, formatNpr } from '@pachyauri/types';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { JsonLd } from '@/components/JsonLd';
import { ProductCard } from '@/components/ProductCard';
import { ProductDetailView } from '@/components/ProductDetailView';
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
  const keywords = Array.from(
    new Set([
      product.name,
      ...(product.nameNp ? [product.nameNp] : []),
      ...(product.collection?.name ? [product.collection.name, `${product.collection.name} Nepal`] : []),
      ...(product.material ? [product.material] : []),
      ...(product.colorway ? [`${product.colorway} pashmina`] : []),
      ...(product.tags ?? []),
      `${product.name} price in Nepal`,
      'Pachhyauri',
      'Pachyauri',
      'Nepali Pashmina Shawl',
      'Pure Himalayan Pashmina Nepal',
      'Kathmandu Handwoven Shawl',
    ]),
  );

  return {
    title: cleanTitle,
    description:
      product.metaDescription ||
      product.shortDescription ||
      `Handwoven ${product.name} in Nepal. Authentic Nepali pashmina shawl priced at ${formatNpr(product.priceNpr)}.`,
    keywords,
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
    '@id': `${siteUrl}/products/${product.slug}#product`,
    name: product.name,
    sku: product.sku || undefined,
    description: product.shortDescription || product.description,
    image: product.images.map((i) => i.url),
    material: product.material || undefined,
    color: product.colorway || undefined,
    category: product.collection?.name || undefined,
    itemCondition: 'https://schema.org/NewCondition',
    brand: { '@type': 'Brand', name: 'Pachhyauri' },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'NPR',
      price: product.priceNpr,
      availability:
        product.stockCount > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      url: `${siteUrl}/products/${product.slug}`,
      seller: { '@id': `${siteUrl}/#organization` },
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

        <ProductDetailView
          product={product}
          discount={discount}
          savedAmount={savedAmount}
        />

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
