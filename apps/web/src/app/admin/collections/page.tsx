'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { CollectionDto } from '@pachyauri/types';
import { GripVertical, Pencil, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { AdminModal } from '@/components/admin/ui/AdminModal';
import { AdminPageHeader } from '@/components/admin/ui/AdminPageHeader';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import { adminFetch } from '@/lib/admin-api';

interface CollectionFormState {
  id?: string;
  name: string;
  nameNp: string;
  slug: string;
  description: string;
  imageUrl: string;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: string;
}

const EMPTY_COL: CollectionFormState = {
  name: '',
  nameNp: '',
  slug: '',
  description: '',
  imageUrl: '',
  isFeatured: false,
  isActive: true,
  displayOrder: '0',
};

function slugify(val: string) {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function AdminCollectionsPage() {
  const router = useRouter();
  const toast = useAdminToast();

  const [collections, setCollections] = useState<CollectionDto[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CollectionFormState>(EMPTY_COL);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminFetch<CollectionDto[]>('/admin/collections');
      setCollections(data);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load collections.',
      );
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return collections;
    return collections.filter((c) =>
      `${c.name} ${c.nameNp || ''} ${c.slug} ${c.description || ''}`
        .toLowerCase()
        .includes(term),
    );
  }, [collections, search]);

  const canDrag = !search.trim();

  const handleDrop = async (targetIdx: number) => {
    if (!canDrag || dragIdx === null || dragIdx === targetIdx) {
      setDragIdx(null);
      return;
    }
    const prev = collections;
    const next = [...collections];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(targetIdx, 0, moved);
    setCollections(next);
    setDragIdx(null);

    try {
      await adminFetch('/admin/collections/reorder', {
        method: 'PATCH',
        body: JSON.stringify({ orderedIds: next.map((c) => c.id) }),
      });
      toast.success('Collection order updated.');
      router.refresh();
    } catch (err) {
      setCollections(prev);
      toast.error(
        err instanceof Error ? err.message : 'Failed to reorder collections.',
      );
    }
  };

  const handleQuickToggle = async (
    c: CollectionDto,
    field: 'isActive' | 'isFeatured',
  ) => {
    setBusyId(c.id);
    const nextVal = !c[field];
    try {
      const updated = await adminFetch<CollectionDto>(
        `/admin/collections/${c.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ [field]: nextVal }),
        },
      );
      setCollections((prev) =>
        prev.map((item) =>
          item.id === c.id
            ? { ...item, ...updated, productCount: item.productCount }
            : item,
        ),
      );
      toast.success(
        `${field === 'isActive' ? 'Visibility' : 'Featured'} updated for "${c.name}".`,
      );
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to update collection.',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await adminFetch<{ url: string }>('/media/upload', {
        method: 'POST',
        body: fd,
      });
      setForm((f) => ({ ...f, imageUrl: res.url }));
      toast.success('Collection image uploaded.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        nameNp: form.nameNp.trim() || null,
        slug: slugify(form.slug || form.name),
        description: form.description.trim() || null,
        imageUrl: form.imageUrl.trim(),
        isFeatured: form.isFeatured,
        isActive: form.isActive,
        displayOrder: Number(form.displayOrder) || 0,
      };
      if (form.id) {
        const updated = await adminFetch<CollectionDto>(
          `/admin/collections/${form.id}`,
          {
            method: 'PATCH',
            body: JSON.stringify(payload),
          },
        );
        setCollections((prev) =>
          prev.map((c) =>
            c.id === form.id
              ? { ...c, ...updated, productCount: c.productCount }
              : c,
          ),
        );
        toast.success(`Updated "${updated.name}".`);
      } else {
        const created = await adminFetch<CollectionDto>('/admin/collections', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setCollections((prev) => [...prev, { ...created, productCount: 0 }]);
        toast.success(`Created "${created.name}".`);
      }
      setShowModal(false);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save collection.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: CollectionDto) => {
    if (!window.confirm(`Delete collection "${c.name}"?`)) return;
    setBusyId(c.id);
    try {
      await adminFetch(`/admin/collections/${c.id}`, { method: 'DELETE' });
      setCollections((prev) => prev.filter((item) => item.id !== c.id));
      toast.success(`Deleted "${c.name}".`);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to delete collection.',
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Catalog"
        title="Collections & Categories"
        subtitle="Drag cards to reorder, toggle visibility or featured status inline, or add/edit categories."
        actions={
          <button
            type="button"
            onClick={() => {
              setForm(EMPTY_COL);
              setShowModal(true);
            }}
            className="inline-flex items-center gap-2 bg-brand px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-ivory hover:bg-brand-dark"
          >
            <Plus className="h-4 w-4" /> Add Collection
          </button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border border-stone-border bg-white p-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search collections..."
            className="w-full border border-stone-border bg-ivory/60 py-2 pl-9 pr-8 text-xs focus:border-brand focus:outline-none"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-muted hover:text-brand"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
        <p className="text-[11px] text-stone-muted">
          Showing <strong className="text-espresso">{filtered.length}</strong> of{' '}
          <strong className="text-espresso">{collections.length}</strong> collections
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-60 animate-pulse border border-stone-border bg-white"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c, idx) => (
            <div
              key={c.id}
              draggable={canDrag}
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => {
                if (canDrag) e.preventDefault();
              }}
              onDrop={() => handleDrop(idx)}
              className={`flex h-full flex-col border border-stone-border bg-white transition ${
                canDrag ? 'cursor-grab active:cursor-grabbing' : ''
              } ${dragIdx === idx ? 'opacity-40' : ''} ${
                !c.isActive ? 'opacity-75' : ''
              }`}
            >
              <div className="relative aspect-[16/9] flex-shrink-0 overflow-hidden bg-stone-linen">
                <img
                  src={c.imageUrl}
                  alt={c.name}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-sm bg-espresso/75 px-2 py-0.5 text-[10px] text-ivory">
                  <GripVertical className="h-3 w-3" /> #{idx + 1}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-serif text-2xl text-espresso">{c.name}</h2>
                    {c.nameNp ? (
                      <p className="truncate font-nepali text-xs text-stone-muted">
                        {c.nameNp}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-shrink-0 flex-col items-end gap-1">
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => handleQuickToggle(c, 'isActive')}
                      className={`border px-2 py-0.5 text-[9px] uppercase tracking-wider disabled:opacity-50 ${
                        c.isActive
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-stone-200 bg-stone-100 text-stone-600'
                      }`}
                    >
                      {c.isActive ? 'Active' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => handleQuickToggle(c, 'isFeatured')}
                      className={`border px-2 py-0.5 text-[9px] uppercase tracking-wider disabled:opacity-50 ${
                        c.isFeatured
                          ? 'border-brand bg-brand text-ivory'
                          : 'border-stone-border bg-white text-stone-muted hover:border-brand'
                      }`}
                    >
                      {c.isFeatured ? 'Featured' : 'Standard'}
                    </button>
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 text-xs text-stone-muted">
                  {c.description}
                </p>
                <div className="mt-auto flex items-center justify-between border-t border-stone-border/70 pt-3 text-xs">
                  <span className="text-stone-muted">
                    {c.productCount ?? 0} products
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setForm({
                          id: c.id,
                          name: c.name,
                          nameNp: c.nameNp || '',
                          slug: c.slug,
                          description: c.description || '',
                          imageUrl: c.imageUrl,
                          isFeatured: c.isFeatured,
                          isActive: c.isActive,
                          displayOrder: String(c.displayOrder),
                        });
                        setShowModal(true);
                      }}
                      className="text-stone-muted hover:text-brand"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => handleDelete(c)}
                      className="text-stone-muted hover:text-red-700 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <AdminModal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={form.id ? 'Edit Collection' : 'New Collection'}
        maxWidthClass="max-w-lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowModal(false)}
              disabled={saving}
              className="border border-stone-border bg-white px-4 py-2 text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="admin-collection-form"
              disabled={saving || uploading}
              className="bg-brand px-5 py-2 text-xs uppercase tracking-wider text-ivory hover:bg-brand-dark disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Collection'}
            </button>
          </>
        }
      >
        <form
          id="admin-collection-form"
          onSubmit={handleSave}
          className="space-y-3 text-xs"
        >
          <input
            required
            placeholder="Collection Name *"
            value={form.name}
            onChange={(e) => {
              const name = e.target.value;
              setForm((prev) => ({
                ...prev,
                name,
                slug: prev.id ? prev.slug : slugify(name),
              }));
            }}
            className="w-full border border-stone-border bg-white px-3 py-2"
          />
          <input
            placeholder="Nepali Name"
            value={form.nameNp}
            onChange={(e) => setForm({ ...form, nameNp: e.target.value })}
            className="w-full border border-stone-border bg-white px-3 py-2 font-nepali"
          />
          <input
            required
            placeholder="Slug *"
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
            className="w-full border border-stone-border bg-white px-3 py-2"
          />
          <div className="flex gap-2">
            <input
              required
              placeholder="Image URL *"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              className="flex-1 border border-stone-border bg-white px-3 py-2"
            />
            <label className="inline-flex cursor-pointer items-center gap-1.5 border border-brand px-3 py-2 text-brand hover:bg-brand hover:text-ivory">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? '...' : 'Upload'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleUpload(file);
                }}
              />
            </label>
          </div>
          <textarea
            rows={3}
            placeholder="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full border border-stone-border bg-white px-3 py-2"
          />
          <div className="flex gap-5">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isFeatured}
                onChange={(e) =>
                  setForm({ ...form, isFeatured: e.target.checked })
                }
                className="accent-brand"
              />
              Featured (Large Card)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) =>
                  setForm({ ...form, isActive: e.target.checked })
                }
                className="accent-brand"
              />
              Active
            </label>
          </div>
        </form>
      </AdminModal>
    </div>
  );
}
