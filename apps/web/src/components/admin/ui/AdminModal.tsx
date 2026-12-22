'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';

export function AdminModal({
  open,
  onClose,
  title,
  subtitle,
  maxWidthClass = 'max-w-3xl',
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-espresso-deep/70 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`my-4 w-full ${maxWidthClass} border border-stone-border bg-ivory shadow-2xl sm:my-8`}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-stone-border bg-ivory px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-serif text-2xl text-espresso">{title}</h2>
            {subtitle ? (
              <p className="mt-0.5 text-[11px] text-stone-muted">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1 text-stone-muted transition hover:text-espresso"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6">{children}</div>

        {footer ? (
          <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-3 border-t border-stone-border bg-ivory px-5 py-4 sm:px-6">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
