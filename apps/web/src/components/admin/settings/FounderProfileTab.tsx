'use client';

import { useState } from 'react';
import type { OwnerProfileDto } from '@pachyauri/types';
import { Upload } from 'lucide-react';
import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import { adminFetch } from '@/lib/admin-api';
import { SocialLinksEditor } from './SocialLinksEditor';

export function FounderProfileTab({
  owner,
  onChange,
}: {
  owner: OwnerProfileDto;
  onChange: (next: OwnerProfileDto) => void;
}) {
  const toast = useAdminToast();
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const uploadOwnerPhoto = async (file: File) => {
    setUploadingPhoto(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await adminFetch<{ url: string }>('/media/upload', {
        method: 'POST',
        body: fd,
      });
      onChange({ ...owner, photoUrl: res.url });
      toast.success('Founder photo uploaded.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  return (
    <div className="space-y-6">
      <section className="space-y-5 border border-stone-border bg-white p-6">
        <div>
          <h2 className="font-serif text-2xl text-espresso">
            About Us / Who Runs This Business
          </h2>
          <p className="text-[11px] text-stone-muted">
            Manage the founder profile, rich-text bio (with brand colors), portrait photo, and personal social links.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Eyebrow
            </label>
            <input
              value={owner.eyebrow || ''}
              onChange={(e) => onChange({ ...owner, eyebrow: e.target.value })}
              placeholder="Behind the Loom"
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Owner / Founder Name
            </label>
            <input
              value={owner.name}
              onChange={(e) => onChange({ ...owner, name: e.target.value })}
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Role / Title
            </label>
            <input
              value={owner.role}
              onChange={(e) => onChange({ ...owner, role: e.target.value })}
              placeholder="Founder & Creative Director"
              className="mt-1 w-full border border-stone-border px-3 py-2"
            />
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {owner.photoUrl ? (
            <img
              src={owner.photoUrl}
              alt={owner.name}
              className="h-24 w-20 flex-shrink-0 border border-stone-border bg-stone-linen object-cover"
            />
          ) : (
            <div className="h-24 w-20 flex-shrink-0 border border-stone-border bg-stone-linen" />
          )}
          <div className="flex-1 space-y-2">
            <label className="text-[10px] uppercase tracking-wider text-stone-muted">
              Founder Portrait Photo
            </label>
            <div className="flex gap-2">
              <input
                value={owner.photoUrl}
                onChange={(e) =>
                  onChange({ ...owner, photoUrl: e.target.value })
                }
                placeholder="https://..."
                className="flex-1 border border-stone-border px-3 py-2"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 border border-brand px-3 py-2 text-brand hover:bg-brand hover:text-ivory">
                <Upload className="h-3.5 w-3.5" />
                {uploadingPhoto ? 'Uploading...' : 'Upload'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) uploadOwnerPhoto(file);
                  }}
                />
              </label>
            </div>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-[10px] uppercase tracking-wider text-stone-muted">
            Section Heading (Rich Text)
          </label>
          <RichTextEditor
            value={owner.headingHtml}
            onChange={(html) => onChange({ ...owner, headingHtml: html })}
            compact
            allowImages={false}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[10px] uppercase tracking-wider text-stone-muted">
            About the Owner Bio (Rich Text — supports brand colors &amp; inline photos)
          </label>
          <RichTextEditor
            value={owner.bioHtml}
            onChange={(html) => onChange({ ...owner, bioHtml: html })}
          />
        </div>
      </section>

      <SocialLinksEditor
        title="Owner’s Personal Social Links"
        links={owner.socials ?? []}
        onChange={(socials) => onChange({ ...owner, socials })}
        addLabel="Add Link"
      />
    </div>
  );
}
