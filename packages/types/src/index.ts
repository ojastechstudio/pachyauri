export interface SocialLinkDto {
  platform: string;
  url: string;
  label?: string | null;
}

export interface OwnerProfileDto {
  eyebrow?: string;
  headingHtml: string;
  name: string;
  role: string;
  photoUrl: string;
  bioHtml: string;
  socials: SocialLinkDto[];
}

export const SOCIAL_PLATFORM_OPTIONS = [
  'Instagram',
  'Facebook',
  'TikTok',
  'YouTube',
  'LinkedIn',
  'X / Twitter',
  'Pinterest',
  'Website',
] as const;

export const DEFAULT_BUSINESS_SOCIALS: SocialLinkDto[] = [
  { platform: 'Instagram', url: 'https://instagram.com/pachhyauri', label: '@pachhyauri' },
  { platform: 'Facebook', url: 'https://facebook.com/pachhyauri', label: 'Pachhyauri' },
];

export const DEFAULT_OWNER_PROFILE: OwnerProfileDto = {
  eyebrow: 'Behind the Loom',
  headingHtml: 'The Hands &amp; Heart <span style="color: #7D1010"><em>Behind Pachhyauri</em></span>',
  name: 'Founder Name',
  role: 'Founder & Creative Director',
  photoUrl:
    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=900&q=85',
  bioHtml:
    '<p>Born out of a deep love for Nepali handloom heritage, <strong>Pachhyauri</strong> was started to bring honest, heirloom-grade Himalayan pashmina directly from family workshops in Kathmandu to wardrobes around the world.</p><p>Every piece is personally reviewed for drape, colour depth, and hand-finished fringe — ensuring you receive genuine warmth woven to be kept for decades.</p>',
  socials: [
    { platform: 'Instagram', url: 'https://instagram.com', label: 'Instagram' },
    { platform: 'LinkedIn', url: 'https://linkedin.com', label: 'LinkedIn' },
  ],
};

export interface HeroSlideDto {
  id: string;
  imageUrl: string;
  title: string;
  subtitle?: string | null;
  href?: string | null;
}

export interface CollageImageDto {
  url: string;
  altText?: string | null;
  caption?: string | null;
}

export interface ReelItemDto {
  title: string;
  videoUrl: string;
  thumbnailUrl?: string | null;
  caption?: string | null;
}

export interface SiteCopyDto {
  collectionsHeadingHtml: string;
  collectionsSubtitleHtml: string;
  craftsmanshipHeadingHtml: string;
  craftsmanshipBlurbHtml: string;
  craftsmanshipCtaLabel: string;
  signatureHeadingHtml: string;
  signatureBlurbHtml: string;
  signatureCtaLabel: string;
  curatedHeadingHtml: string;
  curatedSubtitleHtml: string;
  curatedCtaLabel: string;
  footerTaglineHtml: string;
  footerNewsletterHeading: string;
  footerNewsletterSubtext: string;
  orderNowLabel: string;
  addToCartLabel: string;
  viewAllLabel: string;
  whatsappCtaLabel: string;
}

export const BRAND_COLOR_SWATCHES = [
  { name: 'Primary Crimson', hex: '#7D1010' },
  { name: 'Brand Dark', hex: '#5C0B0B' },
  { name: 'Brand Light', hex: '#9B1B1B' },
  { name: 'Espresso Dark', hex: '#1C1110' },
  { name: 'Antique Gold', hex: '#B89B72' },
  { name: 'Soft Gold', hex: '#C9B18B' },
  { name: 'Warm Ivory', hex: '#FAF7F4' },
  { name: 'Stone Muted', hex: '#7B6F66' },
] as const;

