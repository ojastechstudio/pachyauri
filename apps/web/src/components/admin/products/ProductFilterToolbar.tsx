'use client';

import type { CollectionDto, ProductStatus } from '@pachyauri/types';
import { Search, X } from 'lucide-react';

export type StockFilter = 'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
export type FeaturedFilter =
  | 'ALL'
  | 'ANY_FEATURED'
  | 'SIGNATURE'
  | 'CURATED'
  | 'STANDARD';
export type ProductSortKey =
  | 'ORDER'
  | 'NEWEST'
  | 'PRICE_ASC'
  | 'PRICE_DESC'
  | 'NAME_ASC'
  | 'STOCK_ASC'
  | 'STOCK_DESC';

export interface ProductFilterState {
  search: string;
  categoryId: string;
  status: 'ALL' | ProductStatus;
  stock: StockFilter;
  featured: FeaturedFilter;
  sort: ProductSortKey;
}

export const DEFAULT_PRODUCT_FILTERS: ProductFilterState = {
  search: '',
  categoryId: '',
  status: 'ALL',
  stock: 'ALL',
  featured: 'ALL',
  sort: 'ORDER',
};

export function ProductFilterToolbar({
  filters,
  onChange,
  onClear,
  collections,
  shownCount,
  totalCount,
}: {
  filters: ProductFilterState;
  onChange: (next: ProductFilterState) => void;
  onClear: () => void;
  collections: CollectionDto[];
  shownCount: number;
  totalCount: number;
}) {
  const isFiltered =
    Boolean(filters.search.trim()) ||
    Boolean(filters.categoryId) ||
    filters.status !== 'ALL' ||
    filters.stock !== 'ALL' ||
    filters.featured !== 'ALL' ||
    filters.sort !== 'ORDER';

  const selectCls =
    'border border-stone-border bg-ivory/60 px-2.5 py-2 text-xs text-espresso focus:border-brand focus:outline-none';

  return (
    <div className="space-y-3 border border-stone-border bg-white p-4">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
        {/* Search */}
        <div className="relative sm:col-span-2 lg:col-span-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-muted" />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => onChange({ ...filters, search: e.target.value })}
            placeholder="Search name, SKU, slug, or tags..."
            className="w-full border border-stone-border bg-ivory/60 py-2 pl-9 pr-8 text-xs text-espresso placeholder:text-stone-muted focus:border-brand focus:outline-none"
          />
          {filters.search ? (
            <button
              type="button"
              onClick={() => onChange({ ...filters, search: '' })}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-muted hover:text-brand"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        {/* Category */}
        <select
          aria-label="Filter by category"
          value={filters.categoryId}
          onChange={(e) => onChange({ ...filters, categoryId: e.target.value })}
          className={`${selectCls} w-full min-w-0 lg:col-span-2`}
        >
          <option value="">All Categories</option>
          <option value="__NONE__">Uncategorized</option>
          {collections.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        {/* Status */}
        <select
          aria-label="Filter by status"
          value={filters.status}
          onChange={(e) =>
            onChange({
              ...filters,
              status: e.target.value as ProductFilterState['status'],
            })
          }
          className={`${selectCls} w-full min-w-0 lg:col-span-2`}
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
        </select>

        {/* Stock */}
        <select
          aria-label="Filter by stock"
          value={filters.stock}
          onChange={(e) =>
            onChange({ ...filters, stock: e.target.value as StockFilter })
          }
          className={`${selectCls} w-full min-w-0 lg:col-span-2`}
        >
          <option value="ALL">All Stock</option>
          <option value="IN_STOCK">In Stock (&gt;5)</option>
          <option value="LOW_STOCK">Low Stock (1–5)</option>
          <option value="OUT_OF_STOCK">Out of Stock (0)</option>
        </select>

        {/* Featured */}
        <select
          aria-label="Filter by featured"
          value={filters.featured}
          onChange={(e) =>
            onChange({ ...filters, featured: e.target.value as FeaturedFilter })
          }
          className={`${selectCls} w-full min-w-0 lg:col-span-2`}
        >
          <option value="ALL">All Placements</option>
          <option value="ANY_FEATURED">Featured (Any)</option>
          <option value="SIGNATURE">Signature Edit</option>
          <option value="CURATED">Curated Editions</option>
          <option value="STANDARD">Standard Only</option>
        </select>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-border/60 pt-3 text-[11px]">
        <p className="text-stone-muted">
          Showing <strong className="text-espresso">{shownCount}</strong> of{' '}
          <strong className="text-espresso">{totalCount}</strong> products
          {filters.sort !== 'ORDER'
            ? ' (switch Sort to Display Order to drag-reorder)'
            : isFiltered
              ? ' (drag rows or edit numbers to reorder this filtered list)'
              : ''}
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <label className="flex items-center gap-1.5 text-stone-muted">
            <span>Sort:</span>
            <select
              aria-label="Sort products"
              value={filters.sort}
              onChange={(e) =>
                onChange({ ...filters, sort: e.target.value as ProductSortKey })
              }
              className="border border-stone-border bg-ivory/60 px-2 py-1 text-[11px] text-espresso focus:border-brand focus:outline-none"
            >
              <option value="ORDER">Display Order</option>
              <option value="NEWEST">Newest First</option>
              <option value="PRICE_ASC">Price: Low to High</option>
              <option value="PRICE_DESC">Price: High to Low</option>
              <option value="NAME_ASC">Name: A–Z</option>
              <option value="STOCK_ASC">Stock: Low to High</option>
              <option value="STOCK_DESC">Stock: High to Low</option>
            </select>
          </label>

          {isFiltered ? (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 border border-brand/40 bg-brand-soft/40 px-2.5 py-1 text-[11px] font-medium text-brand hover:bg-brand hover:text-ivory"
            >
              <X className="h-3 w-3" /> Clear Filters
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
