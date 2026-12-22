'use client';

import { useEffect, useState } from 'react';
import type { CollectionDto } from '@pachyauri/types';
import { GripVertical, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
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

export default function AdminCollectionsPage() {
  const [collections, setCollections] = useState<CollectionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<CollectionFormState>(EMPTY_COL);
  const [uploading, setUploading] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const data = await adminFetch<CollectionDto[]>('/admin/collections');
      setCollections(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDrop = async (targetIdx: number) => {
    if (dragIdx === null || dragIdx === targetIdx) {
      setDragIdx(null);
      return;
    }
    const next = [...collections];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(targetIdx, 0, moved);
    setCollections(next);
    setDragIdx(null);
    setNotice('Saving collection order...');
    await adminFetch('/admin/collections/reorder', {
      method: 'PATCH',
      body: JSON.stringify({ orderedIds: next.map((c) => c.id) }),
    });
    setNotice('Collection order saved.');
    setTimeout(() => setNotice(null), 2500);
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
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name.trim(),
      nameNp: form.nameNp.trim() || null,
      slug:
        form.slug.trim() ||
        form.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      description: form.description.trim() || null,
      imageUrl: form.imageUrl.trim(),
      isFeatured: form.isFeatured,
      isActive: form.isActive,
      displayOrder: Number(form.displayOrder) || 0,
    };
    if (form.id) {
      await adminFetch(`/admin/collections/${form.id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    } else {
      await adminFetch('/admin/collections', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    setShowModal(false);
    await load();
  };

  const handleDelete = async (c: CollectionDto) => {
    if (!confirm(`Delete collection "${c.name}"?`)) return;
    await adminFetch(`/admin/collections/${c.id}`, { method: 'DELETE' });
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-border pb-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-brand">Catalog</p>
          <h1 className="mt-1 font-serif text-4xl font-normal text-espresso">
            Collections (Drag to Reorder)
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm(EMPTY_COL);
            setShowModal(true);
          }}
          className="inline-flex items-center gap-2 bg-brand px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-ivory"
        >
          <Plus className="h-4 w-4" /> Add Collection
        </button>
      </div>

      {notice ? (
        <p className="border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-800">
          {notice}
        </p>
      ) : null}

      {loading ? (
        <p className="text-sm text-stone-muted">Loading...</p>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {collections.map((c, idx) => (
            <div
              key={c.id}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(idx)}
              className={`cursor-grab border border-stone-border bg-white transition active:cursor-grabbing ${
                dragIdx === idx ? 'opacity-40' : ''
              }`}
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-stone-linen">
                <img src={c.imageUrl} alt={c.name} className="h-full w-full object-cover" />
                <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-sm bg-espresso/75 px-2 py-0.5 text-[10px] text-ivory">
                  <GripVertical className="h-3 w-3" /> #{idx + 1}
                </span>
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-serif text-2xl text-espresso">{c.name}</h2>
                    {c.nameNp ? (
                      <p className="font-nepali text-xs text-stone-muted">{c.nameNp}</p>
                    ) : null}
                  </div>
                  {c.isFeatured ? (
                    <span className="bg-brand px-2 py-0.5 text-[9px] uppercase tracking-wider text-ivory">
                      Featured
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 line-clamp-2 text-xs text-stone-muted">
                  {c.description}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-stone-border/70 pt-3 text-xs">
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
                      onClick={() => handleDelete(c)}
                      className="text-stone-muted hover:text-red-700"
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

      {showModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-espresso-deep/70 p-4">
          <div className="w-full max-w-lg border border-stone-border bg-ivory p-6">
            <div className="flex items-center justify-between border-b border-stone-border pb-3">
              <h2 className="font-serif text-3xl text-espresso">
                {form.id ? 'Edit Collection' : 'New Collection'}
              </h2>
              <button type="button" onClick={() => setShowModal(false)}>
                <X className="h-5 w-5 text-stone-muted" />
              </button>
            </div>
            <form onSubmit={handleSave} className="mt-4 space-y-3 text-xs">
              <input
                required
                placeholder="Collection Name *"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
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
                <label className="inline-flex cursor-pointer items-center gap-1.5 border border-brand px-3 py-2 text-brand">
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
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  />
                  Featured (Large Card)
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  Active
                </label>
              </div>
              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="border border-stone-border px-4 py-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-brand px-5 py-2 uppercase tracking-wider text-ivory"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
