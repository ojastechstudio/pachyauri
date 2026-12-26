'use client';

import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  BRAND_COLOR_SWATCHES,
  type CollectionDto,
  type ProductDto,
  type ProductStatus,
} from '@pachyauri/types';
import { ChevronLeft, ChevronRight, Plus, Save } from 'lucide-react';
import {
  DEFAULT_PRODUCT_FILTERS,
  ProductFilterToolbar,
  type ProductFilterState,
} from '@/components/admin/products/ProductFilterToolbar';
import { ProductFormModal } from '@/components/admin/products/ProductFormModal';
import { ProductTable } from '@/components/admin/products/ProductTable';
import { AdminPageHeader } from '@/components/admin/ui/AdminPageHeader';
import { resolveProductStatus } from '@/components/admin/ui/AdminStatusBadge';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import { adminFetch } from '@/lib/admin-api';

export default function AdminProductsPage() {
  const toast = useAdminToast();

  const [products, setProducts] = useState<ProductDto[]>([]);
  const [collections, setCollections] = useState<CollectionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ProductFilterState>(
    DEFAULT_PRODUCT_FILTERS,
  );
  const deferredSearch = useDeferredValue(filters.search);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(25);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductDto | null>(null);
  const [busyIds, setBusyIds] = useState<Set<string>>(new Set());
  const [orderDraft, setOrderDraft] = useState<Record<string, string>>({});
  const [orderDirty, setOrderDirty] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  const syncOrderDraft = useCallback((list: ProductDto[]) => {
    const map: Record<string, string> = {};
    list.forEach((p) => {
      map[p.id] = String(p.displayOrder);
    });
    setOrderDraft(map);
    setOrderDirty(false);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prods, cols] = await Promise.all([
        adminFetch<ProductDto[]>('/admin/products'),
        adminFetch<CollectionDto[]>('/admin/collections'),
      ]);
      setProducts(prods);
      setCollections(cols);
      syncOrderDraft(prods);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to load products.',
      );
    } finally {
      setLoading(false);
    }
  }, [syncOrderDraft, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    setPage(1);
  }, [
    deferredSearch,
    filters.categoryId,
    filters.status,
    filters.stock,
    filters.featured,
    filters.sort,
    pageSize,
  ]);

  const filteredProducts = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase();
    const list = products.filter((p) => {
      if (term) {
        const tagText = (p.tags ?? []).join(' ').toLowerCase();
        const hay = `${p.name} ${p.nameNp || ''} ${p.sku || ''} ${p.slug} ${tagText}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }

      if (filters.categoryId === '__NONE__' && p.collectionId) return false;
      if (
        filters.categoryId &&
        filters.categoryId !== '__NONE__' &&
        p.collectionId !== filters.categoryId
      ) {
        return false;
      }

      const status = resolveProductStatus(p.status, p.isActive);
      if (filters.status !== 'ALL' && status !== filters.status) return false;

      if (filters.stock === 'IN_STOCK' && p.stockCount <= 0) return false;
      if (filters.stock === 'OUT_OF_STOCK' && p.stockCount > 0) return false;

      if (
        filters.featured === 'ANY_FEATURED' &&
        !p.showInCollections &&
        !p.isSignature &&
        !p.isCurated
      ) {
        return false;
      }
      if (filters.featured === 'COLLECTIONS' && !p.showInCollections) {
        return false;
      }
      if (filters.featured === 'SIGNATURE' && !p.isSignature) return false;
      if (filters.featured === 'CURATED' && !p.isCurated) return false;
      if (
        filters.featured === 'STANDARD' &&
        (p.showInCollections || p.isSignature || p.isCurated)
      ) {
        return false;
      }

      return true;
    });

    const sorted = [...list];
    switch (filters.sort) {
      case 'NEWEST':
        sorted.sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        break;
      case 'PRICE_ASC':
        sorted.sort((a, b) => a.priceNpr - b.priceNpr);
        break;
      case 'PRICE_DESC':
        sorted.sort((a, b) => b.priceNpr - a.priceNpr);
        break;
      case 'NAME_ASC':
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'ORDER':
      default:
        sorted.sort((a, b) => a.displayOrder - b.displayOrder);
        break;
    }
    return sorted;
  }, [
    products,
    deferredSearch,
    filters.categoryId,
    filters.status,
    filters.stock,
    filters.featured,
    filters.sort,
  ]);

  const totalPages =
    pageSize === 0
      ? 1
      : Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageOffset = pageSize === 0 ? 0 : (safePage - 1) * pageSize;

  const pagedProducts = useMemo(() => {
    if (pageSize === 0) return filteredProducts;
    return filteredProducts.slice(pageOffset, pageOffset + pageSize);
  }, [filteredProducts, pageOffset, pageSize]);

  const canDragReorder = filters.sort === 'ORDER';

  const setBusy = useCallback((id: string, busy: boolean) => {
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const handleOrderDraftChange = useCallback((id: string, val: string) => {
    setOrderDraft((prev) => ({ ...prev, [id]: val }));
    setOrderDirty(true);
  }, []);

  const handleDragDrop = useCallback(
    async (fromIdx: number, toIdx: number) => {
      const globalFromIdx = pageOffset + fromIdx;
      const globalToIdx = pageOffset + toIdx;
      if (globalFromIdx === globalToIdx) return;

      const prev = products;
      const prevOrderById = new Map(prev.map((p) => [p.id, p.displayOrder]));

      // Assign distinct sequential base slots 1..N across all products
      const sortedAll = [...products].sort(
        (a, b) => a.displayOrder - b.displayOrder,
      );
      const baseOrderMap = new Map<string, number>();
      sortedAll.forEach((p, idx) => {
        baseOrderMap.set(p.id, idx + 1);
      });

      // Preserve the exact global slot numbers occupied by the visible (filtered) items
      const visibleSlots = filteredProducts
        .map((p) => baseOrderMap.get(p.id) ?? 0)
        .sort((a, b) => a - b);

      const reorderedVisible = [...filteredProducts];
      const [moved] = reorderedVisible.splice(globalFromIdx, 1);
      if (!moved) return;
      reorderedVisible.splice(globalToIdx, 0, moved);

      reorderedVisible.forEach((p, idx) => {
        baseOrderMap.set(p.id, visibleSlots[idx] ?? idx + 1);
      });

      const merged = products
        .map((p) => ({
          ...p,
          displayOrder: baseOrderMap.get(p.id) ?? p.displayOrder,
        }))
        .sort((a, b) => a.displayOrder - b.displayOrder);

      const changedItems = merged
        .filter((p) => prevOrderById.get(p.id) !== p.displayOrder)
        .map((p) => ({ id: p.id, displayOrder: p.displayOrder }));

      if (changedItems.length === 0) return;

      setProducts(merged);
      syncOrderDraft(merged);

      try {
        await adminFetch('/admin/products/reorder', {
          method: 'PATCH',
          body: JSON.stringify({ items: changedItems }),
        });
        toast.success('Product order updated.');
      } catch (err) {
        setProducts(prev);
        syncOrderDraft(prev);
        toast.error(
          err instanceof Error ? err.message : 'Failed to update order.',
        );
      }
    },
    [filteredProducts, pageOffset, products, syncOrderDraft, toast],
  );

  const handleSaveOrderNumbers = async () => {
    const changedItems = products
      .map((p) => ({
        id: p.id,
        prevOrder: p.displayOrder,
        displayOrder: Math.max(
          0,
          Math.round(Number(orderDraft[p.id] ?? p.displayOrder) || 0),
        ),
      }))
      .filter((item) => item.displayOrder !== item.prevOrder)
      .map(({ id, displayOrder }) => ({ id, displayOrder }));

    if (changedItems.length === 0) {
      setOrderDirty(false);
      return;
    }

    setSavingOrder(true);
    try {
      await adminFetch('/admin/products/reorder', {
        method: 'PATCH',
        body: JSON.stringify({ items: changedItems }),
      });
      const changedMap = new Map(
        changedItems.map((i) => [i.id, i.displayOrder]),
      );
      const updated = products
        .map((p) => ({
          ...p,
          displayOrder: changedMap.get(p.id) ?? p.displayOrder,
        }))
        .sort((a, b) => a.displayOrder - b.displayOrder);
      setProducts(updated);
      syncOrderDraft(updated);
      toast.success('Display order numbers saved.');
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save order numbers.',
      );
    } finally {
      setSavingOrder(false);
    }
  };

  const handleQuickStatus = useCallback(
    async (product: ProductDto, status: ProductStatus) => {
      setBusy(product.id, true);
      try {
        const updated = await adminFetch<ProductDto>(
          `/admin/products/${product.id}`,
          {
            method: 'PATCH',
            body: JSON.stringify({ status, isActive: status === 'ACTIVE' }),
          },
        );
        setProducts((prev) =>
          prev.map((p) => (p.id === product.id ? updated : p)),
        );
        toast.success(`"${product.name}" set to ${status}.`);
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : 'Failed to update status.',
        );
      } finally {
        setBusy(product.id, false);
      }
    },
    [setBusy, toast],
  );

  const handleQuickToggle = useCallback(
    async (
      product: ProductDto,
      field: 'isSignature' | 'isCurated' | 'showInCollections',
    ) => {
      const nextValue = !product[field];
      const label =
        field === 'showInCollections'
          ? 'Home Collections'
          : field === 'isSignature'
            ? 'Signature'
            : 'Curated';
      setBusy(product.id, true);
      try {
        const updated = await adminFetch<ProductDto>(
          `/admin/products/${product.id}`,
          {
            method: 'PATCH',
            body: JSON.stringify({ [field]: nextValue }),
          },
        );
        setProducts((prev) =>
          prev.map((p) => (p.id === product.id ? updated : p)),
        );
        toast.success(
          `${label} ${nextValue ? 'enabled' : 'removed'} for "${product.name}".`,
        );
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : 'Failed to update placement.',
        );
      } finally {
        setBusy(product.id, false);
      }
    },
    [setBusy, toast],
  );

  const handleEdit = useCallback((product: ProductDto) => {
    setEditingProduct(product);
    setModalOpen(true);
  }, []);

  const handleDelete = useCallback(
    async (product: ProductDto) => {
      if (!window.confirm(`Delete "${product.name}" permanently?`)) return;
      setBusy(product.id, true);
      try {
        await adminFetch(`/admin/products/${product.id}`, { method: 'DELETE' });
        setProducts((prev) => prev.filter((p) => p.id !== product.id));
        toast.success(`Deleted "${product.name}".`);
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : 'Failed to delete product.',
        );
      } finally {
        setBusy(product.id, false);
      }
    },
    [setBusy, toast],
  );

  const handleSaved = useCallback(
    (saved: ProductDto, isEdit: boolean) => {
      setProducts((prev) => {
        const next = isEdit
          ? prev.map((p) => (p.id === saved.id ? saved : p))
          : [saved, ...prev];
        return next.sort((a, b) => a.displayOrder - b.displayOrder);
      });
      setOrderDraft((prev) => ({
        ...prev,
        [saved.id]: String(saved.displayOrder),
      }));

      // Silently refresh the full product list when linked colors exist or an edit may
      // have auto-synced/unlinked sibling products on the backend.
      if (
        isEdit ||
        saved.colorsJson?.some(
          (c) => c.mode === 'link' || Boolean(c.linkedProductSlug),
        )
      ) {
        adminFetch<ProductDto[]>('/admin/products')
          .then((fresh) => {
            setProducts(fresh);
            syncOrderDraft(fresh);
          })
          .catch(() => undefined);
      }
    },
    [syncOrderDraft],
  );

  const productLinkOptions = useMemo(
    () =>
      products.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        imageUrl: p.images?.[0]?.url ?? null,
      })),
    [products],
  );

  const colorPresets = useMemo(() => {
    const map = new Map<string, { name: string; hex: string; count: number }>();
    for (const sw of BRAND_COLOR_SWATCHES) {
      map.set(sw.name.toLowerCase(), {
        name: sw.name,
        hex: sw.hex.toUpperCase(),
        count: 0,
      });
    }
    for (const p of products) {
      for (const c of p.colorsJson ?? []) {
        const name = (c.name || '').trim();
        const hex = (c.hex || '').trim().toUpperCase();
        if (!name || !hex) continue;
        const key = name.toLowerCase();
        const existing = map.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          map.set(key, { name, hex, count: 1 });
        }
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name),
    );
  }, [products]);

  const rangeStart = filteredProducts.length === 0 ? 0 : pageOffset + 1;
  const rangeEnd = Math.min(
    filteredProducts.length,
    pageOffset + pagedProducts.length,
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Catalog"
        title="Products"
        subtitle="Filter, search, reorder by drag-and-drop or number, toggle visibility/placements, and manage dynamic options & specs."
        actions={
          <>
            {orderDirty ? (
              <button
                type="button"
                disabled={savingOrder}
                onClick={handleSaveOrderNumbers}
                className="inline-flex items-center gap-1.5 border border-espresso bg-white px-4 py-2.5 text-xs uppercase tracking-[0.12em] text-espresso hover:bg-espresso hover:text-ivory disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {savingOrder ? 'Saving...' : 'Save Order Numbers'}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 bg-brand px-4 py-2.5 text-xs uppercase tracking-[0.14em] text-ivory hover:bg-brand-dark"
            >
              <Plus className="h-4 w-4" /> Add Product
            </button>
          </>
        }
      />

      <ProductFilterToolbar
        filters={filters}
        onChange={setFilters}
        onClear={() => setFilters(DEFAULT_PRODUCT_FILTERS)}
        collections={collections}
        shownCount={filteredProducts.length}
        totalCount={products.length}
      />

      {loading ? (
        <div className="space-y-2 border border-stone-border bg-white p-6">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-14 animate-pulse rounded bg-stone-linen/70"
            />
          ))}
        </div>
      ) : (
        <>
          <ProductTable
            products={pagedProducts}
            canDragReorder={canDragReorder}
            orderDraft={orderDraft}
            onOrderDraftChange={handleOrderDraftChange}
            onDragDrop={handleDragDrop}
            busyIds={busyIds}
            onQuickStatus={handleQuickStatus}
            onQuickToggle={handleQuickToggle}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />

          {filteredProducts.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 border border-stone-border bg-white px-4 py-3 text-[11px] text-stone-muted">
              <p>
                Showing <strong className="text-espresso">{rangeStart}</strong>–
                <strong className="text-espresso">{rangeEnd}</strong> of{' '}
                <strong className="text-espresso">
                  {filteredProducts.length}
                </strong>
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-1.5">
                  <span>Per page:</span>
                  <select
                    aria-label="Products per page"
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="border border-stone-border bg-ivory/60 px-2 py-1 text-[11px] text-espresso focus:border-brand focus:outline-none"
                  >
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                    <option value={0}>All</option>
                  </select>
                </label>

                {totalPages > 1 ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="inline-flex h-7 items-center gap-1 border border-stone-border bg-white px-2 text-espresso hover:border-brand disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" /> Prev
                    </button>
                    <span className="px-1.5 text-espresso">
                      Page <strong>{safePage}</strong> of{' '}
                      <strong>{totalPages}</strong>
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                      className="inline-flex h-7 items-center gap-1 border border-stone-border bg-white px-2 text-espresso hover:border-brand disabled:opacity-40"
                    >
                      Next <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </>
      )}

      {modalOpen ? (
        <ProductFormModal
          open={modalOpen}
          product={editingProduct}
          collections={collections}
          allProducts={productLinkOptions}
          colorPresets={colorPresets}
          onCollectionCreated={(col) =>
            setCollections((prev) => [...prev, col])
          }
          onClose={() => setModalOpen(false)}
          onSaved={handleSaved}
        />
      ) : null}
    </div>
  );
}
