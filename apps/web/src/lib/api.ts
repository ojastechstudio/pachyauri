import {
  DEFAULT_SITE_COPY,
  type CollectionDto,
  type HomePayloadDto,
  type PageContentDto,
  type PaginatedResponse,
  type ProductDto,
  type SiteConfigDto,
  type SiteCopyDto,
} from '@pachyauri/types';

export function getServerApiBase(): string {
  return (
    process.env.API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_BASE_URL ||
    'http://localhost:4000/api/v1'
  ).replace(/\/$/, '');
}

export function getPublicApiBase(): string {
  return (
    process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000/api/v1'
  ).replace(/\/$/, '');
}

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(
    /\/$/,
    '',
  );
}

export function resolveSiteCopy(siteConfig?: SiteConfigDto | null): SiteCopyDto {
  return {
    ...DEFAULT_SITE_COPY,
    ...(siteConfig?.copyJson ?? {}),
  };
}

async function serverFetch<T>(path: string): Promise<T> {
  const url = `${getServerApiBase()}${path}`;
  const res = await fetch(url, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`API error ${res.status} for ${path}`);
  }
  return res.json() as Promise<T>;
}

export const FALLBACK_SITE_CONFIG: SiteConfigDto = {
  id: 'fallback',
  brandNameEn: 'Pachhyauri',
  brandNameNp: 'पछ्यौरी',
  taglineEn: 'The warm heart.',
  taglineNp: 'न्यानो स्पर्श..',
  logoEnglishUrl: '/images/logo_english.jpeg',
  logoNepaliUrl: '/images/logo_nepali.jpeg',
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '9779800000000',
  contactEmail: 'care@pachyauri.com',
  contactPhone: '+977 980-0000000',
  address: 'Kathmandu, Nepal',
  instagramUrl: null,
  facebookUrl: null,
  defaultMetaTitle: 'Pachhyauri — Handwoven Nepali Pashmina & Wraps',
  defaultMetaDescription:
    'Fine Nepali pashmina shawls, bridal wraps, and handcrafted stoles woven slowly on traditional handlooms in Nepal.',
  ogImageUrl: null,
  copyJson: DEFAULT_SITE_COPY,
  updatedAt: new Date().toISOString(),
};

export async function fetchSiteConfig(): Promise<SiteConfigDto> {
  try {
    const data = await serverFetch<SiteConfigDto | null>('/site-config');
    return data ?? FALLBACK_SITE_CONFIG;
  } catch {
    return FALLBACK_SITE_CONFIG;
  }
}

export async function fetchHome(): Promise<HomePayloadDto | null> {
  try {
    return await serverFetch<HomePayloadDto>('/home');
  } catch {
    return null;
  }
}

export async function fetchCollections(): Promise<CollectionDto[]> {
  try {
    return await serverFetch<CollectionDto[]>('/collections');
  } catch {
    return [];
  }
}

export async function fetchCollectionBySlug(
  slug: string,
): Promise<(CollectionDto & { products: ProductDto[] }) | null> {
  try {
    return await serverFetch<CollectionDto & { products: ProductDto[] }>(
      `/collections/${encodeURIComponent(slug)}`,
    );
  } catch {
    return null;
  }
}

export async function fetchProducts(params?: {
  collection?: string;
  signature?: boolean;
  curated?: boolean;
  search?: string;
  sort?: string;
  priceSort?: string;
  dateSort?: string;
}): Promise<ProductDto[]> {
  try {
    const qs = new URLSearchParams();
    if (params?.collection) qs.set('collection', params.collection);
    if (params?.signature) qs.set('signature', 'true');
    if (params?.curated) qs.set('curated', 'true');
    if (params?.search) qs.set('search', params.search);
    if (params?.sort) qs.set('sort', params.sort);
    if (params?.priceSort) qs.set('priceSort', params.priceSort);
    if (params?.dateSort) qs.set('dateSort', params.dateSort);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return await serverFetch<ProductDto[]>(`/products${suffix}`);
  } catch {
    return [];
  }
}

export async function fetchProductsPaginated(params?: {
  collection?: string;
  signature?: boolean;
  curated?: boolean;
  search?: string;
  priceSort?: string;
  dateSort?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedResponse<ProductDto>> {
  const page = Math.max(1, params?.page ?? 1);
  const limit = params?.limit ?? 20;
  try {
    const qs = new URLSearchParams();
    if (params?.collection) qs.set('collection', params.collection);
    if (params?.signature) qs.set('signature', 'true');
    if (params?.curated) qs.set('curated', 'true');
    if (params?.search) qs.set('search', params.search);
    if (params?.priceSort) qs.set('priceSort', params.priceSort);
    if (params?.dateSort) qs.set('dateSort', params.dateSort);
    qs.set('page', String(page));
    qs.set('limit', String(limit));
    return await serverFetch<PaginatedResponse<ProductDto>>(
      `/products/paginated?${qs.toString()}`,
    );
  } catch {
    return { items: [], total: 0, page, limit, totalPages: 1 };
  }
}

export async function fetchProductBySlug(
  slug: string,
): Promise<(ProductDto & { related: ProductDto[] }) | null> {
  try {
    return await serverFetch<ProductDto & { related: ProductDto[] }>(
      `/products/${encodeURIComponent(slug)}`,
    );
  } catch {
    return null;
  }
}

export async function fetchPageBySlug(slug: string): Promise<PageContentDto | null> {
  try {
    return await serverFetch<PageContentDto>(`/pages/${encodeURIComponent(slug)}`);
  } catch {
    return null;
  }
}