export const DEFAULT_SITE_COPY: SiteCopyDto = {
  collectionsHeadingHtml: 'Collections',
  collectionsSubtitleHtml: 'Curated handloom weaves made in small batches in Nepal.',
  craftsmanshipHeadingHtml: 'Craftsmanship',
  craftsmanshipBlurbHtml:
    'From the first thread to the final fringe, the hand of the maker is always present.',
  craftsmanshipCtaLabel: 'Explore our craft',
  signatureHeadingHtml:
    'Signature <span style="color: #7D1010"><em>Pieces</em></span>',
  signatureBlurbHtml:
    'Six pieces that capture what we love about pashmina: a soft drape, a little weight, and warmth without bulk.',
  signatureCtaLabel: 'Explore Signature Pieces',
  curatedHeadingHtml: 'Curated Editions',
  curatedSubtitleHtml:
    'Small runs for special occasions, thoughtful gifts, and everyday wear.',
  curatedCtaLabel: 'View All Pieces',
  footerTaglineHtml: 'Handwoven in Nepal. Made to be kept.',
  footerNewsletterHeading: 'Letters from Pachhyauri',
  footerNewsletterSubtext:
    'New collections, notes from the makers, and care tips.',
  orderNowLabel: 'Order Now',
  addToCartLabel: 'Add to Cart',
  viewAllLabel: 'View All',
  whatsappCtaLabel: 'Chat on WhatsApp',
};

export interface SiteConfigDto {
  id: string;
  brandNameEn: string;
  brandNameNp: string;
  taglineEn: string;
  taglineNp: string;
  logoEnglishUrl: string;
  logoNepaliUrl: string;
  whatsappNumber: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  instagramUrl?: string | null;
  facebookUrl?: string | null;
  defaultMetaTitle: string;
  defaultMetaDescription: string;
  ogImageUrl?: string | null;
  copyJson?: SiteCopyDto | null;
  socialLinksJson?: SocialLinkDto[] | null;
  ownerProfileJson?: OwnerProfileDto | null;
  updatedAt: string;
}

export interface HeroSectionDto {
  id: string;
  eyebrow: string;
  headlineLine1: string;
  headlineLine2Italic: string;
  headlineHtml?: string | null;
  subtitle: string;
  subtitleHtml?: string | null;
  ctaLabel: string;
  ctaHref: string;
  leftImageUrl: string;
  leftCaption: string;
  rightImageUrl: string;
  rightCaption: string;
  tickerText: string;
  slidesJson?: HeroSlideDto[] | null;
  updatedAt: string;
}

export interface CraftsmanshipStepDto {
  id: string;
  stepNumber: string;
  title: string;
  description?: string | null;
  displayOrder: number;
}

