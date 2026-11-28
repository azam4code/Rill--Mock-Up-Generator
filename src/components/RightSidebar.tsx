import React from 'react';
import {
  CopyPlus,
  Download,
  Palette,
  RotateCcw,
  Trash2,
  Type,
} from 'lucide-react';
import type { BottleTone, BottleVariant, ClosureType } from '../data/bottles';
import {
  CLOSURE_OPTIONS,
  computePlacementMetrics,
  DEFAULT_ADJUSTMENT,
  DEFAULT_TRANSFORM,
  EXPORT_DIMENSIONS,
  GROUP_EXPORT_DIMENSIONS,
  inferBottleTone,
  normalizeHex,
  VESSEL_COLOR_SWATCHES,
  type BottleAdjustment,
  type BottleOverride,
  type BottlePatternMode,
  type BrandConfig,
  type GroupBottlePlacement,
} from '../utils/mockupGeometry';
import {
  getHeroExportDimensions,
  type HeroOverlayAlign,
  type HeroOverlayTheme,
  type HeroStageConfig,
} from '../utils/heroSocialMath';
import type { ExportRenderOptions } from '../utils/canvasExporter';
import type { GalleryLayout } from './Header';

interface RightSidebarProps {
  layout: GalleryLayout;
  bottles: BottleVariant[];
  bottle: BottleVariant;
  onSelectBottle: (id: string) => void;
  config: BrandConfig;
  onChangeConfig: (patch: Partial<BrandConfig>) => void;
  adjustment: BottleAdjustment;
  override?: BottleOverride;
  onChangeOverride: (bottleId: string, patch: Partial<BottleOverride>) => void;
  onResetOverride: (bottleId: string) => void;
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
  // Single download
  onDownloadSingle: (bottle: BottleVariant, options?: ExportRenderOptions) => Promise<void>;
  isDownloadingSingle: boolean;
  // Group scene props
  groupPlacements: GroupBottlePlacement[];
  onUpdatePlacement: (bottleId: string, patch: Partial<GroupBottlePlacement>) => void;
  onDownloadGroup: (transparentBg?: boolean) => Promise<void>;
  isExportingGroup: boolean;
  // Hero scene props
  heroConfig: HeroStageConfig;
  onPatchHeroConfig: (patch: Partial<HeroStageConfig>) => void;
  onExportHero: (transparentBottlesOnly?: boolean) => Promise<void>;
  isExportingHero: boolean;
}

