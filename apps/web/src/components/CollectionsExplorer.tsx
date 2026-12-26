'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import type {
  CollectionDto,
  PaginatedResponse,
  ProductDto,
} from '@pachyauri/types';
import {
  ArrowUpDown,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';
import { ProductCard } from './ProductCard';
import { getPublicApiBase } from '@/lib/api';

const PAGE_SIZE = 20;
const COLLECTION_QUERY_CACHE = new Map<
  string,
  { data: PaginatedResponse<ProductDto>; ts: number }
>();
const CACHE_TTL_MS = 60_000;

function buildQueryParams(opts: {
  collection: string;
  signature: boolean;
  curated: boolean;
  priceSort: string;
  dateSort: string;
  search: string;
  page: number;
}): URLSearchParams {
  const qs = new URLSearchParams();
  if (opts.collection) qs.set('collection', opts.collection);
  if (opts.signature) qs.set('signature', 'true');
  if (opts.curated) qs.set('curated', 'true');
  if (opts.priceSort) qs.set('priceSort', opts.priceSort);
  if (opts.dateSort) qs.set('dateSort', opts.dateSort);
  if (opts.search.trim()) qs.set('search', opts.search.trim());
  if (opts.page > 1) qs.set('page', String(opts.page));
  return qs;
}

export function CollectionsExplorer({
  initialData,
  collections,
  basePath = '/collections',
  initialCollection = '',
  initialPriceSort = '',
  initialDateSort = '',
  initialSearch = '',
  initialSignature = false,
  initialCurated = false,
}: {
  initialData: PaginatedResponse<ProductDto>;
  collections: CollectionDto[];
  basePath?: string;
  initialCollection?: string;
  initialPriceSort?: string;
  initialDateSort?: string;
  initialSearch?: string;
  initialSignature?: boolean;
  initialCurated?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const filterScrollRef = useRef<HTMLDivElement>(null);

  const [products, setProducts] = useState<ProductDto[]>(initialData.items);
  const [total, setTotal] = useState(initialData.total);
  const [page, setPage] = useState(initialData.page);
  const [totalPages, setTotalPages] = useState(initialData.totalPages);

  const [selectedCategory, setSelectedCategory] = useState(initialCollection);
  const [onlySignature, setOnlySignature] = useState(initialSignature);
  const [onlyCurated, setOnlyCurated] = useState(initialCurated);
  const [priceSort, setPriceSort] = useState(initialPriceSort);
  const [dateSort, setDateSort] = useState(initialDateSort);
  const [search, setSearch] = useState(initialSearch);
  const [loading, setLoading] = useState(false);

  const initialKey = buildQueryParams({
    collection: initialCollection,
    signature: initialSignature,
    curated: initialCurated,
    priceSort: initialPriceSort,
    dateSort: initialDateSort,
    search: initialSearch,
    page: initialData.page,
  }).toString();

  const lastFetchedKeyRef = useRef<string>(initialKey);
  const lastSearchRef = useRef<string>(initialSearch);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Seed module cache with SSR-provided initialData so revisiting is instant
  useEffect(() => {
    const key = buildQueryParams({
      collection: initialCollection,
      signature: initialSignature,
      curated: initialCurated,
      priceSort: initialPriceSort,
      dateSort: initialDateSort,
      search: initialSearch,
      page: initialData.page,
    }).toString();
    COLLECTION_QUERY_CACHE.set(key, { data: initialData, ts: Date.now() });
    lastFetchedKeyRef.current = key;
    lastSearchRef.current = initialSearch;
    setProducts(initialData.items);
    setTotal(initialData.total);
    setPage(initialData.page);
    setTotalPages(initialData.totalPages);
  }, [
    initialData,
    initialCollection,
    initialSignature,
    initialCurated,
    initialPriceSort,
    initialDateSort,
    initialSearch,
  ]);

  // Horizontal filter bar scroll indicators (< / >) on mobile
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollIndicators = useCallback(() => {
    const el = filterScrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollIndicators();
    window.addEventListener('resize', updateScrollIndicators);
    return () => window.removeEventListener('resize', updateScrollIndicators);
  }, [updateScrollIndicators, collections.length]);

  const scrollFilters = (dir: 'left' | 'right') => {
    const el = filterScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === 'right' ? 180 : -180, behavior: 'smooth' });
  };

  // Sync if user navigates via Navbar search modal / links
  useEffect(() => {
    const col = searchParams.get('collection') || '';
    const pSort = searchParams.get('priceSort') || '';
    const dSort = searchParams.get('dateSort') || '';
    const q = searchParams.get('search') || '';
    const sig = searchParams.get('signature') === 'true';
    const cur = searchParams.get('curated') === 'true';
    const pg = Math.max(1, Number(searchParams.get('page')) || 1);

    setSelectedCategory((prev) => (prev === col ? prev : col));
    setPriceSort((prev) => (prev === pSort ? prev : pSort));
    setDateSort((prev) => (prev === dSort ? prev : dSort));
    setSearch((prev) => (prev === q ? prev : q));
    setOnlySignature((prev) => (prev === sig ? prev : sig));
    setOnlyCurated((prev) => (prev === cur ? prev : cur));
    setPage((prev) => (prev === pg ? prev : pg));
  }, [searchParams]);

  // Fetch paginated products on filter/sort/search/page change with client cache
  useEffect(() => {
    const qs = buildQueryParams({
      collection: selectedCategory,
      signature: onlySignature,
      curated: onlyCurated,
      priceSort,
      dateSort,
      search,
      page,
    });
    const currentKey = qs.toString();

    if (currentKey === lastFetchedKeyRef.current) {
      lastSearchRef.current = search;
      return;
    }

    const nextUrl = currentKey ? `${basePath}?${currentKey}` : basePath;
    const cached = COLLECTION_QUERY_CACHE.get(currentKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      abortControllerRef.current?.abort();
      setProducts(cached.data.items);
      setTotal(cached.data.total);
      setTotalPages(cached.data.totalPages);
      setLoading(false);
      lastFetchedKeyRef.current = currentKey;
      lastSearchRef.current = search;
      router.replace(nextUrl, { scroll: false });
      return;
    }

    const searchChanged = search !== lastSearchRef.current;
    lastSearchRef.current = search;
    const delayMs = searchChanged ? 200 : 0;

    const timer = setTimeout(async () => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      router.replace(nextUrl, { scroll: false });

      const apiQs = new URLSearchParams(qs);
      apiQs.set('page', String(page));
      apiQs.set('limit', String(PAGE_SIZE));

      setLoading(true);
      try {
        const res = await fetch(
          `${getPublicApiBase()}/products/paginated?${apiQs.toString()}`,
          { signal: controller.signal },
        );
        if (res.ok) {
          const data = (await res.json()) as PaginatedResponse<ProductDto>;
          COLLECTION_QUERY_CACHE.set(currentKey, { data, ts: Date.now() });
          lastFetchedKeyRef.current = currentKey;
          setProducts(data.items);
          setTotal(data.total);
          setTotalPages(data.totalPages);
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          // Keep current products visible on transient network errors
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, delayMs);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, onlySignature, onlyCurated, priceSort, dateSort, search, page]);

  const clearAll = () => {
    setSelectedCategory('');
    setOnlySignature(false);
    setOnlyCurated(false);
    setPriceSort('');
    setDateSort('');
    setSearch('');
    setPage(1);
  };

  const hasActiveFilter = Boolean(
    selectedCategory ||
      onlySignature ||
      onlyCurated ||
      search.trim() ||
      priceSort ||
      dateSort,
  );

  const rangeStart = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const rangeEnd = Math.min(total, page * PAGE_SIZE);

  return (
    <div className="space-y-5 sm:space-y-7">
      {/* Search + Separate Price & Date Sort Dropdowns */}
      <div className="flex flex-col gap-3 border border-stone-border bg-white p-3 lg:flex-row lg:items-center lg:justify-between lg:p-4">
        <div className="relative flex-1 lg:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, shade, or SKU..."
            className="w-full border border-stone-border bg-ivory/60 py-2.5 pl-9 pr-8 text-xs text-espresso placeholder:text-stone-muted focus:border-brand focus:outline-none"
          />
          {search ? (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setPage(1);
              }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-muted hover:text-brand"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-num mr-auto text-[11px] text-stone-muted lg:mr-1">
            {loading
              ? 'Updating...'
              : total === 0
                ? '0 pieces'
                : `Showing ${rangeStart}–${rangeEnd} of ${total}`}
          </span>

          {/* Price Sorting Dropdown */}
          <div className="inline-flex flex-1 items-center gap-1.5 border border-stone-border bg-ivory/60 px-2.5 py-2 text-xs sm:flex-initial">
            <ArrowUpDown className="h-3.5 w-3.5 flex-shrink-0 text-brand" />
            <select
              value={priceSort}
              onChange={(e) => {
                setPriceSort(e.target.value);
                setPage(1);
              }}
              aria-label="Sort by price"
              className="w-full bg-transparent text-xs text-espresso focus:outline-none"
            >
              <option value="">Price: Any</option>
              <option value="asc">Price: Low to High</option>
              <option value="desc">Price: High to Low</option>
            </select>
          </div>

          {/* Date Sorting Dropdown */}
          <div className="inline-flex flex-1 items-center gap-1.5 border border-stone-border bg-ivory/60 px-2.5 py-2 text-xs sm:flex-initial">
            <Calendar className="h-3.5 w-3.5 flex-shrink-0 text-brand" />
            <select
              value={dateSort}
              onChange={(e) => {
                setDateSort(e.target.value);
                setPage(1);
              }}
              aria-label="Sort by date"
              className="w-full bg-transparent text-xs text-espresso focus:outline-none"
            >
              <option value="">Date: Any</option>
              <option value="newest">Date: Newest First</option>
              <option value="oldest">Date: Oldest First</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Filter Buttons with Mobile Scroll Indicator (< / >) */}
      <div className="relative">
        {/* Mobile Left < Indicator */}
        {canScrollLeft ? (
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex items-center bg-gradient-to-r from-ivory via-ivory/90 to-transparent pr-5 sm:hidden">
            <button
              type="button"
              onClick={() => scrollFilters('left')}
              aria-label="Scroll filters left"
              className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border border-stone-border bg-white text-brand shadow-sm active:bg-brand active:text-ivory"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        <div
          ref={filterScrollRef}
          onScroll={updateScrollIndicators}
          className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto pb-1 pr-9 sm:flex-wrap sm:overflow-visible sm:pb-0 sm:pr-0"
        >
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('');
              setOnlySignature(false);
              setOnlyCurated(false);
              setPage(1);
            }}
            className={`flex-shrink-0 whitespace-nowrap border px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.12em] transition sm:px-4 sm:text-[11px] sm:tracking-[0.14em] ${
              !selectedCategory && !onlySignature && !onlyCurated
                ? 'border-brand bg-brand text-ivory'
                : 'border-stone-border bg-white text-espresso hover:border-brand hover:text-brand'
            }`}
          >
            All Products
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedCategory('');
              setOnlySignature(true);
              setOnlyCurated(false);
              setPage(1);
            }}
            className={`flex-shrink-0 whitespace-nowrap border px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.12em] transition sm:px-4 sm:text-[11px] sm:tracking-[0.14em] ${
              onlySignature
                ? 'border-brand bg-brand text-ivory'
                : 'border-stone-border bg-white text-espresso hover:border-brand hover:text-brand'
            }`}
          >
            Signature Edit
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedCategory('');
              setOnlySignature(false);
              setOnlyCurated(true);
              setPage(1);
            }}
            className={`flex-shrink-0 whitespace-nowrap border px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.12em] transition sm:px-4 sm:text-[11px] sm:tracking-[0.14em] ${
              onlyCurated
                ? 'border-brand bg-brand text-ivory'
                : 'border-stone-border bg-white text-espresso hover:border-brand hover:text-brand'
            }`}
          >
            Curated Editions
          </button>

          {collections.map((col) => {
            const active = selectedCategory === col.slug;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => {
                  setSelectedCategory(active ? '' : col.slug);
                  setOnlySignature(false);
                  setOnlyCurated(false);
                  setPage(1);
                }}
                className={`flex-shrink-0 whitespace-nowrap border px-3.5 py-2 text-[10px] font-medium uppercase tracking-[0.12em] transition sm:px-4 sm:text-[11px] sm:tracking-[0.14em] ${
                  active
                    ? 'border-brand bg-brand text-ivory'
                    : 'border-stone-border bg-white text-espresso hover:border-brand hover:text-brand'
                }`}
              >
                {col.name}
              </button>
            );
          })}

          {hasActiveFilter ? (
            <button
              type="button"
              onClick={clearAll}
              className="ml-1 inline-flex flex-shrink-0 items-center gap-1 whitespace-nowrap text-xs text-brand hover:underline"
            >
              <X className="h-3.5 w-3.5" /> Reset
            </button>
          ) : null}
        </div>

        {/* Mobile Right > Scroll Hint Button */}
        {canScrollRight ? (
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 flex items-center bg-gradient-to-l from-ivory via-ivory/95 to-transparent pl-6 sm:hidden">
            <button
              type="button"
              onClick={() => scrollFilters('right')}
              aria-label="Scroll filters right"
              className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border border-brand/50 bg-white text-brand shadow-sm active:bg-brand active:text-ivory"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </div>

      {/* Product Grid — keep loaded products visible while updating to avoid flashes */}
      {loading && products.length === 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="animate-pulse space-y-3 border border-stone-border bg-white p-3"
            >
              <div className="aspect-[4/4.1] bg-stone-linen" />
              <div className="h-4 w-2/3 rounded bg-stone-linen" />
              <div className="h-3 w-1/3 rounded bg-stone-linen" />
              <div className="h-8 w-full rounded bg-stone-linen" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="border border-stone-border bg-white py-16 text-center sm:py-20">
          <p className="font-serif text-2xl text-espresso sm:text-3xl">
            No matching pieces found
          </p>
          <p className="mt-2 text-xs text-stone-muted">
            Try switching category, sorting, or clearing your search term.
          </p>
          <button
            type="button"
            onClick={clearAll}
            className="mt-6 border border-brand px-6 py-2.5 text-xs uppercase tracking-[0.14em] text-brand hover:bg-brand hover:text-ivory"
          >
            Show All Products
          </button>
        </div>
      ) : (
        <div
          className={`grid grid-cols-2 gap-3 transition-opacity duration-150 sm:gap-6 lg:grid-cols-3 ${
            loading ? 'pointer-events-none opacity-60' : 'opacity-100'
          }`}
        >
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Pagination Bar (20 items per page) */}
      {totalPages > 1 ? (
        <nav
          aria-label="Pagination"
          className="flex flex-wrap items-center justify-between gap-4 border-t border-stone-border pt-6 text-xs"
        >
          <p className="font-num text-stone-muted">
            Page <strong className="text-espresso">{page}</strong> of{' '}
            <strong className="text-espresso">{totalPages}</strong> ({total} pieces)
          </p>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => {
                setPage((p) => Math.max(1, p - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1 border border-stone-border bg-white px-3 py-2 text-espresso transition hover:border-brand disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(
                (p) =>
                  p === 1 || p === totalPages || Math.abs(p - page) <= 1,
              )
              .map((p, idx, arr) => {
                const prev = arr[idx - 1];
                const showEllipsis = prev && p - prev > 1;
                return (
                  <span key={p} className="inline-flex items-center gap-1.5">
                    {showEllipsis ? (
                      <span className="px-1 text-stone-muted">…</span>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => {
                        setPage(p);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`font-num h-8 min-w-[2rem] border px-2 text-xs transition ${
                        p === page
                          ? 'border-brand bg-brand font-medium text-ivory'
                          : 'border-stone-border bg-white text-espresso hover:border-brand'
                      }`}
                    >
                      {p}
                    </button>
                  </span>
                );
              })}

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => {
                setPage((p) => Math.min(totalPages, p + 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-1 border border-stone-border bg-white px-3 py-2 text-espresso transition hover:border-brand disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </nav>
      ) : null}
    </div>
  );
}
