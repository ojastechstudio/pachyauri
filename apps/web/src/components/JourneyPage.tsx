import { optimizeImageUrl, type CollageImageDto, type ReelItemDto } from '@pachyauri/types';
import { Film, Play } from 'lucide-react';
import { Breadcrumbs } from './Breadcrumbs';
import { RichTextRenderer } from './RichTextRenderer';
import { ScrollReveal } from './ScrollReveal';
import { fetchPageBySlug } from '@/lib/api';

// Compact, tasteful overlapping polaroid strip (small grid — never oversized)
const COLLAGE_TILES = [
  '-rotate-2 z-10 md:mt-2',
  'rotate-2 z-20 md:-ml-5 md:mt-0',
  '-rotate-1 z-30 md:-ml-5 md:mt-3',
  'rotate-2 z-20 md:-ml-5 md:mt-1',
  '-rotate-2 z-10 md:-ml-5 md:mt-3',
];

function getEmbedUrl(url: string): string | null {
  if (!url) return null;
  if (url.includes('instagram.com/reel/') || url.includes('instagram.com/p/')) {
    const clean = url.split('?')[0].replace(/\/$/, '');
    return `${clean}/embed`;
  }
  const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  if (ytMatch) {
    return `https://www.youtube.com/embed/${ytMatch[1]}`;
  }
  return null;
}

function isAdminHelperCaption(caption?: string | null): boolean {
  if (!caption) return false;
  return /upload your instagram|add your brand story reel|admin\s*→\s*pages|from admin/i.test(
    caption,
  );
}