export const RightSidebar: React.FC<RightSidebarProps> = ({
  layout,
  bottles,
  bottle,
  onSelectBottle,
  config,
  onChangeConfig,
  adjustment,
  override,
  onChangeOverride,
  onResetOverride,
  onChangeAdjustment,
  onResetAdjustment,
  onApplyToAll,
  onUpdateBottleProps,
  onApplyColorToAll,
  onDuplicateBottle,
  onRemoveBottle,
  onDownloadSingle,
  isDownloadingSingle,
  groupPlacements,
  onUpdatePlacement,
  onDownloadGroup,
  isExportingGroup,
  heroConfig,
  onPatchHeroConfig,
  onExportHero,
  isExportingHero,
}) => {
  const exportDims = EXPORT_DIMENSIONS[config.exportResolution];
  const groupDims = GROUP_EXPORT_DIMENSIONS[config.exportResolution];
  const heroDims = getHeroExportDimensions(heroConfig.aspectRatio, config.exportResolution);

  const effectiveYaw =
    override?.useCustomPose && override.transform
      ? override.transform.yawDeg
      : config.transform?.yawDeg ?? 0;
  const poseTransform = override?.transform ?? config.transform ?? DEFAULT_TRANSFORM;

  const metrics = computePlacementMetrics(
    bottle.bounds,
    bottle.tone,
    config,
    adjustment,
    exportDims.width / exportDims.height,
    effectiveYaw
  );

  const isModified =
    adjustment.offsetX !== DEFAULT_ADJUSTMENT.offsetX ||
    adjustment.offsetY !== DEFAULT_ADJUSTMENT.offsetY ||
    adjustment.scaleMultiplier !== DEFAULT_ADJUSTMENT.scaleMultiplier;

  const activeGroupPlacement =
    groupPlacements.find((p) => p.bottleId === bottle.id) ?? groupPlacements[0];

  return (
    <aside
      aria-label="Selected bottle, colors, view, and export sidebar"
      className="flex w-full shrink-0 flex-col border-t border-[#E2DFD6] bg-white lg:h-full lg:w-[330px] xl:w-[350px] lg:border-t-0 lg:border-l"
    >
      {/* Scrollable Inspector & Extra Controls */}
      <div className="flex-1 space-y-5 overflow-y-auto p-3.5">
        {/* Variant Picker + Duplicate / Remove */}
        <section className="space-y-2.5 border-b border-[#ECEAE3] pb-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-[#666862]">Active Vessel</p>
              <h2 className="text-sm font-semibold text-[#171816]">
                {bottle.code}. {bottle.productTitle} — {bottle.name}
              </h2>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onDuplicateBottle(bottle.id)}
                title="Duplicate vessel"
                aria-label={`Duplicate ${bottle.productTitle}`}
                className="inline-flex items-center gap-1 rounded-md border border-[#DFDCD3] bg-white px-2 py-1 text-[11px] font-medium text-[#171816] hover:bg-[#F5F4F0]"
              >
                <CopyPlus className="h-3 w-3" aria-hidden="true" />
                <span>Clone</span>
              </button>
              {bottles.length > 1 && (
                <button
                  type="button"
                  onClick={() => onRemoveBottle(bottle.id)}
                  title="Remove vessel"
                  aria-label={`Remove ${bottle.productTitle} bottle`}
                  className="inline-flex items-center rounded-md border border-[#E8D4D0] bg-white p-1 text-[#9B3B2B] hover:bg-[#FDF6F4]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Select bottle variant"
            className="flex flex-wrap gap-1 rounded-lg bg-[#F2F0EA] p-1"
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
                  className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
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
        </section>

        {/* Vessel Color & Closure (Always handy on Right Sidebar) */}
        <section className="space-y-3 border-b border-[#ECEAE3] pb-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#171816]">Vessel Color</h3>
            <button
              type="button"
              onClick={() =>
                onApplyColorToAll({
                  hex: bottle.bodyHex,
                  name: bottle.bodyColorName,
                  tone: bottle.tone,
                })
              }
              className="text-[11px] font-medium text-[#1F3A28] hover:underline"
            >
              Apply tone to all {bottles.length}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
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
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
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

          <div className="space-y-2 pt-1">
            <div>
              <label
                htmlFor="inspector-closure-select"
                className="block text-[11px] font-medium text-[#5C5E58]"
              >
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
                className="mt-1 w-full rounded-lg border border-[#DFDCD3] bg-white px-2.5 py-1.5 text-xs font-medium text-[#171816]"
              >
                {CLOSURE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label
                  htmlFor="inspector-product-title"
                  className="block text-[11px] font-medium text-[#5C5E58]"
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
                  className="mt-1 w-full rounded-md border border-[#DFDCD3] bg-white px-2 py-1 text-xs font-semibold text-[#171816]"
                />
              </div>
              <div>
                <label
                  htmlFor="inspector-product-subtitle"
                  className="block text-[11px] font-medium text-[#5C5E58]"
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
                  className="mt-1 w-full rounded-md border border-[#DFDCD3] bg-white px-2 py-1 text-xs text-[#171816]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* HERO & SOCIAL VIEW / LIGHTING / BANNER COPY EXTRAS */}
        {layout === 'hero' && (
          <>
            <section className="space-y-2.5 border-b border-[#ECEAE3] pb-4">
              <h3 className="text-xs font-semibold text-[#171816]">Bottle View & Placement</h3>
              <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="hero-anchor-x">Counter X</label>
                    <span className="font-mono tabular-nums">
                      {Math.round(heroConfig.anchorX * 100)}%
                    </span>
                  </div>
                  <input
                    id="hero-anchor-x"
                    type="range"
                    min={14}
                    max={86}
                    step={1}
                    value={Math.round(heroConfig.anchorX * 100)}
                    onChange={(e) => onPatchHeroConfig({ anchorX: Number(e.target.value) / 100 })}
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="hero-floor-y">Counter Y</label>
                    <span className="font-mono tabular-nums">
                      {Math.round(heroConfig.floorY * 100)}%
                    </span>
                  </div>
                  <input
                    id="hero-floor-y"
                    type="range"
                    min={54}
                    max={94}
                    step={1}
                    value={Math.round(heroConfig.floorY * 100)}
                    onChange={(e) => onPatchHeroConfig({ floorY: Number(e.target.value) / 100 })}
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="hero-bottle-scale">Bottle Scale</label>
                    <span className="font-mono tabular-nums">
                      {heroConfig.bottleScale.toFixed(2)}×
                    </span>
                  </div>
                  <input
                    id="hero-bottle-scale"
                    type="range"
                    min={45}
                    max={135}
                    step={2}
                    value={Math.round(heroConfig.bottleScale * 100)}
                    onChange={(e) =>
                      onPatchHeroConfig({ bottleScale: Number(e.target.value) / 100 })
                    }
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="hero-spacing">Group Spread</label>
                    <span className="font-mono tabular-nums">
                      {Math.round(heroConfig.spacing * 100)}
                    </span>
                  </div>
                  <input
                    id="hero-spacing"
                    type="range"
                    min={6}
                    max={22}
                    step={1}
                    value={Math.round(heroConfig.spacing * 100)}
                    onChange={(e) => onPatchHeroConfig({ spacing: Number(e.target.value) / 100 })}
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="hero-yaw">3D Turn</label>
                    <span className="font-mono tabular-nums">{heroConfig.yawDeg}°</span>
                  </div>
                  <input
                    id="hero-yaw"
                    type="range"
                    min={-40}
                    max={40}
                    step={2}
                    value={heroConfig.yawDeg}
                    onChange={(e) => onPatchHeroConfig({ yawDeg: Number(e.target.value) })}
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="hero-rotate">Tilt Rotate</label>
                    <span className="font-mono tabular-nums">{heroConfig.rotateDeg}°</span>
                  </div>
                  <input
                    id="hero-rotate"
                    type="range"
                    min={-25}
                    max={25}
                    step={1}
                    value={heroConfig.rotateDeg}
                    onChange={(e) => onPatchHeroConfig({ rotateDeg: Number(e.target.value) })}
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
              </div>
            </section>

            <section className="space-y-2.5 border-b border-[#ECEAE3] pb-4">
              <h3 className="text-xs font-semibold text-[#171816]">Room Camera & Light Match</h3>
              <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="hero-bg-zoom">Photo Zoom</label>
                    <span className="font-mono tabular-nums">{heroConfig.bgZoom.toFixed(2)}×</span>
                  </div>
                  <input
                    id="hero-bg-zoom"
                    type="range"
                    min={100}
                    max={180}
                    step={2}
                    value={Math.round(heroConfig.bgZoom * 100)}
                    onChange={(e) => onPatchHeroConfig({ bgZoom: Number(e.target.value) / 100 })}
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="hero-bg-blur">Depth Blur</label>
                    <span className="font-mono tabular-nums">{heroConfig.bgBlurPx}px</span>
                  </div>
                  <input
                    id="hero-bg-blur"
                    type="range"
                    min={0}
                    max={16}
                    step={1}
                    value={heroConfig.bgBlurPx}
                    onChange={(e) => onPatchHeroConfig({ bgBlurPx: Number(e.target.value) })}
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="hero-warmth">Warmth</label>
                    <span className="font-mono tabular-nums">{heroConfig.sceneWarmth}</span>
                  </div>
                  <input
                    id="hero-warmth"
                    type="range"
                    min={-30}
                    max={35}
                    step={2}
                    value={heroConfig.sceneWarmth}
                    onChange={(e) => onPatchHeroConfig({ sceneWarmth: Number(e.target.value) })}
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="hero-light-angle">Light Angle</label>
                    <span className="font-mono tabular-nums">{heroConfig.lightAngleDeg}°</span>
                  </div>
                  <input
                    id="hero-light-angle"
                    type="range"
                    min={-75}
                    max={75}
                    step={3}
                    value={heroConfig.lightAngleDeg}
                    onChange={(e) => onPatchHeroConfig({ lightAngleDeg: Number(e.target.value) })}
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="hero-shadow-depth">Shadow</label>
                    <span className="font-mono tabular-nums">
                      {Math.round(heroConfig.shadowIntensity * 100)}%
                    </span>
                  </div>
                  <input
                    id="hero-shadow-depth"
                    type="range"
                    min={0}
                    max={140}
                    step={5}
                    value={Math.round(heroConfig.shadowIntensity * 100)}
                    onChange={(e) =>
                      onPatchHeroConfig({ shadowIntensity: Number(e.target.value) / 100 })
                    }
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="hero-reflect">Counter Gloss</label>
                    <span className="font-mono tabular-nums">
                      {Math.round(heroConfig.floorReflectivity * 100)}%
                    </span>
                  </div>
                  <input
                    id="hero-reflect"
                    type="range"
                    min={0}
                    max={45}
                    step={2}
                    value={Math.round(heroConfig.floorReflectivity * 100)}
                    onChange={(e) =>
                      onPatchHeroConfig({ floorReflectivity: Number(e.target.value) / 100 })
                    }
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
              </div>
            </section>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#171816]">
                  <Type className="h-3.5 w-3.5 text-[#5C5E58]" aria-hidden="true" />
                  <span>Hero Banner Copy</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onPatchHeroConfig({ heroOverlayEnabled: !heroConfig.heroOverlayEnabled })
                  }
                  aria-pressed={heroConfig.heroOverlayEnabled}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                    heroConfig.heroOverlayEnabled
                      ? 'bg-[#1F3A28] text-white'
                      : 'border border-[#DFDCD3] bg-white text-[#5C5E58] hover:text-[#171816]'
                  }`}
                >
                  {heroConfig.heroOverlayEnabled ? 'Copy On' : 'Enable Copy'}
                </button>
              </div>

              {heroConfig.heroOverlayEnabled && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1">
                    {(['left', 'right', 'top'] as HeroOverlayAlign[]).map((align) => (
                      <button
                        key={align}
                        type="button"
                        onClick={() => onPatchHeroConfig({ heroOverlayAlign: align })}
                        aria-pressed={heroConfig.heroOverlayAlign === align}
                        className={`rounded px-2 py-0.5 text-[11px] font-medium capitalize ${
                          heroConfig.heroOverlayAlign === align
                            ? 'bg-[#ECEAE3] text-[#171816]'
                            : 'text-[#666862] hover:text-[#171816]'
                        }`}
                      >
                        {align}
                      </button>
                    ))}
                    <span className="mx-0.5 text-[#D0CDC4]">|</span>
                    {(['dark', 'light'] as HeroOverlayTheme[]).map((theme) => (
                      <button
                        key={theme}
                        type="button"
                        onClick={() => onPatchHeroConfig({ heroOverlayTheme: theme })}
                        aria-pressed={heroConfig.heroOverlayTheme === theme}
                        className={`rounded px-2 py-0.5 text-[11px] font-medium capitalize ${
                          heroConfig.heroOverlayTheme === theme
                            ? 'bg-[#ECEAE3] text-[#171816]'
                            : 'text-[#666862] hover:text-[#171816]'
                        }`}
                      >
                        {theme}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    aria-label="Hero headline"
                    value={heroConfig.heroHeadline}
                    onChange={(e) => onPatchHeroConfig({ heroHeadline: e.target.value })}
                    placeholder="Hero headline"
                    className="w-full rounded-md border border-[#DFDCD3] bg-white px-2.5 py-1 text-xs font-medium text-[#171816]"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="text"
                      aria-label="Hero CTA text"
                      value={heroConfig.heroCtaText}
                      onChange={(e) => onPatchHeroConfig({ heroCtaText: e.target.value })}
                      placeholder="CTA label"
                      className="rounded-md border border-[#DFDCD3] bg-white px-2 py-1 text-xs text-[#171816]"
                    />
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#DFDCD3] bg-[#FAF9F6] px-2 py-1 text-[11px] text-[#5C5E58]">
                      <input
                        type="checkbox"
                        checked={heroConfig.bakeOverlayOnExport}
                        onChange={(e) =>
                          onPatchHeroConfig({ bakeOverlayOnExport: e.target.checked })
                        }
                        className="accent-[#1F3A28]"
                      />
                      <span>Bake PNG</span>
                    </label>
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {/* GROUP SCENE LAYER TRANSFORM CONTROLS */}
        {layout === 'group' && activeGroupPlacement && (
          <section className="space-y-3 border-b border-[#ECEAE3] pb-4">
            <h3 className="text-xs font-semibold text-[#171816]">
              Group Layer Transform ({bottle.productTitle})
            </h3>
            <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
              <div>
                <div className="flex justify-between text-[11px] text-[#5C5E58]">
                  <label htmlFor="group-x-slider">X Position</label>
                  <span className="font-mono tabular-nums">
                    {Math.round(activeGroupPlacement.x * 100)}%
                  </span>
                </div>
                <input
                  id="group-x-slider"
                  type="range"
                  min={10}
                  max={90}
                  step={1}
                  value={Math.round(activeGroupPlacement.x * 100)}
                  onChange={(e) =>
                    onUpdatePlacement(bottle.id, { x: Number(e.target.value) / 100 })
                  }
                  className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-[#5C5E58]">
                  <label htmlFor="group-y-slider">Y Lift</label>
                  <span className="font-mono tabular-nums">
                    {Math.round(activeGroupPlacement.y * 100)}
                  </span>
                </div>
                <input
                  id="group-y-slider"
                  type="range"
                  min={-24}
                  max={8}
                  step={1}
                  value={Math.round(activeGroupPlacement.y * 100)}
                  onChange={(e) =>
                    onUpdatePlacement(bottle.id, { y: Number(e.target.value) / 100 })
                  }
                  className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-[#5C5E58]">
                  <label htmlFor="group-z-slider">Z Depth</label>
                  <span className="font-mono tabular-nums">
                    {activeGroupPlacement.zScale.toFixed(2)}×
                  </span>
                </div>
                <input
                  id="group-z-slider"
                  type="range"
                  min={70}
                  max={116}
                  step={2}
                  value={Math.round(activeGroupPlacement.zScale * 100)}
                  onChange={(e) =>
                    onUpdatePlacement(bottle.id, { zScale: Number(e.target.value) / 100 })
                  }
                  className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-[#5C5E58]">
                  <label htmlFor="group-rot-slider">Rotate</label>
                  <span className="font-mono tabular-nums">
                    {activeGroupPlacement.rotateDeg}°
                  </span>
                </div>
                <input
                  id="group-rot-slider"
                  type="range"
                  min={-30}
                  max={30}
                  step={1}
                  value={activeGroupPlacement.rotateDeg}
                  onChange={(e) =>
                    onUpdatePlacement(bottle.id, { rotateDeg: Number(e.target.value) })
                  }
                  className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                />
              </div>

              <div className="col-span-2">
                <div className="flex justify-between text-[11px] text-[#5C5E58]">
                  <label htmlFor="group-yaw-slider">3D Turn</label>
                  <span className="font-mono tabular-nums">{activeGroupPlacement.yawDeg}°</span>
                </div>
                <input
                  id="group-yaw-slider"
                  type="range"
                  min={-40}
                  max={40}
                  step={2}
                  value={activeGroupPlacement.yawDeg}
                  onChange={(e) =>
                    onUpdatePlacement(bottle.id, { yawDeg: Number(e.target.value) })
                  }
                  className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                />
              </div>
            </div>
          </section>
        )}

        {/* SINGLE / GRID / LINEUP: FINE LABEL TRIM + PER-BOTTLE POSE & PATTERN OVERRIDE */}
        {layout !== 'hero' && (
          <>
            <section className="space-y-2.5 border-b border-[#ECEAE3] pb-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#171816]">Fine Variant Trim</h3>
                {isModified && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onApplyToAll(adjustment)}
                      className="text-[11px] font-medium text-[#1F3A28] hover:underline"
                    >
                      Apply to all {bottles.length}
                    </button>
                    <button
                      type="button"
                      onClick={() => onResetAdjustment(bottle.id)}
                      className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#666862] hover:text-[#171816]"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="trim-x">Shift X</label>
                    <span className="font-mono tabular-nums">
                      {(adjustment.offsetX * 100).toFixed(0)}%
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
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="trim-y">Shift Y</label>
                    <span className="font-mono tabular-nums">
                      {(adjustment.offsetY * 100).toFixed(0)}%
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
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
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
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-md bg-[#FAF9F6] px-2.5 py-2 text-[11px] font-mono tabular-nums">
                <div>
                  <span className="block text-[10px] text-[#666862] font-sans">Center X</span>
                  <span className="font-medium text-[#171816]">
                    {((metrics.logoRect.x + metrics.logoRect.width / 2) * 100).toFixed(1)}%
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-[#666862] font-sans">Mark Width</span>
                  <span className="font-medium text-[#171816]">
                    {Math.round(metrics.logoRect.width * exportDims.width)}px
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-[#666862] font-sans">Base Y</span>
                  <span className="font-medium text-[#171816]">
                    {(metrics.lockupBottomY * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            </section>

            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[#171816]">Per-Bottle Override</h3>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeOverride(bottle.id, {
                        useCustomPose: !override?.useCustomPose,
                        transform: override?.transform ?? {
                          ...(config.transform ?? DEFAULT_TRANSFORM),
                        },
                      })
                    }
                    aria-pressed={Boolean(override?.useCustomPose)}
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                      override?.useCustomPose
                        ? 'border-[#1F3A28] bg-[#1F3A28] text-white'
                        : 'border-[#DFDCD3] bg-white text-[#171816]'
                    }`}
                  >
                    {override?.useCustomPose ? 'Custom Pose' : 'Enable Pose'}
                  </button>
                  {(override?.useCustomPose || override?.patternMode) && (
                    <button
                      type="button"
                      onClick={() => onResetOverride(bottle.id)}
                      className="text-[11px] font-medium text-[#666862] hover:text-[#171816]"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="override-pattern-select"
                  className="block text-[11px] text-[#5C5E58]"
                >
                  Pattern Override
                </label>
                <select
                  id="override-pattern-select"
                  value={override?.patternMode ?? ''}
                  onChange={(e) => {
                    const val = e.target.value as BottlePatternMode | '';
                    onChangeOverride(bottle.id, {
                      patternMode: val === '' ? undefined : val,
                    });
                  }}
                  className="mt-1 w-full rounded-md border border-[#DFDCD3] bg-white px-2 py-1 text-[11px] font-medium text-[#171816]"
                >
                  <option value="">Follow Global ({config.patternMode})</option>
                  <option value="none">Off (Clean)</option>
                  <option value="fluted">Fluted Ribs</option>
                  <option value="linen">Fine Linen</option>
                  <option value="terrazzo">Mineral Fleck</option>
                  <option value="contours">Contours</option>
                  <option value="dew">Dew Drops</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="override-rotate">Tilt Rotate</label>
                    <span className="font-mono tabular-nums">{poseTransform.rotateDeg}°</span>
                  </div>
                  <input
                    id="override-rotate"
                    type="range"
                    min={-35}
                    max={35}
                    step={1}
                    value={poseTransform.rotateDeg}
                    onChange={(e) =>
                      onChangeOverride(bottle.id, {
                        useCustomPose: true,
                        transform: { ...poseTransform, rotateDeg: Number(e.target.value) },
                      })
                    }
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="override-yaw">3D Turn</label>
                    <span className="font-mono tabular-nums">{poseTransform.yawDeg}°</span>
                  </div>
                  <input
                    id="override-yaw"
                    type="range"
                    min={-40}
                    max={40}
                    step={2}
                    value={poseTransform.yawDeg}
                    onChange={(e) =>
                      onChangeOverride(bottle.id, {
                        useCustomPose: true,
                        transform: { ...poseTransform, yawDeg: Number(e.target.value) },
                      })
                    }
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
              </div>
            </section>
          </>
        )}
      </div>

      {/* Sticky Bottom Export & Download Deck */}
      <div className="shrink-0 space-y-2.5 border-t border-[#E2DFD6] bg-[#FAF9F6] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div
            role="group"
            aria-label="Export resolution"
            className="inline-flex items-center rounded-md bg-[#ECEAE3] p-0.5"
          >
            {(['8k', '6k', '4k', '2k'] as const).map((res) => (
              <button
                key={res}
                type="button"
                onClick={() => onChangeConfig({ exportResolution: res })}
                aria-pressed={config.exportResolution === res}
                className={`rounded px-2 py-0.5 text-[11px] font-semibold uppercase transition-colors ${
                  config.exportResolution === res
                    ? 'bg-white text-[#171816] shadow-xs'
                    : 'text-[#666862] hover:text-[#171816]'
                }`}
              >
                {res}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="PNG background mode"
            className="inline-flex items-center rounded-md bg-[#ECEAE3] p-0.5"
          >
            {(['studio', 'transparent'] as const).map((bg) => (
              <button
                key={bg}
                type="button"
                onClick={() => onChangeConfig({ exportBackground: bg })}
                aria-pressed={config.exportBackground === bg}
                className={`rounded px-2 py-0.5 text-[11px] font-medium capitalize transition-colors ${
                  config.exportBackground === bg
                    ? 'bg-white text-[#171816] shadow-xs'
                    : 'text-[#666862] hover:text-[#171816]'
                }`}
              >
                {bg}
              </button>
            ))}
          </div>
        </div>

        {layout === 'hero' ? (
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => onExportHero(false)}
              disabled={isExportingHero}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1F3A28] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#172C1E] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isExportingHero
                  ? 'Rendering Hero PNG...'
                  : `Export Hero ${config.exportResolution.toUpperCase()} (${heroDims.width}×${heroDims.height})`}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onExportHero(true)}
              disabled={isExportingHero}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#1F3A28] bg-white px-3 py-1.5 text-xs font-medium text-[#1F3A28] transition-colors hover:bg-[#F2F5F1] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Transparent Bottles PNG</span>
            </button>
          </div>
        ) : layout === 'group' ? (
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => onDownloadGroup(false)}
              disabled={isExportingGroup}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1F3A28] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#172C1E] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isExportingGroup
                  ? 'Rendering Group PNG...'
                  : `Export Group ${config.exportResolution.toUpperCase()} (${groupDims.width}×${groupDims.height})`}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onDownloadGroup(true)}
              disabled={isExportingGroup}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#1F3A28] bg-white px-3 py-1.5 text-xs font-medium text-[#1F3A28] transition-colors hover:bg-[#F2F5F1] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Transparent Group PNG</span>
            </button>
          </div>
        ) : (
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => onDownloadSingle(bottle)}
              disabled={isDownloadingSingle}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1F3A28] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#172C1E] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {isDownloadingSingle
                  ? `Rendering ${config.exportResolution.toUpperCase()} PNG...`
                  : `Download ${bottle.productTitle} ${config.exportResolution.toUpperCase()} PNG`}
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                onDownloadSingle(bottle, {
                  resolution: config.exportResolution,
                  background: 'transparent',
                })
              }
              disabled={isDownloadingSingle}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#1F3A28] bg-white px-3 py-1.5 text-xs font-medium text-[#1F3A28] transition-colors hover:bg-[#F2F5F1] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Transparent {config.exportResolution.toUpperCase()} PNG</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
