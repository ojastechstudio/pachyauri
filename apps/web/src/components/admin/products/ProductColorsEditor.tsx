'use client';

import { memo, useState } from 'react';
import {
  BRAND_COLOR_SWATCHES,
  type ProductColorOptionDto,
} from '@pachyauri/types';
import { Plus, Trash2 } from 'lucide-react';

const HEX_RE = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/;

function normalizeHex(raw: string): string {
  const trimmed = raw.trim();
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  return withHash.toUpperCase();
}

export const ProductColorsEditor = memo(function ProductColorsEditor({
  colors,
  onChange,
}: {
  colors: ProductColorOptionDto[];
  onChange: (next: ProductColorOptionDto[]) => void;
}) {
  const [draftName, setDraftName] = useState('');
  const [draftHex, setDraftHex] = useState('#7D1010');
  const [error, setError] = useState<string | null>(null);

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

    onChange([...colors, { name, hex }]);
    if (!nameOverride) setDraftName('');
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

  const removeColor = (idx: number) => {
    onChange(colors.filter((_, i) => i !== idx));
  };

  return (
    <section className="space-y-3 border border-stone-border bg-white p-4">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand">
          Color Options (Display Only)
        </p>
        <p className="mt-0.5 text-[11px] text-stone-muted">
          Add available colors with a circular swatch hex and name. Shown for display on the product page without switching product photos.
        </p>
      </div>

      {/* Quick brand palette presets */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[10px] uppercase tracking-wider text-stone-muted">
          Presets:
        </span>
        {BRAND_COLOR_SWATCHES.map((sw) => (
          <button
            key={sw.hex}
            type="button"
            onClick={() => handleAdd(sw.name, sw.hex)}
            title={`Add ${sw.name} (${sw.hex})`}
            className="inline-flex items-center gap-1.5 border border-stone-border bg-ivory/60 px-2 py-1 text-[10px] text-espresso transition hover:border-brand hover:bg-white"
          >
            <span
              className="h-3 w-3 flex-shrink-0 rounded-full border border-black/15"
              style={{ backgroundColor: sw.hex }}
            />
            <span>{sw.name}</span>
          </button>
        ))}
      </div>

      {/* Add new color form row */}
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
            className="h-9 min-w-0 flex-1 border border-stone-border bg-ivory/40 px-2.5 font-mono text-xs text-espresso focus:border-brand focus:outline-none"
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
          className="h-9 min-w-0 border border-stone-border bg-ivory/40 px-3 text-xs text-espresso focus:border-brand focus:outline-none sm:col-span-6"
        />

        <button
          type="button"
          onClick={() => handleAdd()}
          className="inline-flex h-9 items-center justify-center gap-1.5 border border-brand bg-brand px-3 text-[11px] uppercase tracking-wider text-ivory transition hover:bg-brand-dark sm:col-span-2"
        >
          <Plus className="h-3.5 w-3.5" /> Add
        </button>
      </div>

      {error ? <p className="text-[11px] text-red-600">{error}</p> : null}

      {/* Added colors list */}
      {colors.length === 0 ? (
        <p className="border border-dashed border-stone-border bg-ivory/40 py-4 text-center text-xs text-stone-muted">
          No color options added yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {colors.map((color, idx) => {
            const validHex = HEX_RE.test(color.hex) ? color.hex : '#CCCCCC';
            return (
              <div
                key={`${color.hex}-${idx}`}
                className="flex min-w-0 items-center gap-2 border border-stone-border bg-ivory/40 p-2"
              >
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
            );
          })}
        </div>
      )}
    </section>
  );
});
