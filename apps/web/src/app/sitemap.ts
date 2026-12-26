import type { MetadataRoute } from 'next';
import { fetchCollections, fetchProducts, getSiteUrl } from '@/lib/api';

export const dynamic = 'force-dynamic';

function safeDate(value?: string | Date | null): Date {
  if (!value) return new Date();
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function absoluteHttpUrl(siteUrl: string, raw?: string | null): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return `${siteUrl}${trimmed}`;
  return null;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();
  const staticRoutes: Array<{
    route: string;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
    priority: number;
  }> = [
    { route: '', changeFrequency: 'daily', priority: 1 },
    { route: '/collections', changeFrequency: 'daily', priority: 0.95 },
    { route: '/products', changeFrequency: 'daily', priority: 0.95 },
    { route: '/craftsmanship', changeFrequency: 'weekly', priority: 0.8 },
    { route: '/our-story', changeFrequency: 'weekly', priority: 0.8 },
    { route: '/contact', changeFrequency: 'monthly', priority: 0.8 },
    { route: '/care-guide', changeFrequency: 'monthly', priority: 0.7 },
    { route: '/shipping-returns', changeFrequency: 'monthly', priority: 0.7 },
    { route: '/privacy', changeFrequency: 'yearly', priority: 0.4 },
    { route: '/terms', changeFrequency: 'yearly', priority: 0.4 },
  ];

  const entries: MetadataRoute.Sitemap = staticRoutes.map((item) => ({
    url: `${siteUrl}${item.route}`,
    lastModified: now,
    changeFrequency: item.changeFrequency,
    priority: item.priority,
  }));

  try {
    const [collections, products] = await Promise.all([
      fetchCollections(),
      fetchProducts(),
    ]);

    for (const col of collections) {
      const colImg = absoluteHttpUrl(siteUrl, col.ogImageUrl || col.imageUrl);
      entries.push({
        url: `${siteUrl}/collections/${col.slug}`,
        lastModified: safeDate(col.updatedAt),
        changeFrequency: 'weekly',
        priority: 0.85,
        ...(colImg ? { images: [colImg] } : {}),
      });
    }

    for (const prod of products) {
      const prodImages = Array.from(
        new Set(
          [
            ...(prod.images ?? []).map((img) =>
              absoluteHttpUrl(siteUrl, img.url),
            ),
            absoluteHttpUrl(siteUrl, prod.ogImageUrl),
          ].filter((u): u is string => Boolean(u)),
        ),
      );
      entries.push({
        url: `${siteUrl}/products/${prod.slug}`,
        lastModified: safeDate(prod.updatedAt),
        changeFrequency: 'weekly',
        priority: 0.9,
        ...(prodImages.length > 0 ? { images: prodImages } : {}),
      });
    }
  } catch {
    // Allow build to succeed even if backend API is temporarily unreachable
  }

  return entries;
}
