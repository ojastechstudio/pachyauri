import { optimizeImageUrl, type OwnerProfileDto } from '@pachyauri/types';
import { RichTextRenderer } from './RichTextRenderer';
import { ScrollReveal } from './ScrollReveal';
import { SocialLinksRow } from './SocialLinksRow';

export function OwnerAboutSection({ owner }: { owner: OwnerProfileDto }) {
  return (
    <section className="bg-stone-linen py-12 sm:py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-8 sm:gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Founder Portrait */}
          <ScrollReveal className="lg:col-span-5">
            <div className="relative mx-auto max-w-[340px] sm:max-w-[400px] lg:mx-0">
              <div
                aria-hidden="true"
                className="absolute -bottom-3 -right-3 hidden h-full w-full border border-gold/60 sm:block"
              />
              <div className="relative aspect-[4/4.6] overflow-hidden border border-stone-border bg-white p-1.5 shadow-lg">
                <img
                  src={optimizeImageUrl(owner.photoUrl, 800)}
                  alt={owner.name}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-top"
                />
              </div>
            </div>
          </ScrollReveal>

          {/* Rich Text Owner Bio & Personal Socials */}
          <ScrollReveal delayMs={120} className="lg:col-span-7">
            {owner.eyebrow ? (
              <div className="inline-flex items-center gap-2.5 text-[10px] uppercase tracking-[0.24em] text-brand">
                <span className="h-px w-6 bg-brand/70" />
                <span>{owner.eyebrow}</span>
              </div>
            ) : null}

            <h2 className="mt-3 font-serif text-3xl font-normal leading-[1.12] text-espresso sm:text-4xl lg:text-5xl">
              <RichTextRenderer html={owner.headingHtml} inline />
            </h2>

            <div className="mt-5 text-xs leading-relaxed text-espresso/85 sm:text-sm">
              <RichTextRenderer html={owner.bioHtml} />
            </div>

            <div className="mt-6 flex flex-col gap-4 border-t border-stone-border pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-serif text-2xl font-normal leading-tight text-espresso">
                  {owner.name}
                </p>
                {owner.role ? (
                  <p className="mt-0.5 text-[11px] uppercase tracking-[0.16em] text-stone-muted">
                    {owner.role}
                  </p>
                ) : null}
              </div>

              <SocialLinksRow links={owner.socials} variant="light" />
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
