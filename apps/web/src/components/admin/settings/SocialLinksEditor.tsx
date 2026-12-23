'use client';

import {
  SOCIAL_PLATFORM_OPTIONS,
  type SocialLinkDto,
} from '@pachyauri/types';
import { Plus, Trash2 } from 'lucide-react';

export function SocialLinksEditor({
  title,
  subtitle,
  links,
  onChange,
  addLabel = 'Add Link',
}: {
  title: string;
  subtitle?: string;
  links: SocialLinkDto[];
  onChange: (next: SocialLinkDto[]) => void;
  addLabel?: string;
}) {
  return (
    <div className="space-y-3 border border-stone-border bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-serif text-xl text-espresso">{title}</h3>
          {subtitle ? (
            <p className="text-[11px] text-stone-muted">{subtitle}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={() =>
            onChange([...links, { platform: 'Instagram', url: '', label: '' }])
          }
          className="inline-flex items-center gap-1 border border-brand px-3 py-1.5 text-[10px] uppercase tracking-wider text-brand hover:bg-brand hover:text-ivory"
        >
          <Plus className="h-3 w-3" /> {addLabel}
        </button>
      </div>

      {links.length === 0 ? (
        <p className="text-xs text-stone-muted">No social links configured.</p>
      ) : (
        <div className="space-y-2">
          {links.map((link, idx) => (
            <div key={idx} className="flex flex-col gap-2 sm:flex-row">
              <select
                value={link.platform}
                onChange={(e) => {
                  const next = [...links];
                  next[idx] = { ...next[idx], platform: e.target.value };
                  onChange(next);
                }}
                className="min-w-0 border border-stone-border bg-white px-2.5 py-2 focus:border-brand focus:outline-none sm:w-36"
              >
                {SOCIAL_PLATFORM_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input
                value={link.url}
                placeholder="https://..."
                onChange={(e) => {
                  const next = [...links];
                  next[idx] = { ...next[idx], url: e.target.value };
                  onChange(next);
                }}
                className="min-w-0 flex-1 border border-stone-border px-3 py-2 focus:border-brand focus:outline-none"
              />
              <input
                value={link.label || ''}
                placeholder="Label (optional)"
                onChange={(e) => {
                  const next = [...links];
                  next[idx] = { ...next[idx], label: e.target.value };
                  onChange(next);
                }}
                className="min-w-0 border border-stone-border px-3 py-2 focus:border-brand focus:outline-none sm:w-40"
              />
              <button
                type="button"
                onClick={() => onChange(links.filter((_, i) => i !== idx))}
                aria-label="Remove social link"
                className="p-2 text-stone-muted hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
