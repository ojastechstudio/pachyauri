import type { MetadataRoute } from 'next';
import { fetchCollections, fetchProducts, getSiteUrl } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const staticRoutes = [
    '',
    '/collections',
    '/products',
    '/craftsmanship',
    '/our-story',
    '/contact',
    '/care-guide',
    '/shipping-returns',
    '/privacy',
    '/terms',
  ];

  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' ? 'daily' : 'weekly',
    priority: route === '' ? 1 : 0.8,
  }));

  try {
    const [collections, products] = await Promise.all([
      fetchCollections(),
      fetchProducts(),
    ]);

    for (const col of collections) {
      entries.push({
        url: `${siteUrl}/collections/${col.slug}`,
        lastModified: new Date(col.updatedAt),
        changeFrequency: 'weekly',
        priority: 0.85,
      });
    }

    for (const prod of products) {
      entries.push({
        url: `${siteUrl}/products/${prod.slug}`,
        lastModified: new Date(prod.updatedAt),
        changeFrequency: 'weekly',
        priority: 0.9,
      });
    }
  } catch {
    // Allow build to succeed even if backend API is temporarily unreachable
  }

  return entries;
}
