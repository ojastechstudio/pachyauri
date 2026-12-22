'use client';

import type { CraftsmanshipStepDto, SiteCopyDto } from '@pachyauri/types';
import { Plus, Trash2 } from 'lucide-react';
import { RichTextEditor } from '@/components/admin/RichTextEditor';

export function SiteCopyTab({
  copy,
  onCopyChange,
  craftSteps,
  onCraftStepsChange,
}: {
  copy: SiteCopyDto;
  onCopyChange: (next: SiteCopyDto) => void;
  craftSteps: CraftsmanshipStepDto[];
  onCraftStepsChange: (next: CraftsmanshipStepDto[]) => void;
}) {
  return (
    <section className="space-y-5 border border-stone-border bg-white p-6">
      <h2 className="font-serif text-2xl text-espresso">
        Homepage &amp; Storefront Copy (Rich Text)
      </h2>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-[10px] uppercase tracking-wider text-stone-muted">
            Collections Heading
          </label>
          <RichTextEditor
            value={copy.collectionsHeadingHtml}
            onChange={(v) =>
              onCopyChange({ ...copy, collectionsHeadingHtml: v })
            }
            compact
            allowImages={false}
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] uppercase tracking-wider text-stone-muted">
            Collections Subtitle
          </label>
          <RichTextEditor
            value={copy.collectionsSubtitleHtml}
            onChange={(v) =>
              onCopyChange({ ...copy, collectionsSubtitleHtml: v })
            }
            compact
            allowImages={false}
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] uppercase tracking-wider text-stone-muted">
            Craftsmanship Heading
          </label>
          <RichTextEditor
            value={copy.craftsmanshipHeadingHtml}
            onChange={(v) =>
              onCopyChange({ ...copy, craftsmanshipHeadingHtml: v })
            }
            compact
            allowImages={false}
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] uppercase tracking-wider text-stone-muted">
            Craftsmanship Blurb
          </label>
          <RichTextEditor
            value={copy.craftsmanshipBlurbHtml}
            onChange={(v) =>
              onCopyChange({ ...copy, craftsmanshipBlurbHtml: v })
            }
            compact
            allowImages={false}
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] uppercase tracking-wider text-stone-muted">
            Signature Heading
          </label>
          <RichTextEditor
            value={copy.signatureHeadingHtml}
            onChange={(v) => onCopyChange({ ...copy, signatureHeadingHtml: v })}
            compact
            allowImages={false}
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] uppercase tracking-wider text-stone-muted">
            Signature Blurb
          </label>
          <RichTextEditor
            value={copy.signatureBlurbHtml}
            onChange={(v) => onCopyChange({ ...copy, signatureBlurbHtml: v })}
            compact
            allowImages={false}
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] uppercase tracking-wider text-stone-muted">
            Curated Editions Heading
          </label>
          <RichTextEditor
            value={copy.curatedHeadingHtml}
            onChange={(v) => onCopyChange({ ...copy, curatedHeadingHtml: v })}
            compact
            allowImages={false}
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] uppercase tracking-wider text-stone-muted">
            Curated Editions Subtitle
          </label>
          <RichTextEditor
            value={copy.curatedSubtitleHtml}
            onChange={(v) => onCopyChange({ ...copy, curatedSubtitleHtml: v })}
            compact
            allowImages={false}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 border-t border-stone-border pt-4 sm:grid-cols-3">
        <div>
          <label className="text-[10px] uppercase tracking-wider text-stone-muted">
            Order Button Text
          </label>
          <input
            value={copy.orderNowLabel}
            onChange={(e) =>
              onCopyChange({ ...copy, orderNowLabel: e.target.value })
            }
            className="mt-1 w-full border border-stone-border px-3 py-2"
          />
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-wider text-stone-muted">
            Add to Cart Label
          </label>
          <input
            value={copy.addToCartLabel}
            onChange={(e) =>
              onCopyChange({ ...copy, addToCartLabel: e.target.value })
            }
            className="mt-1 w-full border border-stone-border px-3 py-2"
          />
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-wider text-stone-muted">
            WhatsApp Button Label
          </label>
          <input
            value={copy.whatsappCtaLabel}
            onChange={(e) =>
              onCopyChange({ ...copy, whatsappCtaLabel: e.target.value })
            }
            className="mt-1 w-full border border-stone-border px-3 py-2"
          />
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-wider text-stone-muted">
            Signature Section Link Text
          </label>
          <input
            value={copy.signatureCtaLabel}
            onChange={(e) =>
              onCopyChange({ ...copy, signatureCtaLabel: e.target.value })
            }
            placeholder="Explore Signature Pieces"
            className="mt-1 w-full border border-stone-border px-3 py-2"
          />
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-wider text-stone-muted">
            Craftsmanship Link Text
          </label>
          <input
            value={copy.craftsmanshipCtaLabel}
            onChange={(e) =>
              onCopyChange({ ...copy, craftsmanshipCtaLabel: e.target.value })
            }
            className="mt-1 w-full border border-stone-border px-3 py-2"
          />
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-wider text-stone-muted">
            Curated Editions Link Text
          </label>
          <input
            value={copy.curatedCtaLabel}
            onChange={(e) =>
              onCopyChange({ ...copy, curatedCtaLabel: e.target.value })
            }
            className="mt-1 w-full border border-stone-border px-3 py-2"
          />
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-wider text-stone-muted">
            Newsletter Heading
          </label>
          <input
            value={copy.footerNewsletterHeading}
            onChange={(e) =>
              onCopyChange({ ...copy, footerNewsletterHeading: e.target.value })
            }
            className="mt-1 w-full border border-stone-border px-3 py-2"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="text-[10px] uppercase tracking-wider text-stone-muted">
            Newsletter Subtext
          </label>
          <input
            value={copy.footerNewsletterSubtext}
            onChange={(e) =>
              onCopyChange({ ...copy, footerNewsletterSubtext: e.target.value })
            }
            className="mt-1 w-full border border-stone-border px-3 py-2"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="text-[10px] uppercase tracking-wider text-stone-muted">
            Footer Tagline (below logo)
          </label>
          <input
            value={copy.footerTaglineHtml}
            onChange={(e) =>
              onCopyChange({ ...copy, footerTaglineHtml: e.target.value })
            }
            className="mt-1 w-full border border-stone-border px-3 py-2"
          />
        </div>
      </div>

      <div className="border-t border-stone-border pt-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-serif text-xl text-espresso">
            Homepage Craftsmanship Highlights
          </h3>
          <button
            type="button"
            onClick={() =>
              onCraftStepsChange([
                ...craftSteps,
                {
                  id: `step-${Date.now()}`,
                  stepNumber: String(craftSteps.length + 1).padStart(2, '0'),
                  title: '',
                  displayOrder: craftSteps.length + 1,
                },
              ])
            }
            className="inline-flex items-center gap-1 border border-brand px-3 py-1.5 text-[10px] uppercase tracking-wider text-brand hover:bg-brand hover:text-ivory"
          >
            <Plus className="h-3 w-3" /> Add Bullet
          </button>
        </div>
        <div className="mt-3 space-y-2">
          {craftSteps.map((step, idx) => (
            <div key={step.id || idx} className="flex items-center gap-2">
              <input
                value={step.title}
                placeholder={`Highlight #${idx + 1}`}
                onChange={(e) => {
                  const next = [...craftSteps];
                  next[idx] = { ...next[idx], title: e.target.value };
                  onCraftStepsChange(next);
                }}
                className="flex-1 border border-stone-border px-3 py-2"
              />
              <button
                type="button"
                onClick={() =>
                  onCraftStepsChange(craftSteps.filter((_, i) => i !== idx))
                }
                aria-label="Remove highlight"
                className="p-2 text-stone-muted hover:text-red-700"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
