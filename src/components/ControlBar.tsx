import React, { useRef, useState } from 'react';
import {
  Box,
  Columns3,
  Eye,
  EyeOff,
  Grid2x2,
  ImagePlus,
  Layers,
  Palette,
  Plus,
  RotateCcw,
  Ruler,
  Sparkles,
  Sun,
  Type,
  Upload,
} from 'lucide-react';
import type { BottleTone } from '../data/bottles';
import {
  DEFAULT_TRANSFORM,
  inferBottleTone,
  normalizeHex,
  VESSEL_COLOR_SWATCHES,
  type BottlePatternMode,
  type BottleShadowStyle,
  type BottleTransform,
  type BrandConfig,
  type ClosureMaterialMode,
  type ExportBackground,
  type ExportResolution,
  type InkMode,
  type ReusableFinish,
  type ShoulderStyle,
  type StudioBackdropPreset,
  type StudioEffectPreset,
  type SurfaceMode,
  type VesselMaterial,
} from '../utils/mockupGeometry';

export type GalleryLayout = 'grid' | 'lineup';
type ControlTab = 'vessel' | 'studio' | 'branding';

interface ControlBarProps {
  bottleCount: number;
  config: BrandConfig;
  onChangeConfig: (patch: Partial<BrandConfig>) => void;
  layout: GalleryLayout;
  onChangeLayout: (layout: GalleryLayout) => void;
  showGuides: boolean;
  onToggleGuides: () => void;
  isCustomLogo: boolean;
  onUploadLogo: (file: File) => void;
  hasCustomPattern: boolean;
  onUploadPattern: (file: File) => void;
  hasCustomStudioBg: boolean;
  onUploadStudioBg: (file: File) => void;
  activeGlobalHex: string | null;
  onApplyColorToAll: (swatch: { hex: string; name: string; tone: BottleTone }) => void;
  onResetVesselColors: () => void;
  onOpenAddBottle: () => void;
  onResetAll: () => void;
}

