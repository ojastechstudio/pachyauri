import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CacheService } from '../cache/cache.service';
import { ProductEntity, ProductImageEntity } from '../database/entities';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';

export interface ProductQuery {
  collection?: string;
  signature?: string;
  curated?: string;
  search?: string;
  sort?: string;
  priceSort?: 'asc' | 'desc' | '';
  dateSort?: 'newest' | 'oldest' | '';
  page?: number;
  limit?: number;
  includeInactive?: boolean;
}

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(ProductEntity)
    private readonly productRepo: Repository<ProductEntity>,
    @InjectRepository(ProductImageEntity)
    private readonly imageRepo: Repository<ProductImageEntity>,
    private readonly cache: CacheService,
  ) { }

  private applyFiltersAndSorting(qb: ReturnType<Repository<ProductEntity>['createQueryBuilder']>, query: ProductQuery) {
    let hasOrder = false;

    if (query.priceSort === 'asc') {
      qb.orderBy('p.priceNpr', 'ASC');
      hasOrder = true;
    } else if (query.priceSort === 'desc') {
      qb.orderBy('p.priceNpr', 'DESC');
      hasOrder = true;
    }

    if (query.dateSort === 'newest') {
      if (hasOrder) qb.addOrderBy('p.createdAt', 'DESC');
      else qb.orderBy('p.createdAt', 'DESC');
      hasOrder = true;
    } else if (query.dateSort === 'oldest') {
      if (hasOrder) qb.addOrderBy('p.createdAt', 'ASC');
      else qb.orderBy('p.createdAt', 'ASC');
      hasOrder = true;
    }

    if (!hasOrder) {
      switch (query.sort) {
        case 'price_asc':
          qb.orderBy('p.priceNpr', 'ASC').addOrderBy('p.displayOrder', 'ASC');
          break;
        case 'price_desc':
          qb.orderBy('p.priceNpr', 'DESC').addOrderBy('p.displayOrder', 'ASC');
          break;
        case 'newest':
          qb.orderBy('p.createdAt', 'DESC').addOrderBy('p.displayOrder', 'ASC');
          break;
        case 'oldest':
          qb.orderBy('p.createdAt', 'ASC').addOrderBy('p.displayOrder', 'ASC');
          break;
        default:
          qb.orderBy('p.displayOrder', 'ASC').addOrderBy('p.createdAt', 'DESC');
          break;
      }
    } else {
      qb.addOrderBy('p.displayOrder', 'ASC');
    }

    if (!query.includeInactive) {
      qb.andWhere('p.isActive = true');
    }
    if (query.collection) {
      qb.andWhere('collection.slug = :colSlug', { colSlug: query.collection });
    }
    if (query.signature === 'true') {
      qb.andWhere('p.isSignature = true');
    }
    if (query.curated === 'true') {
      qb.andWhere('p.isCurated = true');
    }
    if (query.search?.trim()) {
      const term = `%${query.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(p.name) LIKE :term OR LOWER(COALESCE(p.nameNp, \'\')) LIKE :term OR LOWER(COALESCE(p.shortDescription, \'\')) LIKE :term OR LOWER(COALESCE(p.description, \'\')) LIKE :term OR LOWER(COALESCE(p.material, \'\')) LIKE :term OR LOWER(COALESCE(p.sku, \'\')) LIKE :term OR LOWER(COALESCE(p.colorway, \'\')) LIKE :term OR LOWER(COALESCE(collection.name, \'\')) LIKE :term OR LOWER(COALESCE(CAST(p.tags AS text), \'\')) LIKE :term)',
        { term },
      );
    }
  }

  async findAll(query: ProductQuery) {
    const cacheKey = `products:list:${JSON.stringify(query)}`;
    return this.cache.wrap(cacheKey, async () => {
      const qb = this.productRepo
        .createQueryBuilder('p')
        .leftJoinAndSelect('p.collection', 'collection')
        .leftJoinAndSelect('p.images', 'images');

      this.applyFiltersAndSorting(qb, query);
      const items = await qb.getMany();
      return items.map((p) => this.sortImages(p));
    });
  }

  async findAllPaginated(query: ProductQuery) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const normalized: ProductQuery = { ...query, page, limit };
    const cacheKey = `products:paginated:${JSON.stringify(normalized)}`;

    return this.cache.wrap(cacheKey, async () => {
      const qb = this.productRepo
        .createQueryBuilder('p')
        .leftJoinAndSelect('p.collection', 'collection')
        .leftJoinAndSelect('p.images', 'images');

      this.applyFiltersAndSorting(qb, normalized);
      qb.skip((page - 1) * limit).take(limit);

      const [items, total] = await qb.getManyAndCount();
      return {
        items: items.map((p) => this.sortImages(p)),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      };
    });
  }

  async findBySlug(slug: string) {
    return this.cache.wrap(`products:slug:${slug}`, async () => {
      const product = await this.productRepo.findOne({
        where: { slug, isActive: true },
        relations: { collection: true, images: true },
      });
      if (!product) {
        throw new NotFoundException(`Product "${slug}" not found`);
      }

      const related = await this.productRepo.find({
        where: { isActive: true },
        relations: { collection: true, images: true },
        order: { displayOrder: 'ASC' },
        take: 6,
      });

      return {
        ...this.sortImages(product),
        related: related
          .filter((r) => r.id !== product.id)
          .slice(0, 4)
          .map((r) => this.sortImages(r)),
      };
    });
  }

  private normalizeColors(
    colors?: Array<{ name: string; hex: string }> | null,
  ): Array<{ name: string; hex: string }> | null {
    if (!Array.isArray(colors)) return null;
    const hexRe = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;
    const cleaned = colors
      .map((c) => {
        const rawHex = String(c.hex || '').trim();
        const prefixed = rawHex.startsWith('#') ? rawHex : `#${rawHex}`;
        return {
          name: String(c.name || '').trim(),
          hex: prefixed.toUpperCase(),
        };
      })
      .filter((c) => c.name && hexRe.test(c.hex));
    return cleaned.length > 0 ? cleaned : null;
  }

  private normalizeTags(tags?: string[] | null): string[] | null {
    if (!Array.isArray(tags)) return null;
    const cleaned = Array.from(
      new Set(tags.map((t) => String(t).trim()).filter(Boolean)),
    );
    return cleaned.length > 0 ? cleaned : null;
  }

  private normalizeVariants(
    variants?: Array<{ name: string; values: string[] }> | null,
  ): Array<{ name: string; values: string[] }> | null {
    if (!Array.isArray(variants)) return null;
    const cleaned = variants
      .map((v) => ({
        name: String(v.name || '').trim(),
        values: Array.from(
          new Set(
            (v.values ?? []).map((val) => String(val).trim()).filter(Boolean),
          ),
        ),
      }))
      .filter((v) => v.name && v.values.length > 0);
    return cleaned.length > 0 ? cleaned : null;
  }

  private normalizeAttributes(
    attrs?: Array<{ key: string; value: string }> | null,
  ): Array<{ key: string; value: string }> | null {
    if (!Array.isArray(attrs)) return null;
    const cleaned = attrs
      .map((a) => ({
        key: String(a.key || '').trim(),
        value: String(a.value || '').trim(),
      }))
      .filter((a) => a.key && a.value);
    return cleaned.length > 0 ? cleaned : null;
  }

  async create(dto: CreateProductDto) {
    const { images = [], ...rest } = dto;
    const resolvedStatus: 'ACTIVE' | 'DRAFT' | 'ARCHIVED' =
      rest.status ?? (rest.isActive === false ? 'DRAFT' : 'ACTIVE');
    const resolvedIsActive =
      rest.status !== undefined
        ? rest.status === 'ACTIVE'
        : rest.isActive ?? true;

    const product = this.productRepo.create({
      ...rest,
      slug: rest.slug.trim().toLowerCase(),
      sku: rest.sku?.trim() ? rest.sku.trim().toUpperCase() : null,
      status: resolvedStatus,
      isActive: resolvedIsActive,
      currency: rest.currency?.trim() || 'NPR',
      unit: rest.unit?.trim() || null,
      tags: this.normalizeTags(rest.tags),
      colorsJson: this.normalizeColors(rest.colorsJson),
      variantsJson: this.normalizeVariants(rest.variantsJson),
      attributesJson: this.normalizeAttributes(rest.attributesJson),
      compareAtPriceNpr:
        rest.compareAtPriceNpr && rest.compareAtPriceNpr > 0
          ? rest.compareAtPriceNpr
          : null,
      collectionId: rest.collectionId || null,
    });
    const saved = await this.productRepo.save(product);

    if (images.length > 0) {
      await this.imageRepo.save(
        images.map((img, i) =>
          this.imageRepo.create({
            productId: saved.id,
            url: img.url,
            cloudinaryPublicId: img.cloudinaryPublicId ?? null,
            altText: img.altText ?? saved.name,
            displayOrder: img.displayOrder ?? i + 1,
          }),
        ),
      );
    }

    await this.invalidateCache();
    return this.findOneById(saved.id);
  }

  async update(id: string, dto: UpdateProductDto) {
    const existing = await this.productRepo.findOne({
      where: { id },
      relations: { images: true },
    });
    if (!existing) throw new NotFoundException('Product not found');

    const { images, ...rest } = dto;
    const statusPatch: Partial<ProductEntity> = {};
    if (rest.status !== undefined) {
      statusPatch.status = rest.status;
      statusPatch.isActive = rest.status === 'ACTIVE';
    } else if (rest.isActive !== undefined) {
      statusPatch.isActive = rest.isActive;
      statusPatch.status = rest.isActive ? 'ACTIVE' : 'DRAFT';
    }

    Object.assign(existing, {
      ...rest,
      ...statusPatch,
      ...(rest.slug ? { slug: rest.slug.trim().toLowerCase() } : {}),
      ...(rest.sku !== undefined
        ? { sku: rest.sku?.trim() ? rest.sku.trim().toUpperCase() : null }
        : {}),
      ...(rest.currency !== undefined
        ? { currency: rest.currency?.trim() || 'NPR' }
        : {}),
      ...(rest.unit !== undefined ? { unit: rest.unit?.trim() || null } : {}),
      ...(rest.tags !== undefined
        ? { tags: this.normalizeTags(rest.tags) }
        : {}),
      ...(rest.colorsJson !== undefined
        ? { colorsJson: this.normalizeColors(rest.colorsJson) }
        : {}),
      ...(rest.variantsJson !== undefined
        ? { variantsJson: this.normalizeVariants(rest.variantsJson) }
        : {}),
      ...(rest.attributesJson !== undefined
        ? { attributesJson: this.normalizeAttributes(rest.attributesJson) }
        : {}),
      ...(rest.compareAtPriceNpr !== undefined
        ? {
          compareAtPriceNpr:
            rest.compareAtPriceNpr && rest.compareAtPriceNpr > 0
              ? rest.compareAtPriceNpr
              : null,
        }
        : {}),
      ...(rest.collectionId !== undefined
        ? { collectionId: rest.collectionId || null }
        : {}),
    });

    await this.productRepo.save(existing);

    if (images !== undefined) {
      await this.imageRepo.delete({ productId: id });
      if (images.length > 0) {
        await this.imageRepo.save(
          images.map((img, i) =>
            this.imageRepo.create({
              productId: id,
              url: img.url,
              cloudinaryPublicId: img.cloudinaryPublicId ?? null,
              altText: img.altText ?? existing.name,
              displayOrder: img.displayOrder ?? i + 1,
            }),
          ),
        );
      }
    }

    await this.invalidateCache();
    return this.findOneById(id);
  }

  async reorder(orderedIds: string[]) {
    if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
      return { updated: 0 };
    }
    return this.updateDisplayOrders(
      orderedIds.map((id, index) => ({ id, displayOrder: index + 1 })),
    );
  }

  async updateDisplayOrders(items: Array<{ id: string; displayOrder: number }>) {
    if (!Array.isArray(items) || items.length === 0) {
      return { updated: 0 };
    }

    const deduped = new Map<string, number>();
    for (const item of items) {
      if (!item?.id) continue;
      deduped.set(
        item.id,
        Math.max(0, Math.round(Number(item.displayOrder) || 0)),
      );
    }
    const entries = Array.from(deduped.entries()).map(([id, displayOrder]) => ({
      id,
      displayOrder,
    }));
    if (entries.length === 0) {
      return { updated: 0 };
    }

    const chunkSize = 200;
    await this.productRepo.manager.transaction(async (manager) => {
      for (let i = 0; i < entries.length; i += chunkSize) {
        const chunk = entries.slice(i, i + chunkSize);
        const params: Array<string | number> = [];
        const cases: string[] = [];
        const idPlaceholders: string[] = [];

        for (const entry of chunk) {
          const idParam = params.length + 1;
          params.push(entry.id);
          const orderParam = params.length + 1;
          params.push(entry.displayOrder);
          cases.push(`WHEN $${idParam} THEN $${orderParam}::int`);
          idPlaceholders.push(`$${idParam}`);
        }

        await manager.query(
          `UPDATE products SET "displayOrder" = CASE id ${cases.join(' ')} END WHERE id IN (${idPlaceholders.join(', ')})`,
          params,
        );
      }
    });

    await this.invalidateCache();
    return { updated: entries.length };
  }

  async remove(id: string) {
    const existing = await this.productRepo.findOne({ where: { id } });
    if (!existing) throw new NotFoundException('Product not found');
    await this.productRepo.remove(existing);
    await this.invalidateCache();
    return { deleted: true, id };
  }

  private async findOneById(id: string) {
    const product = await this.productRepo.findOne({
      where: { id },
      relations: { collection: true, images: true },
    });
    return product ? this.sortImages(product) : null;
  }

  private sortImages(product: ProductEntity): ProductEntity {
    return {
      ...product,
      images: (product.images ?? []).sort((a, b) => a.displayOrder - b.displayOrder),
    };
  }

  private async invalidateCache() {
    await Promise.all([
      this.cache.del('home:payload'),
      this.cache.delByPrefix('products:'),
      this.cache.delByPrefix('collections:'),
    ]);
  }
}
