'use client';

import { memo, useState } from 'react';
import { GripVertical, Star, Trash2, Upload } from 'lucide-react';
import { toCloudinaryThumb, uploadAdminMedia } from '@/lib/admin-api';
import { useAdminToast } from '@/components/admin/ui/AdminToast';

export interface ProductImageDraft {
  url: string;
  altText?: string;
  cloudinaryPublicId?: string | null;
}

export const ProductImageManager = memo(function ProductImageManager({
  images,
  onChange,
  defaultAltText = '',
}: {
  images: ProductImageDraft[];
  onChange: (next: ProductImageDraft[]) => void;
  defaultAltText?: string;
}) {
  const toast = useAdminToast();
  const [newUrl, setNewUrl] = useState('');
  const [uploadProgress, setUploadProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const uploading = uploadProgress !== null;

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fileList = Array.from(files);
    const total = fileList.length;
    setUploadProgress({ done: 0, total });

    const results: Array<ProductImageDraft | null> = new Array(total).fill(null);
    const errors: string[] = [];
    let nextIndex = 0;
    let done = 0;
    const concurrency = Math.min(3, total);

    const worker = async () => {
      while (nextIndex < total) {
        const currentIdx = nextIndex++;
        const file = fileList[currentIdx];
        try {
          const res = await uploadAdminMedia(file);
          results[currentIdx] = {
            url: res.url,
            cloudinaryPublicId: res.publicId ?? null,
            altText: defaultAltText,
          };
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Upload failed.';
          errors.push(`${file.name}: ${msg}`);
        } finally {
          done += 1;
          setUploadProgress({ done, total });
        }
      }
    };

    try {
      await Promise.all(Array.from({ length: concurrency }, () => worker()));
      const uploaded = results.filter(
        (item): item is ProductImageDraft => item !== null,
      );
      if (uploaded.length > 0) {
        onChange([...images, ...uploaded]);
        toast.success(
          uploaded.length === 1
            ? 'Image uploaded.'
            : `${uploaded.length} images uploaded.`,
        );
      }
      if (errors.length > 0) {
        toast.error(
          errors.length === 1
            ? `Upload failed: ${errors[0]}`
            : `${errors.length} uploads failed (${errors[0]})`,
        );
      }
    } finally {
      setUploadProgress(null);
    }
  };

  const addByUrl = () => {
    const trimmed = newUrl.trim();
    if (!trimmed) return;
    onChange([...images, { url: trimmed, altText: defaultAltText }]);
    setNewUrl('');
  };

  const handleDrop = (targetIdx: number) => {
    if (dragIdx === null || dragIdx === targetIdx) {
      setDragIdx(null);
      return;
    }
    const next = [...images];
    const [moved] = next.splice(dragIdx, 1);
    next.splice(targetIdx, 0, moved);
    onChange(next);
    setDragIdx(null);
  };

  const setPrimary = (idx: number) => {
    if (idx === 0) return;
    const next = [...images];
    const [primary] = next.splice(idx, 1);
    next.unshift(primary);
    onChange(next);
  };

  const updateAlt = (idx: number, altText: string) => {
    const next = [...images];
    next[idx] = { ...next[idx], altText };
    onChange(next);
  };

  const removeAt = (idx: number) => {
    onChange(images.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-3 border border-stone-border bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-espresso">
            Product Photos ({images.length})
          </p>
          <p className="text-[11px] text-stone-muted">
            First photo is the primary thumbnail. Drag to reorder or click Set Primary.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1.5 bg-brand px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] text-ivory hover:bg-brand-dark">
          <Upload className="h-3.5 w-3.5" />
          {uploadProgress
            ? `Uploading ${uploadProgress.done}/${uploadProgress.total}...`
            : 'Upload Photos'}
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={uploading}
            onChange={(e) => {
              handleUploadFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
        </label>
      </div>

      <div className="flex gap-2">
        <input
          type="url"
          value={newUrl}
          onChange={(e) => setNewUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addByUrl();
            }
          }}
          placeholder="Or paste an image URL (https://...)"
          className="flex-1 border border-stone-border bg-ivory/60 px-3 py-2 text-xs text-espresso focus:border-brand focus:outline-none"
        />
        <button
          type="button"
          onClick={addByUrl}
          className="border border-espresso px-3 py-2 text-[11px] uppercase tracking-wider text-espresso hover:bg-espresso hover:text-ivory"
        >
          Add URL
        </button>
      </div>

      {images.length === 0 ? (
        <p className="border border-dashed border-stone-border bg-ivory/50 py-6 text-center text-xs text-stone-muted">
          No photos added yet. Upload files or paste an image URL above.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((img, idx) => (
            <div
              key={`${img.url}-${idx}`}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(idx)}
              className={`group flex flex-col border bg-ivory/40 ${
                idx === 0 ? 'border-brand ring-1 ring-brand/30' : 'border-stone-border'
              } ${dragIdx === idx ? 'opacity-50' : ''}`}
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-stone-linen">
                <img
                  src={toCloudinaryThumb(img.url, 400, 300)}
                  alt={img.altText || `Photo ${idx + 1}`}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
                <div className="absolute left-2 top-2 flex items-center gap-1">
                  <span className="cursor-grab bg-espresso-deep/75 p-1 text-ivory">
                    <GripVertical className="h-3.5 w-3.5" />
                  </span>
                  {idx === 0 ? (
                    <span className="inline-flex items-center gap-1 bg-brand px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-ivory">
                      <Star className="h-2.5 w-2.5 fill-current" /> Primary
                    </span>
                  ) : null}
                </div>
                <button
                  type="button"
                  onClick={() => removeAt(idx)}
                  aria-label="Remove image"
                  className="absolute right-2 top-2 bg-espresso-deep/75 p-1 text-ivory hover:bg-red-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-1.5 p-2">
                <input
                  type="text"
                  value={img.altText || ''}
                  onChange={(e) => updateAlt(idx, e.target.value)}
                  placeholder="Alt text (SEO)"
                  className="w-full border border-stone-border bg-white px-2 py-1 text-[11px] text-espresso focus:border-brand focus:outline-none"
                />
                {idx !== 0 ? (
                  <button
                    type="button"
                    onClick={() => setPrimary(idx)}
                    className="w-full border border-stone-border bg-white py-1 text-[10px] uppercase tracking-wider text-brand hover:border-brand hover:bg-brand-soft/40"
                  >
                    Set as Primary
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});
