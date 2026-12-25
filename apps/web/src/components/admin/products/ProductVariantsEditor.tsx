'use client';

import { memo, useState } from 'react';
import type {
  ProductAttributeDto,
  ProductVariantOptionDto,
} from '@pachyauri/types';
import { Plus, Trash2, X } from 'lucide-react';

export const ProductVariantsEditor = memo(function ProductVariantsEditor({
  variants,
  onVariantsChange,
  attributes,
  onAttributesChange,
}: {
  variants: ProductVariantOptionDto[];
  onVariantsChange: (next: ProductVariantOptionDto[]) => void;
  attributes: ProductAttributeDto[];
  onAttributesChange: (next: ProductAttributeDto[]) => void;
}) {
  const [valueInputs, setValueInputs] = useState<Record<number, string>>({});

  const addVariantGroup = () => {
    onVariantsChange([...variants, { name: '', values: [] }]);
  };

  const updateVariantName = (idx: number, name: string) => {
    const next = [...variants];
    next[idx] = { ...next[idx], name };
    onVariantsChange(next);
  };

  const addVariantValue = (idx: number) => {
    const raw = (valueInputs[idx] || '').trim();
    if (!raw) return;
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const next = [...variants];
    const merged = Array.from(new Set([...next[idx].values, ...parts]));
    next[idx] = { ...next[idx], values: merged };
    onVariantsChange(next);
    setValueInputs((prev) => ({ ...prev, [idx]: '' }));
  };

  const removeVariantValue = (idx: number, val: string) => {
    const next = [...variants];
    next[idx] = {
      ...next[idx],
      values: next[idx].values.filter((v) => v !== val),
    };
    onVariantsChange(next);
  };

  const removeVariantGroup = (idx: number) => {
    onVariantsChange(variants.filter((_, i) => i !== idx));
  };

  const addAttribute = () => {
    onAttributesChange([...attributes, { key: '', value: '' }]);
  };

  const updateAttribute = (
    idx: number,
    field: 'key' | 'value',
    value: string,
  ) => {
    const next = [...attributes];
    next[idx] = { ...next[idx], [field]: value };
    onAttributesChange(next);
  };

  const removeAttribute = (idx: number) => {
    onAttributesChange(attributes.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-4">
      {/* Dynamic Variants / Options */}
      <div className="space-y-3 border border-stone-border bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-espresso">
              Dynamic Variants / Options
            </p>
            <p className="text-[11px] text-stone-muted">
              Add unlimited option groups (e.g., Size, Color, Weave, Fringe Style).
            </p>
          </div>
          <button
            type="button"
            onClick={addVariantGroup}
            className="inline-flex items-center gap-1 border border-brand px-2.5 py-1.5 text-[11px] text-brand hover:bg-brand hover:text-ivory"
          >
            <Plus className="h-3.5 w-3.5" /> Add Option Group
          </button>
        </div>

        {variants.length === 0 ? (
          <p className="text-xs text-stone-muted">
            No option groups added. Click “Add Option Group” to add sizes, colors, or custom choices.
          </p>
        ) : (
          <div className="space-y-3">
            {variants.map((variant, idx) => (
              <div
                key={idx}
                className="space-y-2 border border-stone-border/80 bg-ivory/40 p-3"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={variant.name}
                    onChange={(e) => updateVariantName(idx, e.target.value)}
                    placeholder="Option name (e.g., Size, Color)"
                    className="flex-1 border border-stone-border bg-white px-2.5 py-1.5 text-xs text-espresso focus:border-brand focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => removeVariantGroup(idx)}
                    aria-label="Remove option group"
                    className="p-1.5 text-stone-muted hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {variant.values.map((val) => (
                    <span
                      key={val}
                      className="inline-flex items-center gap-1 border border-stone-border bg-white px-2.5 py-0.5 text-[11px] text-espresso"
                    >
                      {val}
                      <button
                        type="button"
                        onClick={() => removeVariantValue(idx, val)}
                        aria-label={`Remove ${val}`}
                        className="text-stone-muted hover:text-red-700"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={valueInputs[idx] || ''}
                    onChange={(e) =>
                      setValueInputs((prev) => ({
                        ...prev,
                        [idx]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addVariantValue(idx);
                      }
                    }}
                    placeholder="Add values (comma-separated or press Enter)..."
                    className="flex-1 border border-stone-border bg-white px-2.5 py-1.5 text-[11px] text-espresso focus:border-brand focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => addVariantValue(idx)}
                    className="border border-espresso px-2.5 py-1.5 text-[10px] uppercase tracking-wider text-espresso hover:bg-espresso hover:text-ivory"
                  >
                    Add
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Dynamic Key-Value Specifications / Attributes */}
      <div className="space-y-3 border border-stone-border bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-espresso">
              Custom Attributes / Specifications
            </p>
            <p className="text-[11px] text-stone-muted">
              Add flexible key-value specs (e.g., GSM Weight → 180 GSM, Loom Type → Handloom).
            </p>
          </div>
          <button
            type="button"
            onClick={addAttribute}
            className="inline-flex items-center gap-1 border border-brand px-2.5 py-1.5 text-[11px] text-brand hover:bg-brand hover:text-ivory"
          >
            <Plus className="h-3.5 w-3.5" /> Add Attribute
          </button>
        </div>

        {attributes.length === 0 ? (
          <p className="text-xs text-stone-muted">No custom attributes added yet.</p>
        ) : (
          <div className="space-y-2">
            {attributes.map((attr, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  value={attr.key}
                  onChange={(e) => updateAttribute(idx, 'key', e.target.value)}
                  placeholder="Attribute name (e.g., GSM Weight)"
                  className="border border-stone-border bg-ivory/40 px-2.5 py-1.5 text-xs text-espresso focus:border-brand focus:outline-none sm:col-span-5"
                />
                <input
                  type="text"
                  value={attr.value}
                  onChange={(e) => updateAttribute(idx, 'value', e.target.value)}
                  placeholder="Value (e.g., 180 GSM)"
                  className="border border-stone-border bg-ivory/40 px-2.5 py-1.5 text-xs text-espresso focus:border-brand focus:outline-none sm:col-span-6"
                />
                <button
                  type="button"
                  onClick={() => removeAttribute(idx)}
                  aria-label="Remove attribute"
                  className="flex items-center justify-center border border-stone-border p-1.5 text-stone-muted hover:border-red-300 hover:text-red-700 sm:col-span-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});
