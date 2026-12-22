'use client';

import type { ProductStatus } from '@pachyauri/types';

export function resolveProductStatus(
  status?: ProductStatus | null,
  isActive?: boolean,
): ProductStatus {
  if (status === 'ACTIVE' || status === 'DRAFT' || status === 'ARCHIVED') {
    return status;
  }
  return isActive === false ? 'DRAFT' : 'ACTIVE';
}

export function ProductStatusBadge({
  status,
  isActive,
}: {
  status?: ProductStatus | null;
  isActive?: boolean;
}) {
  const resolved = resolveProductStatus(status, isActive);
  const styles: Record<ProductStatus, string> = {
    ACTIVE: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    DRAFT: 'bg-amber-50 text-amber-800 border-amber-200',
    ARCHIVED: 'bg-stone-100 text-stone-600 border-stone-200',
  };

  return (
    <span
      className={`inline-block border px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${styles[resolved]}`}
    >
      {resolved}
    </span>
  );
}

export function StockBadge({ stockCount }: { stockCount: number }) {
  if (stockCount <= 0) {
    return (
      <span className="inline-block border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-medium text-red-700">
        Out of stock
      </span>
    );
  }
  if (stockCount <= 5) {
    return (
      <span className="inline-block border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800">
        Low stock ({stockCount})
      </span>
    );
  }
  return (
    <span className="inline-block border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-800">
      In stock ({stockCount})
    </span>
  );
}
