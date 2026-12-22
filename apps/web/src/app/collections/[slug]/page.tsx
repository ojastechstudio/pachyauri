import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { CollectionsExplorer } from '@/components/CollectionsExplorer';
import { JsonLd } from '@/components/JsonLd';
import {
  fetchCollectionBySlug,
  fetchCollections,
  fetchProductsPaginated,
  getSiteUrl,
} from '@/lib/api';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const col = await fetchCollectionBySlug(slug);
  if (!col) return { title: 'Collection Not Found' };
  const cleanTitle = (col.metaTitle || col.name).replace(
    /\s*\|\s*Pachhyauri\s*$/i,
    '',
  );
  return {
    title: cleanTitle,
    description:
      col.metaDescription ||
      col.description ||
      `Explore ${col.name} by Pachhyauri — handwoven Nepali pashmina and shawls in Nepal.`,
    alternates: { canonical: `/collections/${col.slug}` },
    openGraph: {
      title: `${cleanTitle} | Pachhyauri`,
      description: col.metaDescription || col.description || undefined,
      images: [{ url: col.ogImageUrl || col.imageUrl }],
    },
  };
}

export default async function CollectionDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    priceSort?: string;
    dateSort?: string;
    search?: string;
    page?: string;
  }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page) || 1);

  const [col, allCollections, initialData] = await Promise.all([
    fetchCollectionBySlug(slug),
    fetchCollections(),
    fetchProductsPaginated({
      collection: slug,
      priceSort: sp.priceSort,
      dateSort: sp.dateSort,
      search: sp.search,
      page,
      limit: 20,
    }),
  ]);
  if (!col) notFound();

  const siteUrl = getSiteUrl();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: col.name,
    description: col.description,
    url: `${siteUrl}/collections/${col.slug}`,
  };

  return (
    <div className="bg-ivory py-8 sm:py-12 lg:py-18">
      <JsonLd data={jsonLd} />
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs
          items={[
            { label: 'Collections', href: '/collections' },
            { label: col.name },
          ]}
        />

        <div className="mb-8 mt-6 grid grid-cols-1 items-center gap-6 border-b border-stone-border pb-8 sm:mt-8 sm:gap-10 sm:pb-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h1 className="font-serif text-4xl font-normal text-espresso sm:text-5xl lg:text-6xl">
              {col.name}
            </h1>
            {col.nameNp ? (
              <p className="mt-1 font-nepali text-base text-brand/80">{col.nameNp}</p>
            ) : null}
            {col.description ? (
              <p className="mt-3 max-w-lg text-xs leading-relaxed text-stone-muted sm:mt-4 sm:text-sm">
                {col.description}
              </p>
            ) : null}
          </div>
          <div className="lg:col-span-6">
            <div className="aspect-[16/9] overflow-hidden border border-stone-border bg-stone-linen">
              <img
                src={col.imageUrl}
                alt={col.name}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

        <CollectionsExplorer
          initialData={initialData}
          collections={allCollections}
          basePath="/collections"
          initialCollection={slug}
          initialPriceSort={sp.priceSort || ''}
          initialDateSort={sp.dateSort || ''}
          initialSearch={sp.search || ''}
        />
      </div>
    </div>
  );
}
