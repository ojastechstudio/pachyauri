import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DEFAULT_BUSINESS_SOCIALS,
  DEFAULT_OWNER_PROFILE,
  DEFAULT_SITE_COPY,
} from '@pachyauri/types';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { CacheService } from '../cache/cache.service';
import {
  AdminUserEntity,
  CollectionEntity,
  CraftsmanshipStepEntity,
  HeroSectionEntity,
  KeepAlivePingEntity,
  PageContentEntity,
  ProductEntity,
  ProductImageEntity,
  SiteConfigEntity,
} from './entities';

// High-resolution editorial textile/pashmina photography from Unsplash (easily replaced from Admin Dashboard / Cloudinary)
const SEED_IMAGES = {
  heroLeft:
    'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1000&q=85',
  heroRight:
    'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=1000&q=85',
  colPashmina:
    'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&w=1200&q=85',
  colBridal:
    'https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=1200&q=85',
  colDaily:
    'https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?auto=format&fit=crop&w=1000&q=85',
  colEmbroidered:
    'https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1000&q=85',
  colMens:
    'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=1000&q=85',
  colGift:
    'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1000&q=85',
  prodOxblood:
    'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=1000&q=85',
  prodSlate:
    'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=1000&q=85',
  prodIvory:
    'https://images.unsplash.com/photo-1583391733956-6c78276477e2?auto=format&fit=crop&w=1000&q=85',
  prodWalnut:
    'https://images.unsplash.com/photo-1520903920243-00d872a2d1c9?auto=format&fit=crop&w=1000&q=85',
  prodMoss:
    'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&w=1000&q=85',
  prodRosewater:
    'https://images.unsplash.com/photo-1617038220319-276d3cfab638?auto=format&fit=crop&w=1000&q=85',
  prodMarigold:
    'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1000&q=85',
  prodSandstone:
    'https://images.unsplash.com/photo-1516762689617-e1cffcef479d?auto=format&fit=crop&w=1000&q=85',
  prodMidnight:
    'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1000&q=85',
  prodHeirloom:
    'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1000&q=85',
};

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(AdminUserEntity)
    private readonly adminRepo: Repository<AdminUserEntity>,
    @InjectRepository(SiteConfigEntity)
    private readonly siteConfigRepo: Repository<SiteConfigEntity>,
    @InjectRepository(HeroSectionEntity)
    private readonly heroRepo: Repository<HeroSectionEntity>,
    @InjectRepository(CraftsmanshipStepEntity)
    private readonly stepRepo: Repository<CraftsmanshipStepEntity>,
    @InjectRepository(CollectionEntity)
    private readonly collectionRepo: Repository<CollectionEntity>,
    @InjectRepository(ProductEntity)
    private readonly productRepo: Repository<ProductEntity>,
    @InjectRepository(ProductImageEntity)
    private readonly productImageRepo: Repository<ProductImageEntity>,
    @InjectRepository(PageContentEntity)
    private readonly pageRepo: Repository<PageContentEntity>,
    @InjectRepository(KeepAlivePingEntity)
    private readonly keepAliveRepo: Repository<KeepAlivePingEntity>,
    private readonly cache: CacheService,
  ) {}

  async onApplicationBootstrap() {
    const isVercel = this.config.get<string>('VERCEL') === '1';
    const shouldSeed = isVercel
      ? false
      : this.config.get<string>('SEED_DATABASE', 'true') !== 'false';
    if (!shouldSeed) {
      this.logger.log('SEED_DATABASE=false, skipping seed.');
      return;
    }

    try {
      await this.seedAdmin();
      await this.seedSiteConfig();
      await this.seedHero();
      await this.seedCraftsmanshipSteps();
      const collectionMap = await this.seedCollections();
      await this.seedProducts(collectionMap);
      await this.seedPages();
      await this.seedKeepAlive();
      await this.cache.del('home:payload');
      await this.cache.del('site:config');
      await this.cache.delByPrefix('pages:');
    } catch (err) {
      this.logger.error('Seed failed', err instanceof Error ? err.stack : String(err));
    }
  }

  private async seedAdmin() {
    const email = this.config
      .get<string>('ADMIN_EMAIL', 'ojastechstudio@gmail.com')
      .trim()
      .toLowerCase();
    const password = this.config.get<string>('ADMIN_PASSWORD', 'Ojas@1234@098');
    const name = this.config.get<string>('ADMIN_NAME', 'Pachhyauri Superadmin');

    const existing = await this.adminRepo.findOne({ where: { email } });
    if (existing) {
      if (existing.role !== 'SUPERADMIN' || !existing.isActive) {
        existing.role = 'SUPERADMIN';
        existing.isActive = true;
        await this.adminRepo.save(existing);
        this.logger.log(`Promoted seeded admin to SUPERADMIN: ${email}`);
      }
      return;
    }

    const legacyEmail = 'admin@pachyauri.com';
    const legacy =
      email !== legacyEmail
        ? await this.adminRepo.findOne({ where: { email: legacyEmail } })
        : null;

    const passwordHash = await bcrypt.hash(password, 10);

    if (legacy) {
      legacy.email = email;
      legacy.name = name;
      legacy.passwordHash = passwordHash;
      legacy.role = 'SUPERADMIN';
      legacy.isActive = true;
      await this.adminRepo.save(legacy);
      this.logger.log(`Migrated legacy admin account to SUPERADMIN: ${email}`);
      return;
    }

    await this.adminRepo.save(
      this.adminRepo.create({
        email,
        name,
        passwordHash,
        role: 'SUPERADMIN',
        isActive: true,
        permissionsJson: null,
      }),
    );
    this.logger.log(`Seeded SUPERADMIN user: ${email}`);
  }

  private async seedSiteConfig() {
    const existing = await this.siteConfigRepo.findOne({ where: {} });
    if (existing) {
      let dirty = false;
      if (!existing.copyJson) {
        existing.copyJson = DEFAULT_SITE_COPY;
        dirty = true;
      } else {
        const updatedCopy = { ...existing.copyJson };
        if (updatedCopy.signatureCtaLabel === 'Explore the edit') {
          updatedCopy.signatureCtaLabel = 'Explore Signature Pieces';
          dirty = true;
        }
        if (updatedCopy.whatsappCtaLabel === 'WhatsApp Concierge') {
          updatedCopy.whatsappCtaLabel = 'Chat on WhatsApp';
          dirty = true;
        }
        if (dirty) {
          existing.copyJson = updatedCopy;
        }
      }
      if (!existing.socialLinksJson) {
        existing.socialLinksJson = DEFAULT_BUSINESS_SOCIALS;
        dirty = true;
      }
      if (!existing.ownerProfileJson) {
        existing.ownerProfileJson = DEFAULT_OWNER_PROFILE;
        dirty = true;
      }
      if (dirty) {
        await this.siteConfigRepo.save(existing);
        this.logger.log('Backfilled SiteConfig copyJson / socials / owner profile.');
      }
      return;
    }

    const whatsappNumber = this.config.get<string>(
      'NEXT_PUBLIC_WHATSAPP_NUMBER',
      '9779800000000',
    );
    await this.siteConfigRepo.save(
      this.siteConfigRepo.create({
        brandNameEn: 'Pachhyauri',
        brandNameNp: 'पछ्यौरी',
        taglineEn: 'The warm heart.',
        taglineNp: 'न्यानो स्पर्श..',
        logoEnglishUrl: '/images/logo-wide-en-white.png',
        logoNepaliUrl: '/images/logo-wide-np-white.png',
        whatsappNumber,
        contactEmail: 'care@pachyauri.com',
        contactPhone: '+977 980-0000000',
        address: 'Kathmandu, Nepal',
        instagramUrl: 'https://instagram.com/pachhyauri',
        facebookUrl: 'https://facebook.com/pachyauri',
        defaultMetaTitle: 'Pachhyauri — Handwoven Nepali Pashmina & Shawls in Nepal',
        defaultMetaDescription:
          'Pachhyauri (Pachyauri / पछ्यौरी) crafts authentic handwoven Nepali pashmina shawls, bridal wraps, stoles, and heirloom gift sets in Kathmandu, Nepal. Browse NPR prices and order directly on WhatsApp.',
        ogImageUrl: SEED_IMAGES.heroLeft,
        copyJson: DEFAULT_SITE_COPY,
        socialLinksJson: DEFAULT_BUSINESS_SOCIALS,
        ownerProfileJson: DEFAULT_OWNER_PROFILE,
      }),
    );
    this.logger.log('Seeded SiteConfig.');
  }

  private async seedHero() {
    const defaultHeadlineHtml =
      'Woven by <span style="color: #B8292F">Hand</span>,<br /><em>Worn with <span style="color: #C9B18B">Warmth</span>.</em>';
    const defaultSubtitleHtml =
      'Fine Nepali pashmina and handcrafted wraps, woven slowly on traditional looms to be worn and cherished for years.';
    const defaultSlides = [
      {
        id: 'slide-1',
        imageUrl: SEED_IMAGES.heroLeft,
        title: 'Pashmina Shawls',
        subtitle: 'Pure Himalayan warmth in heirloom crimson & ivory',
        href: '/collections/pashmina-shawls',
      },
      {
        id: 'slide-2',
        imageUrl: SEED_IMAGES.colBridal,
        title: 'Bridal Wraps',
        subtitle: 'Ceremonial drapes finished by hand in Kathmandu',
        href: '/collections/bridal-wraps',
      },
      {
        id: 'slide-3',
        imageUrl: SEED_IMAGES.heroRight,
        title: 'Handloom Editions',
        subtitle: 'Small-batch diamond twill & herringbone weaves',
        href: '/collections',
      },
      {
        id: 'slide-4',
        imageUrl: SEED_IMAGES.colEmbroidered,
        title: 'Embroidered Collection',
        subtitle: 'Delicate floral motifs stitched by master artisans',
        href: '/collections/embroidered',
      },
    ];

    const existing = await this.heroRepo.findOne({ where: {} });
    if (existing) {
      let dirty = false;
      if (!existing.headlineHtml) {
        existing.headlineHtml = defaultHeadlineHtml;
        dirty = true;
      }
      if (!existing.subtitleHtml) {
        existing.subtitleHtml = defaultSubtitleHtml;
        dirty = true;
      }
      if (!existing.slidesJson || existing.slidesJson.length === 0) {
        existing.slidesJson = defaultSlides;
        dirty = true;
      }
      if (dirty) {
        await this.heroRepo.save(existing);
        this.logger.log('Backfilled HeroSection rich HTML and portrait slides.');
      }
      return;
    }

    await this.heroRepo.save(
      this.heroRepo.create({
        eyebrow: 'HANDWOVEN IN NEPAL',
        headlineLine1: 'Woven by Hand,',
        headlineLine2Italic: 'Worn with Warmth.',
        headlineHtml: defaultHeadlineHtml,
        subtitle:
          'Fine Nepali pashmina and handcrafted wraps, woven slowly to be worn for years.',
        subtitleHtml: defaultSubtitleHtml,
        ctaLabel: 'Explore Collection',
        ctaHref: '/collections',
        leftImageUrl: SEED_IMAGES.heroLeft,
        leftCaption: 'The Drape',
        rightImageUrl: SEED_IMAGES.heroRight,
        rightCaption: 'The Weave',
        tickerText: 'Handwoven in Nepal',
        slidesJson: defaultSlides,
      }),
    );
    this.logger.log('Seeded HeroSection.');
  }

  private async seedCraftsmanshipSteps() {
    const count = await this.stepRepo.count();
    if (count > 0) return;

    const steps = [
      {
        stepNumber: '01',
        title: 'Fine Himalayan pashmina',
        description: 'Ethically combed high-altitude cashmere fibres with unmatched softness.',
        displayOrder: 1,
      },
      {
        stepNumber: '02',
        title: 'Woven on traditional handlooms',
        description: 'Each warp is threaded by hand in small family workshops in Kathmandu.',
        displayOrder: 2,
      },
      {
        stepNumber: '03',
        title: 'Hand-finished edges and fringe',
        description: 'Delicate knotting and rolling performed without industrial shortcuts.',
        displayOrder: 3,
      },
      {
        stepNumber: '04',
        title: 'Made in small batches in Nepal',
        description: 'Limited runs honoring the rhythm of the loom and the season.',
        displayOrder: 4,
      },
    ];
    await this.stepRepo.save(steps.map((s) => this.stepRepo.create(s)));
    this.logger.log('Seeded CraftsmanshipSteps.');
  }

  private async seedCollections(): Promise<Map<string, CollectionEntity>> {
    const existing = await this.collectionRepo.find();
    if (existing.length > 0) {
      return new Map(existing.map((c) => [c.slug, c]));
    }

    const definitions = [
      {
        slug: 'pashmina-shawls',
        name: 'Pashmina Shawls',
        nameNp: 'पश्मिना शल',
        description: 'Generously proportioned handwoven shawls crafted from pure Himalayan pashmina.',
        imageUrl: SEED_IMAGES.colPashmina,
        isFeatured: true,
        displayOrder: 1,
        metaTitle: 'Pashmina Shawls | Pachhyauri',
        metaDescription: 'Handwoven Nepali pashmina shawls in heirloom tones. Order in NPR via WhatsApp.',
      },
      {
        slug: 'bridal-wraps',
        name: 'Bridal Wraps',
        nameNp: 'दुलही ओढ्ने',
        description: 'Ceremonial ivory, crimson, and zari-bordered wraps tailored for timeless celebrations.',
        imageUrl: SEED_IMAGES.colBridal,
        isFeatured: true,
        displayOrder: 2,
        metaTitle: 'Bridal Wraps | Pachhyauri',
        metaDescription: 'Exquisite Nepali bridal wraps and hand-embroidered ceremony shawls.',
      },
      {
        slug: 'daily-stoles',
        name: 'Daily Stoles',
        nameNp: 'दैनिक स्टोल',
        description: 'Featherweight everyday warmth in calm earthy dyes designed to travel effortlessly.',
        imageUrl: SEED_IMAGES.colDaily,
        isFeatured: false,
        displayOrder: 3,
        metaTitle: 'Daily Stoles | Pachhyauri',
        metaDescription: 'Lightweight everyday pashmina stoles woven in Nepal.',
      },
      {
        slug: 'embroidered',
        name: 'Embroidered',
        nameNp: 'कढाई गरिएका',
        description: 'Hand-embroidered floral and geometric motifs inspired by Kathmandu heritage.',
        imageUrl: SEED_IMAGES.colEmbroidered,
        isFeatured: false,
        displayOrder: 4,
        metaTitle: 'Embroidered Wraps | Pachhyauri',
        metaDescription: 'Artisan hand-embroidered pashmina shawls and statement wraps.',
      },
      {
        slug: 'mens-wraps',
        name: "Men's Wraps",
        nameNp: 'पुरुष शल',
        description: 'Structured charcoal, walnut, and herringbone shawls with quiet masculine drape.',
        imageUrl: SEED_IMAGES.colMens,
        isFeatured: false,
        displayOrder: 5,
        metaTitle: "Men's Wraps | Pachhyauri",
        metaDescription: 'Refined handwoven wraps and shawls for men, crafted in Nepal.',
      },
      {
        slug: 'gift-boxes',
        name: 'Gift Boxes',
        nameNp: 'उपहार बक्स',
        description: 'Curated heirloom wraps presented in keepsake linen-textured gift boxes.',
        imageUrl: SEED_IMAGES.colGift,
        isFeatured: false,
        displayOrder: 6,
        metaTitle: 'Gift Boxes | Pachhyauri',
        metaDescription: 'Thoughtfully boxed Nepali pashmina gift sets for weddings and milestones.',
      },
    ];

    const saved = await this.collectionRepo.save(
      definitions.map((d) => this.collectionRepo.create({ ...d, isActive: true })),
    );
    this.logger.log(`Seeded ${saved.length} collections.`);
    return new Map(saved.map((c) => [c.slug, c]));
  }

  private async seedProducts(collectionMap: Map<string, CollectionEntity>) {
    const count = await this.productRepo.count();
    if (count > 0) return;

    const catalog = [
      // 02 / Signature Pieces (6)
      {
        slug: 'oxblood-pashmina',
        sku: 'PCH-SIG-001',
        name: 'Oxblood Pashmina',
        nameNp: 'गाढा रातो पश्मिना',
        priceNpr: 24500,
        compareAtPriceNpr: 29500,
        shortDescription: 'Our signature crimson-oxblood handloom drape, echoing the warmth of the Pachhyauri emblem.',
        description:
          'Woven on a wooden pit loom in Kathmandu using Grade-A Himalayan pashmina yarn. Dyed in our signature deep oxblood crimson and finished with hand-twisted tassels.',
        material: '100% Pure Himalayan Pashmina',
        dimensions: '100 cm × 200 cm',
        colorway: 'Oxblood Crimson',
        isSignature: true,
        isCurated: false,
        stockCount: 8,
        displayOrder: 1,
        collectionSlug: 'pashmina-shawls',
        image: SEED_IMAGES.prodOxblood,
      },
      {
        slug: 'slate-handloom-wrap',
        sku: 'PCH-SIG-002',
        name: 'Slate Handloom Wrap',
        nameNp: 'स्लेट ह्यान्ड्लुम शल',
        priceNpr: 21000,
        compareAtPriceNpr: 25000,
        shortDescription: 'Cool mineral slate tones in a balanced diamond twill weave for effortless layering.',
        description:
          'A quiet, versatile wrap spun for all-season comfort. Soft enough to wear close to the neck, generous enough to drape over evening wear.',
        material: '100% Handwoven Pashmina',
        dimensions: '95 cm × 200 cm',
        colorway: 'Mineral Slate',
        isSignature: true,
        isCurated: false,
        stockCount: 12,
        displayOrder: 2,
        collectionSlug: 'mens-wraps',
        image: SEED_IMAGES.prodSlate,
      },
      {
        slug: 'ivory-ceremony-shawl',
        sku: 'PCH-SIG-003',
        name: 'Ivory Ceremony Shawl',
        nameNp: 'आइभोरी समारोह शल',
        priceNpr: 32000,
        compareAtPriceNpr: 38000,
        shortDescription: 'Warm ivory pashmina bordered with delicate tonal thread embroidery for weddings and ceremonies.',
        description:
          'Crafted for sacred moments and family heirlooms. Our Ivory Ceremony Shawl takes over four weeks to weave and hand-embroider by master artisans.',
        material: 'Pure Pashmina & Silk Thread Border',
        dimensions: '105 cm × 210 cm',
        colorway: 'Antique Ivory & Gold',
        isSignature: true,
        isCurated: false,
        stockCount: 5,
        displayOrder: 3,
        collectionSlug: 'bridal-wraps',
        image: SEED_IMAGES.prodIvory,
      },
      {
        slug: 'walnut-herringbone',
        sku: 'PCH-SIG-004',
        name: 'Walnut Herringbone',
        nameNp: 'ओखर हेरिङबोन',
        priceNpr: 22500,
        compareAtPriceNpr: 26500,
        shortDescription: 'Rich walnut-brown herringbone pattern with velvety loft and timeless structure.',
        description:
          'Subtle geometric depth woven right into the yarn. The Walnut Herringbone brings organic texture to tailored coats and traditional attire alike.',
        material: '100% Pure Himalayan Pashmina',
        dimensions: '100 cm × 200 cm',
        colorway: 'Deep Walnut',
        isSignature: true,
        isCurated: false,
        stockCount: 9,
        displayOrder: 4,
        collectionSlug: 'mens-wraps',
        image: SEED_IMAGES.prodWalnut,
      },
      {
        slug: 'moss-travel-stole',
        sku: 'PCH-SIG-005',
        name: 'Moss Travel Stole',
        nameNp: 'लेउ हरियो स्टोल',
        priceNpr: 16500,
        compareAtPriceNpr: 19500,
        shortDescription: 'Featherlight olive-moss stole designed to fold neatly into your carry-on or daily tote.',
        description:
          'Spun slightly finer for effortless packability without sacrificing warmth. Ideal for mountain evenings, flights, and transitional seasons.',
        material: '85% Pashmina, 15% Mulberry Silk',
        dimensions: '70 cm × 200 cm',
        colorway: 'Earth Moss',
        isSignature: true,
        isCurated: false,
        stockCount: 15,
        displayOrder: 5,
        collectionSlug: 'daily-stoles',
        image: SEED_IMAGES.prodMoss,
      },
      {
        slug: 'rosewater-pashmina',
        sku: 'PCH-SIG-006',
        name: 'Rosewater Pashmina',
        nameNp: 'गुलाबजल पश्मिना',
        priceNpr: 23500,
        compareAtPriceNpr: 27900,
        shortDescription: 'Muted dusty-rose pashmina steeped in soft botanical hues with whisper-light drape.',
        description:
          'Neither loud nor fleeting, Rosewater carries the quiet blush of faded frescoes. Hand-finished with delicate natural fringes.',
        material: '100% Pure Himalayan Pashmina',
        dimensions: '100 cm × 200 cm',
        colorway: 'Dusty Rosewater',
        isSignature: true,
        isCurated: false,
        stockCount: 7,
        displayOrder: 6,
        collectionSlug: 'pashmina-shawls',
        image: SEED_IMAGES.prodRosewater,
      },

      // 03 / Curated Editions (4)
      {
        slug: 'marigold-embroidered-wrap',
        sku: 'PCH-CUR-001',
        name: 'Marigold Embroidered Wrap',
        nameNp: 'सयपत्री कढाई शल',
        priceNpr: 28500,
        compareAtPriceNpr: 34000,
        shortDescription: 'Deep crimson ground accented with hand-stitched golden marigold border motifs.',
        description:
          'A celebratory limited edition honoring Nepal’s festival flora. Only 25 pieces produced in this batch, each signed with our woven batch label.',
        material: '100% Pure Pashmina with Hand Embroidery',
        dimensions: '100 cm × 205 cm',
        colorway: 'Crimson & Marigold',
        editionBadge: 'LIMITED EDITION',
        isSignature: false,
        isCurated: true,
        stockCount: 4,
        displayOrder: 7,
        collectionSlug: 'embroidered',
        image: SEED_IMAGES.prodMarigold,
      },
      {
        slug: 'the-sandstone-stole',
        sku: 'PCH-CUR-002',
        name: 'The Sandstone Stole',
        nameNp: 'बलुवा रङको स्टोल',
        priceNpr: 15000,
        compareAtPriceNpr: 18500,
        shortDescription: 'Undyed warm sandstone tones celebrating the raw, peaceful character of Himalayan fleece.',
        description:
          'Crafted in small seasonal runs with minimal processing. Pairs effortlessly with monochrome wardrobes and natural linens.',
        material: '100% Undyed Pashmina Blend',
        dimensions: '70 cm × 200 cm',
        colorway: 'Warm Sandstone',
        editionBadge: 'SMALL BATCH',
        isSignature: false,
        isCurated: true,
        stockCount: 10,
        displayOrder: 8,
        collectionSlug: 'daily-stoles',
        image: SEED_IMAGES.prodSandstone,
      },
      {
        slug: 'midnight-pashmina',
        sku: 'PCH-CUR-003',
        name: 'Midnight Pashmina',
        nameNp: 'नीलो रात पश्मिना',
        priceNpr: 26000,
        compareAtPriceNpr: 31000,
        shortDescription: 'Deep indigo-midnight weave finished with fine geometric border detailing.',
        description:
          'Inspired by crisp Himalayan night skies. Our newest loom release pairs deep indigo dye with subtle antique-bronze weaving accents.',
        material: '100% Pure Himalayan Pashmina',
        dimensions: '100 cm × 200 cm',
        colorway: 'Indigo Midnight',
        editionBadge: 'NEW ARRIVAL',
        isSignature: false,
        isCurated: true,
        stockCount: 6,
        displayOrder: 9,
        collectionSlug: 'pashmina-shawls',
        image: SEED_IMAGES.prodMidnight,
      },
      {
        slug: 'the-heirloom-gift-set',
        sku: 'PCH-CUR-004',
        name: 'The Heirloom Gift Set',
        nameNp: 'विरासत उपहार सेट',
        priceNpr: 31000,
        compareAtPriceNpr: 39000,
        shortDescription: 'Duo of crimson and ivory handwoven stoles nestled inside our keepsake gift box.',
        description:
          'Thoughtfully assembled for weddings, anniversaries, and cherished guests. Includes handwritten note card, tissue wrap, and Pachhyauri care booklet.',
        material: '2× Handwoven Pashmina Stoles',
        dimensions: 'Two stoles (70 cm × 200 cm each)',
        colorway: 'Crimson & Ivory Duo',
        editionBadge: 'GIFT EDITION',
        isSignature: false,
        isCurated: true,
        stockCount: 6,
        displayOrder: 10,
        collectionSlug: 'gift-boxes',
        image: SEED_IMAGES.prodHeirloom,
      },
    ];

    for (const item of catalog) {
      const col = collectionMap.get(item.collectionSlug) || null;
      const product = await this.productRepo.save(
        this.productRepo.create({
          slug: item.slug,
          sku: item.sku,
          name: item.name,
          nameNp: item.nameNp,
          priceNpr: item.priceNpr,
          compareAtPriceNpr: item.compareAtPriceNpr,
          shortDescription: item.shortDescription,
          description: item.description,
          material: item.material,
          dimensions: item.dimensions,
          origin: 'Handwoven in Nepal',
          careInstructions:
            'Dry clean only or gently hand wash in cold water with mild wool cleanser. Dry flat in shade; store folded in breathable cotton.',
          colorway: item.colorway,
          editionBadge: item.editionBadge ?? null,
          isSignature: item.isSignature,
          isCurated: item.isCurated,
          isActive: true,
          stockCount: item.stockCount,
          displayOrder: item.displayOrder,
          collectionId: col?.id ?? null,
          metaTitle: `${item.name} | Pachhyauri`,
          metaDescription: item.shortDescription,
          ogImageUrl: item.image,
        }),
      );

      await this.productImageRepo.save(
        this.productImageRepo.create({
          productId: product.id,
          url: item.image,
          altText: `${item.name} — Handwoven Nepali Pashmina`,
          displayOrder: 1,
        }),
      );
    }

    this.logger.log(`Seeded ${catalog.length} products.`);
  }

  private async seedPages() {
    const craftCollage = [
      {
        url: SEED_IMAGES.colPashmina,
        altText: 'Handwoven Himalayan pashmina loom drape',
        caption: 'Spun & draped in Kathmandu',
      },
      {
        url: SEED_IMAGES.heroRight,
        altText: 'Close-up weave texture',
        caption: 'Diamond twill handloom texture',
      },
      {
        url: SEED_IMAGES.colEmbroidered,
        altText: 'Hand embroidered motifs',
        caption: 'Fine needlework border',
      },
      {
        url: SEED_IMAGES.colDaily,
        altText: 'Folded natural pashmina stoles',
        caption: 'Earth-toned small batches',
      },
      {
        url: SEED_IMAGES.colBridal,
        altText: 'Ceremonial ivory wrap',
        caption: 'Heirloom bridal finishing',
      },
    ];

    const storyCollage = [
      {
        url: SEED_IMAGES.heroLeft,
        altText: 'Crimson Pachhyauri drape portrait',
        caption: 'The warmth of Nepali tradition',
      },
      {
        url: SEED_IMAGES.colGift,
        altText: 'Gift boxed pashmina heirloom',
        caption: 'Wrapped to be kept',
      },
      {
        url: SEED_IMAGES.colMens,
        altText: 'Structured handloom shawl',
        caption: 'Timeless everyday silhouettes',
      },
      {
        url: SEED_IMAGES.prodRosewater,
        altText: 'Botanical dyed wrap',
        caption: 'Quiet, natural hues',
      },
    ];

    const pages = [
      {
        slug: 'craftsmanship',
        eyebrow: 'THE MAKING',
        title: 'Craftsmanship',
        subtitle: 'From the first thread to the final fringe, the hand of the maker is always present.',
        heroImageUrl: SEED_IMAGES.colPashmina,
        collageImagesJson: craftCollage,
        reelsJson: [
          {
            title: 'From Raw Fibre to Handloom',
            videoUrl: '',
            thumbnailUrl: SEED_IMAGES.colPashmina,
            caption: null,
          },
          {
            title: 'Hand-Twisting the Fringe',
            videoUrl: '',
            thumbnailUrl: SEED_IMAGES.heroRight,
            caption: 'Every fringe is rolled and knotted by hand.',
          },
          {
            title: 'Dyeing Small Seasonal Batches',
            videoUrl: '',
            thumbnailUrl: SEED_IMAGES.colEmbroidered,
            caption: 'Rich oxblood crimson & botanical earth shades.',
          },
        ],
        bodyMarkdown: `<h2>Himalayan Fibre, <span style="color: #7D1010">Honest Looms</span></h2><p>Every Pachhyauri wrap begins high in the Himalayan belt, where fine winter underfleece is gently combed and sorted by hand. Once spun into whisper-thin yarn, our partner weavers in Kathmandu dress traditional wooden looms without automation.</p><p><img src="${SEED_IMAGES.heroRight}" alt="Handloom pashmina weave detail" style="width: 75%; margin: 1.5rem auto; display: block;" /></p><h3>Small-Batch Rhythm</h3><p>We release pieces slowly in numbered batches. Each shawl passes through spinning, dyeing, weaving, hand-knotting of the fringe, and final steam finishing under the watchful eye of senior artisans.</p><h3>Built to Be Kept</h3><p>Unlike fast-fashion synthetics, pure handwoven pashmina grows softer with every winter. With gentle care, your Pachhyauri becomes a companion carried across decades and passed down with warmth.</p>`,
        metaTitle: 'Craftsmanship | Pachhyauri',
        metaDescription: 'Discover how Pachhyauri handwoven pashmina shawls are spun, dyed, and loomed in Nepal.',
      },
      {
        slug: 'our-story',
        eyebrow: 'OUR HERITAGE',
        title: 'Our Story',
        subtitle: 'Pachhyauri (पछ्यौरी) — The warm heart. न्यानो स्पर्श..',
        heroImageUrl: SEED_IMAGES.heroLeft,
        collageImagesJson: storyCollage,
        reelsJson: [
          {
            title: 'Inside Our Kathmandu Atelier',
            videoUrl: '',
            thumbnailUrl: SEED_IMAGES.heroLeft,
            caption: null,
          },
          {
            title: 'Gifting a Pachhyauri',
            videoUrl: '',
            thumbnailUrl: SEED_IMAGES.colGift,
            caption: 'Thoughtfully boxed for weddings and milestones.',
          },
        ],
        bodyMarkdown: `<h2>Rooted in <span style="color: #7D1010">Nepali Warmth</span></h2><p>In Nepal, a <em>pachhyauri</em> is far more than a shawl. It is the quiet gesture of wrapping someone you love in warmth—offered by mothers, gifted at weddings, and worn through crisp Kathmandu mornings.</p><p><img src="${SEED_IMAGES.colGift}" alt="Pachhyauri heirloom gift box" style="width: 65%; margin: 1.5rem auto; display: block;" /></p><h3>Our Dual Identity</h3><p>We proudly carry both our English and Nepali marks — <strong>Pachhyauri</strong> (<em>The warm heart.</em>) and <strong>पछ्यौरी</strong> (<em>न्यानो स्पर्श..</em>) — bridging ancestral craft with timeless editorial design.</p><h3>Direct From Atelier to You</h3><p>Every piece can be reserved and personalized directly on <strong>WhatsApp</strong>, ensuring attentive guidance on colour, drape, wedding gifting, and nationwide or international delivery.</p>`,
        metaTitle: 'Our Story | Pachhyauri',
        metaDescription: 'The story of Pachhyauri (पछ्यौरी) — handwoven Nepali pashmina and timeless warmth.',
      },
      {
        slug: 'care-guide',
        eyebrow: 'CLIENT CARE',
        title: 'Care Guide',
        subtitle: 'Simple rituals to preserve the softness and drape of your pashmina for years.',
        bodyMarkdown: `## Caring for Pure Pashmina

1. **Air After Wear**: Lay your wrap flat in indirect shade for a few hours after wearing to let natural fibres recover.
2. **Gentle Cleaning**: We recommend professional dry cleaning. If hand washing, soak briefly in cool water with mild wool wash—never wring or twist.
3. **Dry Flat**: Roll inside a clean cotton towel to press out water, then dry flat away from direct sunlight.
4. **Thoughtful Storage**: Store folded in a breathable muslin or cotton pouch between seasons.`,
        metaTitle: 'Care Guide | Pachhyauri',
        metaDescription: 'How to wash, store, and care for handwoven Nepali pashmina shawls.',
      },
      {
        slug: 'shipping-returns',
        eyebrow: 'CLIENT CARE',
        title: 'Shipping & Returns',
        subtitle: 'Direct WhatsApp confirmation, careful packaging, and transparent delivery timelines.',
        bodyMarkdown: `## Delivery Across Nepal & Worldwide

- **Kathmandu Valley**: Same-day or next-day courier delivery after WhatsApp confirmation.
- **Outside Valley (Nepal)**: 2–4 business days via trusted domestic courier partners.
- **International Orders**: Express DHL/FedEx shipping available upon request via WhatsApp.

## Exchanges & Returns
If a piece arrives damaged or differs from your order, contact us on WhatsApp within 48 hours of delivery with photos for an immediate exchange or resolution.`,
        metaTitle: 'Shipping & Returns | Pachhyauri',
        metaDescription: 'Delivery timelines across Nepal and worldwide, plus exchange policy for Pachhyauri.',
      },
      {
        slug: 'privacy',
        eyebrow: 'LEGAL',
        title: 'Privacy Policy',
        subtitle: 'How Pachhyauri collects, uses, and protects your personal information.',
        bodyMarkdown: `<h2>Your Privacy Matters</h2><p>At <strong>Pachhyauri</strong>, we respect your privacy and collect only the information necessary to serve your orders, enquiries, and newsletter subscriptions.</p><h3>Information We Collect</h3><ul><li><strong>Contact &amp; Booking Details:</strong> Name, phone number, email address, and delivery location submitted through our WhatsApp booking forms or contact page.</li><li><strong>Newsletter Preferences:</strong> Your email address when subscribing to <em>Letters from Pachhyauri</em>.</li><li><strong>Order Records:</strong> Selected pieces, quantities, order reference codes, and enquiry messages so our team can confirm availability and assist you accurately.</li></ul><h3>How We Use Your Information</h3><p>Your information is used strictly to confirm bookings, coordinate courier delivery, respond to questions, and share occasional studio updates if you subscribed. <strong>We never sell, rent, or trade your personal details with third-party advertisers.</strong></p><h3>Data Retention &amp; Contact</h3><p>If you wish to view, update, or remove your enquiry details or unsubscribe from updates, please message us via the Contact page or WhatsApp and our team will assist promptly.</p>`,
        metaTitle: 'Privacy Policy',
        metaDescription: 'Privacy policy for Pachhyauri — how we respect and protect your personal details.',
      },
      {
        slug: 'terms',
        eyebrow: 'LEGAL',
        title: 'Terms & Conditions',
        subtitle: 'Clear and straightforward terms for our handwoven small-batch pieces.',
        bodyMarkdown: `<h2>Ordering &amp; Craftsmanship Terms</h2><p>Welcome to <strong>Pachhyauri</strong>. By browsing our website or placing a booking enquiry, you agree to the terms below.</p><h3>Handmade Variations</h3><p>Every Pachhyauri wrap is handwoven, dyed, and finished in small batches in Nepal. Subtle variations in weave texture, fringe twist, and natural dye tone are authentic hallmarks of handmade craftsmanship rather than defects.</p><h3>Pricing &amp; Availability</h3><ul><li>All prices are displayed in <strong>Nepali Rupees (NPR)</strong>, with any applicable compare-at/MRP prices shown alongside.</li><li>Submitting a booking via WhatsApp reserves an enquiry with a unique order reference (e.g., <code>PCH-...</code>). Final availability and delivery charges are confirmed directly with our team before dispatch.</li></ul><h3>Delivery &amp; Exchanges</h3><p>Orders across Kathmandu Valley and outside the valley are dispatched after WhatsApp confirmation. If a piece arrives damaged or differs from your confirmed selection, please notify us within <strong>48 hours</strong> of delivery with photos so we can arrange an exchange or resolution.</p><h3>Intellectual Property</h3><p>All product photography, brand logos, and editorial content displayed on this site belong to Pachhyauri and may not be reused without permission.</p>`,
        metaTitle: 'Terms & Conditions',
        metaDescription: 'Terms and conditions for ordering handwoven pashmina from Pachhyauri.',
      },
    ];

    for (const p of pages) {
      const exists = await this.pageRepo.findOne({ where: { slug: p.slug } });
      if (!exists) {
        await this.pageRepo.save(this.pageRepo.create(p));
      } else {
        let dirty = false;
        if (
          (p.slug === 'craftsmanship' || p.slug === 'our-story') &&
          (!exists.collageImagesJson || exists.collageImagesJson.length === 0)
        ) {
          exists.collageImagesJson =
            (p as { collageImagesJson?: typeof craftCollage }).collageImagesJson ?? null;
          exists.reelsJson =
            (p as { reelsJson?: Array<{ title: string; videoUrl: string; thumbnailUrl?: string | null; caption?: string | null }> }).reelsJson ?? null;
          dirty = true;
        }
        if (
          (p.slug === 'privacy' || p.slug === 'terms') &&
          !exists.bodyMarkdown.trim().startsWith('<')
        ) {
          exists.bodyMarkdown = p.bodyMarkdown;
          exists.subtitle = p.subtitle;
          exists.metaTitle = p.metaTitle;
          dirty = true;
        }
        if (p.slug === 'our-story' && exists.bodyMarkdown.includes('WhatsApp Concierge')) {
          exists.bodyMarkdown = exists.bodyMarkdown.replace(
            /through our <strong>WhatsApp Concierge<\/strong>/g,
            'on <strong>WhatsApp</strong>',
          );
          dirty = true;
        }
        if (dirty) {
          await this.pageRepo.save(exists);
          this.logger.log(`Backfilled updates for page: ${p.slug}`);
        }
      }
    }
    this.logger.log('Ensured PageContent records.');
  }

  private async seedKeepAlive() {
    const count = await this.keepAliveRepo.count();
    if (count > 0) return;
    await this.keepAliveRepo.save(this.keepAliveRepo.create({ source: 'initial-seed' }));
  }
}
