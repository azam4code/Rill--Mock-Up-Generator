import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { BottleVariant } from '../data/bottles';
import {
  computePlacementMetrics,
  type BottleAdjustment,
  type BrandConfig,
} from '../utils/mockupGeometry';

interface PromptsAndSpecsProps {
  bottles: BottleVariant[];
  config: BrandConfig;
  adjustments: Record<string, BottleAdjustment>;
  onSelectForInspector: (bottleId: string) => void;
}

export const PromptsAndSpecs: React.FC<PromptsAndSpecsProps> = ({
  bottles,
  config,
  adjustments,
  onSelectForInspector,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, prompt: string) => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="space-y-14">
      {/* Brand Alignment Spec Sheet */}
      <section
        id="specs"
        aria-labelledby="specs-heading"
        className="scroll-mt-20 border-t border-[#E2DFD6] pt-12"
      >
        <div className="mb-6">
          <p className="text-xs font-medium tracking-wide text-[#5C5E58]">
            Cross-Variant Consistency
          </p>
          <h2 id="specs-heading" className="mt-1 text-2xl font-semibold tracking-tight text-[#171816]">
            Vessel & Placement Specifications
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-[#5C5E58]">
            All {bottles.length} vessels share uniform parametric dimensions (
            <span className="font-mono tabular-nums">
              {config.heightMm} × {config.widthMm} mm
            </span>
            ), matched closure materials, and bottom-center brand placement.
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E2DFD6] bg-white">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2DFD6] bg-[#F8F7F4] text-xs font-medium text-[#5C5E58]">
                <th className="px-4 py-3">Variant</th>
                <th className="px-4 py-3">Formula Copy</th>
                <th className="px-4 py-3">Vessel Tone</th>
                <th className="px-4 py-3 text-right">Height</th>
                <th className="px-4 py-3 text-right">Width</th>
                <th className="px-4 py-3 text-right">Lockup Base</th>
                <th className="px-4 py-3">Ink Style</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEAE3]">
              {bottles.map((bottle) => {
                const metrics = computePlacementMetrics(
                  bottle.bounds,
                  bottle.tone,
                  config,
                  adjustments[bottle.id]
                );
                return (
                  <tr key={bottle.id} className="transition-colors hover:bg-[#FAF9F6]">
                    <td className="px-4 py-3 font-medium text-[#171816]">
                      <button
                        type="button"
                        onClick={() => onSelectForInspector(bottle.id)}
                        className="text-left hover:text-[#1F3A28] hover:underline"
                      >
                        {bottle.code}. {bottle.name}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4A4C47]">
                      <span className="font-semibold text-[#171816]">{bottle.productTitle}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{bottle.productSubtitle}</span>
                    </td>
                    <td className="px-4 py-3 text-[#4A4C47]">
                      <span className="inline-flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="h-3 w-3 rounded-xs border border-black/15"
                          style={{ backgroundColor: bottle.bodyHex }}
                        />
                        <span>{bottle.bodyColorName}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#171816] tabular-nums">
                      {config.heightMm} mm
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#171816] tabular-nums">
                      {config.widthMm} mm
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#171816] tabular-nums">
                      {(metrics.lockupBottomY * 100).toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-[#4A4C47]">
                      <span className="inline-flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="h-3 w-3 rounded-xs border border-black/15"
                          style={{ backgroundColor: metrics.resolvedInkHex }}
                        />
                        <span>{metrics.resolvedInkName}</span>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Reference Prompts Grid */}
      <section
        id="prompts"
        aria-labelledby="prompts-heading"
        className="scroll-mt-20 border-t border-[#E2DFD6] pt-12"
      >
        <div className="mb-6">
          <p className="text-xs font-medium tracking-wide text-[#5C5E58]">Studio Photography Briefs</p>
          <h2 id="prompts-heading" className="mt-1 text-2xl font-semibold tracking-tight text-[#171816]">
            {bottles.length} Vessel Design Briefs
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-[#5C5E58]">
            Studio photography specifications for the {bottles.length} rill vessels.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {bottles.map((bottle) => {
            const isCopied = copiedId === bottle.id;
            return (
              <article
                key={bottle.id}
                className="flex flex-col justify-between rounded-xl border border-[#E2DFD6] bg-white p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-4 border-b border-[#ECEAE3] pb-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="h-3.5 w-3.5 rounded-sm border border-black/15"
                        style={{ backgroundColor: bottle.bodyHex }}
                      />
                      <h3 className="text-sm font-semibold text-[#171816]">
                        {bottle.code}. {bottle.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(bottle.id, bottle.prompt)}
                      aria-label={`Copy prompt for ${bottle.name}`}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#DFDCD3] px-2.5 py-1 text-xs font-medium text-[#171816] transition-colors hover:bg-[#F4F3EF] whitespace-nowrap shrink-0"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3 w-3 text-[#1F3A28]" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-[#4A4C47]">{bottle.prompt}</p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
