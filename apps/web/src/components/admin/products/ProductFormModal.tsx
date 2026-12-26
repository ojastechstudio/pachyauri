'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  calculateDiscountPercent,
  type CollectionDto,
  type ProductAttributeDto,
  type ProductColorOptionDto,
  type ProductDto,
  type ProductStatus,
  type ProductVariantOptionDto,
} from '@pachyauri/types';
import { Plus, X } from 'lucide-react';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { AdminModal } from '@/components/admin/ui/AdminModal';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import { resolveProductStatus } from '@/components/admin/ui/AdminStatusBadge';
import { adminFetch } from '@/lib/admin-api';
import {
  ProductColorsEditor,
  SELF_PRODUCT_SENTINEL,
  isSelfColorLink,
  resolveColorMode,
} from './ProductColorsEditor';
import {
  ProductImageManager,
  type ProductImageDraft,
} from './ProductImageManager';
import { ProductVariantsEditor } from './ProductVariantsEditor';

interface ProductFormState {
  id?: string;
  name: string;
  nameNp: string;
  slug: string;
  sku: string;
  priceNpr: string;
  compareAtPriceNpr: string;
  currency: string;
  unit: string;
  status: ProductStatus;
  collectionId: string;
  tags: string[];
  editionBadge: string;
  colorway: string;
  material: string;
  dimensions: string;
  origin: string;
  careInstructions: string;
  stockCount: string;
  displayOrder: string;
  shortDescription: string;
  description: string;
  colorsJson: ProductColorOptionDto[];
  variantsJson: ProductVariantOptionDto[];
  attributesJson: ProductAttributeDto[];
  images: ProductImageDraft[];
  showInCollections: boolean;
  isSignature: boolean;
  isCurated: boolean;
  metaTitle: string;
  metaDescription: string;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildInitialForm(product?: ProductDto | null): ProductFormState {
  if (!product) {
    return {
      name: '',
      nameNp: '',
      slug: '',
      sku: '',
      priceNpr: '',
      compareAtPriceNpr: '',
      currency: 'NPR',
      unit: '',
      status: 'ACTIVE',
      collectionId: '',
      tags: [],
      editionBadge: '',
      colorway: '',
      material: '100% Pure Himalayan Pashmina',
      dimensions: '100 cm × 200 cm',
      origin: 'Handwoven in Nepal',
      careInstructions: '',
      stockCount: '10',
      displayOrder: '0',
      shortDescription: '',
      description: '',
      colorsJson: [],
      variantsJson: [],
      attributesJson: [],
      images: [],
      showInCollections: false,
      isSignature: false,
      isCurated: false,
      metaTitle: '',
      metaDescription: '',
    };
  }

  return {
    id: product.id,
    name: product.name || '',
    nameNp: product.nameNp || '',
    slug: product.slug || '',
    sku: product.sku || '',
    priceNpr: String(product.priceNpr ?? ''),
    compareAtPriceNpr: product.compareAtPriceNpr
      ? String(product.compareAtPriceNpr)
      : '',
    currency: product.currency || 'NPR',
    unit: product.unit || '',
    status: resolveProductStatus(product.status, product.isActive),
    collectionId: product.collectionId || '',
    tags: product.tags ?? [],
    editionBadge: product.editionBadge || '',
    colorway: product.colorway || '',
    material: product.material || '',
    dimensions: product.dimensions || '',
    origin: product.origin || 'Handwoven in Nepal',
    careInstructions: product.careInstructions || '',
    stockCount: String(product.stockCount ?? 0),
    displayOrder: String(product.displayOrder ?? 0),
    shortDescription: product.shortDescription || '',
    description: product.description || '',
    colorsJson: product.colorsJson ?? [],
    variantsJson: product.variantsJson ?? [],
    attributesJson: product.attributesJson ?? [],
    images: (product.images ?? []).map((img) => ({
      url: img.url,
      altText: img.altText || '',
      cloudinaryPublicId: img.cloudinaryPublicId ?? null,
    })),
    isSignature: Boolean(product.isSignature),
    showInCollections: Boolean(product.showInCollections),
    isCurated: Boolean(product.isCurated),
    metaTitle: product.metaTitle || '',
    metaDescription: product.metaDescription || '',
  };
}

export function ProductFormModal({
  open,
  product,
  collections,
  allProducts = [],
  colorPresets = [],
  onCollectionCreated,
  onClose,
  onSaved,
}: {
  open: boolean;
  product: ProductDto | null;
  collections: CollectionDto[];
  allProducts?: Array<{
    id: string;
    name: string;
    slug: string;
    sku?: string | null;
    imageUrl?: string | null;
  }>;
  colorPresets?: Array<{ name: string; hex: string; count: number }>;
  onCollectionCreated: (col: CollectionDto) => void;
  onClose: () => void;
  onSaved: (saved: ProductDto, isEdit: boolean) => void;
}) {
  const toast = useAdminToast();
  const [form, setForm] = useState<ProductFormState>(() =>
    buildInitialForm(product),
  );
  const descriptionRef = useRef<string>(product?.description || '');
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [tagInput, setTagInput] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Quick inline category creator
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [creatingCat, setCreatingCat] = useState(false);

  useEffect(() => {
    if (open) {
      const initial = buildInitialForm(product);
      setForm(initial);
      descriptionRef.current = initial.description;
      setSlugTouched(Boolean(product));
      setTagInput('');
      setErrors({});
      setShowNewCat(false);
      setNewCatName('');
    }
  }, [open, product]);

  const handleDescriptionChange = useCallback((html: string) => {
    descriptionRef.current = html;
  }, []);

  const handleColorsChange = useCallback((next: ProductColorOptionDto[]) => {
    setForm((prev) => ({ ...prev, colorsJson: next }));
    setErrors((prev) => {
      if (!prev.colorsJson) return prev;
      const copy = { ...prev };
      delete copy.colorsJson;
      return copy;
    });
  }, []);

  const handleVariantsChange = useCallback((next: ProductVariantOptionDto[]) => {
    setForm((prev) => ({ ...prev, variantsJson: next }));
  }, []);

  const handleAttributesChange = useCallback((next: ProductAttributeDto[]) => {
    setForm((prev) => ({ ...prev, attributesJson: next }));
  }, []);

  const handleImagesChange = useCallback((next: ProductImageDraft[]) => {
    setForm((prev) => ({ ...prev, images: next }));
  }, []);

  const setField = <K extends keyof ProductFormState>(
    key: K,
    value: ProductFormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const addTag = () => {
    const raw = tagInput.trim();
    if (!raw) return;
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    setField('tags', Array.from(new Set([...form.tags, ...parts])));
    setTagInput('');
  };

  const handleQuickCreateCategory = async () => {
    const name = newCatName.trim();
    if (!name) return;
    setCreatingCat(true);
    try {
      const created = await adminFetch<CollectionDto>('/admin/collections', {
        method: 'POST',
        body: JSON.stringify({
          name,
          slug: slugify(name),
          imageUrl:
            form.images[0]?.url ||
            'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&w=900&q=85',
          isActive: true,
          isFeatured: false,
        }),
      });
      onCollectionCreated(created);
      setField('collectionId', created.id);
      setNewCatName('');
      setShowNewCat(false);
      toast.success(`Category "${created.name}" created & selected.`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to create category.',
      );
    } finally {
      setCreatingCat(false);
    }
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = 'Product name is required.';
    if (!form.slug.trim()) next.slug = 'URL slug is required.';

    const price = Number(form.priceNpr);
    if (form.priceNpr === '' || Number.isNaN(price) || price < 0) {
      next.priceNpr = 'Enter a valid base price (0 or higher).';
    }

    if (form.compareAtPriceNpr.trim() !== '') {
      const compare = Number(form.compareAtPriceNpr);
      if (Number.isNaN(compare) || compare < 0) {
        next.compareAtPriceNpr = 'Compare-at price must be 0 or higher.';
      } else if (compare > 0 && !Number.isNaN(price) && compare <= price) {
        next.compareAtPriceNpr =
          'Compare-at price must be greater than base price.';
      }
    }

    const currentSlug = slugify(form.slug);
    const hasOtherLinks = form.colorsJson.some(
      (c) =>
        resolveColorMode(c) === 'link' &&
        Boolean(c.linkedProductSlug) &&
        !isSelfColorLink(c, form.id, currentSlug),
    );
    const hasSelfLink = form.colorsJson.some((c) =>
      isSelfColorLink(c, form.id, currentSlug),
    );
    if (hasOtherLinks && !hasSelfLink) {
      next.colorsJson =
        "Please set this product's own color so linked products can automatically link back to it.";
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      toast.error('Please fix the highlighted fields before saving.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        nameNp: form.nameNp.trim() || null,
        slug: slugify(form.slug),
        sku: form.sku.trim() ? form.sku.trim().toUpperCase() : null,
        priceNpr: Math.round(Number(form.priceNpr)),
        compareAtPriceNpr: form.compareAtPriceNpr.trim()
          ? Math.round(Number(form.compareAtPriceNpr))
          : null,
        currency: form.currency.trim() || 'NPR',
        unit: form.unit.trim() || null,
        status: form.status,
        isActive: form.status === 'ACTIVE',
        collectionId: form.collectionId || null,
        tags: form.tags,
        editionBadge: form.editionBadge.trim() || null,
        colorway: form.colorway.trim() || null,
        material: form.material.trim() || null,
        dimensions: form.dimensions.trim() || null,
        origin: form.origin.trim() || null,
        careInstructions: form.careInstructions.trim() || null,
        stockCount: Number(form.stockCount) > 0 ? Math.round(Number(form.stockCount)) : 0,
        displayOrder: Math.max(0, Math.round(Number(form.displayOrder) || 0)),
        shortDescription: form.shortDescription.trim() || null,
        description: descriptionRef.current || null,
        colorsJson: form.colorsJson
          .filter(
            (c) =>
              c.name.trim() &&
              /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(c.hex.trim()),
          )
          .map((c) => {
            const base = {
              name: c.name.trim(),
              hex: c.hex.trim().toUpperCase(),
            };
            if (c.mode === 'photo' && c.imageUrl?.trim()) {
              return {
                ...base,
                mode: 'photo' as const,
                imageUrl: c.imageUrl.trim(),
              };
            }
            if (c.mode === 'link' && c.linkedProductSlug) {
              const isSelf = isSelfColorLink(c, form.id, slugify(form.slug));
              if (isSelf) {
                return {
                  ...base,
                  mode: 'link' as const,
                  linkedProductId: form.id || SELF_PRODUCT_SENTINEL,
                  linkedProductSlug: slugify(form.slug),
                  linkedProductName: form.name.trim(),
                  linkedProductImageUrl: form.images[0]?.url ?? null,
                };
              }
              return {
                ...base,
                mode: 'link' as const,
                linkedProductId: c.linkedProductId ?? null,
                linkedProductSlug: c.linkedProductSlug,
                linkedProductName: c.linkedProductName ?? null,
                linkedProductImageUrl: c.linkedProductImageUrl ?? null,
              };
            }
            if (!c.mode && c.imageUrl?.trim() && !c.linkedProductSlug) {
              return {
                ...base,
                mode: 'photo' as const,
                imageUrl: c.imageUrl.trim(),
              };
            }
            if (!c.mode && c.linkedProductSlug) {
              return {
                ...base,
                mode: 'link' as const,
                linkedProductId: c.linkedProductId ?? null,
                linkedProductSlug: c.linkedProductSlug,
                linkedProductName: c.linkedProductName ?? null,
                linkedProductImageUrl: c.linkedProductImageUrl ?? null,
              };
            }
            return { ...base, mode: 'display' as const };
          }),
        variantsJson: form.variantsJson.filter(
          (v) => v.name.trim() && v.values.length > 0,
        ),
        attributesJson: form.attributesJson.filter(
          (a) => a.key.trim() && a.value.trim(),
        ),
        images: form.images.map((img, i) => ({
          url: img.url,
          altText: img.altText?.trim() || form.name.trim(),
          cloudinaryPublicId: img.cloudinaryPublicId ?? null,
          displayOrder: i + 1,
        })),
        showInCollections: form.showInCollections,
        isSignature: form.isSignature,
        isCurated: form.isCurated,
        metaTitle: form.metaTitle.trim() || null,
        metaDescription: form.metaDescription.trim() || null,
      };

      const isEdit = Boolean(form.id);
      const saved = await adminFetch<ProductDto>(
        isEdit ? `/admin/products/${form.id}` : '/admin/products',
        {
          method: isEdit ? 'PATCH' : 'POST',
          body: JSON.stringify(payload),
        },
      );
      toast.success(
        isEdit ? `Updated "${saved.name}".` : `Created "${saved.name}".`,
      );
      onSaved(saved, isEdit);
      onClose();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save product.',
      );
    } finally {
      setSaving(false);
    }
  };

  const priceNum = Number(form.priceNpr) || 0;
  const compareNum = Number(form.compareAtPriceNpr) || 0;
  const discountPct = calculateDiscountPercent(priceNum, compareNum);

  const inputCls = (hasErr?: string) =>
    `mt-1 w-full border bg-white px-3 py-2 text-xs text-espresso focus:outline-none ${
      hasErr ? 'border-red-500 focus:border-red-600' : 'border-stone-border focus:border-brand'
    }`;

  return (
    <AdminModal
      open={open}
      onClose={onClose}
      title={form.id ? `Edit Product` : 'Add New Product'}
      subtitle="Configure pricing, inventory, category, tags, dynamic options, attributes, and photos."
      maxWidthClass="max-w-4xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="border border-stone-border bg-white px-5 py-2.5 text-xs uppercase tracking-wider text-espresso hover:border-espresso disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="admin-product-form"
            disabled={saving}
            className="bg-brand px-6 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-ivory hover:bg-brand-dark disabled:opacity-60"
          >
            {saving
              ? 'Saving...'
              : form.id
                ? 'Save Changes'
                : 'Create Product'}
          </button>
        </>
      }
    >
      <form
        id="admin-product-form"
        onSubmit={handleSubmit}
        className="space-y-5"
      >
        {/* Core Identity */}
        <section className="space-y-3 border border-stone-border bg-white p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand">
            Basic Details
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                Product Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => {
                  const v = e.target.value;
                  setField('name', v);
                  if (!slugTouched) setField('slug', slugify(v));
                }}
                className={inputCls(errors.name)}
              />
              {errors.name ? (
                <p className="mt-1 text-[10px] text-red-600">{errors.name}</p>
              ) : null}
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                Nepali Name (Optional)
              </label>
              <input
                type="text"
                value={form.nameNp}
                onChange={(e) => setField('nameNp', e.target.value)}
                className={`${inputCls()} font-nepali`}
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                URL Slug *
              </label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setField('slug', e.target.value);
                }}
                className={inputCls(errors.slug)}
              />
              {errors.slug ? (
                <p className="mt-1 text-[10px] text-red-600">{errors.slug}</p>
              ) : null}
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                SKU (Optional)
              </label>
              <input
                type="text"
                value={form.sku}
                onChange={(e) => setField('sku', e.target.value)}
                placeholder="PCH-SHW-001 (optional)"
                className={inputCls()}
              />
            </div>
          </div>

          {/* Category + Quick Create */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between">
                <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                  Category / Collection
                </label>
                <button
                  type="button"
                  onClick={() => setShowNewCat((v) => !v)}
                  className="inline-flex items-center gap-0.5 text-[10px] font-medium text-brand hover:underline"
                >
                  <Plus className="h-3 w-3" /> New Category
                </button>
              </div>
              <select
                value={form.collectionId}
                onChange={(e) => setField('collectionId', e.target.value)}
                className={inputCls()}
              >
                <option value="">Uncategorized</option>
                {collections.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              {showNewCat ? (
                <div className="mt-2 flex gap-2 border border-brand/30 bg-brand-soft/30 p-2">
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="Category name..."
                    className="flex-1 border border-stone-border bg-white px-2.5 py-1.5 text-xs focus:border-brand focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={creatingCat || !newCatName.trim()}
                    onClick={handleQuickCreateCategory}
                    className="bg-brand px-3 py-1.5 text-[10px] uppercase tracking-wider text-ivory disabled:opacity-50"
                  >
                    {creatingCat ? '...' : 'Create'}
                  </button>
                </div>
              ) : null}
            </div>

            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                Edition Badge (Optional)
              </label>
              <input
                type="text"
                value={form.editionBadge}
                onChange={(e) => setField('editionBadge', e.target.value)}
                placeholder="LIMITED EDITION / NEW ARRIVAL"
                className={inputCls()}
              />
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Tags
            </label>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {form.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 border border-stone-border bg-ivory px-2.5 py-0.5 text-[11px] text-espresso"
                >
                  #{tag}
                  <button
                    type="button"
                    onClick={() =>
                      setField(
                        'tags',
                        form.tags.filter((t) => t !== tag),
                      )
                    }
                    className="text-stone-muted hover:text-red-700"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="mt-1.5 flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag();
                  }
                }}
                placeholder="Add tags (e.g., bridal, winter, gift) and press Enter"
                className="flex-1 border border-stone-border bg-ivory/40 px-3 py-1.5 text-xs text-espresso focus:border-brand focus:outline-none"
              />
              <button
                type="button"
                onClick={addTag}
                className="border border-espresso px-3 py-1.5 text-[10px] uppercase tracking-wider text-espresso hover:bg-espresso hover:text-ivory"
              >
                Add
              </button>
            </div>
          </div>
        </section>

        {/* Pricing, Inventory & Status */}
        <section className="space-y-3 border border-stone-border bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand">
              Pricing, Stock &amp; Status
            </p>
            {discountPct > 0 ? (
              <span className="bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
                {discountPct}% Discount Active
              </span>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                Base Price *
              </label>
              <input
                type="number"
                min={0}
                value={form.priceNpr}
                onChange={(e) => setField('priceNpr', e.target.value)}
                className={inputCls(errors.priceNpr)}
              />
              {errors.priceNpr ? (
                <p className="mt-1 text-[10px] text-red-600">
                  {errors.priceNpr}
                </p>
              ) : null}
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                Compare-At Price
              </label>
              <input
                type="number"
                min={0}
                value={form.compareAtPriceNpr}
                onChange={(e) => setField('compareAtPriceNpr', e.target.value)}
                placeholder="Original price"
                className={inputCls(errors.compareAtPriceNpr)}
              />
              {errors.compareAtPriceNpr ? (
                <p className="mt-1 text-[10px] text-red-600">
                  {errors.compareAtPriceNpr}
                </p>
              ) : null}
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                Currency
              </label>
              <input
                type="text"
                list="currency-options"
                value={form.currency}
                onChange={(e) =>
                  setField('currency', e.target.value.toUpperCase())
                }
                placeholder="NPR"
                className={inputCls()}
              />
              <datalist id="currency-options">
                <option value="NPR" />
                <option value="USD" />
                <option value="INR" />
                <option value="EUR" />
              </datalist>
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                Unit (Optional)
              </label>
              <input
                type="text"
                value={form.unit}
                onChange={(e) => setField('unit', e.target.value)}
                placeholder="piece / set / box"
                className={inputCls()}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                Availability
              </label>
              <select
                value={Number(form.stockCount) > 0 ? 'IN_STOCK' : 'OUT_OF_STOCK'}
                onChange={(e) =>
                  setField(
                    'stockCount',
                    e.target.value === 'IN_STOCK' ? '10' : '0',
                  )
                }
                className={inputCls()}
              >
                <option value="IN_STOCK">In Stock</option>
                <option value="OUT_OF_STOCK">Out of Stock</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                Visibility Status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setField('status', e.target.value as ProductStatus)
                }
                className={inputCls()}
              >
                <option value="ACTIVE">Active (Visible on store)</option>
                <option value="DRAFT">Draft (Hidden)</option>
                <option value="ARCHIVED">Archived (Hidden)</option>
              </select>
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                Display Order
              </label>
              <input
                type="number"
                min={0}
                value={form.displayOrder}
                onChange={(e) => setField('displayOrder', e.target.value)}
                className={inputCls()}
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 pt-1 text-xs">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={form.showInCollections}
                onChange={(e) =>
                  setField('showInCollections', e.target.checked)
                }
                className="accent-brand"
              />
              <span>Show in Home Collections</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={form.isSignature}
                onChange={(e) => setField('isSignature', e.target.checked)}
                className="accent-brand"
              />
              <span>Feature in Signature Edit</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={form.isCurated}
                onChange={(e) => setField('isCurated', e.target.checked)}
                className="accent-brand"
              />
              <span>Feature in Curated Editions</span>
            </label>
          </div>
        </section>

        {/* Descriptions */}
        <section className="space-y-3 border border-stone-border bg-white p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand">
            Descriptions
          </p>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Short Summary
            </label>
            <textarea
              rows={2}
              value={form.shortDescription}
              onChange={(e) => setField('shortDescription', e.target.value)}
              className={inputCls()}
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] uppercase tracking-wider text-stone-muted">
              Full Description (Rich Text)
            </label>
            <RichTextEditor
              key={product?.id ?? 'new'}
              value={form.description}
              onChange={handleDescriptionChange}
            />
          </div>
        </section>

        {/* Core Specifications */}
        <section className="space-y-3 border border-stone-border bg-white p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand">
            Core Specifications
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                Material
              </label>
              <input
                type="text"
                value={form.material}
                onChange={(e) => setField('material', e.target.value)}
                className={inputCls()}
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                Dimensions
              </label>
              <input
                type="text"
                value={form.dimensions}
                onChange={(e) => setField('dimensions', e.target.value)}
                className={inputCls()}
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                Shade / Colorway
              </label>
              <input
                type="text"
                value={form.colorway}
                onChange={(e) => setField('colorway', e.target.value)}
                className={inputCls()}
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                Origin
              </label>
              <input
                type="text"
                value={form.origin}
                onChange={(e) => setField('origin', e.target.value)}
                className={inputCls()}
              />
            </div>
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Care Instructions
            </label>
            <textarea
              rows={2}
              value={form.careInstructions}
              onChange={(e) => setField('careInstructions', e.target.value)}
              className={inputCls()}
            />
          </div>
        </section>

        {/* Color Options (Display, Link Product, or Switch Photo) */}
        <ProductColorsEditor
          colors={form.colorsJson}
          availableProducts={allProducts}
          productImages={form.images}
          colorPresets={colorPresets}
          currentProductId={form.id}
          currentProductName={form.name}
          currentProductSlug={slugify(form.slug)}
          currentProductImageUrl={form.images[0]?.url ?? null}
          validationError={errors.colorsJson}
          onChange={handleColorsChange}
        />

        {/* Dynamic Variants & Attributes */}
        <ProductVariantsEditor
          variants={form.variantsJson}
          onVariantsChange={handleVariantsChange}
          attributes={form.attributesJson}
          onAttributesChange={handleAttributesChange}
        />

        {/* Multi-Image Manager */}
        <ProductImageManager
          images={form.images}
          onChange={handleImagesChange}
          defaultAltText={form.name}
        />

        {/* SEO */}
        <section className="space-y-3 border border-stone-border bg-white p-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand">
            SEO Metadata (Optional)
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                Meta Title
              </label>
              <input
                type="text"
                value={form.metaTitle}
                onChange={(e) => setField('metaTitle', e.target.value)}
                className={inputCls()}
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                Meta Description
              </label>
              <input
                type="text"
                value={form.metaDescription}
                onChange={(e) => setField('metaDescription', e.target.value)}
                className={inputCls()}
              />
            </div>
          </div>
        </section>
      </form>
    </AdminModal>
  );
}
