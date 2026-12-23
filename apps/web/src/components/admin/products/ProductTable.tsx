'use client';

import { useState } from 'react';
import {
  calculateDiscountPercent,
  formatNpr,
  type ProductDto,
  type ProductStatus,
} from '@pachyauri/types';
import { GripVertical, Pencil, Trash2 } from 'lucide-react';
import {
  resolveProductStatus,
  StockBadge,
} from '@/components/admin/ui/AdminStatusBadge';

export function ProductTable({
  products,
  canDragReorder,
  orderDraft,
  onOrderDraftChange,
  onDragDrop,
  busyIds,
  onQuickStatus,
  onQuickToggle,
  onEdit,
  onDelete,
}: {
  products: ProductDto[];
  canDragReorder: boolean;
  orderDraft: Record<string, string>;
  onOrderDraftChange: (productId: string, value: string) => void;
  onDragDrop: (fromIdx: number, toIdx: number) => void;
  busyIds: Set<string>;
  onQuickStatus: (product: ProductDto, status: ProductStatus) => void;
  onQuickToggle: (
    product: ProductDto,
    field: 'isSignature' | 'isCurated',
  ) => void;
  onEdit: (product: ProductDto) => void;
  onDelete: (product: ProductDto) => void;
}) {
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  if (products.length === 0) {
    return (
      <div className="border border-stone-border bg-white py-14 text-center text-xs text-stone-muted">
        No products match your current filters.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto border border-stone-border bg-white">
      <table className="w-full min-w-[820px] text-left text-xs">
        <thead className="border-b border-stone-border bg-stone-linen/60 text-[10px] uppercase tracking-[0.14em] text-stone-muted">
          <tr>
            <th className="w-24 px-3 py-3">Order</th>
            <th className="px-3 py-3">Product</th>
            <th className="px-3 py-3">Price</th>
            <th className="px-3 py-3">Stock</th>
            <th className="px-3 py-3">Status</th>
            <th className="px-3 py-3">Featured</th>
            <th className="px-3 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-border/70">
          {products.map((product, idx) => {
            const busy = busyIds.has(product.id);
            const thumb = product.images?.[0]?.url;
            const status = resolveProductStatus(product.status, product.isActive);
            const discount = calculateDiscountPercent(
              product.priceNpr,
              product.compareAtPriceNpr,
            );

            return (
              <tr
                key={product.id}
                draggable={canDragReorder && !busy}
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => {
                  if (canDragReorder) e.preventDefault();
                }}
                onDrop={() => {
                  if (canDragReorder && dragIdx !== null && dragIdx !== idx) {
                    onDragDrop(dragIdx, idx);
                  }
                  setDragIdx(null);
                }}
                className={`transition hover:bg-ivory/50 ${
                  dragIdx === idx ? 'opacity-40' : ''
                }`}
              >
                <td className="px-3 py-3">
                  <div className="flex items-center gap-1.5">
                    <span
                      title={
                        canDragReorder
                          ? 'Drag to reorder'
                          : 'Switch Sort to Display Order to drag-reorder'
                      }
                      className={
                        canDragReorder
                          ? 'cursor-grab text-stone-muted hover:text-espresso'
                          : 'cursor-not-allowed text-stone-border'
                      }
                    >
                      <GripVertical className="h-4 w-4" />
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={orderDraft[product.id] ?? String(product.displayOrder)}
                      onChange={(e) =>
                        onOrderDraftChange(product.id, e.target.value)
                      }
                      className="w-12 border border-stone-border bg-white px-1.5 py-1 text-center text-[11px] focus:border-brand focus:outline-none"
                    />
                  </div>
                </td>

                <td className="max-w-[300px] px-3 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={product.name}
                        className="h-12 w-10 flex-shrink-0 border border-stone-border object-cover"
                      />
                    ) : (
                      <div className="h-12 w-10 flex-shrink-0 border border-stone-border bg-stone-linen" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-espresso">
                        {product.name}
                      </p>
                      <p className="mt-0.5 truncate text-[10px] text-stone-muted">
                        {[
                          product.sku,
                          product.collection?.name,
                          product.images?.length > 1
                            ? `${product.images.length} photos`
                            : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                      {product.colorsJson && product.colorsJson.length > 0 ? (
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          {product.colorsJson.slice(0, 6).map((c, ci) => (
                            <span
                              key={`${c.hex}-${ci}`}
                              title={c.name}
                              className="h-3.5 w-3.5 rounded-full border border-stone-border ring-1 ring-black/5"
                              style={{ backgroundColor: c.hex }}
                            />
                          ))}
                          {product.colorsJson.length > 6 ? (
                            <span className="text-[9px] text-stone-muted">
                              +{product.colorsJson.length - 6}
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                      {product.tags && product.tags.length > 0 ? (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {product.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="bg-stone-linen px-1.5 py-0.5 text-[9px] text-stone-muted"
                            >
                              #{tag}
                            </span>
                          ))}
                          {product.tags.length > 3 ? (
                            <span className="text-[9px] text-stone-muted">
                              +{product.tags.length - 3}
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </td>

                <td className="px-3 py-3 whitespace-nowrap">
                  <p className="font-medium text-espresso">
                    {product.currency && product.currency !== 'NPR'
                      ? `${product.currency} ${product.priceNpr.toLocaleString()}`
                      : formatNpr(product.priceNpr)}
                  </p>
                  {discount > 0 && product.compareAtPriceNpr ? (
                    <p className="text-[10px] text-stone-muted">
                      <span className="line-through">
                        {formatNpr(product.compareAtPriceNpr)}
                      </span>{' '}
                      <span className="text-brand">-{discount}%</span>
                    </p>
                  ) : null}
                </td>

                <td className="px-3 py-3 whitespace-nowrap">
                  <StockBadge stockCount={product.stockCount} />
                </td>

                <td className="px-3 py-3">
                  <select
                    disabled={busy}
                    value={status}
                    onChange={(e) =>
                      onQuickStatus(product, e.target.value as ProductStatus)
                    }
                    aria-label={`Change status for ${product.name}`}
                    className={`h-8 border px-2 text-[10px] font-medium uppercase tracking-wider focus:border-brand focus:outline-none disabled:opacity-50 ${
                      status === 'ACTIVE'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : status === 'DRAFT'
                          ? 'border-amber-200 bg-amber-50 text-amber-800'
                          : 'border-stone-200 bg-stone-100 text-stone-600'
                    }`}
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="DRAFT">Draft</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </td>

                <td className="px-3 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onQuickToggle(product, 'isSignature')}
                      className={`border px-2 py-0.5 text-[10px] transition disabled:opacity-50 ${
                        product.isSignature
                          ? 'border-brand bg-brand text-ivory'
                          : 'border-stone-border bg-white text-stone-muted hover:border-brand hover:text-brand'
                      }`}
                    >
                      Signature
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onQuickToggle(product, 'isCurated')}
                      className={`border px-2 py-0.5 text-[10px] transition disabled:opacity-50 ${
                        product.isCurated
                          ? 'border-espresso bg-espresso text-ivory'
                          : 'border-stone-border bg-white text-stone-muted hover:border-espresso hover:text-espresso'
                      }`}
                    >
                      Curated
                    </button>
                  </div>
                </td>

                <td className="px-3 py-3 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onEdit(product)}
                      className="inline-flex h-8 items-center gap-1 border border-stone-border px-2.5 text-[11px] text-espresso transition hover:border-brand hover:text-brand disabled:opacity-50"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onDelete(product)}
                      aria-label={`Delete ${product.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center border border-stone-border text-stone-muted transition hover:border-red-300 hover:text-red-700 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
