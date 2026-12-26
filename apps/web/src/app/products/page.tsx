import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { CollectionsExplorer } from '@/components/CollectionsExplorer';
import { JsonLd } from '@/components/JsonLd';
import { fetchCollections, fetchProductsPaginated, getSiteUrl } from '@/lib/api';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'All Pashmina Shawls, Wraps & Stoles in Nepal',
  description:
    'Browse all handwoven Nepali pashmina shawls, 100% pure Himalayan cashmere wraps, bridal shawls, embroidered shawls, stoles, and gift sets in NPR. Direct Kathmandu atelier & WhatsApp ordering.',
  alternates: { canonical: '/products' },
};

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    collection?: string;
    signature?: string;
    curated?: string;
    search?: string;
    priceSort?: string;
    dateSort?: string;
    page?: string;
  }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);

  const [initialData, collections] = await Promise.all([
    fetchProductsPaginated({
      collection: sp.collection,
      signature: sp.signature === 'true',
      curated: sp.curated === 'true',
      search: sp.search,
      priceSort: sp.priceSort,
      dateSort: sp.dateSort,
      page,
      limit: 20,
    }),
    fetchCollections(),
  ]);

  const title = sp.search
    ? `Search: “${sp.search}”`
    : sp.signature === 'true'
      ? 'Signature Pieces'
      : sp.curated === 'true'
        ? 'Curated Editions'
        : 'All Pieces';

  const siteUrl = getSiteUrl();
  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: title,
    itemListElement: initialData.items.map((p, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      url: `${siteUrl}/products/${p.slug}`,
      name: p.name,
    })),
  };

  return (
    <div className="bg-ivory py-8 sm:py-12 lg:py-20">
      <JsonLd data={itemListJsonLd} />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: title }]} />

        <div className="mb-6 mt-4 flex flex-col justify-between gap-3 border-b border-stone-border pb-6 sm:mb-10 sm:mt-6 sm:gap-4 sm:pb-8 md:flex-row md:items-end">
          <div>
            <h1 className="font-serif text-3xl font-normal text-espresso sm:text-5xl lg:text-6xl">
              {title}
            </h1>
            <p className="mt-2 max-w-xl text-xs text-stone-muted sm:mt-3 sm:text-sm">
              Showing 20 pieces per page with category filters, price &amp; date sorting, and search.
            </p>
          </div>
          <p className="text-[11px] text-stone-muted sm:text-xs">
            Prices shown in Nepali Rupees (NPR)
          </p>
        </div>

        <CollectionsExplorer
          initialData={initialData}
          collections={collections}
          basePath="/products"
          initialCollection={sp.collection || ''}
          initialPriceSort={sp.priceSort || ''}
          initialDateSort={sp.dateSort || ''}
          initialSearch={sp.search || ''}
          initialSignature={sp.signature === 'true'}
          initialCurated={sp.curated === 'true'}
        />
      </div>
    </div>
  );
}