export interface CollectionDto {
  id: string;
  slug: string;
  name: string;
  nameNp?: string | null;
  description?: string | null;
  imageUrl: string;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: number;
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImageUrl?: string | null;
  productCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImageDto {
  id: string;
  productId: string;
  url: string;
  cloudinaryPublicId?: string | null;
  altText?: string | null;
  displayOrder: number;
}

export type ProductStatus = 'ACTIVE' | 'DRAFT' | 'ARCHIVED';

export interface ProductVariantOptionDto {
  name: string;
  values: string[];
}

export interface ProductAttributeDto {
  key: string;
  value: string;
}

export type ProductColorActionMode = 'display' | 'link' | 'photo';

export interface ProductColorOptionDto {
  name: string;
  hex: string;
  mode?: ProductColorActionMode;
  linkedProductId?: string | null;
  linkedProductSlug?: string | null;
  linkedProductName?: string | null;
  linkedProductImageUrl?: string | null;
  linkedProductImages?: ProductImageDto[];
  imageUrl?: string | null;
}

export interface ProductDto {
  id: string;
  slug: string;
  sku?: string | null;
  name: string;
  nameNp?: string | null;
  priceNpr: number;
  compareAtPriceNpr?: number | null;
  currency?: string | null;
  unit?: string | null;
  status?: ProductStatus;
  tags?: string[] | null;
  colorsJson?: ProductColorOptionDto[] | null;
  variantsJson?: ProductVariantOptionDto[] | null;
  attributesJson?: ProductAttributeDto[] | null;
  shortDescription?: string | null;
  description?: string | null;
  material?: string | null;
  dimensions?: string | null;
  origin?: string | null;
  careInstructions?: string | null;
  colorway?: string | null;
  editionBadge?: string | null;
  showInCollections?: boolean;
  isSignature: boolean;
  isCurated: boolean;
  isActive: boolean;
  stockCount: number;
  displayOrder: number;
  collectionId?: string | null;
  collection?: CollectionDto | null;
  images: ProductImageDto[];
  metaTitle?: string | null;
  metaDescription?: string | null;
  ogImageUrl?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PageContentDto {
  id: string;
  slug: string;
  title: string;
  eyebrow?: string | null;
  subtitle?: string | null;
  bodyMarkdown: string;
  heroImageUrl?: string | null;
  collageImagesJson?: CollageImageDto[] | null;
  reelsJson?: ReelItemDto[] | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  updatedAt: string;
}

export type EnquiryType = 'WHATSAPP_BOOKING' | 'CONTACT';
export type EnquiryStatus = 'NEW' | 'CONTACTED' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';

export interface EnquiryItemDto {
  productId?: string;
  slug?: string;
  productUrl?: string;
  name: string;
  sku?: string;
  quantity: number;
  priceNpr: number;
  compareAtPriceNpr?: number | null;
  imageUrl?: string;
}

export interface EnquiryDto {
  id: string;
  orderCode?: string | null;
  type: EnquiryType;
  customerName: string;
  phone?: string | null;
  email?: string | null;
  subject?: string | null;
  message?: string | null;
  deliveryAddress?: string | null;
  itemsJson?: EnquiryItemDto[] | null;
  totalNpr?: number | null;
  status: EnquiryStatus;
  adminNotes?: string | null;
  whatsappUrl?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NewsletterSubscriberDto {
  id: string;
  email: string;
  status: string;
  subscribedAt: string;
}

export interface HomePayloadDto {
  siteConfig: SiteConfigDto;
  hero: HeroSectionDto;
  craftsmanshipSteps: CraftsmanshipStepDto[];
  collections: CollectionDto[];
  collectionProducts?: ProductDto[];
  signatureProducts: ProductDto[];
  curatedProducts: ProductDto[];
}

export interface AdminStatsDto {
  totalProducts: number;
  activeProducts: number;
  totalCollections: number;
  totalEnquiries: number;
  newEnquiries: number;
  whatsappBookings: number;
  totalSubscribers: number;
  recentEnquiries: EnquiryDto[];
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type AdminRole = 'SUPERADMIN' | 'STORE_ADMIN';

export interface AdminPermissionsDto {
  viewDashboard: boolean;
  manageProducts: boolean;
  manageCollections: boolean;
  manageEnquiries: boolean;
  managePages: boolean;
  manageSubscribers: boolean;
  manageSettings: boolean;
  uploadMedia: boolean;
}

export const ALL_PERMISSIONS_TRUE: AdminPermissionsDto = {
  viewDashboard: true,
  manageProducts: true,
  manageCollections: true,
  manageEnquiries: true,
  managePages: true,
  manageSubscribers: true,
  manageSettings: true,
  uploadMedia: true,
};

export const DEFAULT_STORE_ADMIN_PERMISSIONS: AdminPermissionsDto = {
  viewDashboard: true,
  manageProducts: true,
  manageCollections: true,
  manageEnquiries: true,
  managePages: false,
  manageSubscribers: false,
  manageSettings: false,
  uploadMedia: true,
};

export const PERMISSION_LABELS: Array<{
  key: keyof AdminPermissionsDto;
  label: string;
  description: string;
}> = [
    {
      key: 'viewDashboard',
      label: 'Dashboard Overview',
      description: 'View KPI stats & recent bookings summary',
    },
    {
      key: 'manageProducts',
      label: 'Products & Pricing',
      description: 'Create, edit, delete, reorder & price products',
    },
    {
      key: 'manageCollections',
      label: 'Collections',
      description: 'Create, edit, delete & reorder collections',
    },
    {
      key: 'manageEnquiries',
      label: 'Enquiries & Bookings',
      description: 'View WhatsApp bookings, update status & notes',
    },
    {
      key: 'managePages',
      label: 'Pages, Collage & Reels',
      description: 'Edit Craftsmanship, Our Story, Privacy & Terms',
    },
    {
      key: 'manageSubscribers',
      label: 'Newsletter Subscribers',
      description: 'View subscribed customer emails',
    },
    {
      key: 'manageSettings',
      label: 'Site Copy, Hero & Socials',
      description: 'Edit hero slider, founder bio, brand copy & socials',
    },
    {
      key: 'uploadMedia',
      label: 'Media Upload',
      description: 'Upload photos & reel videos to Cloudinary/storage',
    },
  ];

export interface AuthUserDto {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  isActive: boolean;
  permissions: AdminPermissionsDto;
  createdAt?: string;
}

export interface LoginResponseDto {
  accessToken: string;
  user: AuthUserDto;
}

/**
 * Format an integer NPR amount cleanly, e.g. 24500 -> "Rs. 24,500"
 */
export function formatNpr(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return 'Rs. 0';
  }
  const rounded = Math.round(Number(amount));
  const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `Rs. ${formatted}`;
}

/**
 * Calculate discount percentage when compareAtPriceNpr > priceNpr.
 */
export function calculateDiscountPercent(
  priceNpr: number,
  compareAtPriceNpr?: number | null,
): number {
  const price = Number(priceNpr);
  const compare = Number(compareAtPriceNpr ?? 0);
  if (!compare || compare <= price || price < 0) {
    return 0;
  }
  return Math.round(((compare - price) / compare) * 100);
}

/**
 * Build a sanitized wa.me deep link with URL-encoded booking/enquiry message.
 */
export function buildWhatsAppUrl(phoneNumber: string, message: string): string {
  const digits = (phoneNumber || '').replace(/[^\d]/g, '') || '9779800000000';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/**
 * Build a formatted WhatsApp booking message for one or multiple products.
 */
export function buildWhatsAppBookingMessage(params: {
  items: EnquiryItemDto[];
  customerName?: string;
  phone?: string;
  deliveryAddress?: string;
  note?: string;
  enquiryId?: string;
  orderCode?: string;
  siteUrl?: string;
}): string {
  const baseUrl = (params.siteUrl || '').replace(/\/$/, '');
  const lines: string[] = ['Namaste Pachhyauri,', ''];

  const refCode =
    params.orderCode ||
    (params.enquiryId ? `PCH-${params.enquiryId.slice(0, 8).toUpperCase()}` : null);
  if (refCode) {
    lines.push(`*Order Ref:* ${refCode}`);
  }

  lines.push('', '*Selected Products:*');

  let total = 0;
  params.items.forEach((item, index) => {
    const qty = Math.max(1, item.quantity || 1);
    const lineTotal = Number(item.priceNpr) * qty;
    total += lineTotal;
    const priceLabel = formatNpr(item.priceNpr);
    const compareLabel =
      item.compareAtPriceNpr && item.compareAtPriceNpr > item.priceNpr
        ? ` (MRP ${formatNpr(item.compareAtPriceNpr)})`
        : '';
    const link =
      item.productUrl ||
      (item.slug && baseUrl ? `${baseUrl}/products/${item.slug}` : '');

    lines.push(
      `${index + 1}. *${item.name}*${item.sku ? ` [${item.sku}]` : ''} — Qty: ${qty} × ${priceLabel}${compareLabel} = *${formatNpr(lineTotal)}*`,
    );
    if (link) {
      lines.push(`   Link: ${link}`);
    }
  });

  lines.push('', `*Estimated Total:* ${formatNpr(total)}`);

  if (params.customerName) {
    lines.push(`*Name:* ${params.customerName}`);
  }
  if (params.phone) {
    lines.push(`*Phone:* ${params.phone}`);
  }
  if (params.deliveryAddress) {
    lines.push(`*Delivery Location:* ${params.deliveryAddress}`);
  }
  if (params.note) {
    lines.push(`*Note:* ${params.note}`);
  }

  lines.push('', 'Please confirm availability and delivery timeline. Thank you!');
  return lines.join('\n');
}

/**
 * Automatically inject Cloudinary auto-format, auto-quality, and width capping
 * for fast responsive image loading while keeping non-Cloudinary URLs untouched.
 */
export function optimizeImageUrl(
  url: string | null | undefined,
  width = 900,
): string {
  if (!url) return '';
  if (url.includes('res.cloudinary.com') && url.includes('/upload/')) {
    if (/\/upload\/(f_auto|q_auto|w_)/.test(url)) return url;
    return url.replace(
      '/upload/',
      `/upload/f_auto,q_auto,w_${width},c_limit/`,
    );
  }
  return url;
}
