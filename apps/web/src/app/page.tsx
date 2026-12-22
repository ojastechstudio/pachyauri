import Link from 'next/link';
import { DEFAULT_OWNER_PROFILE } from '@pachyauri/types';
import { ArrowRight } from 'lucide-react';
import { HeroSection } from '@/components/HeroSection';
import { OwnerAboutSection } from '@/components/OwnerAboutSection';
import { ProductCard } from '@/components/ProductCard';
import { RichTextRenderer } from '@/components/RichTextRenderer';
import { ScrollReveal } from '@/components/ScrollReveal';
import { fetchHome, resolveSiteCopy } from '@/lib/api';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const data = await fetchHome();

  if (!data) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-24 text-center lg:py-32">
        <h1 className="font-serif text-4xl text-espresso sm:text-5xl">
          Connecting to our atelier...
        </h1>
        <p className="mt-4 text-sm text-stone-muted">
          Please make sure the backend API is running. Once connected, every
          collection, product, and editorial section loads live via SSR.
        </p>
      </section>
    );
  }

  const {
    siteConfig,
    hero,
    craftsmanshipSteps,
    collections,
    signatureProducts,
    curatedProducts,
  } = data;

  const copy = resolveSiteCopy(siteConfig);
  const ownerProfile = siteConfig.ownerProfileJson ?? DEFAULT_OWNER_PROFILE;
  const featuredCollections = collections.filter((c) => c.isFeatured).slice(0, 2);
  const secondaryCollections = collections.filter((c) => !c.isFeatured).slice(0, 4);

  const sigCol1 = signatureProducts.filter((_, idx) => idx === 0 || idx === 3);
  const sigCol2 = signatureProducts.filter((_, idx) => idx === 1 || idx === 4);
  const sigCol3 = signatureProducts.filter((_, idx) => idx === 2 || idx === 5);

  return (
    <div className="w-full overflow-x-clip">
      {/* Redesigned Split Hero: Mobile full-bleed swipeable + Desktop split untouched */}
      <HeroSection
        hero={hero}
        whatsappNumber={siteConfig.whatsappNumber}
        whatsappCtaLabel={copy.whatsappCtaLabel}
      />

      {/* COLLECTIONS & CRAFTSMANSHIP SECTION */}
      <section className="bg-ivory py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal className="text-center">
            <div className="editorial-divider">
              <h2 className="font-serif text-3xl font-normal tracking-tight text-espresso sm:text-4xl lg:text-5xl">
                <RichTextRenderer html={copy.collectionsHeadingHtml} inline />
              </h2>
            </div>
            {copy.collectionsSubtitleHtml ? (
              <div className="mx-auto mt-2.5 max-w-lg text-xs text-stone-muted sm:mt-3 sm:text-sm">
                <RichTextRenderer html={copy.collectionsSubtitleHtml} inline />
              </div>
            ) : null}
          </ScrollReveal>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:mt-12 lg:mt-14 lg:grid-cols-12 lg:gap-8">
            {/* Craftsmanship Summary Card on mobile, editorial aside on desktop */}
            <ScrollReveal delayMs={80} className="lg:col-span-3 lg:pr-4">
              <aside className="flex flex-col justify-start border border-stone-border bg-white p-5 lg:border-0 lg:bg-transparent lg:p-0">
                <h3 className="font-serif text-2xl font-normal text-espresso sm:text-3xl">
                  <RichTextRenderer html={copy.craftsmanshipHeadingHtml} inline />
                </h3>
                <div className="mt-2.5 text-xs leading-relaxed text-stone-muted sm:mt-3">
                  <RichTextRenderer html={copy.craftsmanshipBlurbHtml} inline />
                </div>

                <ol className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-stone-border pt-4 sm:mt-7 sm:grid-cols-1 sm:space-y-3 sm:gap-y-0 sm:pt-6">
                  {craftsmanshipSteps.map((step) => (
                    <li
                      key={step.id}
                      className="flex items-start gap-2 text-[11px] text-espresso/85 sm:gap-3 sm:text-xs"
                    >
                      <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-brand" />
                      <span>{step.title}</span>
                    </li>
                  ))}
                </ol>

                <Link
                  href="/craftsmanship"
                  className="mt-5 inline-flex items-center gap-2 text-xs font-medium text-brand transition hover:gap-3 sm:mt-7"
                >
                  {copy.craftsmanshipCtaLabel} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </aside>
            </ScrollReveal>

            {/* Two Featured Large Collection Cards (2-col tight on mobile) */}
            <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:col-span-9">
              {featuredCollections.map((col, idx) => (
                <ScrollReveal key={col.id} delayMs={100 + idx * 80}>
                  <Link
                    href={`/collections?collection=${col.slug}`}
                    className="group flex h-full flex-col border border-stone-border bg-white transition duration-300 hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-md"
                  >
                    <div className="aspect-[4/4.2] overflow-hidden bg-stone-linen sm:aspect-[4/3.1]">
                      <img
                        src={col.imageUrl}
                        alt={col.name}
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 px-3 py-2.5 sm:px-5 sm:py-4">
                      <div className="min-w-0">
                        <h3 className="truncate font-serif text-base font-normal text-espresso transition group-hover:text-brand sm:text-2xl">
                          {col.name}
                        </h3>
                        {col.nameNp ? (
                          <p className="hidden font-nepali text-[11px] text-stone-muted sm:block">
                            {col.nameNp}
                          </p>
                        ) : null}
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 flex-shrink-0 text-brand transition group-hover:translate-x-1 sm:h-4 sm:w-4" />
                    </div>
                  </Link>
                </ScrollReveal>
              ))}
            </div>
          </div>

          {/* Secondary Collection Cards (2-col tight on mobile) */}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-6 lg:grid-cols-4">
            {secondaryCollections.map((col, idx) => (
              <ScrollReveal key={col.id} delayMs={50 * idx}>
                <Link
                  href={`/collections?collection=${col.slug}`}
                  className="group flex flex-col border border-stone-border bg-white transition duration-300 hover:-translate-y-0.5 hover:border-brand/50 hover:shadow-sm"
                >
                  <div className="aspect-[4/3.1] overflow-hidden bg-stone-linen sm:aspect-[4/2.75]">
                    <img
                      src={col.imageUrl}
                      alt={col.name}
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.05]"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-1.5 px-3 py-2.5 sm:px-4 sm:py-3">
                    <h3 className="truncate font-serif text-[15px] font-normal text-espresso transition group-hover:text-brand sm:text-lg">
                      {col.name}
                    </h3>
                    <ArrowRight className="h-3.5 w-3.5 flex-shrink-0 text-brand transition group-hover:translate-x-1" />
                  </div>
                </Link>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* SIGNATURE PIECES SECTION */}
      <section className="bg-stone-linen py-12 sm:py-16 lg:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 sm:gap-8 lg:grid-cols-12 lg:items-start">
            <ScrollReveal className="lg:sticky lg:top-24 lg:col-span-3 lg:pr-4">
              <div className="flex items-end justify-between gap-4 lg:block">
                <div>
                  <h2 className="font-serif text-4xl font-normal leading-[1.06] text-espresso sm:text-5xl">
                    <RichTextRenderer html={copy.signatureHeadingHtml} inline />
                  </h2>
                  <div className="mt-2.5 max-w-sm text-xs leading-relaxed text-stone-muted lg:mt-5">
                    <RichTextRenderer html={copy.signatureBlurbHtml} inline />
                  </div>
                </div>
                <Link
                  href="/collections?signature=true"
                  className="flex-shrink-0 border-b border-brand/40 pb-0.5 text-[11px] font-medium text-brand transition hover:border-brand lg:mt-6 lg:inline-flex lg:items-center lg:gap-2 lg:pb-1 lg:text-xs lg:hover:gap-3"
                >
                  {copy.signatureCtaLabel}{' '}
                  <ArrowRight className="hidden h-3.5 w-3.5 lg:inline" />
                </Link>
              </div>
            </ScrollReveal>

            {/* Mobile (< sm): Compact 2-Column Product Grid */}
            <div className="grid grid-cols-2 gap-3 sm:hidden">
              {signatureProducts.map((product, idx) => (
                <ScrollReveal key={product.id} delayMs={idx * 40}>
                  <ProductCard product={product} />
                </ScrollReveal>
              ))}
            </div>

            {/* Tablet / Desktop (sm+): Staggered 3-Column Masonry untouched */}
            <div className="hidden gap-6 sm:grid sm:grid-cols-3 lg:col-span-9">
              <div className="flex flex-col gap-6">
                {sigCol1.map((product, idx) => (
                  <ScrollReveal key={product.id} delayMs={idx * 100}>
                    <ProductCard product={product} />
                  </ScrollReveal>
                ))}
              </div>
              <div className="flex flex-col gap-6 sm:mt-8">
                {sigCol2.map((product, idx) => (
                  <ScrollReveal key={product.id} delayMs={100 + idx * 100}>
                    <ProductCard product={product} />
                  </ScrollReveal>
                ))}
              </div>
              <div className="flex flex-col gap-6 sm:mt-16">
                {sigCol3.map((product, idx) => (
                  <ScrollReveal key={product.id} delayMs={200 + idx * 100}>
                    <ProductCard product={product} />
                  </ScrollReveal>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CURATED EDITIONS SECTION */}
      <section className="bg-ivory py-12 sm:py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ScrollReveal>
            <div className="flex flex-col gap-3 border-b border-stone-border pb-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-serif text-3xl font-normal tracking-tight text-espresso sm:text-4xl lg:text-5xl">
                  <RichTextRenderer html={copy.curatedHeadingHtml} inline />
                </h2>
                <div className="mt-1.5 max-w-lg text-xs text-stone-muted sm:mt-2">
                  <RichTextRenderer html={copy.curatedSubtitleHtml} inline />
                </div>
              </div>

              <Link
                href="/collections?curated=true"
                className="inline-flex w-fit items-center gap-1.5 border-b border-brand/50 pb-0.5 text-xs font-medium text-brand transition hover:gap-2.5 hover:border-brand"
              >
                <span>{copy.curatedCtaLabel || 'View All Pieces'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </ScrollReveal>

          {/* Mobile: Horizontal Snap Carousel; Tablet/Desktop: Grid untouched */}
          <div className="no-scrollbar -mx-4 mt-7 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-3 sm:mx-0 sm:mt-10 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
            {curatedProducts.map((product, idx) => (
              <ScrollReveal
                key={product.id}
                delayMs={idx * 70}
                className="w-[72vw] flex-shrink-0 snap-start sm:w-auto"
              >
                <ProductCard product={product} variant="curated" />
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* WHO RUNS THIS BUSINESS / ABOUT THE FOUNDER */}
      <OwnerAboutSection owner={ownerProfile} />
    </div>
  );
}
