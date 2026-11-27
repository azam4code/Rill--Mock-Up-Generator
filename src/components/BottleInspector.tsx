import React, { useState } from 'react';
import {
  Check,
  Copy,
  CopyPlus,
  Download,
  Palette,
  RotateCcw,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { BottleTone, BottleVariant, ClosureType } from '../data/bottles';
import {
  CLOSURE_OPTIONS,
  computePlacementMetrics,
  DEFAULT_ADJUSTMENT,
  EXPORT_DIMENSIONS,
  inferBottleTone,
  normalizeHex,
  VESSEL_COLOR_SWATCHES,
  type BottleAdjustment,
  type BrandConfig,
} from '../utils/mockupGeometry';
import type { ExportRenderOptions } from '../utils/canvasExporter';
import { BottleStage } from './BottleStage';

interface BottleInspectorProps {
  bottles: BottleVariant[];
  bottle: BottleVariant;
  onSelectBottle: (id: string) => void;
  logoSrc: string;
  patternSrc?: string | null;
  studioBgSrc?: string | null;
  config: BrandConfig;
  onChangeConfig: (patch: Partial<BrandConfig>) => void;
  adjustment: BottleAdjustment;
  onChangeAdjustment: (bottleId: string, patch: Partial<BottleAdjustment>) => void;
  onResetAdjustment: (bottleId: string) => void;
  onApplyToAll: (adjustment: BottleAdjustment) => void;
  onUpdateBottleProps: (
    bottleId: string,
    patch: {
      productTitle?: string;
      productSubtitle?: string;
      bodyHex?: string;
      bodyColorName?: string;
      tone?: BottleTone;
      closureType?: ClosureType;
      closureName?: string;
      closureHex?: string;
    }
  ) => void;
  onApplyColorToAll: (swatch: { hex: string; name: string; tone: BottleTone }) => void;
  onDuplicateBottle: (bottleId: string) => void;
  onRemoveBottle: (bottleId: string) => void;
  showGuides: boolean;
  onDownloadSingle: (bottle: BottleVariant, options?: ExportRenderOptions) => Promise<void>;
  isDownloading: boolean;
}

export const BottleInspector: React.FC<BottleInspectorProps> = ({
  bottles,
  bottle,
  onSelectBottle,
  logoSrc,
  patternSrc = null,
  studioBgSrc = null,
  config,
  onChangeConfig,
  adjustment,
  onChangeAdjustment,
  onResetAdjustment,
  onApplyToAll,
  onUpdateBottleProps,
  onApplyColorToAll,
  onDuplicateBottle,
  onRemoveBottle,
  showGuides,
  onDownloadSingle,
  isDownloading,
}) => {
  const [zoomed, setZoomed] = useState(false);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const exportDims = EXPORT_DIMENSIONS[config.exportResolution];
  const metrics = computePlacementMetrics(
    bottle.bounds,
    bottle.tone,
    config,
    adjustment,
    exportDims.width / exportDims.height,
    config.transform?.yawDeg ?? 0
  );

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(bottle.prompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      setCopiedPrompt(false);
    }
  };

  const isModified =
    adjustment.offsetX !== DEFAULT_ADJUSTMENT.offsetX ||
    adjustment.offsetY !== DEFAULT_ADJUSTMENT.offsetY ||
    adjustment.scaleMultiplier !== DEFAULT_ADJUSTMENT.scaleMultiplier;

  return (
    <section
      id="inspector"
      aria-labelledby="inspector-heading"
      className="scroll-mt-20 border-t border-[#E2DFD6] pt-10"
    >
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#5C5E58]">
            Single-Variant Calibration
          </p>
          <h2 id="inspector-heading" className="mt-1 text-2xl font-semibold tracking-tight text-[#171816]">
            Bottle Inspector
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Select bottle variant to inspect"
          className="flex flex-wrap items-center gap-1.5 rounded-lg bg-[#ECEAE3] p-1"
        >
          {bottles.map((item) => {
            const active = item.id === bottle.id;
            return (
              <button
                key={item.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onSelectBottle(item.id)}
                className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  active
                    ? 'bg-white text-[#171816] shadow-xs'
                    : 'text-[#5C5E58] hover:text-[#171816]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full border border-black/15"
                  style={{ backgroundColor: item.bodyHex }}
                />
                <span>
                  {item.code}. {item.productTitle}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
        {/* Left: High-res Studio Preview */}
        <div className="lg:col-span-6">
          <div className="relative overflow-hidden rounded-xl border border-[#E2DFD6] bg-[#F5F4F0]">
            <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                aria-pressed={zoomed}
                aria-label={zoomed ? 'Zoom out bottle preview' : 'Zoom in on label area'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DFD6] bg-white/95 px-3 py-1.5 text-xs font-medium text-[#171816] backdrop-blur-xs transition-colors hover:bg-white"
              >
                {zoomed ? (
                  <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{zoomed ? 'Fit View' : 'Inspect Label'}</span>
              </button>
            </div>

            <div
              className="transition-transform duration-200 ease-out"
              style={{
                transform: zoomed ? 'scale(1.45)' : 'scale(1)',
                transformOrigin: '50% 66%',
              }}
            >
              <BottleStage
                bottle={bottle}
                logoSrc={logoSrc}
                patternSrc={patternSrc}
                studioBgSrc={studioBgSrc}
                config={config}
                adjustment={adjustment}
                showGuides={showGuides}
                renderResolution={1200}
              />
            </div>
          </div>
        </div>

        {/* Right: Variant Details, Color Swatch + Custom Picker, Closure, Label Copy & Export */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E2DFD6] bg-white p-6 sm:p-8 lg:col-span-6">
          <div className="space-y-5">
            <div className="border-b border-[#ECEAE3] pb-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-[#666862] tabular-nums">
                  <span className="font-mono">Variant {bottle.code}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">
                    {config.heightMm} × {config.widthMm} mm
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">
                    {exportDims.width} × {exportDims.height} px ({config.exportResolution.toUpperCase()})
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onDuplicateBottle(bottle.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#DFDCD3] bg-white px-2 py-1 text-[11px] font-medium text-[#171816] hover:bg-[#F5F4F0]"
                  >
                    <CopyPlus className="h-3 w-3" aria-hidden="true" />
                    <span>Duplicate</span>
                  </button>
                  {bottles.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onRemoveBottle(bottle.id)}
                      aria-label={`Remove ${bottle.productTitle} bottle`}
                      className="inline-flex items-center gap-1 rounded-md border border-[#E8D4D0] bg-white px-2 py-1 text-[11px] font-medium text-[#9B3B2B] hover:bg-[#FDF6F4]"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>

              <h3 className="mt-2 text-xl font-semibold text-[#171816]">
                {bottle.productTitle} — {bottle.name}
              </h3>

              <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-[#666862]">Vessel Finish</p>
                  <div className="mt-1 flex items-center gap-2 font-medium text-[#171816]">
                    <span
                      aria-hidden="true"
                      className="h-3.5 w-3.5 rounded-sm border border-black/15"
                      style={{ backgroundColor: bottle.bodyHex }}
                    />
                    <span className="truncate">{bottle.bodyColorName}</span>
                  </div>
                </div>
                <div>
                  <label htmlFor="inspector-closure-select" className="block text-xs text-[#666862]">
                    Dispensing Closure
                  </label>
                  <select
                    id="inspector-closure-select"
                    value={bottle.closureType}
                    onChange={(e) => {
                      const nextType = e.target.value as ClosureType;
                      const meta = CLOSURE_OPTIONS.find((c) => c.id === nextType);
                      onUpdateBottleProps(bottle.id, {
                        closureType: nextType,
                        closureName: meta?.label ?? bottle.closureName,
                      });
                    }}
                    className="mt-1 w-full rounded-lg border border-[#DFDCD3] bg-white px-2.5 py-1 text-xs font-medium text-[#171816] focus-visible:outline-2 focus-visible:outline-[#1F3A28]"
                  >
                    {CLOSURE_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Vessel Tone Swatches + Custom Color Picker */}
              <div className="mt-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#5C5E58]">Vessel Tone</span>
                  <button
                    type="button"
                    onClick={() =>
                      onApplyColorToAll({
                        hex: bottle.bodyHex,
                        name: bottle.bodyColorName,
                        tone: bottle.tone,
                      })
                    }
                    className="text-xs font-medium text-[#1F3A28] hover:underline"
                  >
                    Apply tone to all {bottles.length}
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {VESSEL_COLOR_SWATCHES.map((sw) => {
                    const active = bottle.bodyHex.toLowerCase() === sw.hex.toLowerCase();
                    return (
                      <button
                        key={sw.name}
                        type="button"
                        onClick={() =>
                          onUpdateBottleProps(bottle.id, {
                            bodyHex: sw.hex,
                            bodyColorName: sw.name,
                            tone: sw.tone,
                            closureHex: sw.hex,
                          })
                        }
                        aria-label={`Set vessel tone to ${sw.name}`}
                        aria-pressed={active}
                        title={sw.name}
                        className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                          active
                            ? 'border-[#1F3A28] bg-[#1F3A28]/8 text-[#171816]'
                            : 'border-[#DFDCD3] bg-white text-[#5C5E58] hover:border-[#BFC0B9]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="h-3 w-3 rounded-xs border border-black/15"
                          style={{ backgroundColor: sw.hex }}
                        />
                        <span>{sw.name.split(' ').slice(-1)[0]}</span>
                      </button>
                    );
                  })}

                  <label
                    htmlFor="inspector-custom-color"
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#DFDCD3] bg-[#FAF9F6] px-2 py-1 text-[11px] font-medium text-[#171816] hover:border-[#BFC0B9]"
                  >
                    <Palette className="h-3 w-3 text-[#5C5E58]" aria-hidden="true" />
                    <input
                      id="inspector-custom-color"
                      type="color"
                      aria-label="Custom vessel color"
                      value={normalizeHex(bottle.bodyHex)}
                      onChange={(e) => {
                        const hex = e.target.value.toUpperCase();
                        onUpdateBottleProps(bottle.id, {
                          bodyHex: hex,
                          bodyColorName: `Custom (${hex})`,
                          tone: inferBottleTone(hex),
                          closureHex: hex,
                        });
                      }}
                      className="h-3.5 w-4 cursor-pointer rounded-xs border-0 bg-transparent p-0"
                    />
                    <span className="font-mono">{normalizeHex(bottle.bodyHex)}</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Label Copy Fields */}
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-[#171816]">Variant Label Copy</h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="inspector-product-title"
                    className="block text-xs font-medium text-[#5C5E58]"
                  >
                    Category Title
                  </label>
                  <input
                    id="inspector-product-title"
                    type="text"
                    value={bottle.productTitle}
                    onChange={(e) =>
                      onUpdateBottleProps(bottle.id, { productTitle: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-[#DFDCD3] bg-white px-3 py-1.5 text-xs font-semibold tracking-wide text-[#171816] focus-visible:outline-2 focus-visible:outline-[#1F3A28]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inspector-product-subtitle"
                    className="block text-xs font-medium text-[#5C5E58]"
                  >
                    Formula Subtitle
                  </label>
                  <input
                    id="inspector-product-subtitle"
                    type="text"
                    value={bottle.productSubtitle}
                    onChange={(e) =>
                      onUpdateBottleProps(bottle.id, { productSubtitle: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-[#DFDCD3] bg-white px-3 py-1.5 text-xs text-[#171816] focus-visible:outline-2 focus-visible:outline-[#1F3A28]"
                  />
                </div>
              </div>
            </div>

            {/* Placement Readout */}
            <div>
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-[#171816]">
                  Bottom-Center Lockup Coordinates
                </h4>
                <span className="text-xs text-[#5C5E58]">{metrics.resolvedInkName}</span>
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-3 border-y border-[#ECEAE3] py-3">
                <div>
                  <p className="text-xs text-[#666862]">Center X</p>
                  <p className="mt-0.5 font-mono text-sm font-medium text-[#171816] tabular-nums">
                    {((metrics.logoRect.x + metrics.logoRect.width / 2) * 100).toFixed(1)}%
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#666862]">Mark Width</p>
                  <p className="mt-0.5 font-mono text-sm font-medium text-[#171816] tabular-nums">
                    {Math.round(metrics.logoRect.width * exportDims.width)} px
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#666862]">Lockup Base</p>
                  <p className="mt-0.5 font-mono text-sm font-medium text-[#171816] tabular-nums">
                    {(metrics.lockupBottomY * 100).toFixed(1)}%
                  </p>
                </div>
              </div>
            </div>

            {/* Per-Variant Fine Adjustment */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-[#171816]">Fine Variant Trim</h4>
                <div className="flex items-center gap-2">
                  {isModified && (
                    <>
                      <button
                        type="button"
                        onClick={() => onApplyToAll(adjustment)}
                        className="text-xs font-medium text-[#1F3A28] underline-offset-2 hover:underline"
                      >
                        Apply to all {bottles.length}
                      </button>
                      <span aria-hidden="true" className="text-xs text-[#C7C4BA]">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={() => onResetAdjustment(bottle.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#666862] hover:text-[#171816]"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        <span>Reset</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <div className="flex justify-between text-xs text-[#5C5E58]">
                    <label htmlFor="trim-x">Shift X</label>
                    <span className="font-mono tabular-nums">
                      {(adjustment.offsetX * 100).toFixed(1)}%
                    </span>
                  </div>
                  <input
                    id="trim-x"
                    type="range"
                    min={-10}
                    max={10}
                    step={0.5}
                    value={adjustment.offsetX * 100}
                    onChange={(e) =>
                      onChangeAdjustment(bottle.id, { offsetX: Number(e.target.value) / 100 })
                    }
                    className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-[#5C5E58]">
                    <label htmlFor="trim-y">Shift Y</label>
                    <span className="font-mono tabular-nums">
                      {(adjustment.offsetY * 100).toFixed(1)}%
                    </span>
                  </div>
                  <input
                    id="trim-y"
                    type="range"
                    min={-12}
                    max={12}
                    step={0.5}
                    value={adjustment.offsetY * 100}
                    onChange={(e) =>
                      onChangeAdjustment(bottle.id, { offsetY: Number(e.target.value) / 100 })
                    }
                    className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-[#5C5E58]">
                    <label htmlFor="trim-scale">Scale</label>
                    <span className="font-mono tabular-nums">
                      {adjustment.scaleMultiplier.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    id="trim-scale"
                    type="range"
                    min={0.75}
                    max={1.3}
                    step={0.02}
                    value={adjustment.scaleMultiplier}
                    onChange={(e) =>
                      onChangeAdjustment(bottle.id, { scaleMultiplier: Number(e.target.value) })
                    }
                    className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
              </div>
            </div>

            {/* Prompt Reference Snippet */}
            <div className="rounded-lg border border-[#ECEAE3] bg-[#F8F7F4] p-3.5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#5C5E58]">Reference Brief</span>
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1F3A28] hover:underline"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Copy Brief</span>
                    </>
                  )}
                </button>
              </div>
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#4A4C47]">
                {bottle.prompt}
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-3 border-t border-[#ECEAE3] pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[#5C5E58]">Resolution</span>
                <div
                  role="group"
                  aria-label="Inspector export resolution"
                  className="inline-flex items-center rounded-lg bg-[#F2F0EA] p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ exportResolution: '4k' })}
                    aria-pressed={config.exportResolution === '4k'}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      config.exportResolution === '4k'
                        ? 'bg-white text-[#171816] shadow-xs'
                        : 'text-[#666862] hover:text-[#171816]'
                    }`}
                  >
                    4K (2868×3840)
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ exportResolution: '2k' })}
                    aria-pressed={config.exportResolution === '2k'}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      config.exportResolution === '2k'
                        ? 'bg-white text-[#171816] shadow-xs'
                        : 'text-[#666862] hover:text-[#171816]'
                    }`}
                  >
                    2K (1792×2400)
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[#5C5E58]">Background</span>
                <div
                  role="group"
                  aria-label="Inspector PNG background"
                  className="inline-flex items-center rounded-lg bg-[#F2F0EA] p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ exportBackground: 'studio' })}
                    aria-pressed={config.exportBackground === 'studio'}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      config.exportBackground === 'studio'
                        ? 'bg-white text-[#171816] shadow-xs'
                        : 'text-[#666862] hover:text-[#171816]'
                    }`}
                  >
                    Studio
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ exportBackground: 'transparent' })}
                    aria-pressed={config.exportBackground === 'transparent'}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      config.exportBackground === 'transparent'
                        ? 'bg-white text-[#171816] shadow-xs'
                        : 'text-[#666862] hover:text-[#171816]'
                    }`}
                  >
                    Transparent PNG
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => onDownloadSingle(bottle)}
                disabled={isDownloading}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#1F3A28] px-4 py-3 text-sm font-medium text-[#F7F6F2] transition-colors duration-150 hover:bg-[#172C1E] disabled:opacity-60 whitespace-nowrap"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {isDownloading
                    ? `Rendering ${config.exportResolution.toUpperCase()} PNG...`
                    : `Download ${bottle.productTitle} ${config.exportResolution.toUpperCase()} PNG`}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onDownloadSingle(bottle, {
                    resolution: '4k',
                    background: 'transparent',
                  })
                }
                disabled={isDownloading}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#1F3A28] bg-white px-4 py-3 text-sm font-medium text-[#1F3A28] transition-colors duration-150 hover:bg-[#F2F5F1] disabled:opacity-60 whitespace-nowrap"
              >
                <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Transparent 4K PNG</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
