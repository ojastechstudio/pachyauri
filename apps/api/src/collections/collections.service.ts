import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CacheService } from '../cache/cache.service';
import { CollectionEntity, ProductEntity } from '../database/entities';
import { CreateCollectionDto, UpdateCollectionDto } from './dto/collection.dto';

@Injectable()
export class CollectionsService {
  constructor(
    @InjectRepository(CollectionEntity)
    private readonly collectionRepo: Repository<CollectionEntity>,
    @InjectRepository(ProductEntity)
    private readonly productRepo: Repository<ProductEntity>,
    private readonly cache: CacheService,
  ) {}

  async findAll(includeInactive = false) {
    const cacheKey = includeInactive ? 'collections:all:admin' : 'collections:all';
    return this.cache.wrap(cacheKey, async () => {
      const collections = await this.collectionRepo.find({
        where: includeInactive ? {} : { isActive: true },
        order: { displayOrder: 'ASC', createdAt: 'ASC' },
      });

      const counts = await this.productRepo
        .createQueryBuilder('p')
        .select('p.collectionId', 'collectionId')
        .addSelect('COUNT(p.id)', 'count')
        .where('p.isActive = true')
        .groupBy('p.collectionId')
        .getRawMany<{ collectionId: string; count: string }>();

      const countMap = new Map(counts.map((c) => [c.collectionId, Number(c.count)]));

      return collections.map((col) => ({
        ...col,
        productCount: countMap.get(col.id) ?? 0,
      }));
    });
  }

  async findBySlug(slug: string) {
    return this.cache.wrap(`collections:slug:${slug}`, async () => {
      const collection = await this.collectionRepo.findOne({
        where: { slug, isActive: true },
      });
      if (!collection) {
        throw new NotFoundException(`Collection "${slug}" not found`);
      }
      const products = await this.productRepo.find({
        where: { collectionId: collection.id, isActive: true },
        relations: { images: true, collection: true },
        order: { displayOrder: 'ASC', createdAt: 'ASC' },
      });
      return {
        ...collection,
        products: products.map((p) => ({
          ...p,
          images: (p.images ?? []).sort((a, b) => a.displayOrder - b.displayOrder),
        })),
      };
    });
  }

  async create(dto: CreateCollectionDto) {
    const entity = this.collectionRepo.create({
      ...dto,
      slug: dto.slug.trim().toLowerCase(),
    });
    const saved = await this.collectionRepo.save(entity);
    await this.invalidateCache();
    return saved;
  }

  async update(id: string, dto: UpdateCollectionDto) {
    const existing = await this.collectionRepo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Collection not found');
    Object.assign(existing, {
      ...dto,
      ...(dto.slug ? { slug: dto.slug.trim().toLowerCase() } : {}),
    });
    const saved = await this.collectionRepo.save(existing);
    await this.invalidateCache();
    return saved;
  }

  async reorder(orderedIds: string[]) {
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return { updated: 0 };
    }
    await Promise.all(
      orderedIds.map((id, index) =>
        this.collectionRepo.update({ id }, { displayOrder: index + 1 }),
      ),
    );
    await this.invalidateCache();
    return { updated: orderedIds.length };
  }

  async remove(id: string) {
    const existing = await this.collectionRepo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Collection not found');
    await this.collectionRepo.remove(existing);
    await this.invalidateCache();
    return { deleted: true, id };
  }

  private async invalidateCache() {
    await Promise.all([
      this.cache.del('home:payload'),
      this.cache.delByPrefix('collections:'),
      this.cache.delByPrefix('products:'),
    ]);
  }
}
