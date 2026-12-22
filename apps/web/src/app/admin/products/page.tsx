'use client';

import { useEffect, useState } from 'react';
import {
  calculateDiscountPercent,
  formatNpr,
  type CollectionDto,
  type ProductDto,
} from '@pachyauri/types';
import { GripVertical, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { adminFetch } from '@/lib/admin-api';

interface ProductImageDraft {
  url: string;
  altText?: string;
  cloudinaryPublicId?: string | null;
}

interface ProductFormState {
  id?: string;
  name: string;
  nameNp: string;
  slug: string;
  sku: string;
  priceNpr: string;
  compareAtPriceNpr: string;
  collectionId: string;
  editionBadge: string;
  colorway: string;
  material: string;
  dimensions: string;
  stockCount: string;
  displayOrder: string;
  shortDescription: string;
  description: string;
  images: ProductImageDraft[];
  isSignature: boolean;
  isCurated: boolean;
  isActive: boolean;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  nameNp: '',
  slug: '',
  sku: '',
  priceNpr: '',
  compareAtPriceNpr: '',
  collectionId: '',
  editionBadge: '',
  colorway: '',
  material: '100% Pure Himalayan Pashmina',
  dimensions: '100 cm × 200 cm',
  stockCount: '10',
  displayOrder: '0',
  shortDescription: '',
  description: '',
  images: [],
  isSignature: false,
  isCurated: false,
  isActive: true,
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductDto[]>([]);
  const [collections, setCollections] = useState<CollectionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [orderNotice, setOrderNotice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Drag state for table rows
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  // Explicit numbering map { [productId]: string }
  const [orderDraft, setOrderDraft] = useState<Record<string, string>>({});
  const [orderDirty, setOrderDirty] = useState(false);
  // Drag state for multiple product photos inside modal
  const [imgDragIdx, setImgDragIdx] = useState<number | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [prods, cols] = await Promise.all([
        adminFetch<ProductDto[]>('/admin/products'),
        adminFetch<CollectionDto[]>('/admin/collections'),
      ]);
      setProducts(prods);
      const draft: Record<string, string> = {};
      prods.forEach((p, idx) => {
        draft[p.id] = String(p.displayOrder || idx + 1);
      });
      setOrderDraft(draft);
      setOrderDirty(false);
      setCollections(cols);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRowDrop = async (targetIdx: number) => {
    if (dragIdx === null || dragIdx === targetIdx) {
      setDragIdx(null);
      return;
    }
    const next = [...products];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(targetIdx, 0, moved);
    setProducts(next);
    const updatedDraft: Record<string, string> = {};
    next.forEach((p, i) => {
      updatedDraft[p.id] = String(i + 1);
    });
    setOrderDraft(updatedDraft);
    setOrderDirty(false);
    setDragIdx(null);
    setOrderNotice('Saving new order...');
    try {
      await adminFetch('/admin/products/reorder', {
        method: 'PATCH',
        body: JSON.stringify({ orderedIds: next.map((p) => p.id) }),
      });
      setOrderNotice('Product order saved & cache updated.');
      setTimeout(() => setOrderNotice(null), 3000);
    } catch (err) {
      setOrderNotice(err instanceof Error ? err.message : 'Failed to save order');
    }
  };

  const handleSaveNumbers = async () => {
    const items = products.map((p, idx) => ({
      id: p.id,
      displayOrder: Math.max(
        0,
        Number(orderDraft[p.id] ?? p.displayOrder ?? idx + 1) || 0,
      ),
    }));
    setOrderNotice('Saving order numbers...');
    try {
      await adminFetch('/admin/products/reorder', {
        method: 'PATCH',
        body: JSON.stringify({ items }),
      });
      const sorted = [...products]
        .map((p) => ({
          ...p,
          displayOrder: items.find((i) => i.id === p.id)?.displayOrder ?? p.displayOrder,
        }))
        .sort((a, b) => a.displayOrder - b.displayOrder);
      setProducts(sorted);
      setOrderDirty(false);
      setOrderNotice('Order numbers saved & cache updated.');
      setTimeout(() => setOrderNotice(null), 3000);
    } catch (err) {
      setOrderNotice(err instanceof Error ? err.message : 'Failed to save order numbers');
    }
  };

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setNewImageUrl('');
    setFeedback(null);
    setShowModal(true);
  };

  const openEdit = (p: ProductDto) => {
    setForm({
      id: p.id,
      name: p.name,
      nameNp: p.nameNp || '',
      slug: p.slug,
      sku: p.sku,
      priceNpr: String(p.priceNpr),
      compareAtPriceNpr: p.compareAtPriceNpr ? String(p.compareAtPriceNpr) : '',
      collectionId: p.collectionId || '',
      editionBadge: p.editionBadge || '',
      colorway: p.colorway || '',
      material: p.material || '',
      dimensions: p.dimensions || '',
      stockCount: String(p.stockCount),
      displayOrder: String(p.displayOrder),
      shortDescription: p.shortDescription || '',
      description: p.description || '',
      images: (p.images ?? []).map((img) => ({
        url: img.url,
        altText: img.altText || p.name,
        cloudinaryPublicId: img.cloudinaryPublicId ?? null,
      })),
      isSignature: p.isSignature,
      isCurated: p.isCurated,
      isActive: p.isActive,
    });
    setNewImageUrl('');
    setFeedback(null);
    setShowModal(true);
  };

  const handleUploadImages = async (files: FileList) => {
    setUploading(true);
    try {
      const uploadedList: ProductImageDraft[] = [];
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append('file', file);
        const uploaded = await adminFetch<{ url: string; publicId: string }>(
          '/media/upload',
          { method: 'POST', body: fd },
        );
        uploadedList.push({
          url: uploaded.url,
          cloudinaryPublicId: uploaded.publicId,
          altText: form.name || file.name,
        });
      }
      setForm((f) => ({ ...f, images: [...f.images, ...uploadedList] }));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const addImageByUrl = () => {
    const trimmed = newImageUrl.trim();
    if (!trimmed) return;
    setForm((f) => ({
      ...f,
      images: [...f.images, { url: trimmed, altText: f.name }],
    }));
    setNewImageUrl('');
  };

  const handleImageDrop = (targetIdx: number) => {
    if (imgDragIdx === null || imgDragIdx === targetIdx) {
      setImgDragIdx(null);
      return;
    }
    const next = [...form.images];
    const [moved] = next.splice(imgDragIdx, 1);
    next.splice(targetIdx, 0, moved);
    setForm((f) => ({ ...f, images: next }));
    setImgDragIdx(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    const payload = {
      name: form.name.trim(),
      nameNp: form.nameNp.trim() || null,
      slug:
        form.slug.trim() ||
        form.name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, ''),
      sku: form.sku.trim(),
      priceNpr: Number(form.priceNpr) || 0,
      compareAtPriceNpr: form.compareAtPriceNpr ? Number(form.compareAtPriceNpr) : null,
      collectionId: form.collectionId || null,
      editionBadge: form.editionBadge.trim() || null,
      colorway: form.colorway.trim() || null,
      material: form.material.trim() || null,
      dimensions: form.dimensions.trim() || null,
      stockCount: Number(form.stockCount) || 0,
      displayOrder: Number(form.displayOrder) || 0,
      shortDescription: form.shortDescription.trim() || null,
      description: form.description || null,
      isSignature: form.isSignature,
      isCurated: form.isCurated,
      isActive: form.isActive,
      images: form.images.map((img, idx) => ({
        url: img.url,
        cloudinaryPublicId: img.cloudinaryPublicId ?? null,
        altText: img.altText || form.name.trim(),
        displayOrder: idx + 1,
      })),
    };

    try {
      if (form.id) {
        await adminFetch(`/admin/products/${form.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await adminFetch('/admin/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setShowModal(false);
      await loadData();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: ProductDto) => {
    if (!confirm(`Delete "${p.name}"?`)) return;
    try {
      await adminFetch(`/admin/products/${p.id}`, { method: 'DELETE' });
      await loadData();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-border pb-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-brand">Catalog</p>
          <h1 className="mt-1 font-serif text-4xl font-normal text-espresso">
            Products &amp; Drag-and-Drop Order
          </h1>
          <p className="mt-1 text-xs text-stone-muted">
            Drag rows OR type exact order numbers and click Save Numbers. First photo shows on cards; all photos appear on the detail page.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {orderDirty ? (
            <button
              type="button"
              onClick={handleSaveNumbers}
              className="inline-flex items-center gap-2 border border-brand bg-brand-soft px-4 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-brand hover:bg-brand hover:text-ivory"
            >
              Save Numbers
            </button>
          ) : null}
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 bg-brand px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-ivory hover:bg-brand-dark"
          >
            <Plus className="h-4 w-4" /> Add Product
          </button>
        </div>
      </div>

      {orderNotice ? (
        <p className="border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-800">
          {orderNotice}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-stone-muted">Loading products...</p>
      ) : (
        <div className="overflow-x-auto border border-stone-border bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-stone-border bg-stone-linen/70 text-[10px] uppercase tracking-[0.16em] text-stone-muted">
              <tr>
                <th className="w-24 px-3 py-3">Order #</th>
                <th className="px-4 py-3">Piece</th>
                <th className="px-4 py-3">Photos</th>
                <th className="px-4 py-3">Price (NPR)</th>
                <th className="px-4 py-3">Cutted Price</th>
                <th className="px-4 py-3">Placement</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-border/70">
              {products.map((p, idx) => {
                const discount = calculateDiscountPercent(p.priceNpr, p.compareAtPriceNpr);
                return (
                  <tr
                    key={p.id}
                    draggable
                    onDragStart={() => setDragIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleRowDrop(idx)}
                    className={`transition hover:bg-ivory/60 ${
                      dragIdx === idx ? 'opacity-40 bg-brand-soft' : ''
                    }`}
                  >
                    <td className="px-3 py-3 text-stone-muted">
                      <div className="flex items-center gap-1.5">
                        <GripVertical className="h-4 w-4 flex-shrink-0 cursor-grab active:cursor-grabbing" />
                        <input
                          type="number"
                          min={0}
                          aria-label={`Order number for ${p.name}`}
                          value={orderDraft[p.id] ?? String(p.displayOrder || idx + 1)}
                          onChange={(e) => {
                            setOrderDraft((prev) => ({
                              ...prev,
                              [p.id]: e.target.value,
                            }));
                            setOrderDirty(true);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveNumbers();
                            }
                          }}
                          className="w-14 border border-stone-border bg-white px-1.5 py-1 text-center text-[11px] font-medium text-espresso focus:border-brand focus:outline-none"
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.images?.[0]?.url || ''}
                          alt={p.name}
                          className="h-12 w-10 border border-stone-border object-cover bg-stone-linen"
                        />
                        <div>
                          <p className="font-serif text-base text-espresso">{p.name}</p>
                          <p className="text-[11px] text-stone-muted">
                            {p.collection?.name || 'Unassigned'} · {p.sku}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-stone-muted">
                      {p.images?.length || 0}
                    </td>
                    <td className="px-4 py-3 font-medium text-brand">
                      {formatNpr(p.priceNpr)}
                    </td>
                    <td className="px-4 py-3">
                      {p.compareAtPriceNpr && p.compareAtPriceNpr > p.priceNpr ? (
                        <div className="flex items-center gap-1.5">
                          <span className="text-stone-muted line-through">
                            {formatNpr(p.compareAtPriceNpr)}
                          </span>
                          <span className="bg-brand-soft px-1.5 py-0.5 text-[9px] font-semibold text-brand">
                            -{discount}%
                          </span>
                        </div>
                      ) : (
                        <span className="text-stone-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {p.isSignature ? (
                          <span className="bg-espresso px-1.5 py-0.5 text-[9px] uppercase text-ivory">
                            Signature
                          </span>
                        ) : null}
                        {p.isCurated ? (
                          <span className="bg-brand px-1.5 py-0.5 text-[9px] uppercase text-ivory">
                            Curated
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="p-1.5 text-stone-muted hover:text-brand"
                          title="Edit"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          className="p-1.5 text-stone-muted hover:text-red-700"
                          title="Delete"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {showModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-deep/70 p-4">
          <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto border border-stone-border bg-ivory p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-border pb-4">
              <h2 className="font-serif text-3xl text-espresso">
                {form.id ? 'Edit Product' : 'New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-stone-muted hover:text-espresso"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-5 text-xs">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                    Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="mt-1 w-full border border-stone-border bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                    Nepali Name (optional)
                  </label>
                  <input
                    value={form.nameNp}
                    onChange={(e) => setForm({ ...form, nameNp: e.target.value })}
                    className="mt-1 w-full border border-stone-border bg-white px-3 py-2 font-nepali"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                    Slug *
                  </label>
                  <input
                    required
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    className="mt-1 w-full border border-stone-border bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                    SKU *
                  </label>
                  <input
                    required
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    className="mt-1 w-full border border-stone-border bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                    Selling Price (NPR) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={form.priceNpr}
                    onChange={(e) => setForm({ ...form, priceNpr: e.target.value })}
                    className="mt-1 w-full border border-stone-border bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                    Cutted / Compare-at Price (NPR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.compareAtPriceNpr}
                    onChange={(e) =>
                      setForm({ ...form, compareAtPriceNpr: e.target.value })
                    }
                    className="mt-1 w-full border border-stone-border bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                    Collection
                  </label>
                  <select
                    value={form.collectionId}
                    onChange={(e) =>
                      setForm({ ...form, collectionId: e.target.value })
                    }
                    className="mt-1 w-full border border-stone-border bg-white px-3 py-2"
                  >
                    <option value="">— None —</option>
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                    Edition Badge (optional)
                  </label>
                  <input
                    value={form.editionBadge}
                    onChange={(e) =>
                      setForm({ ...form, editionBadge: e.target.value })
                    }
                    placeholder="LIMITED EDITION / SMALL BATCH"
                    className="mt-1 w-full border border-stone-border bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                    Material
                  </label>
                  <input
                    value={form.material}
                    onChange={(e) => setForm({ ...form, material: e.target.value })}
                    className="mt-1 w-full border border-stone-border bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                    Dimensions
                  </label>
                  <input
                    value={form.dimensions}
                    onChange={(e) => setForm({ ...form, dimensions: e.target.value })}
                    className="mt-1 w-full border border-stone-border bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                    Stock Count
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.stockCount}
                    onChange={(e) => setForm({ ...form, stockCount: e.target.value })}
                    className="mt-1 w-full border border-stone-border bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                    Shade / Colorway
                  </label>
                  <input
                    value={form.colorway}
                    onChange={(e) => setForm({ ...form, colorway: e.target.value })}
                    className="mt-1 w-full border border-stone-border bg-white px-3 py-2"
                  />
                </div>
              </div>

              {/* MULTIPLE PHOTOS MANAGER (drag to reorder; #1 is homepage cover) */}
              <div className="border border-stone-border bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-brand">
                      Product Photos ({form.images.length})
                    </p>
                    <p className="text-[11px] text-stone-muted">
                      Drag photos to reorder. Photo #1 shows on homepage &amp; cards; all photos appear on the detail page.
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 bg-brand px-3 py-2 text-[11px] uppercase tracking-wider text-ivory hover:bg-brand-dark">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? 'Uploading...' : 'Upload Photos'}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files?.length) handleUploadImages(e.target.files);
                      }}
                    />
                  </label>
                </div>

                <div className="mt-3 flex gap-2">
                  <input
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    placeholder="Or paste image URL and click Add..."
                    className="flex-1 border border-stone-border bg-ivory/40 px-3 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={addImageByUrl}
                    className="border border-espresso px-3 py-1.5 text-[11px] uppercase tracking-wider hover:bg-espresso hover:text-ivory"
                  >
                    Add URL
                  </button>
                </div>

                {form.images.length > 0 ? (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {form.images.map((img, idx) => (
                      <div
                        key={`${img.url}-${idx}`}
                        draggable
                        onDragStart={() => setImgDragIdx(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleImageDrop(idx)}
                        className="group relative cursor-grab overflow-hidden border border-stone-border bg-stone-linen"
                      >
                        <img
                          src={img.url}
                          alt={img.altText || ''}
                          className="aspect-square w-full object-cover"
                        />
                        {idx === 0 ? (
                          <span className="absolute left-1.5 top-1.5 bg-brand px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wider text-ivory">
                            Cover #1
                          </span>
                        ) : (
                          <span className="absolute left-1.5 top-1.5 bg-espresso/75 px-1.5 py-0.5 text-[8px] text-ivory">
                            #{idx + 1}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              images: f.images.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-espresso/80 text-ivory hover:bg-brand"
                          title="Remove photo"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              <div>
                <label className="text-[10px] uppercase tracking-wider text-stone-muted">
                  Short Summary
                </label>
                <input
                  value={form.shortDescription}
                  onChange={(e) =>
                    setForm({ ...form, shortDescription: e.target.value })
                  }
                  className="mt-1 w-full border border-stone-border bg-white px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[10px] uppercase tracking-wider text-stone-muted">
                  Rich Text Description (supports website colors &amp; inline photos)
                </label>
                <RichTextEditor
                  value={form.description}
                  onChange={(html) => setForm((f) => ({ ...f, description: html }))}
                />
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isSignature}
                    onChange={(e) =>
                      setForm({ ...form, isSignature: e.target.checked })
                    }
                  />
                  <span>Show in Signature Pieces</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isCurated}
                    onChange={(e) =>
                      setForm({ ...form, isCurated: e.target.checked })
                    }
                  />
                  <span>Show in Curated Editions</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) =>
                      setForm({ ...form, isActive: e.target.checked })
                    }
                  />
                  <span>Active on Storefront</span>
                </label>
              </div>

              {feedback ? <p className="text-brand">{feedback}</p> : null}

              <div className="flex justify-end gap-3 border-t border-stone-border pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="border border-stone-border px-5 py-2 text-stone-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-brand px-6 py-2 uppercase tracking-[0.14em] text-ivory hover:bg-brand-dark disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
