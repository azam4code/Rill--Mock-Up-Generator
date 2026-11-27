import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { ClosureType } from '../data/bottles';
import {
  CLOSURE_OPTIONS,
  inferBottleTone,
  normalizeHex,
  VESSEL_COLOR_SWATCHES,
  type CustomBottleInput,
} from '../utils/mockupGeometry';

interface AddBottleModalProps {
  open: boolean;
  nextCode: string;
  onClose: () => void;
  onAdd: (input: CustomBottleInput) => void;
}

export const AddBottleModal: React.FC<AddBottleModalProps> = ({
  open,
  nextCode,
  onClose,
  onAdd,
}) => {
  const [productTitle, setProductTitle] = useState('LAUNDRY');
  const [productSubtitle, setProductSubtitle] = useState('Botanical Linen & Fabric Wash');
  const [closureType, setClosureType] = useState<ClosureType>('pump');
  const [bodyHex, setBodyHex] = useState('#243829');
  const [bodyColorName, setBodyColorName] = useState('Deep Botanical Forest');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const normalizedHex = normalizeHex(bodyHex);
  const inferredTone = inferBottleTone(normalizedHex);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productTitle.trim()) {
      setErrorMsg('Please enter a category title for the bottle.');
      return;
    }
    setErrorMsg(null);
    onAdd({
      productTitle,
      productSubtitle,
      closureType,
      bodyHex: normalizedHex,
      bodyColorName,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-bottle-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E2DFD6] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#ECEAE3] px-5 py-4">
          <div>
            <p className="font-mono text-[11px] font-medium text-[#666862]">
              Variant {nextCode} · Custom Vessel
            </p>
            <h2 id="add-bottle-title" className="text-base font-semibold text-[#171816]">
              Add Customized Bottle
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add bottle dialog"
            className="rounded-lg p-1.5 text-[#666862] transition-colors hover:bg-[#F2F0EA] hover:text-[#171816]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label htmlFor="new-bottle-title" className="block text-xs font-medium text-[#4A4C47]">
              Category Title
            </label>
            <input
              id="new-bottle-title"
              type="text"
              value={productTitle}
              onChange={(e) => setProductTitle(e.target.value)}
              placeholder="e.g. LAUNDRY, COUNTER, MIST"
              className="mt-1 w-full rounded-lg border border-[#DFDCD3] bg-white px-3 py-2 text-sm font-semibold uppercase tracking-wide text-[#171816] focus-visible:outline-2 focus-visible:outline-[#1F3A28]"
            />
          </div>

          <div>
            <label htmlFor="new-bottle-subtitle" className="block text-xs font-medium text-[#4A4C47]">
              Formula Subtitle
            </label>
            <input
              id="new-bottle-subtitle"
              type="text"
              value={productSubtitle}
              onChange={(e) => setProductSubtitle(e.target.value)}
              placeholder="e.g. Concentrated Fabric Wash"
              className="mt-1 w-full rounded-lg border border-[#DFDCD3] bg-white px-3 py-2 text-sm text-[#171816] focus-visible:outline-2 focus-visible:outline-[#1F3A28]"
            />
          </div>

          <div>
            <label htmlFor="new-bottle-closure" className="block text-xs font-medium text-[#4A4C47]">
              Closure / Top Style
            </label>
            <select
              id="new-bottle-closure"
              value={closureType}
              onChange={(e) => setClosureType(e.target.value as ClosureType)}
              className="mt-1 w-full rounded-lg border border-[#DFDCD3] bg-white px-3 py-2 text-sm font-medium text-[#171816] focus-visible:outline-2 focus-visible:outline-[#1F3A28]"
            >
              {CLOSURE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#4A4C47]">Vessel Color</span>
              <span className="text-[11px] text-[#666862]">
                Adaptive Ink: {inferredTone === 'forest' ? 'Warm Stone' : 'Deep Forest'}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              {VESSEL_COLOR_SWATCHES.map((sw) => {
                const active = normalizedHex.toLowerCase() === sw.hex.toLowerCase();
                return (
                  <button
                    key={sw.name}
                    type="button"
                    onClick={() => {
                      setBodyHex(sw.hex);
                      setBodyColorName(sw.name);
                    }}
                    title={sw.name}
                    aria-label={`Select ${sw.name}`}
                    aria-pressed={active}
                    className={`h-7 w-7 rounded-full border transition-transform ${
                      active
                        ? 'scale-110 border-[#1F3A28] ring-2 ring-[#1F3A28]/25'
                        : 'border-black/15 hover:scale-105'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                );
              })}

              <label
                htmlFor="new-bottle-color-picker"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#DFDCD3] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#171816] hover:border-[#BFC0B9]"
              >
                <input
                  id="new-bottle-color-picker"
                  type="color"
                  value={normalizedHex}
                  onChange={(e) => {
                    setBodyHex(e.target.value.toUpperCase());
                    setBodyColorName(`Custom (${e.target.value.toUpperCase()})`);
                  }}
                  className="h-4 w-4 cursor-pointer rounded-sm border-0 bg-transparent p-0"
                />
                <span className="font-mono">{normalizedHex}</span>
              </label>
            </div>
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs font-medium text-[#9B3B2B]">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-[#ECEAE3] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#DFDCD3] bg-white px-4 py-2 text-xs font-medium text-[#4A4C47] hover:bg-[#F5F4F0]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F3A28] px-4 py-2 text-xs font-medium text-white hover:bg-[#172C1E]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Bottle ({nextCode})</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
