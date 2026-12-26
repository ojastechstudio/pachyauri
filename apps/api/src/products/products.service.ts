import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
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

      const sortedProduct = this.sortImages(product);
      const colors = sortedProduct.colorsJson ?? [];
      const isLink = (c: {
        mode?: 'display' | 'link' | 'photo';
        linkedProductSlug?: string | null;
      }) => c.mode === 'link' || (!c.mode && Boolean(c.linkedProductSlug));

      const uuidRe =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

      const linkedIds = Array.from(
        new Set(
          colors
            .filter((c) => isLink(c))
            .map((c) => c.linkedProductId)
            .filter(
              (id): id is string =>
                Boolean(id) && id !== sortedProduct.id && uuidRe.test(id!),
            ),
        ),
      );
      const linkedSlugs = Array.from(
        new Set(
          colors
            .filter((c) => isLink(c))
            .map((c) => c.linkedProductSlug?.trim().toLowerCase())
            .filter(
              (s): s is string =>
                Boolean(s) && s !== sortedProduct.slug.toLowerCase(),
            ),
        ),
      );

      const linkedById = new Map<string, ProductEntity>();
      const linkedBySlug = new Map<string, ProductEntity>();

      if (linkedIds.length > 0 || linkedSlugs.length > 0) {
        const fetched: ProductEntity[] = [];
        if (linkedIds.length > 0) {
          const rows = await this.productRepo.find({
            where: { id: In(linkedIds) },
            relations: { images: true },
          });
          fetched.push(...rows);
        }
        if (linkedSlugs.length > 0) {
          const rows = await this.productRepo.find({
            where: { slug: In(linkedSlugs) },
            relations: { images: true },
          });
          fetched.push(...rows);
        }
        for (const p of fetched) {
          const sorted = this.sortImages(p);
          linkedById.set(sorted.id, sorted);
          linkedBySlug.set(sorted.slug.toLowerCase(), sorted);
        }
      }

      const hydratedColors = colors.map((c) => {
        if (!isLink(c)) return c;
        const isSelf =
          c.linkedProductId === sortedProduct.id ||
          c.linkedProductSlug?.trim().toLowerCase() ===
            sortedProduct.slug.toLowerCase();
        if (isSelf) {
          return {
            ...c,
            linkedProductImageUrl:
              sortedProduct.images[0]?.url ?? c.linkedProductImageUrl ?? null,
            linkedProductImages: sortedProduct.images,
          };
        }
        const match =
          (c.linkedProductId ? linkedById.get(c.linkedProductId) : undefined) ||
          (c.linkedProductSlug
            ? linkedBySlug.get(c.linkedProductSlug.trim().toLowerCase())
            : undefined);
        if (match) {
          return {
            ...c,
            linkedProductImageUrl:
              match.images[0]?.url ?? c.linkedProductImageUrl ?? null,
            linkedProductImages: match.images,
          };
        }
        return c;
      });

      const related = await this.productRepo.find({
        where: { isActive: true },
        relations: { collection: true, images: true },
        order: { displayOrder: 'ASC' },
        take: 6,
      });

      return {
        ...sortedProduct,
        colorsJson: hydratedColors.length > 0 ? hydratedColors : null,
        related: related
          .filter((r) => r.id !== product.id)
          .slice(0, 4)
          .map((r) => this.sortImages(r)),
      };
    });
  }

  private normalizeColors(
    colors?: Array<{
      name: string;
      hex: string;
      mode?: 'display' | 'link' | 'photo';
      linkedProductId?: string | null;
      linkedProductSlug?: string | null;
      linkedProductName?: string | null;
      linkedProductImageUrl?: string | null;
      imageUrl?: string | null;
    }> | null,
  ): Array<{
    name: string;
    hex: string;
    mode?: 'display' | 'link' | 'photo';
    linkedProductId?: string | null;
    linkedProductSlug?: string | null;
    linkedProductName?: string | null;
    linkedProductImageUrl?: string | null;
    imageUrl?: string | null;
  }> | null {
    if (!Array.isArray(colors)) return null;
    const hexRe = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;
    const cleaned = colors
      .map((c) => {
        const rawHex = String(c.hex || '').trim();
        const prefixed = rawHex.startsWith('#') ? rawHex : `#${rawHex}`;
        const name = String(c.name || '').trim();
        const hex = prefixed.toUpperCase();
        const linkedProductId = c.linkedProductId?.trim() || null;
        const linkedProductSlug = c.linkedProductSlug?.trim() || null;
        const linkedProductName = c.linkedProductName?.trim() || null;
        const linkedProductImageUrl = c.linkedProductImageUrl?.trim() || null;
        const imageUrl = c.imageUrl?.trim() || null;

        if (c.mode === 'photo' && imageUrl) {
          return { name, hex, mode: 'photo' as const, imageUrl };
        }
        if (c.mode === 'link' && linkedProductSlug) {
          return {
            name,
            hex,
            mode: 'link' as const,
            linkedProductId,
            linkedProductSlug,
            linkedProductName,
            linkedProductImageUrl,
          };
        }
        if (!c.mode && imageUrl && !linkedProductSlug) {
          return { name, hex, mode: 'photo' as const, imageUrl };
        }
        if (!c.mode && linkedProductSlug) {
          return {
            name,
            hex,
            mode: 'link' as const,
            linkedProductId,
            linkedProductSlug,
            linkedProductName,
            linkedProductImageUrl,
          };
        }
        return { name, hex, ...(c.mode === 'display' ? { mode: 'display' as const } : {}) };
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

  private async syncLinkedColorGroup(
    sourceProduct: ProductEntity,
    previousLinkedIds: string[],
  ) {
    const isLink = (c: {
      mode?: 'display' | 'link' | 'photo';
      linkedProductSlug?: string | null;
    }) => c.mode === 'link' || (!c.mode && Boolean(c.linkedProductSlug));

    const uuidRe =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    const getPrimaryImage = (p: ProductEntity): string | null => {
      const sorted = [...(p.images ?? [])].sort(
        (a, b) => a.displayOrder - b.displayOrder,
      );
      return sorted[0]?.url ?? null;
    };

    const rawColors = sourceProduct.colorsJson ?? [];
    const linkEntries = rawColors.filter((c) => isLink(c));
    const sourcePrimaryImg = getPrimaryImage(sourceProduct);

    const targetIds = Array.from(
      new Set(
        linkEntries
          .map((c) => c.linkedProductId)
          .filter(
            (id): id is string =>
              Boolean(id) &&
              id !== '__SELF__' &&
              id !== sourceProduct.id &&
              uuidRe.test(id!),
          ),
      ),
    );
    const targetSlugs = Array.from(
      new Set(
        linkEntries
          .map((c) => c.linkedProductSlug?.trim().toLowerCase())
          .filter(
            (slug): slug is string =>
              Boolean(slug) &&
              slug !== '__self__' &&
              slug !== sourceProduct.slug.toLowerCase(),
          ),
      ),
    );

    const targetProductsMap = new Map<string, ProductEntity>();
    if (targetIds.length > 0) {
      const byId = await this.productRepo.find({
        where: { id: In(targetIds) },
        relations: { images: true },
      });
      byId.forEach((p) => targetProductsMap.set(p.id, p));
    }
    if (targetSlugs.length > 0) {
      const bySlug = await this.productRepo.find({
        where: { slug: In(targetSlugs) },
        relations: { images: true },
      });
      bySlug.forEach((p) => targetProductsMap.set(p.id, p));
    }

    const targetsBySlug = new Map<string, ProductEntity>();
    targetProductsMap.forEach((p) =>
      targetsBySlug.set(p.slug.toLowerCase(), p),
    );

    // Build hydrated colors preserving order on sourceProduct
    const hydratedGroupLinks: NonNullable<ProductEntity['colorsJson']> = [];
    const seenGroupProductIds = new Set<string>();

    const hydratedSourceColors: NonNullable<ProductEntity['colorsJson']> =
      rawColors.map((c) => {
        if (!isLink(c)) return c;

        const isSelf =
          c.linkedProductId === '__SELF__' ||
          c.linkedProductId === sourceProduct.id ||
          c.linkedProductSlug?.trim().toLowerCase() ===
            sourceProduct.slug.toLowerCase() ||
          c.linkedProductSlug?.trim().toLowerCase() === '__self__';

        if (isSelf) {
          const entry = {
            name: c.name,
            hex: c.hex,
            mode: 'link' as const,
            linkedProductId: sourceProduct.id,
            linkedProductSlug: sourceProduct.slug,
            linkedProductName: sourceProduct.name,
            linkedProductImageUrl: sourcePrimaryImg,
          };
          if (!seenGroupProductIds.has(sourceProduct.id)) {
            seenGroupProductIds.add(sourceProduct.id);
            hydratedGroupLinks.push(entry);
          }
          return entry;
        }

        const resolvedTarget =
          (c.linkedProductId
            ? targetProductsMap.get(c.linkedProductId)
            : undefined) ||
          (c.linkedProductSlug
            ? targetsBySlug.get(c.linkedProductSlug.trim().toLowerCase())
            : undefined);

        if (resolvedTarget) {
          const entry = {
            name: c.name,
            hex: c.hex,
            mode: 'link' as const,
            linkedProductId: resolvedTarget.id,
            linkedProductSlug: resolvedTarget.slug,
            linkedProductName: resolvedTarget.name,
            linkedProductImageUrl: getPrimaryImage(resolvedTarget),
          };
          if (!seenGroupProductIds.has(resolvedTarget.id)) {
            seenGroupProductIds.add(resolvedTarget.id);
            hydratedGroupLinks.push(entry);
          }
          return entry;
        }

        return c;
      });

    // Save hydrated self/target metadata back to sourceProduct if changed
    if (JSON.stringify(hydratedSourceColors) !== JSON.stringify(rawColors)) {
      await this.productRepo.update(
        { id: sourceProduct.id },
        {
          colorsJson:
            hydratedSourceColors.length > 0 ? hydratedSourceColors : null,
        },
      );
    }

    const activeTargetIds = new Set<string>();
    targetProductsMap.forEach((p) => {
      if (p.id !== sourceProduct.id) activeTargetIds.add(p.id);
    });

    // Sync full linked color group onto every target product (preserving display/photo colors)
    if (activeTargetIds.size > 0 && hydratedGroupLinks.length > 0) {
      const toSave: ProductEntity[] = [];
      for (const targetId of activeTargetIds) {
        const target = targetProductsMap.get(targetId);
        if (!target) continue;
        const preservedNonLink = (target.colorsJson ?? []).filter(
          (c) => !isLink(c),
        );
        const nextColors = [...hydratedGroupLinks, ...preservedNonLink];
        if (JSON.stringify(nextColors) !== JSON.stringify(target.colorsJson ?? [])) {
          target.colorsJson = nextColors;
          toSave.push(target);
        }
      }
      if (toSave.length > 0) {
        await this.productRepo.save(toSave);
      }
    }

    // Clean up back-links on any products that were unlinked from sourceProduct
    const removedIds = Array.from(new Set(previousLinkedIds)).filter(
      (id) =>
        id &&
        id !== sourceProduct.id &&
        id !== '__SELF__' &&
        uuidRe.test(id) &&
        !activeTargetIds.has(id),
    );
    if (removedIds.length > 0) {
      const removedProducts = await this.productRepo.find({
        where: { id: In(removedIds) },
      });
      const cleanupSaves: ProductEntity[] = [];
      for (const removed of removedProducts) {
        const existingColors = removed.colorsJson ?? [];
        const filtered = existingColors.filter((c) => {
          if (!isLink(c)) return true;
          const pointsToSource =
            c.linkedProductId === sourceProduct.id ||
            c.linkedProductSlug?.trim().toLowerCase() ===
              sourceProduct.slug.toLowerCase();
          return !pointsToSource;
        });
        if (filtered.length !== existingColors.length) {
          removed.colorsJson = filtered.length > 0 ? filtered : null;
          cleanupSaves.push(removed);
        }
      }
      if (cleanupSaves.length > 0) {
        await this.productRepo.save(cleanupSaves);
      }
    }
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

    const savedWithImages = await this.findOneById(saved.id);
    if (
      savedWithImages &&
      (savedWithImages.colorsJson ?? []).some(
        (c) => c.mode === 'link' || (!c.mode && Boolean(c.linkedProductSlug)),
      )
    ) {
      await this.syncLinkedColorGroup(savedWithImages, []);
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

    const previousLinkedIds = (existing.colorsJson ?? [])
      .filter(
        (c) =>
          (c.mode === 'link' || (!c.mode && Boolean(c.linkedProductSlug))) &&
          c.linkedProductId &&
          c.linkedProductId !== id,
      )
      .map((c) => c.linkedProductId as string);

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

    if (dto.colorsJson !== undefined) {
      const updatedWithImages = await this.findOneById(id);
      if (updatedWithImages) {
        await this.syncLinkedColorGroup(updatedWithImages, previousLinkedIds);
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
