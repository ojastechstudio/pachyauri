import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CacheService } from '../cache/cache.service';
import {
  CollectionEntity,
  CraftsmanshipStepEntity,
  HeroSectionEntity,
  ProductEntity,
  SiteConfigEntity,
} from '../database/entities';

@Injectable()
export class HomeService {
  constructor(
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
    private readonly cache: CacheService,
  ) {}

  async getSiteConfig() {
    return this.cache.wrap('site:config', async () => {
      const config = await this.siteConfigRepo.findOne({ where: {} });
      return config;
    });
  }

  async getHomePayload() {
    return this.cache.wrap('home:payload', async () => {
      const [
        siteConfig,
        hero,
        craftsmanshipSteps,
        collections,
        collectionProducts,
        signatureProducts,
        curatedProducts,
      ] = await Promise.all([
        this.siteConfigRepo.findOne({ where: {} }),
        this.heroRepo.findOne({ where: {} }),
        this.stepRepo.find({ order: { displayOrder: 'ASC' } }),
        this.collectionRepo.find({
          where: { isActive: true },
          order: { displayOrder: 'ASC', createdAt: 'ASC' },
        }),
        this.productRepo.find({
          where: { isActive: true, showInCollections: true },
          relations: { collection: true, images: true },
          order: { displayOrder: 'ASC', createdAt: 'ASC' },
        }),
        this.productRepo.find({
          where: { isActive: true, isSignature: true },
          relations: { collection: true, images: true },
          order: { displayOrder: 'ASC', createdAt: 'ASC' },
          take: 6,
        }),
        this.productRepo.find({
          where: { isActive: true, isCurated: true },
          relations: { collection: true, images: true },
          order: { displayOrder: 'ASC', createdAt: 'ASC' },
          take: 4,
        }),
      ]);

      return {
        siteConfig,
        hero,
        craftsmanshipSteps,
        collections,
        collectionProducts: collectionProducts.map((p) => ({
          ...p,
          images: (p.images ?? []).sort((a, b) => a.displayOrder - b.displayOrder),
        })),
        signatureProducts: signatureProducts.map((p) => ({
          ...p,
          images: (p.images ?? []).sort((a, b) => a.displayOrder - b.displayOrder),
        })),
        curatedProducts: curatedProducts.map((p) => ({
          ...p,
          images: (p.images ?? []).sort((a, b) => a.displayOrder - b.displayOrder),
        })),
      };
    });
  }
}
