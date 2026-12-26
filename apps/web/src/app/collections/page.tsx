import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { CollectionsExplorer } from '@/components/CollectionsExplorer';
import { JsonLd } from '@/components/JsonLd';
import { fetchCollections, fetchProductsPaginated, getSiteUrl } from '@/lib/api';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Collections — Pashmina Shawls, Bridal Wraps & Stoles Nepal',
  description:
    'Explore Pachhyauri (Pachyauri) 100% pure Himalayan & Chyangra pashmina shawls, bridal wraps, embroidered shawls, daily stoles, men’s wraps, and gift boxes in Nepal. Filter by category, check NPR prices, and order via WhatsApp.',
  alternates: { canonical: '/collections' },
};

export default async function CollectionsPage({
  searchParams,
}: {
  searchParams: Promise<{
    collection?: string;
    priceSort?: string;
    dateSort?: string;
    search?: string;
    signature?: string;
    curated?: string;
    page?: string;
  }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);

  const [initialData, collections] = await Promise.all([
    fetchProductsPaginated({
      collection: sp.collection,
      priceSort: sp.priceSort,
      dateSort: sp.dateSort,
      search: sp.search,
      signature: sp.signature === 'true',
      curated: sp.curated === 'true',
      page,
      limit: 20,
    }),
    fetchCollections(),
  ]);

  const activeCollection = sp.collection
    ? collections.find((c) => c.slug === sp.collection)
    : undefined;

  const heading = sp.search
    ? `Search: “${sp.search}”`
    : sp.curated === 'true'
      ? 'Curated Editions'
      : sp.signature === 'true'
        ? 'Signature Pieces'
        : activeCollection
          ? activeCollection.name
          : 'Collections';

  const breadcrumbs =
    heading === 'Collections'
      ? [{ label: 'Collections' }]
      : [{ label: 'Collections', href: '/collections' }, { label: heading }];

  const siteUrl = getSiteUrl();
  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: heading,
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
        <Breadcrumbs items={breadcrumbs} />

        <div className="mb-6 mt-4 flex flex-col justify-between gap-3 border-b border-stone-border pb-6 sm:mb-10 sm:mt-6 sm:gap-4 sm:pb-8 md:flex-row md:items-end">
          <div>
            <h1 className="font-serif text-3xl font-normal text-espresso sm:text-5xl lg:text-6xl">
              {heading}
            </h1>
            <p className="mt-2 max-w-xl text-xs text-stone-muted sm:mt-3 sm:text-sm">
              {activeCollection?.description ||
                'All handwoven pieces crafted in small batches in Nepal. Filter by category, sort by price or arrival date, and order directly via WhatsApp.'}
            </p>
          </div>
          <p className="text-[11px] text-stone-muted sm:text-xs">
            Prices shown in Nepali Rupees (NPR)
          </p>
        </div>

        <CollectionsExplorer
          initialData={initialData}
          collections={collections}
          basePath="/collections"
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
