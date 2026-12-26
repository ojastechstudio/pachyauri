import { formatNpr } from '@pachyauri/types';
import {
  fetchCollections,
  fetchProducts,
  fetchSiteConfig,
  getSiteUrl,
} from '@/lib/api';

export const dynamic = 'force-dynamic';

const GOOGLE_MAPS_URL = 'https://share.google/8tzae2TxgQYgw7k5t';

export async function GET() {
  const siteUrl = getSiteUrl();
  const [siteConfig, collections, products] = await Promise.all([
    fetchSiteConfig(),
    fetchCollections(),
    fetchProducts(),
  ]);

  const socials = (siteConfig.socialLinksJson ?? [])
    .filter((s) => s.url?.trim())
    .map((s) => `- ${s.platform}: ${s.url.trim()}`);

  const lines: string[] = [
    `# ${siteConfig.brandNameEn} (${siteConfig.brandNameNp})`,
    '',
    `> ${siteConfig.defaultMetaDescription}`,
    '',
    '## About',
    `- Website: ${siteUrl}`,
    `- Location: ${siteConfig.address || 'Kathmandu, Nepal'}`,
    `- Email: ${siteConfig.contactEmail}`,
    `- Phone / WhatsApp: ${siteConfig.contactPhone}`,
    `- Google Maps: ${GOOGLE_MAPS_URL}`,
    `- Currency: NPR (Nepali Rupees)`,
    `- Ordering: Direct via WhatsApp from any product page`,
    '',
  ];

  if (socials.length > 0) {
    lines.push('## Social Profiles', ...socials, '');
  }

  lines.push(
    '## Key Pages',
    `- [Home](${siteUrl}/)`,
    `- [Collections](${siteUrl}/collections)`,
    `- [All Products](${siteUrl}/products)`,
    `- [Craftsmanship](${siteUrl}/craftsmanship)`,
    `- [Our Story](${siteUrl}/our-story)`,
    `- [Care Guide](${siteUrl}/care-guide)`,
    `- [Shipping & Returns](${siteUrl}/shipping-returns)`,
    `- [Contact](${siteUrl}/contact)`,
    `- [Sitemap](${siteUrl}/sitemap.xml)`,
    '',
  );

  if (collections.length > 0) {
    lines.push('## Collections');
    for (const col of collections) {
      const desc = col.description ? ` — ${col.description.trim()}` : '';
      lines.push(`- [${col.name}](${siteUrl}/collections/${col.slug})${desc}`);
    }
    lines.push('');
  }

  if (products.length > 0) {
    lines.push('## Products');
    for (const prod of products) {
      const details = [
        formatNpr(prod.priceNpr),
        prod.material?.trim(),
        prod.dimensions?.trim(),
        prod.colorway?.trim(),
      ].filter(Boolean);
      const summary = prod.shortDescription?.trim()
        ? ` — ${prod.shortDescription.trim()}`
        : '';
      lines.push(
        `- [${prod.name}](${siteUrl}/products/${prod.slug}) (${details.join(' | ')})${summary}`,
      );
    }
    lines.push('');
  }

  return new Response(lines.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
    },
  });
}
