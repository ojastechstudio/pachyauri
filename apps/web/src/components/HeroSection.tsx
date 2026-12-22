'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  buildWhatsAppUrl,
  optimizeImageUrl,
  type HeroSectionDto,
  type HeroSlideDto,
} from '@pachyauri/types';
import { ArrowRight, ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react';
import { RichTextRenderer } from './RichTextRenderer';

export function HeroSection({
  hero,
  whatsappNumber,
  whatsappCtaLabel = 'Chat on WhatsApp',
}: {
  hero: HeroSectionDto;
  whatsappNumber: string;
  whatsappCtaLabel?: string;
}) {
  const slides: HeroSlideDto[] =
    hero.slidesJson && hero.slidesJson.length > 0
      ? hero.slidesJson
      : [
          {
            id: 'fallback-1',
            imageUrl: hero.leftImageUrl,
            title: hero.leftCaption || 'Pashmina Shawls',
            subtitle: 'Handwoven in Nepal',
            href: '/collections',
          },
          {
            id: 'fallback-2',
            imageUrl: hero.rightImageUrl,
            title: hero.rightCaption || 'The Weave',
            subtitle: 'Traditional wooden looms',
            href: '/collections',
          },
        ];

  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const id = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(id);
  }, [paused, slides.length]);

  const goPrev = () =>
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % slides.length);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartX.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartX.current = null;
    setPaused(false);
    if (startX === null || endX === null) return;
    const delta = endX - startX;
    if (Math.abs(delta) > 40) {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  const activeSlide = slides[activeIndex] ?? slides[0];
  const whatsappUrl = buildWhatsAppUrl(
    whatsappNumber,
    'Namaste Pachhyauri, I would like to explore your handwoven collection.',
  );

  const headlineHtml =
    hero.headlineHtml ||
    `${hero.headlineLine1}<br /><span style="color:#C9B18B"><em>${hero.headlineLine2Italic}</em></span>`;
  const subtitleHtml = hero.subtitleHtml || hero.subtitle;

  return (
    <section className="relative overflow-hidden bg-espresso text-ivory">
      {/* Subtle warm radial glow behind hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-1/4 h-96 w-96 rounded-full bg-brand/20 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-gold/10 blur-[110px]"
      />

      {/* ================================================================= */}
      {/* MOBILE EDITORIAL HERO (< lg) — Full-bleed swipeable above-the-fold */}
      {/* ================================================================= */}
      <div className="lg:hidden">
        <div
          className="relative h-[70svh] min-h-[470px] max-h-[600px] w-full overflow-hidden bg-espresso-soft"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {slides.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <div
                key={slide.id || idx}
                className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                  isActive
                    ? 'z-10 opacity-100'
                    : 'pointer-events-none z-0 opacity-0'
                }`}
              >
                <img
                  src={optimizeImageUrl(slide.imageUrl, 900)}
                  alt={slide.title}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  fetchPriority={idx === 0 ? 'high' : 'auto'}
                  decoding="async"
                  className={`h-full w-full object-cover object-top ${
                    isActive ? 'animate-ken-burns' : ''
                  }`}
                />
              </div>
            );
          })}

          {/* Rich Espresso Gradient Overlay for legible above-the-fold copy */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-espresso via-espresso/60 to-espresso-deep/25"
          />

          {/* Top Bar inside mobile hero: active slide label + counter */}
          <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 pt-4">
            <Link
              href={activeSlide.href || '/collections'}
              className="rounded-sm border border-ivory/25 bg-espresso-deep/55 px-2.5 py-1 text-[10px] tracking-[0.14em] text-ivory/90 backdrop-blur-sm"
            >
              {activeSlide.title}
            </Link>
            {slides.length > 1 ? (
              <span className="rounded-sm border border-gold/30 bg-espresso-deep/55 px-2.5 py-1 text-[10px] tracking-[0.16em] text-gold-soft backdrop-blur-sm">
                {activeIndex + 1} / {slides.length}
              </span>
            ) : null}
          </div>

          {/* Bottom Content Overlay */}
          <div className="absolute inset-x-0 bottom-0 z-20 px-4 pb-6 pt-10">
            <div className="animate-soft-fade inline-flex items-center gap-2 text-[9px] uppercase tracking-[0.24em] text-gold-soft">
              <span className="h-px w-6 bg-brand-light" />
              <span>{hero.eyebrow}</span>
            </div>

            <h1 className="animate-hero-rise mt-2.5 font-serif text-[34px] font-normal leading-[1.08] tracking-tight text-ivory sm:text-5xl">
              <RichTextRenderer html={headlineHtml} inline />
            </h1>

            <div className="animate-soft-fade mt-2.5 line-clamp-2 max-w-md text-xs leading-relaxed text-ivory/80 sm:text-sm">
              <RichTextRenderer html={subtitleHtml} inline />
            </div>

            <div className="animate-soft-fade mt-4 flex items-center gap-2.5">
              <Link
                href={hero.ctaHref || '/collections'}
                className="inline-flex flex-1 items-center justify-center gap-2 bg-brand px-4 py-3 text-[11px] font-medium uppercase tracking-[0.12em] text-ivory transition active:bg-brand-dark"
              >
                <span>{hero.ctaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 border border-gold/55 bg-espresso-deep/55 px-4 py-3 text-[11px] uppercase tracking-[0.1em] text-gold-soft backdrop-blur-sm"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>

        {/* Mobile Collection Slide Pills Bar */}
        {slides.length > 1 ? (
          <div className="border-t border-gold/15 bg-espresso-deep/80 px-4 py-3">
            <div className="no-scrollbar flex items-center gap-4 overflow-x-auto">
              {slides.map((s, idx) => (
                <button
                  key={s.id || idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`relative flex-shrink-0 whitespace-nowrap pb-1.5 text-[11px] tracking-[0.08em] transition ${
                    idx === activeIndex
                      ? 'font-medium text-ivory'
                      : 'text-ivory/50'
                  }`}
                >
                  {s.title}
                  {idx === activeIndex ? (
                    <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-brand-light" />
                  ) : null}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {/* ================================================================= */}
      {/* DESKTOP HERO (lg+) — Preserved untouched                           */}
      {/* ================================================================= */}
      <div className="relative mx-auto hidden max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:block lg:px-8">
        <div className="grid grid-cols-12 items-center gap-12">
          {/* LEFT: Editorial Writing & Brand Headline */}
          <div className="col-span-6 flex flex-col items-start">
            <div className="animate-soft-fade inline-flex items-center gap-3 text-[10px] uppercase tracking-[0.26em] text-gold-soft">
              <span className="h-px w-8 animate-shimmer-line bg-brand-light" />
              <span>{hero.eyebrow}</span>
            </div>

            <h1
              style={{ animationDelay: '100ms' }}
              className="animate-hero-rise mt-6 font-serif text-[68px] font-normal leading-[1.06] tracking-tight text-ivory"
            >
              <RichTextRenderer html={headlineHtml} inline />
            </h1>

            <div
              style={{ animationDelay: '220ms' }}
              className="animate-soft-fade mt-6 max-w-lg text-[15px] leading-relaxed text-ivory/75"
            >
              <RichTextRenderer html={subtitleHtml} inline />
            </div>

            <div
              style={{ animationDelay: '340ms' }}
              className="animate-soft-fade mt-8 flex items-center gap-4"
            >
              <Link
                href={hero.ctaHref || '/collections'}
                className="inline-flex items-center justify-center gap-3 bg-brand px-7 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-ivory transition duration-300 hover:bg-brand-light"
              >
                <span>{hero.ctaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 border border-gold/45 px-6 py-3.5 text-xs uppercase tracking-[0.14em] text-gold-soft transition duration-300 hover:border-ivory hover:text-ivory"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{whatsappCtaLabel}</span>
              </a>
            </div>

            {slides.length > 1 ? (
              <div
                style={{ animationDelay: '440ms' }}
                className="animate-soft-fade mt-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-gold/15 pt-5"
              >
                {slides.map((s, idx) => (
                  <button
                    key={s.id || idx}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`relative pb-1 text-[11px] tracking-[0.1em] transition ${
                      idx === activeIndex
                        ? 'text-ivory'
                        : 'text-ivory/45 hover:text-ivory/80'
                    }`}
                  >
                    {s.title}
                    {idx === activeIndex ? (
                      <span className="absolute bottom-0 left-0 right-0 h-[1.5px] bg-brand-light" />
                    ) : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* RIGHT: Portrait Collection Slider */}
          <div
            className="col-span-6"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <div className="relative ml-auto mr-0 max-w-[490px]">
              <div
                aria-hidden="true"
                className="absolute -bottom-3 -right-3 h-full w-full border border-gold/30"
              />

              <div className="relative aspect-[3/3.9] overflow-hidden border border-gold/45 bg-espresso-soft shadow-2xl">
                {slides.map((slide, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <div
                      key={slide.id || idx}
                      className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                        isActive
                          ? 'z-10 opacity-100'
                          : 'pointer-events-none z-0 opacity-0'
                      }`}
                    >
                      <img
                        src={optimizeImageUrl(slide.imageUrl, 1100)}
                        alt={slide.title}
                        loading={idx === 0 ? 'eager' : 'lazy'}
                        fetchPriority={idx === 0 ? 'high' : 'auto'}
                        decoding="async"
                        className={`h-full w-full object-cover ${
                          isActive ? 'animate-ken-burns' : ''
                        }`}
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-espresso-deep/90 via-espresso-deep/40 to-transparent p-6 pt-16">
                        <p className="font-serif text-3xl text-ivory">
                          {slide.title}
                        </p>
                        {slide.subtitle ? (
                          <p className="mt-1 text-xs text-ivory/75">
                            {slide.subtitle}
                          </p>
                        ) : null}
                        {slide.href ? (
                          <Link
                            href={slide.href}
                            className="mt-3 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-gold-soft transition hover:text-ivory"
                          >
                            View Collection <ArrowRight className="h-3 w-3" />
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  );
                })}

                {slides.length > 1 ? (
                  <div className="absolute right-4 top-4 z-20 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={goPrev}
                      aria-label="Previous slide"
                      className="flex h-9 w-9 items-center justify-center border border-ivory/30 bg-espresso-deep/55 text-ivory backdrop-blur-sm transition hover:border-brand hover:bg-brand"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label="Next slide"
                      className="flex h-9 w-9 items-center justify-center border border-ivory/30 bg-espresso-deep/55 text-ivory backdrop-blur-sm transition hover:border-brand hover:bg-brand"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                ) : null}
              </div>

              {slides.length > 1 ? (
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {slides.map((s, idx) => (
                      <button
                        key={s.id || idx}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        aria-label={`Show ${s.title}`}
                        className={`h-1.5 rounded-full transition-all duration-300 ${
                          idx === activeIndex
                            ? 'w-8 bg-brand-light'
                            : 'w-2 bg-ivory/30 hover:bg-ivory/60'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[10px] uppercase tracking-[0.18em] text-ivory/50">
                    {activeSlide.title}
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
