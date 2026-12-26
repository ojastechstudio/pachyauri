'use client';

import { memo, useMemo, useState } from 'react';
import {
  BRAND_COLOR_SWATCHES,
  type ProductColorActionMode,
  type ProductColorOptionDto,
} from '@pachyauri/types';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Image as ImageIcon,
  Link2,
  Plus,
  Trash2,
} from 'lucide-react';
import { toCloudinaryThumb } from '@/lib/admin-api';

const HEX_RE = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;
export const SELF_PRODUCT_SENTINEL = '__SELF__';

function normalizeHex(raw: string): string {
  const trimmed = raw.trim();
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  return withHash.toUpperCase();
}

export interface ProductLinkOption {
  id: string;
  name: string;
  slug: string;
  sku?: string | null;
  imageUrl?: string | null;
}

export interface ProductPhotoOption {
  url: string;
  altText?: string;
}

export function resolveColorMode(
  color: ProductColorOptionDto,
): ProductColorActionMode {
  if (color.mode === 'photo' || color.mode === 'link' || color.mode === 'display') {
    return color.mode;
  }
  if (color.imageUrl && !color.linkedProductSlug) return 'photo';
  if (color.linkedProductSlug) return 'link';
  return 'display';
}

export function isSelfColorLink(
  color: ProductColorOptionDto,
  currentProductId?: string,
  currentProductSlug?: string,
): boolean {
  if (resolveColorMode(color) !== 'link') return false;
  if (color.linkedProductId === SELF_PRODUCT_SENTINEL) return true;
  if (currentProductId && color.linkedProductId === currentProductId) return true;
  if (
    currentProductSlug &&
    color.linkedProductSlug?.trim().toLowerCase() ===
      currentProductSlug.trim().toLowerCase()
  ) {
    return true;
  }
  if (color.linkedProductSlug === SELF_PRODUCT_SENTINEL) return true;
  return false;
}