export const ControlBar: React.FC<ControlBarProps> = ({
  bottleCount,
  config,
  onChangeConfig,
  layout,
  onChangeLayout,
  showGuides,
  onToggleGuides,
  isCustomLogo,
  onUploadLogo,
  hasCustomPattern,
  onUploadPattern,
  hasCustomStudioBg,
  onUploadStudioBg,
  activeGlobalHex,
  onApplyColorToAll,
  onResetVesselColors,
  onOpenAddBottle,
  onResetAll,
}) => {
  const [activeTab, setActiveTab] = useState<ControlTab>('vessel');
  const logoInputRef = useRef<HTMLInputElement>(null);
  const patternInputRef = useRef<HTMLInputElement>(null);
  const studioBgInputRef = useRef<HTMLInputElement>(null);

  const transform = config.transform ?? DEFAULT_TRANSFORM;
  const updateTransform = (patch: Partial<BottleTransform>) => {
    onChangeConfig({ transform: { ...transform, ...patch } });
  };

  const materialOptions: { id: VesselMaterial; label: string }[] = [
    { id: 'matte-fiber', label: 'Matte Fiber' },
    { id: 'brushed-aluminum', label: 'Brushed Aluminum' },
    { id: 'architectural-glass', label: 'Glass' },
    { id: 'satin-ceramic', label: 'Satin Ceramic' },
  ];

  const closureOptions: { id: ClosureMaterialMode; label: string }[] = [
    { id: 'match-vessel', label: 'Match Vessel' },
    { id: 'satin-obsidian', label: 'Satin Obsidian' },
    { id: 'brushed-metal', label: 'Brushed Metal' },
  ];

  const shoulderOptions: { id: ShoulderStyle; label: string }[] = [
    { id: 'tapered', label: 'Tapered' },
    { id: 'chamfered', label: 'Chamfered' },
    { id: 'rounded', label: 'Rounded' },
  ];

  const patternOptions: { id: BottlePatternMode; label: string }[] = [
    { id: 'none', label: 'Off' },
    { id: 'fluted', label: 'Fluted Ribs' },
    { id: 'linen', label: 'Fine Linen' },
    { id: 'terrazzo', label: 'Mineral Fleck' },
    { id: 'contours', label: 'Contours' },
    { id: 'dew', label: 'Dew Drops' },
  ];

  const studioBackdropOptions: { id: StudioBackdropPreset; label: string; dot: string }[] = [
    { id: 'minimal', label: 'Minimal White', dot: '#F4F3EF' },
    { id: 'two-tone', label: 'Two-Tone Stone', dot: '#DDD4C3' },
    { id: 'limestone', label: 'Sunlit Limestone', dot: '#D4C7B2' },
    { id: 'slate-plinth', label: 'Cool Slate', dot: '#D4D8DD' },
    { id: 'botanical-olive', label: 'Botanical Olive', dot: '#B2BBA4' },
    { id: 'obsidian', label: 'Obsidian Dark', dot: '#262826' },
  ];

  const studioEffectOptions: { id: StudioEffectPreset; label: string }[] = [
    { id: 'soft', label: 'Soft Diffused' },
    { id: 'sunlight-slash', label: 'Sunlight Slash' },
    { id: 'botanical-shadow', label: 'Leaf Shadow' },
    { id: 'podium', label: 'Stone Podium' },
    { id: 'vignette', label: 'Editorial Vignette' },
  ];

  const shadowStyleOptions: { id: BottleShadowStyle; label: string }[] = [
    { id: 'soft-contact', label: 'Soft Contact' },
    { id: 'editorial-cast', label: 'Editorial Cast' },
    { id: 'floating-drop', label: 'Floating Drop' },
    { id: 'long-sun', label: 'Long Sun' },
  ];

  const inkOptions: { id: InkMode; label: string }[] = [
    { id: 'adaptive', label: 'Adaptive (Forest / Stone)' },
    { id: 'deep-forest', label: 'Deep Forest' },
    { id: 'matte-black', label: 'Black Ink' },
    { id: 'warm-stone', label: 'Warm Stone' },
  ];

  const surfaceOptions: { id: SurfaceMode; label: string }[] = [
    { id: 'direct-print', label: 'Direct Print' },
    { id: 'matte-label', label: 'Matte Label' },
  ];

  const finishOptions: { id: ReusableFinish; label: string }[] = [
    { id: 'ingrained', label: 'Ingrained' },
    { id: 'metallic', label: 'Metallic' },
    { id: 'embossed', label: 'Embossed' },
    { id: 'simple', label: 'Simple' },
  ];

  const exportResOptions: { id: ExportResolution; label: string }[] = [
    { id: '4k', label: '4K' },
    { id: '2k', label: '2K' },
  ];

  const exportBgOptions: { id: ExportBackground; label: string }[] = [
    { id: 'studio', label: 'Studio' },
    { id: 'transparent', label: 'Transparent' },
  ];

  const pickerHex = activeGlobalHex ? normalizeHex(activeGlobalHex) : '#D5CDC0';

  return (
    <section
      aria-label="Global vessel, studio scene, and branding controls"
      className="rounded-xl border border-[#E2DFD6] bg-white px-4 py-3.5"
    >
      <div className="flex flex-col gap-3">
        {/* Top Persistent Action Bar: Layout + Global Vessel Tone (Apply to All) + Add Bottle + Export + Reset */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="group"
              aria-label="Gallery layout"
              className="inline-flex items-center rounded-lg bg-[#F2F0EA] p-1"
            >
              <button
                type="button"
                onClick={() => onChangeLayout('grid')}
                aria-pressed={layout === 'grid'}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  layout === 'grid'
                    ? 'bg-white text-[#171816] shadow-xs'
                    : 'text-[#666862] hover:text-[#171816]'
                }`}
              >
                <Grid2x2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeLayout('lineup')}
                aria-pressed={layout === 'lineup'}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  layout === 'lineup'
                    ? 'bg-white text-[#171816] shadow-xs'
                    : 'text-[#666862] hover:text-[#171816]'
                }`}
              >
                <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Lineup ({bottleCount})</span>
              </button>
            </div>

            {/* Global Vessel Tone — Apply to all bottles directly from top */}
            <div
              role="group"
              aria-label={`Vessel tone apply to all ${bottleCount}`}
              className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[#E7E4DC] bg-[#FAF9F6] px-2.5 py-1"
            >
              <span className="text-[11px] font-medium text-[#5C5E58] mr-0.5">
                All {bottleCount} Tone
              </span>
              <button
                type="button"
                onClick={onResetVesselColors}
                aria-pressed={activeGlobalHex === null}
                className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  activeGlobalHex === null
                    ? 'bg-white text-[#171816] shadow-xs ring-1 ring-[#DFDCD3]'
                    : 'text-[#666862] hover:text-[#171816]'
                }`}
              >
                Original Mix
              </button>
              {VESSEL_COLOR_SWATCHES.map((sw) => {
                const isActive =
                  activeGlobalHex !== null &&
                  activeGlobalHex.toLowerCase() === sw.hex.toLowerCase();
                return (
                  <button
                    key={sw.name}
                    type="button"
                    onClick={() => onApplyColorToAll(sw)}
                    title={`Apply ${sw.name} to all ${bottleCount} bottles`}
                    aria-label={`Apply ${sw.name} to all ${bottleCount} bottles`}
                    aria-pressed={isActive}
                    className={`h-5 w-5 rounded-full border transition-transform ${
                      isActive
                        ? 'scale-110 border-[#1F3A28] ring-2 ring-[#1F3A28]/30'
                        : 'border-black/20 hover:scale-105'
                    }`}
                    style={{ backgroundColor: sw.hex }}
                  />
                );
              })}

              <label
                htmlFor="global-custom-tone-picker"
                title="Pick custom color for all bottles"
                className="ml-0.5 inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#DFDCD3] bg-white px-1.5 py-0.5 text-[11px] font-medium text-[#171816] hover:border-[#BFC0B9]"
              >
                <Palette className="h-3 w-3 text-[#5C5E58]" aria-hidden="true" />
                <input
                  id="global-custom-tone-picker"
                  type="color"
                  aria-label="Custom color for all bottles"
                  value={pickerHex}
                  onChange={(e) => {
                    const hex = e.target.value.toUpperCase();
                    onApplyColorToAll({
                      hex,
                      name: `Custom (${hex})`,
                      tone: inferBottleTone(hex),
                    });
                  }}
                  className="h-3.5 w-4 cursor-pointer rounded-xs border-0 bg-transparent p-0"
                />
                <span>Custom</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenAddBottle}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F3A28] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#172C1E] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Bottle</span>
            </button>

            <div
              role="group"
              aria-label="Export resolution"
              className="inline-flex items-center rounded-lg bg-[#F2F0EA] p-1"
            >
              {exportResOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeConfig({ exportResolution: opt.id })}
                  aria-pressed={config.exportResolution === opt.id}
                  className={`rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    config.exportResolution === opt.id
                      ? 'bg-white text-[#171816] shadow-xs'
                      : 'text-[#666862] hover:text-[#171816]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label="PNG background mode"
              className="inline-flex items-center rounded-lg bg-[#F2F0EA] p-1"
            >
              {exportBgOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeConfig({ exportBackground: opt.id })}
                  aria-pressed={config.exportBackground === opt.id}
                  className={`rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    config.exportBackground === opt.id
                      ? 'bg-white text-[#171816] shadow-xs'
                      : 'text-[#666862] hover:text-[#171816]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onResetAll}
              title="Reset studio settings"
              aria-label="Reset studio settings"
              className="inline-flex items-center gap-1 rounded-lg border border-[#DFDCD3] bg-white px-2.5 py-1.5 text-xs font-medium text-[#5C5E58] transition-colors hover:text-[#171816] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Mode Tabs: Vessel & Pattern | Studio & 3D Angle | Branding & Mark */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ECEAE3] pt-2.5">
          <div role="tablist" aria-label="Control categories" className="inline-flex items-center gap-1 rounded-lg bg-[#F2F0EA] p-1">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'vessel'}
              onClick={() => setActiveTab('vessel')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                activeTab === 'vessel'
                  ? 'bg-white text-[#171816] shadow-xs'
                  : 'text-[#5C5E58] hover:text-[#171816]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Vessel & Pattern</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'studio'}
              onClick={() => setActiveTab('studio')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                activeTab === 'studio'
                  ? 'bg-white text-[#171816] shadow-xs'
                  : 'text-[#5C5E58] hover:text-[#171816]'
              }`}
            >
              <Sun className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Studio Scene & 3D Angle</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'branding'}
              onClick={() => setActiveTab('branding')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                activeTab === 'branding'
                  ? 'bg-white text-[#171816] shadow-xs'
                  : 'text-[#5C5E58] hover:text-[#171816]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Branding & Mark</span>
            </button>
          </div>

          <span className="hidden text-[11px] text-[#666862] sm:inline">
            {activeTab === 'vessel' &&
              `Pattern: ${config.patternMode === 'none' ? 'Off' : config.patternMode} · ${config.heightMm}×${config.widthMm} mm`}
            {activeTab === 'studio' &&
              `Backdrop: ${config.studioBackdrop} · Effect: ${config.studioEffect} · Rotate ${transform.rotateDeg}°`}
            {activeTab === 'branding' &&
              `${config.surfaceMode === 'direct-print' ? 'Direct Print' : 'Matte Label'} · REUSABLE BOTTLE: ${
                config.showReusableText ? config.reusableFinish : 'Off'
              }`}
          </span>
        </div>

        {/* Tab 1: Vessel Material, Dimensions & Surface Patterns */}
        {activeTab === 'vessel' && (
          <div className="space-y-3 border-t border-[#ECEAE3] pt-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-medium text-[#5C5E58]">Vessel Material</span>
                <div
                  role="group"
                  aria-label="Vessel material"
                  className="inline-flex flex-wrap items-center rounded-lg bg-[#F2F0EA] p-1"
                >
                  {materialOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeConfig({ vesselMaterial: opt.id })}
                      aria-pressed={config.vesselMaterial === opt.id}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                        config.vesselMaterial === opt.id
                          ? 'bg-white text-[#171816] shadow-xs'
                          : 'text-[#666862] hover:text-[#171816]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <label htmlFor="closure-material-select" className="text-xs font-medium text-[#5C5E58]">
                    Top Cap
                  </label>
                  <select
                    id="closure-material-select"
                    value={config.closureMaterial}
                    onChange={(e) =>
                      onChangeConfig({ closureMaterial: e.target.value as ClosureMaterialMode })
                    }
                    className="rounded-lg border border-[#DFDCD3] bg-white px-2 py-1 text-xs font-medium text-[#171816] focus-visible:outline-2 focus-visible:outline-[#1F3A28]"
                  >
                    {closureOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <label htmlFor="shoulder-style-select" className="text-xs font-medium text-[#5C5E58]">
                    Shoulder
                  </label>
                  <select
                    id="shoulder-style-select"
                    value={config.shoulderStyle}
                    onChange={(e) =>
                      onChangeConfig({ shoulderStyle: e.target.value as ShoulderStyle })
                    }
                    className="rounded-lg border border-[#DFDCD3] bg-white px-2 py-1 text-xs font-medium text-[#171816] focus-visible:outline-2 focus-visible:outline-[#1F3A28]"
                  >
                    {shoulderOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <label htmlFor="bottle-height-slider" className="text-xs font-medium text-[#5C5E58]">
                    Height
                  </label>
                  <input
                    id="bottle-height-slider"
                    type="range"
                    min={160}
                    max={250}
                    step={2}
                    value={config.heightMm}
                    onChange={(e) => onChangeConfig({ heightMm: Number(e.target.value) })}
                    className="h-1.5 w-20 cursor-pointer accent-[#1F3A28]"
                  />
                  <span className="w-12 text-right font-mono text-xs text-[#171816] tabular-nums">
                    {config.heightMm} mm
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <label htmlFor="bottle-width-slider" className="text-xs font-medium text-[#5C5E58]">
                    Width
                  </label>
                  <input
                    id="bottle-width-slider"
                    type="range"
                    min={54}
                    max={86}
                    step={1}
                    value={config.widthMm}
                    onChange={(e) => onChangeConfig({ widthMm: Number(e.target.value) })}
                    className="h-1.5 w-20 cursor-pointer accent-[#1F3A28]"
                  />
                  <span className="w-11 text-right font-mono text-xs text-[#171816] tabular-nums">
                    {config.widthMm} mm
                  </span>
                </div>
              </div>
            </div>

            {/* Subtle Bottle Surface Patterns + Custom Pattern Upload */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEAE3] pt-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#5C5E58]">Bottle Pattern</span>
                <div
                  role="group"
                  aria-label="Bottle surface pattern"
                  className="inline-flex flex-wrap items-center rounded-lg bg-[#F2F0EA] p-1"
                >
                  {patternOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeConfig({ patternMode: opt.id })}
                      aria-pressed={config.patternMode === opt.id}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        config.patternMode === opt.id
                          ? 'bg-white text-[#171816] shadow-xs'
                          : 'text-[#666862] hover:text-[#171816]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                  {hasCustomPattern && (
                    <button
                      type="button"
                      onClick={() => onChangeConfig({ patternMode: 'custom' })}
                      aria-pressed={config.patternMode === 'custom'}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        config.patternMode === 'custom'
                          ? 'bg-white text-[#171816] shadow-xs'
                          : 'text-[#666862] hover:text-[#171816]'
                      }`}
                    >
                      Custom Image
                    </button>
                  )}
                </div>

                <input
                  ref={patternInputRef}
                  type="file"
                  tabIndex={-1}
                  aria-hidden="true"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadPattern(file);
                    e.currentTarget.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => patternInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFDCD3] bg-white px-2.5 py-1 text-xs font-medium text-[#171816] transition-colors hover:border-[#BFC0B9]"
                >
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{hasCustomPattern ? 'Change Pattern' : 'Upload Pattern'}</span>
                </button>
              </div>

              {config.patternMode !== 'none' && (
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <label htmlFor="pattern-strength-slider" className="text-xs font-medium text-[#5C5E58]">
                      Strength
                    </label>
                    <input
                      id="pattern-strength-slider"
                      type="range"
                      min={8}
                      max={85}
                      step={2}
                      value={Math.round(config.patternOpacity * 100)}
                      onChange={(e) => onChangeConfig({ patternOpacity: Number(e.target.value) / 100 })}
                      className="h-1.5 w-20 cursor-pointer accent-[#1F3A28]"
                    />
                    <span className="w-8 text-right font-mono text-xs text-[#171816] tabular-nums">
                      {Math.round(config.patternOpacity * 100)}%
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <label htmlFor="pattern-scale-slider" className="text-xs font-medium text-[#5C5E58]">
                      Scale
                    </label>
                    <input
                      id="pattern-scale-slider"
                      type="range"
                      min={50}
                      max={200}
                      step={5}
                      value={Math.round(config.patternScale * 100)}
                      onChange={(e) => onChangeConfig({ patternScale: Number(e.target.value) / 100 })}
                      className="h-1.5 w-20 cursor-pointer accent-[#1F3A28]"
                    />
                    <span className="w-9 text-right font-mono text-xs text-[#171816] tabular-nums">
                      {config.patternScale.toFixed(1)}×
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Studio Backdrops, Lighting Effects, Shadows & 3D Bottle Angle */}
        {activeTab === 'studio' && (
          <div className="space-y-3 border-t border-[#ECEAE3] pt-3">
            {/* Backdrop & Lighting Effect */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#5C5E58]">Studio Set</span>
                <div
                  role="group"
                  aria-label="Studio backdrop preset"
                  className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#F2F0EA] p-1"
                >
                  {studioBackdropOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeConfig({ studioBackdrop: opt.id })}
                      aria-pressed={config.studioBackdrop === opt.id}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                        config.studioBackdrop === opt.id
                          ? 'bg-white text-[#171816] shadow-xs'
                          : 'text-[#666862] hover:text-[#171816]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-full border border-black/20"
                        style={{ backgroundColor: opt.dot }}
                      />
                      <span>{opt.label}</span>
                    </button>
                  ))}

                  <label
                    htmlFor="studio-custom-bg-picker"
                    title="Custom Studio Background Color"
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                      config.studioBackdrop === 'custom' && !hasCustomStudioBg
                        ? 'bg-white text-[#171816] shadow-xs'
                        : 'text-[#5C5E58] hover:text-[#171816]'
                    }`}
                  >
                    <input
                      id="studio-custom-bg-picker"
                      type="color"
                      aria-label="Custom studio background color"
                      value={normalizeHex(config.studioCustomBgHex)}
                      onChange={(e) =>
                        onChangeConfig({
                          studioBackdrop: 'custom',
                          studioCustomBgHex: e.target.value.toUpperCase(),
                        })
                      }
                      className="h-3.5 w-4 cursor-pointer rounded-xs border-0 bg-transparent p-0"
                    />
                    <span>Custom BG</span>
                  </label>
                </div>

                <input
                  ref={studioBgInputRef}
                  type="file"
                  tabIndex={-1}
                  aria-hidden="true"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadStudioBg(file);
                    e.currentTarget.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => studioBgInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DFDCD3] bg-white px-2.5 py-1 text-xs font-medium text-[#171816] hover:border-[#BFC0B9]"
                >
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{hasCustomStudioBg ? 'Replace BG' : 'Upload BG'}</span>
                </button>
              </div>
            </div>

            {/* Effects & Cast Shadow */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEAE3] pt-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-[#5C5E58]">Lighting Effect</span>
                <div
                  role="group"
                  aria-label="Studio lighting effect"
                  className="inline-flex flex-wrap items-center rounded-lg bg-[#F2F0EA] p-1"
                >
                  {studioEffectOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeConfig({ studioEffect: opt.id })}
                      aria-pressed={config.studioEffect === opt.id}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                        config.studioEffect === opt.id
                          ? 'bg-white text-[#171816] shadow-xs'
                          : 'text-[#666862] hover:text-[#171816]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <label htmlFor="shadow-style-select" className="text-xs font-medium text-[#5C5E58]">
                    Shadow
                  </label>
                  <select
                    id="shadow-style-select"
                    value={config.studioShadowStyle}
                    onChange={(e) =>
                      onChangeConfig({ studioShadowStyle: e.target.value as BottleShadowStyle })
                    }
                    className="rounded-lg border border-[#DFDCD3] bg-white px-2 py-1 text-xs font-medium text-[#171816] focus-visible:outline-2 focus-visible:outline-[#1F3A28]"
                  >
                    {shadowStyleOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <label htmlFor="shadow-intensity-slider" className="text-xs font-medium text-[#5C5E58]">
                    Depth
                  </label>
                  <input
                    id="shadow-intensity-slider"
                    type="range"
                    min={0}
                    max={140}
                    step={5}
                    value={Math.round(config.studioShadowIntensity * 100)}
                    onChange={(e) =>
                      onChangeConfig({ studioShadowIntensity: Number(e.target.value) / 100 })
                    }
                    className="h-1.5 w-16 cursor-pointer accent-[#1F3A28]"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <label htmlFor="light-angle-slider" className="text-xs font-medium text-[#5C5E58]">
                    Light Angle
                  </label>
                  <input
                    id="light-angle-slider"
                    type="range"
                    min={-75}
                    max={75}
                    step={3}
                    value={config.studioLightAngleDeg}
                    onChange={(e) =>
                      onChangeConfig({ studioLightAngleDeg: Number(e.target.value) })
                    }
                    className="h-1.5 w-16 cursor-pointer accent-[#1F3A28]"
                  />
                  <span className="w-8 text-right font-mono text-xs text-[#171816] tabular-nums">
                    {config.studioLightAngleDeg}°
                  </span>
                </div>
              </div>
            </div>

            {/* 3D Bottle Angle, Rotate & X/Y/Z Positioning */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEAE3] pt-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#5C5E58]">
                  <Box className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>3D Angle</span>
                </span>
                <div role="group" aria-label="3D angle presets" className="inline-flex rounded-lg bg-[#F2F0EA] p-1">
                  <button
                    type="button"
                    onClick={() => updateTransform(DEFAULT_TRANSFORM)}
                    aria-pressed={
                      transform.rotateDeg === 0 &&
                      transform.posY === 0 &&
                      transform.yawDeg === 0 &&
                      transform.pitchDeg === 0
                    }
                    className={`rounded-md px-2 py-0.5 text-xs font-medium transition-colors ${
                      transform.rotateDeg === 0 && transform.posY === 0 && transform.yawDeg === 0
                        ? 'bg-white text-[#171816] shadow-xs'
                        : 'text-[#666862] hover:text-[#171816]'
                    }`}
                  >
                    Upright
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateTransform({
                        rotateDeg: -14,
                        posX: 0.02,
                        posY: -0.05,
                        posZ: 0.96,
                        yawDeg: 18,
                        pitchDeg: -6,
                      })
                    }
                    className="rounded-md px-2 py-0.5 text-xs font-medium text-[#666862] transition-colors hover:bg-white hover:text-[#171816]"
                  >
                    Hero Tilt
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeConfig({
                        studioShadowStyle: 'floating-drop',
                        transform: {
                          rotateDeg: 11,
                          posX: -0.02,
                          posY: -0.09,
                          posZ: 0.92,
                          yawDeg: -20,
                          pitchDeg: 8,
                        },
                      })
                    }
                    className="rounded-md px-2 py-0.5 text-xs font-medium text-[#666862] transition-colors hover:bg-white hover:text-[#171816]"
                  >
                    Floating
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1">
                  <label htmlFor="transform-rotate-slider" className="text-[11px] font-medium text-[#5C5E58]">
                    Rotate
                  </label>
                  <input
                    id="transform-rotate-slider"
                    type="range"
                    min={-35}
                    max={35}
                    step={1}
                    value={transform.rotateDeg}
                    onChange={(e) => updateTransform({ rotateDeg: Number(e.target.value) })}
                    className="h-1.5 w-16 cursor-pointer accent-[#1F3A28]"
                  />
                  <span className="w-7 text-right font-mono text-[11px] text-[#171816] tabular-nums">
                    {transform.rotateDeg}°
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <label htmlFor="transform-x-slider" className="text-[11px] font-medium text-[#5C5E58]">
                    X
                  </label>
                  <input
                    id="transform-x-slider"
                    type="range"
                    min={-18}
                    max={18}
                    step={1}
                    value={Math.round(transform.posX * 100)}
                    onChange={(e) => updateTransform({ posX: Number(e.target.value) / 100 })}
                    className="h-1.5 w-14 cursor-pointer accent-[#1F3A28]"
                  />
                </div>

                <div className="flex items-center gap-1">
                  <label htmlFor="transform-y-slider" className="text-[11px] font-medium text-[#5C5E58]">
                    Y
                  </label>
                  <input
                    id="transform-y-slider"
                    type="range"
                    min={-18}
                    max={12}
                    step={1}
                    value={Math.round(transform.posY * 100)}
                    onChange={(e) => updateTransform({ posY: Number(e.target.value) / 100 })}
                    className="h-1.5 w-14 cursor-pointer accent-[#1F3A28]"
                  />
                </div>

                <div className="flex items-center gap-1">
                  <label htmlFor="transform-z-slider" className="text-[11px] font-medium text-[#5C5E58]">
                    Z
                  </label>
                  <input
                    id="transform-z-slider"
                    type="range"
                    min={72}
                    max={120}
                    step={2}
                    value={Math.round(transform.posZ * 100)}
                    onChange={(e) => updateTransform({ posZ: Number(e.target.value) / 100 })}
                    className="h-1.5 w-14 cursor-pointer accent-[#1F3A28]"
                  />
                  <span className="w-8 text-right font-mono text-[11px] text-[#171816] tabular-nums">
                    {transform.posZ.toFixed(2)}×
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <label htmlFor="transform-yaw-slider" className="text-[11px] font-medium text-[#5C5E58]">
                    3D Turn
                  </label>
                  <input
                    id="transform-yaw-slider"
                    type="range"
                    min={-40}
                    max={40}
                    step={2}
                    value={transform.yawDeg}
                    onChange={(e) => updateTransform({ yawDeg: Number(e.target.value) })}
                    className="h-1.5 w-14 cursor-pointer accent-[#1F3A28]"
                  />
                  <span className="w-7 text-right font-mono text-[11px] text-[#171816] tabular-nums">
                    {transform.yawDeg}°
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <label htmlFor="transform-pitch-slider" className="text-[11px] font-medium text-[#5C5E58]">
                    Pitch
                  </label>
                  <input
                    id="transform-pitch-slider"
                    type="range"
                    min={-20}
                    max={20}
                    step={2}
                    value={transform.pitchDeg}
                    onChange={(e) => updateTransform({ pitchDeg: Number(e.target.value) })}
                    className="h-1.5 w-14 cursor-pointer accent-[#1F3A28]"
                  />
                  <span className="w-7 text-right font-mono text-[11px] text-[#171816] tabular-nums">
                    {transform.pitchDeg}°
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Branding Surface, Typography, REUSABLE BOTTLE & Logo Upload */}
        {activeTab === 'branding' && (
          <div className="space-y-3 border-t border-[#ECEAE3] pt-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label="Application surface"
                  className="inline-flex items-center rounded-lg bg-[#F2F0EA] p-1"
                >
                  {surfaceOptions.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeConfig({ surfaceMode: opt.id })}
                      aria-pressed={config.surfaceMode === opt.id}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                        config.surfaceMode === opt.id
                          ? 'bg-white text-[#171816] shadow-xs'
                          : 'text-[#666862] hover:text-[#171816]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={onToggleGuides}
                  aria-pressed={showGuides}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    showGuides
                      ? 'border-[#1F3A28] bg-[#1F3A28]/8 text-[#1F3A28]'
                      : 'border-[#DFDCD3] bg-white text-[#4A4C47] hover:border-[#BFC0B9]'
                  }`}
                >
                  <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Guides</span>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeConfig({ showProductText: !config.showProductText })}
                  aria-pressed={config.showProductText}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    config.showProductText
                      ? 'border-[#1F3A28] bg-[#1F3A28]/8 text-[#1F3A28]'
                      : 'border-[#DFDCD3] bg-white text-[#4A4C47] hover:border-[#BFC0B9]'
                  }`}
                >
                  <Type className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Product Copy</span>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeConfig({ enabled: !config.enabled })}
                  aria-pressed={!config.enabled}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    !config.enabled
                      ? 'border-[#171816] bg-[#171816] text-white'
                      : 'border-[#DFDCD3] bg-white text-[#4A4C47] hover:border-[#BFC0B9]'
                  }`}
                >
                  {config.enabled ? (
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{config.enabled ? 'Unbranded' : 'Unbranded On'}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <label htmlFor="ink-mode-select" className="text-xs font-medium text-[#5C5E58]">
                    Ink
                  </label>
                  <select
                    id="ink-mode-select"
                    value={config.inkMode}
                    onChange={(e) => onChangeConfig({ inkMode: e.target.value as InkMode })}
                    className="rounded-lg border border-[#DFDCD3] bg-white px-2 py-1 text-xs font-medium text-[#171816] focus-visible:outline-2 focus-visible:outline-[#1F3A28]"
                  >
                    {inkOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <label htmlFor="logo-width-slider" className="text-xs font-medium text-[#5C5E58]">
                    Logo
                  </label>
                  <input
                    id="logo-width-slider"
                    type="range"
                    min={28}
                    max={56}
                    step={1}
                    value={Math.round(config.logoWidthRatio * 100)}
                    onChange={(e) => onChangeConfig({ logoWidthRatio: Number(e.target.value) / 100 })}
                    className="h-1.5 w-16 cursor-pointer accent-[#1F3A28]"
                  />
                  <span className="w-8 text-right font-mono text-xs text-[#171816] tabular-nums">
                    {Math.round(config.logoWidthRatio * 100)}%
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <label htmlFor="bottom-offset-slider" className="text-xs font-medium text-[#5C5E58]">
                    Bottom
                  </label>
                  <input
                    id="bottom-offset-slider"
                    type="range"
                    min={2}
                    max={20}
                    step={0.5}
                    value={Number((config.bottomOffsetRatio * 100).toFixed(1))}
                    onChange={(e) =>
                      onChangeConfig({ bottomOffsetRatio: Number(e.target.value) / 100 })
                    }
                    className="h-1.5 w-16 cursor-pointer accent-[#1F3A28]"
                  />
                  <span className="w-7 text-right font-mono text-xs text-[#171816] tabular-nums">
                    {(config.bottomOffsetRatio * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEAE3] pt-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-medium text-[#5C5E58]">REUSABLE BOTTLE Finish</span>
                <div
                  role="group"
                  aria-label="Reusable bottle finish"
                  className="inline-flex items-center rounded-lg bg-[#F2F0EA] p-1"
                >
                  {finishOptions.map((opt) => {
                    const active = config.showReusableText && config.reusableFinish === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChangeConfig({ showReusableText: true, reusableFinish: opt.id })
                        }
                        aria-pressed={active}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                          active
                            ? 'bg-white text-[#171816] shadow-xs'
                            : 'text-[#666862] hover:text-[#171816]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ showReusableText: !config.showReusableText })}
                    aria-pressed={!config.showReusableText}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
                      !config.showReusableText
                        ? 'bg-white text-[#171816] shadow-xs'
                        : 'text-[#666862] hover:text-[#171816]'
                    }`}
                  >
                    Off
                  </button>
                </div>

                {config.showReusableText && (
                  <div className="flex items-center gap-1.5 pl-1">
                    <label
                      htmlFor="reusable-depth-slider"
                      className="text-xs font-medium text-[#5C5E58]"
                    >
                      Depth
                    </label>
                    <input
                      id="reusable-depth-slider"
                      type="range"
                      min={25}
                      max={100}
                      step={5}
                      value={Math.round(config.reusableIntensity * 100)}
                      onChange={(e) =>
                        onChangeConfig({ reusableIntensity: Number(e.target.value) / 100 })
                      }
                      className="h-1.5 w-20 cursor-pointer accent-[#1F3A28]"
                    />
                    <span className="w-8 text-right font-mono text-xs text-[#171816] tabular-nums">
                      {Math.round(config.reusableIntensity * 100)}%
                    </span>
                  </div>
                )}
              </div>

              <div>
                <input
                  ref={logoInputRef}
                  type="file"
                  tabIndex={-1}
                  aria-hidden="true"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onUploadLogo(file);
                    e.currentTarget.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFDCD3] bg-white px-2.5 py-1.5 text-xs font-medium text-[#171816] transition-colors duration-150 hover:border-[#BFC0B9] whitespace-nowrap shrink-0"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isCustomLogo ? 'Replace Logo' : 'Upload Logo'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
