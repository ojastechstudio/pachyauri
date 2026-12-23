'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type {
  CollectionDto,
  ProductDto,
  ProductStatus,
} from '@pachyauri/types';
import { Plus, Save } from 'lucide-react';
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
  const router = useRouter();
  const toast = useAdminToast();

  const [products, setProducts] = useState<ProductDto[]>([]);
  const [collections, setCollections] = useState<CollectionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<ProductFilterState>(
    DEFAULT_PRODUCT_FILTERS,
  );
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

  const filteredProducts = useMemo(() => {
    const term = filters.search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (term) {
        const tagText = (p.tags ?? []).join(' ').toLowerCase();
        const hay = `${p.name} ${p.nameNp || ''} ${p.sku} ${p.slug} ${tagText}`.toLowerCase();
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

      if (filters.stock === 'IN_STOCK' && p.stockCount <= 5) return false;
      if (
        filters.stock === 'LOW_STOCK' &&
        (p.stockCount <= 0 || p.stockCount > 5)
      ) {
        return false;
      }
      if (filters.stock === 'OUT_OF_STOCK' && p.stockCount > 0) return false;

      if (
        filters.featured === 'ANY_FEATURED' &&
        !p.isSignature &&
        !p.isCurated
      ) {
        return false;
      }
      if (filters.featured === 'SIGNATURE' && !p.isSignature) return false;
      if (filters.featured === 'CURATED' && !p.isCurated) return false;
      if (
        filters.featured === 'STANDARD' &&
        (p.isSignature || p.isCurated)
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
      case 'STOCK_ASC':
        sorted.sort((a, b) => a.stockCount - b.stockCount);
        break;
      case 'STOCK_DESC':
        sorted.sort((a, b) => b.stockCount - a.stockCount);
        break;
      case 'ORDER':
      default:
        sorted.sort((a, b) => a.displayOrder - b.displayOrder);
        break;
    }
    return sorted;
  }, [products, filters]);

  const canDragReorder = filters.sort === 'ORDER';

  const setBusy = (id: string, busy: boolean) => {
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const handleDragDrop = async (fromIdx: number, toIdx: number) => {
    const prev = products;

    // Assign distinct sequential base slots 1..N across all products
    const sortedAll = [...products].sort((a, b) => a.displayOrder - b.displayOrder);
    const baseOrderMap = new Map<string, number>();
    sortedAll.forEach((p, idx) => {
      baseOrderMap.set(p.id, idx + 1);
    });

    // Preserve the exact global slot numbers occupied by the visible (filtered) items
    const visibleSlots = filteredProducts
      .map((p) => baseOrderMap.get(p.id) ?? 0)
      .sort((a, b) => a - b);

    const reorderedVisible = [...filteredProducts];
    const [moved] = reorderedVisible.splice(fromIdx, 1);
    reorderedVisible.splice(toIdx, 0, moved);

    reorderedVisible.forEach((p, idx) => {
      baseOrderMap.set(p.id, visibleSlots[idx] ?? idx + 1);
    });

    const merged = products
      .map((p) => ({
        ...p,
        displayOrder: baseOrderMap.get(p.id) ?? p.displayOrder,
      }))
      .sort((a, b) => a.displayOrder - b.displayOrder);

    setProducts(merged);
    syncOrderDraft(merged);

    try {
      await adminFetch('/admin/products/reorder', {
        method: 'PATCH',
        body: JSON.stringify({
          items: merged.map((p) => ({
            id: p.id,
            displayOrder: p.displayOrder,
          })),
        }),
      });
      toast.success('Product order updated.');
      router.refresh();
    } catch (err) {
      setProducts(prev);
      syncOrderDraft(prev);
      toast.error(
        err instanceof Error ? err.message : 'Failed to update order.',
      );
    }
  };

  const handleSaveOrderNumbers = async () => {
    setSavingOrder(true);
    try {
      const items = products.map((p) => ({
        id: p.id,
        displayOrder: Math.max(
          0,
          Math.round(Number(orderDraft[p.id] ?? p.displayOrder) || 0),
        ),
      }));
      await adminFetch('/admin/products/reorder', {
        method: 'PATCH',
        body: JSON.stringify({ items }),
      });
      const updated = products
        .map((p) => ({
          ...p,
          displayOrder:
            items.find((i) => i.id === p.id)?.displayOrder ?? p.displayOrder,
        }))
        .sort((a, b) => a.displayOrder - b.displayOrder);
      setProducts(updated);
      syncOrderDraft(updated);
      toast.success('Display order numbers saved.');
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to save order numbers.',
      );
    } finally {
      setSavingOrder(false);
    }
  };

  const handleQuickStatus = async (
    product: ProductDto,
    status: ProductStatus,
  ) => {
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
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to update status.',
      );
    } finally {
      setBusy(product.id, false);
    }
  };

  const handleQuickToggle = async (
    product: ProductDto,
    field: 'isSignature' | 'isCurated',
  ) => {
    const nextValue = !product[field];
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
        `${field === 'isSignature' ? 'Signature' : 'Curated'} ${
          nextValue ? 'enabled' : 'removed'
        } for "${product.name}".`,
      );
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to update placement.',
      );
    } finally {
      setBusy(product.id, false);
    }
  };

  const handleDelete = async (product: ProductDto) => {
    if (!window.confirm(`Delete "${product.name}" permanently?`)) return;
    setBusy(product.id, true);
    try {
      await adminFetch(`/admin/products/${product.id}`, { method: 'DELETE' });
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      toast.success(`Deleted "${product.name}".`);
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Failed to delete product.',
      );
    } finally {
      setBusy(product.id, false);
    }
  };

  const handleSaved = (saved: ProductDto, isEdit: boolean) => {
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
    router.refresh();
  };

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
        <ProductTable
          products={filteredProducts}
          canDragReorder={canDragReorder}
          orderDraft={orderDraft}
          onOrderDraftChange={(id, val) => {
            setOrderDraft((prev) => ({ ...prev, [id]: val }));
            setOrderDirty(true);
          }}
          onDragDrop={handleDragDrop}
          busyIds={busyIds}
          onQuickStatus={handleQuickStatus}
          onQuickToggle={handleQuickToggle}
          onEdit={(product) => {
            setEditingProduct(product);
            setModalOpen(true);
          }}
          onDelete={handleDelete}
        />
      )}

      <ProductFormModal
        open={modalOpen}
        product={editingProduct}
        collections={collections}
        onCollectionCreated={(col) =>
          setCollections((prev) => [...prev, col])
        }
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
      />
    </div>
  );
}
