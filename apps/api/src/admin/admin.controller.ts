import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { IsArray, IsObject, IsOptional, IsString } from 'class-validator';
import type {
  HeroSlideDto,
  OwnerProfileDto,
  SiteCopyDto,
  SocialLinkDto,
} from '@pachyauri/types';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard, RequirePermission } from '../auth/permissions.guard';
import { CacheService } from '../cache/cache.service';
import {
  CollectionEntity,
  CraftsmanshipStepEntity,
  EnquiryEntity,
  HeroSectionEntity,
  NewsletterSubscriberEntity,
  ProductEntity,
  SiteConfigEntity,
} from '../database/entities';

class CraftsmanshipStepInputDto {
  @IsOptional() @IsString() id?: string;
  @IsString() stepNumber: string;
  @IsString() title: string;
  @IsOptional() @IsString() description?: string | null;
}

class UpdateCraftsmanshipStepsDto {
  @IsArray()
  steps: CraftsmanshipStepInputDto[];
}

class UpdateSiteConfigDto {
  @IsOptional() @IsString() brandNameEn?: string;
  @IsOptional() @IsString() brandNameNp?: string;
  @IsOptional() @IsString() taglineEn?: string;
  @IsOptional() @IsString() taglineNp?: string;
  @IsOptional() @IsString() logoEnglishUrl?: string;
  @IsOptional() @IsString() logoNepaliUrl?: string;
  @IsOptional() @IsString() whatsappNumber?: string;
  @IsOptional() @IsString() contactEmail?: string;
  @IsOptional() @IsString() contactPhone?: string;
  @IsOptional() @IsString() address?: string;
  @IsOptional() @IsString() instagramUrl?: string | null;
  @IsOptional() @IsString() facebookUrl?: string | null;
  @IsOptional() @IsString() defaultMetaTitle?: string;
  @IsOptional() @IsString() defaultMetaDescription?: string;
  @IsOptional() @IsString() ogImageUrl?: string | null;
  @IsOptional() @IsObject() copyJson?: SiteCopyDto | null;
  @IsOptional() @IsArray() socialLinksJson?: SocialLinkDto[] | null;
  @IsOptional() @IsObject() ownerProfileJson?: OwnerProfileDto | null;
}

class UpdateHeroDto {
  @IsOptional() @IsString() eyebrow?: string;
  @IsOptional() @IsString() headlineLine1?: string;
  @IsOptional() @IsString() headlineLine2Italic?: string;
  @IsOptional() @IsString() headlineHtml?: string | null;
  @IsOptional() @IsString() subtitle?: string;
  @IsOptional() @IsString() subtitleHtml?: string | null;
  @IsOptional() @IsString() ctaLabel?: string;
  @IsOptional() @IsString() ctaHref?: string;
  @IsOptional() @IsString() leftImageUrl?: string;
  @IsOptional() @IsString() leftCaption?: string;
  @IsOptional() @IsString() rightImageUrl?: string;
  @IsOptional() @IsString() rightCaption?: string;
  @IsOptional() @IsString() tickerText?: string;
  @IsOptional() @IsArray() slidesJson?: HeroSlideDto[] | null;
}

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('admin')
export class AdminController {
  constructor(
    @InjectRepository(ProductEntity)
    private readonly productRepo: Repository<ProductEntity>,
    @InjectRepository(CollectionEntity)
    private readonly collectionRepo: Repository<CollectionEntity>,
    @InjectRepository(CraftsmanshipStepEntity)
    private readonly stepRepo: Repository<CraftsmanshipStepEntity>,
    @InjectRepository(EnquiryEntity)
    private readonly enquiryRepo: Repository<EnquiryEntity>,
    @InjectRepository(NewsletterSubscriberEntity)
    private readonly subscriberRepo: Repository<NewsletterSubscriberEntity>,
    @InjectRepository(SiteConfigEntity)
    private readonly siteConfigRepo: Repository<SiteConfigEntity>,
    @InjectRepository(HeroSectionEntity)
    private readonly heroRepo: Repository<HeroSectionEntity>,
    private readonly cache: CacheService,
  ) {}

  @Get('stats')
  @RequirePermission('viewDashboard')
  async getStats() {
    const [
      totalProducts,
      activeProducts,
      totalCollections,
      totalEnquiries,
      newEnquiries,
      whatsappBookings,
      totalSubscribers,
      recentEnquiries,
    ] = await Promise.all([
      this.productRepo.count(),
      this.productRepo.count({ where: { isActive: true } }),
      this.collectionRepo.count(),
      this.enquiryRepo.count(),
      this.enquiryRepo.count({ where: { status: 'NEW' } }),
      this.enquiryRepo.count({ where: { type: 'WHATSAPP_BOOKING' } }),
      this.subscriberRepo.count(),
      this.enquiryRepo.find({ order: { createdAt: 'DESC' }, take: 6 }),
    ]);

    return {
      totalProducts,
      activeProducts,
      totalCollections,
      totalEnquiries,
      newEnquiries,
      whatsappBookings,
      totalSubscribers,
      recentEnquiries,
    };
  }

  @Patch('site-config')
  @RequirePermission('manageSettings')
  async updateSiteConfig(@Body() dto: UpdateSiteConfigDto) {
    let config = await this.siteConfigRepo.findOne({ where: {} });
    if (!config) {
      config = this.siteConfigRepo.create(dto);
    } else {
      Object.assign(config, dto);
    }
    const saved = await this.siteConfigRepo.save(config);
    await Promise.all([
      this.cache.del('site:config'),
      this.cache.del('home:payload'),
    ]);
    return saved;
  }

  @Patch('hero')
  @RequirePermission('manageSettings')
  async updateHero(@Body() dto: UpdateHeroDto) {
    let hero = await this.heroRepo.findOne({ where: {} });
    if (!hero) {
      hero = this.heroRepo.create(dto);
    } else {
      Object.assign(hero, dto);
    }
    const saved = await this.heroRepo.save(hero);
    await this.cache.del('home:payload');
    return saved;
  }

  @Patch('craftsmanship-steps')
  @RequirePermission('manageSettings')
  async updateCraftsmanshipSteps(@Body() dto: UpdateCraftsmanshipStepsDto) {
    await this.stepRepo.clear();
    const entities = (dto.steps ?? []).map((s, idx) =>
      this.stepRepo.create({
        stepNumber: s.stepNumber || String(idx + 1).padStart(2, '0'),
        title: s.title.trim(),
        description: s.description?.trim() || null,
        displayOrder: idx + 1,
      }),
    );
    const saved = await this.stepRepo.save(entities);
    await this.cache.del('home:payload');
    return saved;
  }
}