export async function JourneyPage({
  slug,
  fallbackTitle,
}: {
  slug: string;
  fallbackTitle: string;
}) {
  const page = await fetchPageBySlug(slug);
  const collage: CollageImageDto[] = page?.collageImagesJson ?? [];
  const reels: ReelItemDto[] = page?.reelsJson ?? [];

  return (
    <article className="bg-ivory py-8 sm:py-12 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: page?.title || fallbackTitle }]} />

        {/* Editorial Title (aligned with Collections / Storefront container) */}
        <header className="animate-soft-fade mt-4 border-b border-stone-border pb-6 sm:mt-6 sm:pb-8">
          <h1 className="font-serif text-3xl font-normal text-espresso sm:text-5xl lg:text-6xl">
            {page?.title || fallbackTitle}
          </h1>
          {page?.subtitle ? (
            <p className="mt-2 max-w-2xl text-xs leading-relaxed text-stone-muted sm:mt-3 sm:text-sm">
              {page.subtitle}
            </p>
          ) : null}
        </header>

        {/* Full-width Overlapping Photo Collage */}
        {collage.length > 0 ? (
          <section className="mt-8 sm:mt-10">
            <div className="grid grid-cols-2 items-center gap-3 sm:grid-cols-3 md:flex md:flex-nowrap md:items-start md:justify-between md:gap-0 md:px-2">
              {collage.slice(0, 5).map((img, idx) => (
                <ScrollReveal
                  key={`${img.url}-${idx}`}
                  delayMs={idx * 70}
                  className={`group relative w-full transition-all duration-500 hover:!z-40 hover:rotate-0 hover:scale-[1.04] md:w-[21.5%] md:max-w-[270px] md:flex-shrink-0 ${
                    COLLAGE_TILES[idx % COLLAGE_TILES.length]
                  } ${
                    collage.length === 5 && idx === 4
                      ? 'col-span-2 mx-auto max-w-[240px] sm:col-span-1 sm:max-w-none md:mx-0 md:max-w-[270px]'
                      : ''
                  }`}
                >
                  <figure className="border-[3px] border-white bg-white shadow-[0_10px_28px_rgba(28,17,16,0.12)]">
                    <div className="aspect-[4/4.2] overflow-hidden bg-stone-linen">
                      <img
                        src={optimizeImageUrl(img.url, 600)}
                        alt={img.altText || img.caption || fallbackTitle}
                        loading={idx < 3 ? 'eager' : 'lazy'}
                        decoding="async"
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                      />
                    </div>
                    {img.caption ? (
                      <figcaption className="truncate px-2 py-1.5 text-center font-serif text-[11px] italic text-stone-muted">
                        {img.caption}
                      </figcaption>
                    ) : null}
                  </figure>
                </ScrollReveal>
              ))}
            </div>
          </section>
        ) : null}

        {/* Rich Text Story (left-aligned with comfortable reading measure) */}
        <ScrollReveal className="mt-10 border-t border-stone-border pt-8 sm:mt-14 sm:pt-10">
          <div className="max-w-5xl">
            {page?.bodyMarkdown ? (
              <RichTextRenderer
                html={page.bodyMarkdown}
                className="text-[15px] leading-relaxed text-espresso/90"
              />
            ) : null}
          </div>
        </ScrollReveal>

        {/* Featured Reels Section (horizontal snap carousel on mobile) */}
        {reels.length > 0 ? (
          <section className="mt-14 border-t border-stone-border pt-10 sm:mt-16 sm:pt-12">
            <ScrollReveal className="mb-6 sm:mb-8">
              <div className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-brand">
                <Film className="h-3.5 w-3.5" />
                <span>In Motion</span>
              </div>
              <h2 className="mt-2 font-serif text-3xl font-normal text-espresso sm:text-4xl">
                Featured <span className="italic text-brand">Reels</span>
              </h2>
            </ScrollReveal>

            <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
              {reels.map((reel, idx) => {
                const embedUrl = getEmbedUrl(reel.videoUrl);
                const isInstagramEmbed = Boolean(
                  embedUrl && embedUrl.includes('instagram.com'),
                );
                const isDirectVideo =
                  reel.videoUrl &&
                  !embedUrl &&
                  (/\.(mp4|webm|mov)(\?|$)/i.test(reel.videoUrl) ||
                    reel.videoUrl.includes('/uploads/') ||
                    reel.videoUrl.includes('cloudinary.com'));
                const displayCaption =
                  reel.caption && !isAdminHelperCaption(reel.caption)
                    ? reel.caption
                    : null;

                return (
                  <ScrollReveal
                    key={`${reel.title}-${idx}`}
                    delayMs={idx * 90}
                    className="flex w-[82vw] flex-shrink-0 snap-start flex-col overflow-hidden border border-stone-border bg-white shadow-sm transition hover:border-brand/50 sm:w-auto"
                  >
                    {isInstagramEmbed ? (
                      <div className="relative h-[540px] w-full overflow-hidden bg-black">
                        <iframe
                          src={embedUrl!}
                          title={reel.title}
                          loading="lazy"
                          scrolling="no"
                          className="absolute left-0 top-0 h-[1200px] w-full border-0"
                          allow="autoplay; encrypted-media; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                    ) : (
                      <div className="relative h-[540px] w-full overflow-hidden bg-espresso">
                        {embedUrl ? (
                          <iframe
                            src={embedUrl}
                            title={reel.title}
                            loading="lazy"
                            className="h-full w-full border-0"
                            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture"
                            allowFullScreen
                          />
                        ) : isDirectVideo ? (
                          <video
                            src={reel.videoUrl}
                            poster={optimizeImageUrl(reel.thumbnailUrl, 600) || undefined}
                            controls
                            playsInline
                            preload="metadata"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="relative h-full w-full">
                            {reel.thumbnailUrl ? (
                              <img
                                src={optimizeImageUrl(reel.thumbnailUrl, 600)}
                                alt={reel.title}
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover opacity-80"
                              />
                            ) : null}
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-espresso-deep/40 p-6 text-center text-ivory">
                              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-ivory/60 bg-brand/80">
                                <Play className="ml-0.5 h-5 w-5 fill-current" />
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                    <div className="px-4 py-4">
                      <h3 className="font-serif text-xl text-espresso">{reel.title}</h3>
                      {displayCaption ? (
                        <p className="mt-1 text-xs text-stone-muted">{displayCaption}</p>
                      ) : null}
                    </div>
                  </ScrollReveal>
                );
              })}
            </div>
          </section>
        ) : null}
      </div>
    </article>
  );
}
