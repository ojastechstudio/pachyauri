'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { formatNpr, type ProductDto } from '@pachyauri/types';
import { ArrowRight, Search, X } from 'lucide-react';
import { getPublicApiBase } from '@/lib/api';

const QUICK_LINKS = [
  { label: 'Signature Edit', href: '/collections?signature=true' },
  { label: 'Curated Editions', href: '/collections?curated=true' },
  { label: 'Pashmina Shawls', href: '/collections?collection=pashmina-shawls' },
  { label: 'Bridal Wraps', href: '/collections?collection=bridal-wraps' },
  { label: 'Daily Stoles', href: '/collections?collection=daily-stoles' },
  { label: 'Embroidered', href: '/collections?collection=embroidered' },
  { label: "Men's Wraps", href: '/collections?collection=mens-wraps' },
  { label: 'Gift Boxes', href: '/collections?collection=gift-boxes' },
];

export function SearchModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ProductDto[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setTimeout(() => inputRef.current?.focus(), 40);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `${getPublicApiBase()}/products?search=${encodeURIComponent(trimmed)}`,
        );
        if (res.ok) {
          const data = (await res.json()) as ProductDto[];
          setResults(data.slice(0, 6));
        }
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 240);

    return () => clearTimeout(timer);
  }, [query, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const target = query.trim()
      ? `/collections?search=${encodeURIComponent(query.trim())}`
      : '/collections';
    onClose();
    router.push(target);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-4 sm:px-4 sm:pt-20">
      <button
        type="button"
        aria-label="Close search"
        onClick={onClose}
        className="absolute inset-0 bg-espresso-deep/70 backdrop-blur-sm"
      />

      <div className="animate-modal-in relative z-10 w-full max-w-2xl overflow-hidden border border-gold/30 bg-ivory text-espresso shadow-2xl">
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-3 border-b border-stone-border bg-white px-5 py-4"
        >
          <Search className="h-5 w-5 flex-shrink-0 text-brand" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pashmina shawls, bridal wraps, oxblood, ivory..."
            className="flex-1 bg-transparent text-base text-espresso placeholder:text-stone-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-sm border border-stone-border px-2 py-1 text-[10px] uppercase tracking-wider text-stone-muted hover:text-espresso"
          >
            Esc
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1 text-stone-muted hover:text-brand"
          >
            <X className="h-4 w-4" />
          </button>
        </form>

        <div className="max-h-[75dvh] overflow-y-auto overscroll-contain p-4 sm:p-5">
          {!query.trim() ? (
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-stone-muted">
                Browse Categories
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {QUICK_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className="border border-stone-border bg-white px-3.5 py-2 text-xs text-espresso transition hover:border-brand hover:bg-brand hover:text-ivory"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          ) : loading ? (
            <p className="py-8 text-center text-xs text-stone-muted">
              Searching pieces...
            </p>
          ) : results.length === 0 ? (
            <div className="py-8 text-center">
              <p className="font-serif text-xl text-espresso">
                No pieces matched “{query}”
              </p>
              <Link
                href="/collections"
                onClick={onClose}
                className="mt-3 inline-flex items-center gap-1.5 text-xs text-brand hover:underline"
              >
                Explore all collections <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {results.map((prod) => (
                <Link
                  key={prod.id}
                  href={`/products/${prod.slug}`}
                  onClick={onClose}
                  className="flex items-center gap-4 border border-transparent bg-white p-2.5 transition hover:border-brand/40"
                >
                  <img
                    src={prod.images?.[0]?.url || ''}
                    alt={prod.name}
                    className="h-16 w-14 flex-shrink-0 border border-stone-border object-cover bg-stone-linen"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-serif text-lg text-espresso">
                      {prod.name}
                    </p>
                    <p className="text-[11px] text-stone-muted">
                      {prod.collection?.name || 'Handwoven'}
                      {prod.sku ? ` · ${prod.sku}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold text-brand">
                      {formatNpr(prod.priceNpr)}
                    </p>
                    {prod.compareAtPriceNpr && prod.compareAtPriceNpr > prod.priceNpr ? (
                      <p className="text-[10px] text-stone-muted line-through">
                        {formatNpr(prod.compareAtPriceNpr)}
                      </p>
                    ) : null}
                  </div>
                </Link>
              ))}

              <button
                type="button"
                onClick={handleSubmit}
                className="mt-3 flex w-full items-center justify-center gap-2 bg-espresso py-2.5 text-xs uppercase tracking-[0.14em] text-ivory transition hover:bg-brand"
              >
                View all results for “{query}”
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
