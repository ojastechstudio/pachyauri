'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  DEFAULT_SITE_COPY,
  type EnquiryItemDto,
  type ProductDto,
  type SiteCopyDto,
} from '@pachyauri/types';
import { QuickOrderModal } from './QuickOrderModal';

interface BagContextValue {
  items: EnquiryItemDto[];
  isOpen: boolean;
  totalCount: number;
  totalNpr: number;
  whatsappNumber: string;
  siteCopy: SiteCopyDto;
  openBag: () => void;
  closeBag: () => void;
  addItem: (product: ProductDto, qty?: number) => void;
  openQuickOrder: (product: ProductDto) => void;
  updateQty: (productId: string, qty: number) => void;
  removeItem: (productId: string) => void;
  clearBag: () => void;
}

const BagContext = createContext<BagContextValue | null>(null);
const STORAGE_KEY = 'pachyauri_bag_v1';

export function BagProvider({
  children,
  whatsappNumber,
  siteCopy,
}: {
  children: React.ReactNode;
  whatsappNumber: string;
  siteCopy?: SiteCopyDto;
}) {
  const [items, setItems] = useState<EnquiryItemDto[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [quickOrderProduct, setQuickOrderProduct] = useState<ProductDto | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const resolvedCopy = useMemo(
    () => ({ ...DEFAULT_SITE_COPY, ...(siteCopy ?? {}) }),
    [siteCopy],
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as EnquiryItemDto[];
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  }, [items, hydrated]);

  const addItem = useCallback((product: ProductDto, qty = 1) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qty };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          sku: product.sku ?? undefined,
          quantity: qty,
          priceNpr: product.priceNpr,
          compareAtPriceNpr: product.compareAtPriceNpr,
          imageUrl: product.images?.[0]?.url || '',
        },
      ];
    });
    setIsOpen(true);
  }, []);

  const openQuickOrder = useCallback((product: ProductDto) => {
    setQuickOrderProduct(product);
  }, []);

  const updateQty = useCallback((productId: string, qty: number) => {
    setItems((prev) => {
      if (qty <= 0) return prev.filter((i) => i.productId !== productId);
      return prev.map((i) =>
        i.productId === productId ? { ...i, quantity: qty } : i,
      );
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearBag = useCallback(() => setItems([]), []);
  const openBag = useCallback(() => setIsOpen(true), []);
  const closeBag = useCallback(() => setIsOpen(false), []);

  const value = useMemo<BagContextValue>(() => {
    const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
    const totalNpr = items.reduce((sum, i) => sum + i.priceNpr * i.quantity, 0);
    return {
      items,
      isOpen,
      totalCount,
      totalNpr,
      whatsappNumber,
      siteCopy: resolvedCopy,
      openBag,
      closeBag,
      addItem,
      openQuickOrder,
      updateQty,
      removeItem,
      clearBag,
    };
  }, [
    items,
    isOpen,
    whatsappNumber,
    resolvedCopy,
    openBag,
    closeBag,
    addItem,
    openQuickOrder,
    updateQty,
    removeItem,
    clearBag,
  ]);

  return (
    <BagContext.Provider value={value}>
      {children}
      <QuickOrderModal
        product={quickOrderProduct}
        whatsappNumber={whatsappNumber}
        onClose={() => setQuickOrderProduct(null)}
      />
    </BagContext.Provider>
  );
}

export function useBag(): BagContextValue {
  const ctx = useContext(BagContext);
  if (!ctx) throw new Error('useBag must be used inside BagProvider');
  return ctx;
}