export const ProductColorsEditor = memo(function ProductColorsEditor({
  colors,
  availableProducts = [],
  productImages = [],
  colorPresets = [],
  currentProductId,
  currentProductName,
  currentProductSlug,
  currentProductImageUrl,
  validationError,
  onChange,
}: {
  colors: ProductColorOptionDto[];
  availableProducts?: ProductLinkOption[];
  productImages?: ProductPhotoOption[];
  colorPresets?: Array<{ name: string; hex: string; count: number }>;
  currentProductId?: string;
  currentProductName?: string;
  currentProductSlug?: string;
  currentProductImageUrl?: string | null;
  validationError?: string;
  onChange: (next: ProductColorOptionDto[]) => void;
}) {
  const [draftName, setDraftName] = useState('');
  const [draftHex, setDraftHex] = useState('#7D1010');
  const [draftMode, setDraftMode] = useState<ProductColorActionMode>('display');
  const [draftProductId, setDraftProductId] = useState('');
  const [draftImageUrl, setDraftImageUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sessionPresets, setSessionPresets] = useState<
    Array<{ name: string; hex: string }>
  >([]);
  const [showAllPresets, setShowAllPresets] = useState(false);

  const mergedPresets = useMemo(() => {
    const map = new Map<string, { name: string; hex: string; count: number }>();
    for (const sw of BRAND_COLOR_SWATCHES) {
      map.set(sw.name.toLowerCase(), {
        name: sw.name,
        hex: sw.hex.toUpperCase(),
        count: 0,
      });
    }
    for (const p of colorPresets) {
      const key = p.name.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.count = Math.max(existing.count, p.count);
        existing.hex = p.hex;
      } else {
        map.set(key, { ...p });
      }
    }
    for (const s of sessionPresets) {
      const key = s.name.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { name: s.name, hex: s.hex, count: 1 });
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name),
    );
  }, [colorPresets, sessionPresets]);

  const visiblePresets = showAllPresets
    ? mergedPresets
    : mergedPresets.slice(0, 10);
  const hiddenPresetCount = Math.max(0, mergedPresets.length - 10);

  // Quick form for required self-color when linking other products
  const [selfName, setSelfName] = useState('');
  const [selfHex, setSelfHex] = useState('#7D1010');

  const selfId = currentProductId || SELF_PRODUCT_SENTINEL;
  const selfSlug = currentProductSlug?.trim() || SELF_PRODUCT_SENTINEL;
  const selfNameLabel = currentProductName?.trim() || 'This Product';
  const selfImg = currentProductImageUrl ?? productImages[0]?.url ?? null;

  const hasOtherLinkedProducts = colors.some(
    (c) =>
      resolveColorMode(c) === 'link' &&
      Boolean(c.linkedProductSlug) &&
      !isSelfColorLink(c, currentProductId, currentProductSlug),
  );
  const hasSelfLinkedColor = colors.some((c) =>
    isSelfColorLink(c, currentProductId, currentProductSlug),
  );

  const resolveLinkFields = (productId: string) => {
    if (!productId) {
      return {
        linkedProductId: null,
        linkedProductSlug: null,
        linkedProductName: null,
        linkedProductImageUrl: null,
      };
    }
    if (
      productId === SELF_PRODUCT_SENTINEL ||
      (currentProductId && productId === currentProductId)
    ) {
      return {
        linkedProductId: selfId,
        linkedProductSlug: selfSlug,
        linkedProductName: selfNameLabel,
        linkedProductImageUrl: selfImg,
      };
    }
    const found = availableProducts.find((p) => p.id === productId);
    if (!found) {
      return {
        linkedProductId: null,
        linkedProductSlug: null,
        linkedProductName: null,
        linkedProductImageUrl: null,
      };
    }
    return {
      linkedProductId: found.id,
      linkedProductSlug: found.slug,
      linkedProductName: found.name,
      linkedProductImageUrl: found.imageUrl ?? null,
    };
  };

  const handleAddSelfColor = () => {
    const name = selfName.trim();
    const hex = normalizeHex(selfHex);
    if (!name) {
      setError("Enter a color name for this product (e.g., Oxblood Crimson).");
      return;
    }
    if (!HEX_RE.test(hex)) {
      setError('Enter a valid hex code (e.g., #7D1010).');
      return;
    }
    const selfEntry: ProductColorOptionDto = {
      name,
      hex,
      mode: 'link',
      linkedProductId: selfId,
      linkedProductSlug: selfSlug,
      linkedProductName: selfNameLabel,
      linkedProductImageUrl: selfImg,
    };
    onChange([selfEntry, ...colors]);
    setSessionPresets((prev) => [...prev, { name, hex }]);
    setSelfName('');
    setError(null);
  };

  const handleAdd = (nameOverride?: string, hexOverride?: string) => {
    const name = (nameOverride ?? draftName).trim();
    const hex = normalizeHex(hexOverride ?? draftHex);

    if (!name) {
      setError('Enter a color name (e.g., Oxblood Crimson).');
      return;
    }
    if (!HEX_RE.test(hex)) {
      setError('Enter a valid hex code (e.g., #7D1010).');
      return;
    }
    if (
      colors.some(
        (c) =>
          c.name.toLowerCase() === name.toLowerCase() &&
          c.hex.toUpperCase() === hex,
      )
    ) {
      setError('This color option is already added.');
      return;
    }

    const mode: ProductColorActionMode = nameOverride ? 'display' : draftMode;
    let nextItem: ProductColorOptionDto = { name, hex, mode };

    if (mode === 'link') {
      const link = resolveLinkFields(draftProductId);
      if (link.linkedProductSlug) {
        nextItem = { ...nextItem, ...link };
      } else {
        setError('Please select a product to link, or choose another mode.');
        return;
      }
    } else if (mode === 'photo') {
      const trimmedUrl = draftImageUrl.trim();
      if (!trimmedUrl) {
        setError('Pick a product photo or paste a photo URL, or choose another mode.');
        return;
      }
      nextItem = { ...nextItem, imageUrl: trimmedUrl };
    }

    onChange([...colors, nextItem]);
    setSessionPresets((prev) => [...prev, { name, hex }]);
    if (!nameOverride) {
      setDraftName('');
      setDraftProductId('');
      setDraftImageUrl('');
      setDraftMode('display');
    }
    setError(null);
  };

  const updateColor = (
    idx: number,
    patch: Partial<ProductColorOptionDto>,
  ) => {
    const next = [...colors];
    next[idx] = { ...next[idx], ...patch };
    onChange(next);
  };

  const setColorMode = (idx: number, mode: ProductColorActionMode) => {
    if (mode === 'display') {
      updateColor(idx, {
        mode: 'display',
        linkedProductId: null,
        linkedProductSlug: null,
        linkedProductName: null,
        linkedProductImageUrl: null,
        imageUrl: null,
      });
    } else if (mode === 'link') {
      updateColor(idx, { mode: 'link', imageUrl: null });
    } else {
      updateColor(idx, {
        mode: 'photo',
        linkedProductId: null,
        linkedProductSlug: null,
        linkedProductName: null,
        linkedProductImageUrl: null,
      });
    }
  };

  const removeColor = (idx: number) => {
    onChange(colors.filter((_, i) => i !== idx));
  };

  const otherProducts = availableProducts.filter(
    (p) => p.id !== currentProductId,
  );

  const renderProductSelectOptions = () => (
    <>
      <option value="">Select a product to link...</option>
      <option value={selfId}>
        ★ Current product ({selfNameLabel})
      </option>
      {otherProducts.map((p) => (
        <option key={p.id} value={p.id}>
          {p.sku ? `${p.name} (${p.sku})` : p.name}
        </option>
      ))}
    </>
  );

  const renderModeButtons = (
    activeMode: ProductColorActionMode,
    onSelect: (m: ProductColorActionMode) => void,
    compact = false,
  ) => {
    const items: Array<{
      id: ProductColorActionMode;
      label: string;
      icon: typeof Eye;
    }> = [
      { id: 'display', label: compact ? 'Display' : 'Display Only', icon: Eye },
      { id: 'link', label: 'Link Product', icon: Link2 },
      { id: 'photo', label: 'Switch Photo', icon: ImageIcon },
    ];
    return (
      <div className="inline-flex flex-wrap gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item.id)}
              className={`inline-flex items-center gap-1 border px-2 py-1 text-[10px] font-medium transition ${
                active
                  ? 'border-brand bg-brand text-ivory'
                  : 'border-stone-border bg-white text-stone-muted hover:border-brand hover:text-espresso'
              }`}
            >
              <Icon className="h-3 w-3" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    );
  };

  const renderProductPreview = (
    productId: string,
    fallbackImg?: string | null,
    isSelf = false,
  ) => {
    if (isSelf) {
      return (
        <div className="flex items-center gap-2.5 border border-brand/35 bg-brand-soft/25 p-2">
          {selfImg ? (
            <img
              src={toCloudinaryThumb(selfImg, 96, 96)}
              alt={selfNameLabel}
              loading="lazy"
              decoding="async"
              className="h-11 w-11 flex-shrink-0 border border-brand/30 object-cover bg-stone-linen"
            />
          ) : (
            <div className="h-11 w-11 flex-shrink-0 border border-brand/30 bg-stone-linen" />
          )}
          <div className="min-w-0 flex-1 text-[11px]">
            <p className="truncate font-medium text-brand">
              {selfNameLabel} (This Product)
            </p>
            <p className="truncate text-[10px] text-stone-muted">
              Shown as the active swatch here &amp; links back from B/C
            </p>
          </div>
        </div>
      );
    }

    const found = availableProducts.find((p) => p.id === productId);
    if (!found && !fallbackImg) return null;
    const img = found?.imageUrl || fallbackImg || null;
    return (
      <div className="flex items-center gap-2.5 border border-stone-border bg-white p-2">
        {img ? (
          <img
            src={toCloudinaryThumb(img, 96, 96)}
            alt={found?.name || 'Linked product preview'}
            loading="lazy"
            decoding="async"
            className="h-11 w-11 flex-shrink-0 border border-stone-border object-cover bg-stone-linen"
          />
        ) : (
          <div className="h-11 w-11 flex-shrink-0 border border-stone-border bg-stone-linen" />
        )}
        <div className="min-w-0 flex-1 text-[11px]">
          <p className="truncate font-medium text-espresso">
            {found?.name || 'Linked product'}
          </p>
          <p className="truncate text-[10px] text-stone-muted">
            {found?.sku ? `${found.sku} · ` : ''}Auto-synced bidirectionally on save
          </p>
        </div>
      </div>
    );
  };

  const renderPhotoPicker = (
    selectedUrl: string,
    onPick: (url: string) => void,
    inputPlaceholder = 'Or paste photo URL (https://...)',
  ) => (
    <div className="space-y-2 border border-stone-border bg-white p-2">
      {productImages.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {productImages.map((img, pi) => {
            const active = selectedUrl === img.url;
            return (
              <button
                key={`${img.url}-${pi}`}
                type="button"
                onClick={() => onPick(img.url)}
                title={img.altText || `Product photo ${pi + 1}`}
                className={`relative h-12 w-12 overflow-hidden border transition ${
                  active
                    ? 'border-brand ring-2 ring-brand ring-offset-1'
                    : 'border-stone-border opacity-75 hover:opacity-100'
                }`}
              >
                <img
                  src={toCloudinaryThumb(img.url, 96, 96)}
                  alt={img.altText || `Photo ${pi + 1}`}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      ) : (
        <p className="text-[10px] text-stone-muted">
          Upload product photos below to pick one visually, or paste a photo URL.
        </p>
      )}
      <div className="flex items-center gap-2">
        {selectedUrl ? (
          <img
            src={toCloudinaryThumb(selectedUrl, 96, 96)}
            alt="Selected color photo preview"
            loading="lazy"
            decoding="async"
            className="h-9 w-9 flex-shrink-0 border border-stone-border object-cover bg-stone-linen"
          />
        ) : null}
        <input
          type="url"
          value={selectedUrl}
          onChange={(e) => onPick(e.target.value)}
          placeholder={inputPlaceholder}
          className="h-8 min-w-0 flex-1 border border-stone-border bg-ivory/40 px-2.5 text-[11px] text-espresso focus:border-brand focus:outline-none"
        />
      </div>
    </div>
  );

  return (
    <section
      className={`space-y-3 border bg-white p-4 ${
        validationError ? 'border-red-500' : 'border-stone-border'
      }`}
    >
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand">
          Color Options (Display, Link Product, or Switch Photo)
        </p>
        <p className="mt-0.5 text-[11px] text-stone-muted">
          For each color, choose display-only, link to another listed product (auto-syncs both ways on save), or switch photo on this same product.
        </p>
      </div>

      {/* Required self-color callout when linking to other products */}
      {hasOtherLinkedProducts && !hasSelfLinkedColor ? (
        <div className="space-y-2.5 border border-amber-300 bg-amber-50 p-3">
          <div className="flex items-start gap-2 text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
            <div className="text-[11px]">
              <p className="font-semibold">
                Set This Product&apos;s Own Color (Required for Linked Products)
              </p>
              <p className="mt-0.5 text-amber-800">
                You linked other products here. Add this product&apos;s own color so all linked products automatically receive every swatch (including a link back to <strong>{selfNameLabel}</strong>).
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="color"
              value={HEX_RE.test(selfHex) ? selfHex : '#7D1010'}
              onChange={(e) => setSelfHex(e.target.value.toUpperCase())}
              aria-label="Pick this product's color"
              className="h-8 w-10 cursor-pointer border border-amber-300 bg-white p-0.5"
            />
            <input
              type="text"
              value={selfHex}
              onChange={(e) => setSelfHex(e.target.value.toUpperCase())}
              placeholder="#7D1010"
              aria-label="This product's hex code"
              className="h-8 w-24 border border-amber-300 bg-white px-2 font-mono text-xs text-espresso focus:border-brand focus:outline-none"
            />
            <input
              type="text"
              value={selfName}
              onChange={(e) => setSelfName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSelfColor();
                }
              }}
              placeholder="This product's color name..."
              aria-label="This product's color name"
              className="h-8 min-w-[160px] flex-1 border border-amber-300 bg-white px-2.5 text-xs text-espresso focus:border-brand focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddSelfColor}
              className="inline-flex h-8 items-center gap-1 bg-brand px-3 text-[11px] font-medium uppercase tracking-wider text-ivory hover:bg-brand-dark"
            >
              <Plus className="h-3.5 w-3.5" /> Add This Product&apos;s Color
            </button>
          </div>
        </div>
      ) : null}

      {/* Confirmation badge when bidirectional auto-sync is ready */}
      {hasOtherLinkedProducts && hasSelfLinkedColor ? (
        <div className="flex items-center gap-2 border border-emerald-200 bg-emerald-50 px-3 py-2 text-[11px] text-emerald-800">
          <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
          <span>
            <strong>Auto-sync enabled:</strong> Saving will automatically assign all linked color swatches to the linked products too.
          </span>
        </div>
      ) : null}

      {/* Auto-growing color presets (Top 10 most used + More) */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[10px] uppercase tracking-wider text-stone-muted">
          Presets{mergedPresets.length > 10 && !showAllPresets ? ' (Top 10)' : ''}:
        </span>
        {visiblePresets.map((sw) => (
          <button
            key={`${sw.name}-${sw.hex}`}
            type="button"
            onClick={() => handleAdd(sw.name, sw.hex)}
            title={`Add ${sw.name} (${sw.hex})${sw.count > 0 ? ` — used ${sw.count}×` : ''}`}
            className="inline-flex items-center gap-1.5 border border-stone-border bg-ivory/60 px-2 py-1 text-[10px] text-espresso transition hover:border-brand hover:bg-white"
          >
            <span
              className="h-3 w-3 flex-shrink-0 rounded-full border border-black/15"
              style={{ backgroundColor: sw.hex }}
            />
            <span>{sw.name}</span>
          </button>
        ))}
        {hiddenPresetCount > 0 ? (
          <button
            type="button"
            onClick={() => setShowAllPresets((v) => !v)}
            className="border border-brand/40 bg-brand-soft/30 px-2 py-1 text-[10px] font-medium text-brand transition hover:bg-brand hover:text-ivory"
          >
            {showAllPresets ? 'Show Less' : `+${hiddenPresetCount} More`}
          </button>
        ) : null}
      </div>

      {/* Add new color form */}
      <div className="space-y-2.5 border border-stone-border/80 bg-ivory/40 p-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center">
          <div className="flex items-center gap-2 sm:col-span-4">
            <input
              type="color"
              value={HEX_RE.test(draftHex) ? draftHex : '#7D1010'}
              onChange={(e) => {
                setDraftHex(e.target.value.toUpperCase());
                if (error) setError(null);
              }}
              aria-label="Pick swatch color"
              className="h-9 w-11 flex-shrink-0 cursor-pointer border border-stone-border bg-white p-0.5"
            />
            <input
              type="text"
              value={draftHex}
              onChange={(e) => {
                setDraftHex(e.target.value.toUpperCase());
                if (error) setError(null);
              }}
              placeholder="#7D1010"
              aria-label="Color hex value"
              className="h-9 min-w-0 flex-1 border border-stone-border bg-white px-2.5 font-mono text-xs text-espresso focus:border-brand focus:outline-none"
            />
          </div>

          <input
            type="text"
            value={draftName}
            onChange={(e) => {
              setDraftName(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAdd();
              }
            }}
            placeholder="Color name (e.g., Oxblood Crimson)"
            aria-label="Color name"
            className="h-9 min-w-0 border border-stone-border bg-white px-3 text-xs text-espresso focus:border-brand focus:outline-none sm:col-span-6"
          />

          <button
            type="button"
            onClick={() => handleAdd()}
            className="inline-flex h-9 items-center justify-center gap-1.5 border border-brand bg-brand px-3 text-[11px] uppercase tracking-wider text-ivory transition hover:bg-brand-dark sm:col-span-2"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] uppercase tracking-wider text-stone-muted">
            Action on click:
          </span>
          {renderModeButtons(draftMode, (m) => {
            setDraftMode(m);
            if (error) setError(null);
          })}
        </div>

        {draftMode === 'link' ? (
          <div className="space-y-2">
            <select
              value={draftProductId}
              onChange={(e) => {
                setDraftProductId(e.target.value);
                if (error) setError(null);
              }}
              aria-label="Select product to link"
              className="h-9 w-full border border-stone-border bg-white px-2.5 text-xs text-espresso focus:border-brand focus:outline-none"
            >
              {renderProductSelectOptions()}
            </select>
            {draftProductId
              ? renderProductPreview(
                  draftProductId,
                  null,
                  draftProductId === selfId ||
                    draftProductId === SELF_PRODUCT_SENTINEL,
                )
              : null}
          </div>
        ) : null}

        {draftMode === 'photo'
          ? renderPhotoPicker(draftImageUrl, (url) => {
              setDraftImageUrl(url);
              if (error) setError(null);
            })
          : null}
      </div>

      {error ? <p className="text-[11px] text-red-600">{error}</p> : null}
      {validationError ? (
        <p className="text-[11px] font-medium text-red-600">{validationError}</p>
      ) : null}

      {/* Added colors list */}
      {colors.length === 0 ? (
        <p className="border border-dashed border-stone-border bg-ivory/40 py-4 text-center text-xs text-stone-muted">
          No color options added yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {colors.map((color, idx) => {
            const validHex = HEX_RE.test(color.hex) ? color.hex : '#CCCCCC';
            const mode = resolveColorMode(color);
            const isSelf = isSelfColorLink(
              color,
              currentProductId,
              currentProductSlug,
            );
            const selectedLinkId = isSelf
              ? selfId
              : color.linkedProductId ||
                (color.linkedProductSlug
                  ? availableProducts.find(
                      (p) => p.slug === color.linkedProductSlug,
                    )?.id || ''
                  : '');
            return (
              <div
                key={`${color.hex}-${idx}`}
                className={`space-y-2 border p-2.5 ${
                  isSelf
                    ? 'border-brand/50 bg-brand-soft/15'
                    : 'border-stone-border bg-ivory/40'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-6 w-6 flex-shrink-0 rounded-full border border-stone-border ring-1 ring-black/5"
                    style={{ backgroundColor: validHex }}
                    title={color.name}
                  />
                  <input
                    type="color"
                    value={validHex}
                    onChange={(e) =>
                      updateColor(idx, { hex: e.target.value.toUpperCase() })
                    }
                    aria-label={`Change color picker for ${color.name}`}
                    className="h-7 w-7 flex-shrink-0 cursor-pointer border border-stone-border bg-white p-0.5"
                  />
                  <input
                    type="text"
                    value={color.hex}
                    onChange={(e) =>
                      updateColor(idx, { hex: e.target.value.toUpperCase() })
                    }
                    aria-label={`Hex code for ${color.name}`}
                    className="h-7 w-[76px] flex-shrink-0 border border-stone-border bg-white px-1.5 font-mono text-[11px] text-espresso focus:border-brand focus:outline-none"
                  />
                  <input
                    type="text"
                    value={color.name}
                    onChange={(e) => updateColor(idx, { name: e.target.value })}
                    aria-label={`Color name ${idx + 1}`}
                    className="h-7 min-w-0 flex-1 border border-stone-border bg-white px-2 text-xs text-espresso focus:border-brand focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeColor(idx)}
                    aria-label={`Remove ${color.name}`}
                    className="flex h-7 w-7 flex-shrink-0 items-center justify-center text-stone-muted transition hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {renderModeButtons(mode, (m) => setColorMode(idx, m), true)}

                {mode === 'link' ? (
                  <div className="space-y-1.5">
                    <select
                      value={selectedLinkId}
                      onChange={(e) =>
                        updateColor(idx, {
                          mode: 'link',
                          ...resolveLinkFields(e.target.value),
                        })
                      }
                      aria-label={`Link ${color.name} to product`}
                      className="h-8 w-full border border-stone-border bg-white px-2 text-[11px] text-espresso focus:border-brand focus:outline-none"
                    >
                      {renderProductSelectOptions()}
                    </select>
                    {selectedLinkId || color.linkedProductImageUrl || isSelf
                      ? renderProductPreview(
                          selectedLinkId,
                          color.linkedProductImageUrl,
                          isSelf,
                        )
                      : null}
                  </div>
                ) : null}

                {mode === 'photo'
                  ? renderPhotoPicker(color.imageUrl || '', (url) =>
                      updateColor(idx, { mode: 'photo', imageUrl: url }),
                    )
                  : null}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
});
