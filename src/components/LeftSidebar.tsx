import React, { useRef } from 'react';
import {
  Box,
  Eraser,
  Eye,
  EyeOff,
  ImagePlus,
  Layers,
  Palette,
  RotateCcw,
  Ruler,
  Sparkles,
  Sun,
  Type,
  Undo2,
  Upload,
} from 'lucide-react';
import type { BottleTone, BottleVariant } from '../data/bottles';
import { HERO_SCENE_PRESETS, type HeroScenePreset } from '../data/heroScenes';
import {
  applyLogoPlacementToggle,
  DEFAULT_TRANSFORM,
  inferBottleTone,
  normalizeHex,
  resolveLogoPlacementMode,
  SILHOUETTE_OPTIONS,
  STUDIO_LOOK_PRESETS,
  VESSEL_COLOR_SWATCHES,
  type BottlePatternMode,
  type BottleShadowStyle,
  type BottleTransform,
  type BrandConfig,
  type BrandFinish,
  type CinematicLightingPreset,
  type ClosureMaterialMode,
  type CollarAccent,
  type GroupBottlePlacement,
  type GroupCompositionId,
  type InkMode,
  type LabelLayout,
  type PodiumMaterial,
  type ReusableFinish,
  type ShoulderStyle,
  type StudioBackdropPreset,
  type StudioEffectPreset,
  type SurfaceMode,
  type VesselMaterial,
  type VesselSilhouette,
} from '../utils/mockupGeometry';
import {
  HERO_ASPECT_SPECS,
  type HeroAspectRatioId,
  type HeroBottleMode,
  type HeroStageConfig,
} from '../utils/heroSocialMath';
import type { GalleryLayout } from './Header';

export type LeftSidebarTab = 'vessel' | 'scene' | 'branding';

interface LeftSidebarProps {
  layout: GalleryLayout;
  activeTab: LeftSidebarTab;
  onChangeTab: (tab: LeftSidebarTab) => void;
  bottles: BottleVariant[];
  selectedBottle: BottleVariant;
  onUpdateBottleProps: (
    bottleId: string,
    patch: { productTitle?: string; productSubtitle?: string }
  ) => void;
  config: BrandConfig;
  onChangeConfig: (patch: Partial<BrandConfig>) => void;
  showGuides: boolean;
  onToggleGuides: () => void;
  logoSrc: string;
  isCustomLogo: boolean;
  onUploadLogo: (file: File) => void;
  hasCustomPattern: boolean;
  onUploadPattern: (file: File) => void;
  hasCustomStudioBg: boolean;
  onUploadStudioBg: (file: File) => void;
  activeGlobalHex: string | null;
  onApplyColorToAll: (swatch: { hex: string; name: string; tone: BottleTone }) => void;
  onResetVesselColors: () => void;
  // Group scene props
  groupComposition: GroupCompositionId;
  groupPlacements: GroupBottlePlacement[];
  selectedBottleId: string;
  onSelectComposition: (comp: GroupCompositionId) => void;
  onSelectBottle: (id: string) => void;
  onUpdatePlacement: (bottleId: string, patch: Partial<GroupBottlePlacement>) => void;
  onResetComposition: () => void;
  // Hero & Social props
  heroConfig: HeroStageConfig;
  customHeroPhotoUrl: string | null;
  replaceBrushActive: boolean;
  brushSizePx: number;
  heroUndoDepth: number;
  onPatchHeroConfig: (patch: Partial<HeroStageConfig>) => void;
  onSelectHeroScenePreset: (preset: HeroScenePreset) => void;
  onSelectCustomHeroPhoto: () => void;
  onUploadHeroReferencePhoto: (file: File) => void;
  onToggleReplaceBrush: () => void;
  onChangeBrushSize: (size: number) => void;
  onUndoBrush: () => void;
  onRestoreOriginalPhoto: () => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  layout,
  activeTab,
  onChangeTab,
  bottles,
  selectedBottle,
  onUpdateBottleProps,
  config,
  onChangeConfig,
  showGuides,
  onToggleGuides,
  logoSrc,
  isCustomLogo,
  onUploadLogo,
  hasCustomPattern,
  onUploadPattern,
  hasCustomStudioBg,
  onUploadStudioBg,
  activeGlobalHex,
  onApplyColorToAll,
  onResetVesselColors,
  groupComposition,
  groupPlacements,
  selectedBottleId,
  onSelectComposition,
  onSelectBottle,
  onUpdatePlacement,
  onResetComposition,
  heroConfig,
  customHeroPhotoUrl,
  replaceBrushActive,
  brushSizePx,
  heroUndoDepth,
  onPatchHeroConfig,
  onSelectHeroScenePreset,
  onSelectCustomHeroPhoto,
  onUploadHeroReferencePhoto,
  onToggleReplaceBrush,
  onChangeBrushSize,
  onUndoBrush,
  onRestoreOriginalPhoto,
}) => {
  const logoInputRef = useRef<HTMLInputElement>(null);
  const patternInputRef = useRef<HTMLInputElement>(null);
  const studioBgInputRef = useRef<HTMLInputElement>(null);
  const heroBgInputRef = useRef<HTMLInputElement>(null);

  const transform = config.transform ?? DEFAULT_TRANSFORM;
  const updateTransform = (patch: Partial<BottleTransform>) => {
    onChangeConfig({ transform: { ...transform, ...patch } });
  };

  const materialOptions: { id: VesselMaterial; label: string }[] = [
    { id: 'matte-fiber', label: 'Matte Fiber' },
    { id: 'brushed-aluminum', label: 'Brushed Metal' },
    { id: 'architectural-glass', label: 'Glass' },
    { id: 'satin-ceramic', label: 'Satin Ceramic' },
  ];

  const closureOptions: { id: ClosureMaterialMode; label: string }[] = [
    { id: 'match-vessel', label: 'Match Vessel' },
    { id: 'deep-forest', label: 'Deep Forest Cap' },
    { id: 'satin-obsidian', label: 'Satin Obsidian' },
    { id: 'brushed-metal', label: 'Brushed Metal' },
  ];

  const shoulderOptions: { id: ShoulderStyle; label: string }[] = [
    { id: 'tapered', label: 'Tapered' },
    { id: 'chamfered', label: 'Chamfered' },
    { id: 'rounded', label: 'Rounded' },
  ];

  const collarAccentOptions: { id: CollarAccent; label: string }[] = [
    { id: 'match', label: 'Match Cap' },
    { id: 'brass', label: 'Brushed Brass' },
    { id: 'chrome', label: 'Satin Chrome' },
    { id: 'obsidian', label: 'Obsidian Ring' },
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
    { id: 'vignette', label: 'Vignette' },
  ];

  const shadowStyleOptions: { id: BottleShadowStyle; label: string }[] = [
    { id: 'soft-contact', label: 'Soft Contact' },
    { id: 'editorial-cast', label: 'Editorial Cast' },
    { id: 'floating-drop', label: 'Floating Drop' },
    { id: 'long-sun', label: 'Long Sun' },
  ];

  const podiumMaterialOptions: { id: PodiumMaterial; label: string }[] = [
    { id: 'travertine', label: 'Travertine Stone' },
    { id: 'concrete', label: 'Architectural Concrete' },
    { id: 'oak', label: 'Warm Oak' },
    { id: 'basalt', label: 'Dark Basalt' },
  ];

  const surfaceOptions: { id: SurfaceMode; label: string }[] = [
    { id: 'direct-print', label: 'Direct Print' },
    { id: 'matte-label', label: 'Matte Label' },
  ];

  const labelLayoutOptions: { id: LabelLayout; label: string }[] = [
    { id: 'minimal-center', label: 'Minimal Center' },
    { id: 'iconic-vertical', label: 'Iconic Vertical (Ref)' },
    { id: 'side-spine', label: 'Side Spine' },
    { id: 'apothecary-band', label: 'Apothecary Band' },
    { id: 'monogram-top', label: 'Monogram Top' },
  ];

  const brandFinishOptions: { id: BrandFinish; label: string }[] = [
    { id: 'silkscreen', label: 'Silkscreen Ink' },
    { id: 'brass-foil', label: 'Brass Foil' },
    { id: 'silver-foil', label: 'Silver Foil' },
    { id: 'blind-deboss', label: 'Blind Deboss' },
  ];

  const inkOptions: { id: InkMode; label: string }[] = [
    { id: 'adaptive', label: 'Adaptive (Forest / Stone)' },
    { id: 'deep-forest', label: 'Deep Forest' },
    { id: 'matte-black', label: 'Black Ink' },
    { id: 'warm-stone', label: 'Warm Stone' },
  ];

  const finishOptions: { id: ReusableFinish; label: string }[] = [
    { id: 'ingrained', label: 'Ingrained' },
    { id: 'metallic', label: 'Metallic' },
    { id: 'embossed', label: 'Embossed' },
    { id: 'simple', label: 'Simple' },
  ];

  const compositions: { id: GroupCompositionId; label: string }[] = [
    { id: 'hero-trio', label: 'Hero Trio' },
    { id: 'editorial-lineup', label: 'Editorial Lineup' },
    { id: 'elevated-cascade', label: 'Elevated Cascade' },
    { id: 'dynamic-float', label: 'Dynamic Float' },
  ];

  const aspectOrder: HeroAspectRatioId[] = ['16:9', '21:9', '4:5', '1:1', '9:16'];
  const bottleModes: { id: HeroBottleMode; label: string }[] = [
    { id: 'single', label: 'Single Hero' },
    { id: 'duo', label: 'Duo Pair' },
    { id: 'trio', label: 'Hero Trio' },
    { id: 'ensemble', label: '5-Bottle Ensemble' },
  ];

  const pickerHex = activeGlobalHex ? normalizeHex(activeGlobalHex) : '#D5CDC0';
  const visibleGroupCount = groupPlacements.filter((p) => p.visible).length;
  const activeHeroPreset = HERO_SCENE_PRESETS.find((s) => s.id === heroConfig.sceneId);
  const isNative3DHero = Boolean(activeHeroPreset?.threeSceneKind);
  const defaultLogoY =
    config.labelLayout === 'iconic-vertical'
      ? 0.56
      : config.labelLayout === 'monogram-top'
        ? 0.80
        : config.labelLayout === 'side-spine'
          ? 0.72
          : 0.30;
  const defaultReusableY = config.labelLayout === 'iconic-vertical' ? 0.06 : 0.64;

  return (
    <aside
      aria-label="Primary design controls sidebar"
      className="flex w-full shrink-0 flex-col border-b border-[#E2DFD6] bg-white lg:h-full lg:w-[320px] xl:w-[340px] lg:border-r lg:border-b-0"
    >
      {/* Top Category Tabs */}
      <div className="shrink-0 border-b border-[#ECEAE3] px-3.5 pt-3 pb-2.5">
        <div
          role="tablist"
          aria-label="Global control categories"
          className="grid grid-cols-3 gap-1 rounded-lg bg-[#F2F0EA] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'vessel'}
            onClick={() => onChangeTab('vessel')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'vessel'
                ? 'bg-white text-[#171816] shadow-xs'
                : 'text-[#5C5E58] hover:text-[#171816]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Vessel</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'scene'}
            onClick={() => onChangeTab('scene')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'scene'
                ? 'bg-white text-[#171816] shadow-xs'
                : 'text-[#5C5E58] hover:text-[#171816]'
            }`}
          >
            <Sun className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Scene</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'branding'}
            onClick={() => onChangeTab('branding')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'branding'
                ? 'bg-white text-[#171816] shadow-xs'
                : 'text-[#5C5E58] hover:text-[#171816]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Brand</span>
          </button>
        </div>

        {/* Look Presets Strip */}
        <div className="mt-2.5">
          <p className="mb-1.5 text-[11px] font-medium text-[#5C5E58]">Look Presets</p>
          <div className="flex flex-wrap gap-1">
            {STUDIO_LOOK_PRESETS.map((preset) => {
              const isMatched =
                (!preset.patch.vesselSilhouette ||
                  preset.patch.vesselSilhouette === config.vesselSilhouette) &&
                preset.patch.studioBackdrop === config.studioBackdrop &&
                preset.patch.vesselMaterial === config.vesselMaterial &&
                preset.patch.labelLayout === config.labelLayout &&
                preset.patch.brandFinish === config.brandFinish;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangeConfig(preset.patch)}
                  title={preset.tagline}
                  aria-pressed={isMatched}
                  className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                    isMatched
                      ? 'border-[#1F3A28] bg-[#1F3A28] text-white'
                      : 'border-[#DFDCD3] bg-[#FAF9F6] text-[#171816] hover:border-[#BFC0B9] hover:bg-white'
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Scrollable Left Settings Body */}
      <div className="flex-1 space-y-5 overflow-y-auto p-3.5">
        {activeTab === 'vessel' && (
          <>
            {/* Global Color Override for All Vessels */}
            <section className="space-y-2 border-b border-[#ECEAE3] pb-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-[#171816]">
                  All {bottles.length} Tone
                </h2>
                <button
                  type="button"
                  onClick={onResetVesselColors}
                  aria-pressed={activeGlobalHex === null}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    activeGlobalHex === null
                      ? 'bg-[#ECEAE3] text-[#171816]'
                      : 'text-[#666862] hover:bg-[#F5F4F0] hover:text-[#171816]'
                  }`}
                >
                  Original Mix
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {VESSEL_COLOR_SWATCHES.map((sw) => {
                  const isActive =
                    activeGlobalHex !== null &&
                    activeGlobalHex.toLowerCase() === sw.hex.toLowerCase();
                  return (
                    <button
                      key={sw.name}
                      type="button"
                      onClick={() => onApplyColorToAll(sw)}
                      title={`Apply ${sw.name} to all ${bottles.length} bottles`}
                      aria-label={`Apply ${sw.name} to all ${bottles.length} bottles`}
                      aria-pressed={isActive}
                      className={`h-6 w-6 rounded-full border transition-transform ${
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
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#DFDCD3] bg-[#FAF9F6] px-2 py-1 text-[11px] font-medium text-[#171816] hover:border-[#BFC0B9]"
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
            </section>

            {/* Vessel Material */}
            <section className="space-y-2 border-b border-[#ECEAE3] pb-4">
              <h2 className="text-xs font-semibold text-[#171816]">Vessel Material</h2>
              <div
                role="group"
                aria-label="Vessel material"
                className="grid grid-cols-2 gap-1 rounded-lg bg-[#F2F0EA] p-1"
              >
                {materialOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeConfig({ vesselMaterial: opt.id })}
                    aria-pressed={config.vesselMaterial === opt.id}
                    className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                      config.vesselMaterial === opt.id
                        ? 'bg-white text-[#171816] shadow-xs'
                        : 'text-[#666862] hover:text-[#171816]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {(config.vesselMaterial === 'satin-ceramic' ||
                config.vesselMaterial === 'matte-fiber' ||
                config.vesselMaterial === 'architectural-glass') && (
                <div className="space-y-2 pt-1">
                  <div>
                    <div className="flex justify-between text-[11px] text-[#5C5E58]">
                      <label htmlFor="vessel-sss-slider">Subsurface Scattering (SSS)</label>
                      <span className="font-mono tabular-nums">
                        {Math.round((config.sssIntensity ?? 0.55) * 100)}%
                      </span>
                    </div>
                    <input
                      id="vessel-sss-slider"
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={Math.round((config.sssIntensity ?? 0.55) * 100)}
                      onChange={(e) =>
                        onChangeConfig({ sssIntensity: Number(e.target.value) / 100 })
                      }
                      className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                    />
                  </div>

                  {config.vesselMaterial === 'architectural-glass' && (
                    <div>
                      <div className="flex justify-between text-[11px] text-[#5C5E58]">
                        <label htmlFor="glass-dispersion-slider">Chromatic Dispersion</label>
                        <span className="font-mono tabular-nums">
                          {Math.round((config.dispersionStrength ?? 0.45) * 100)}%
                        </span>
                      </div>
                      <input
                        id="glass-dispersion-slider"
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={Math.round((config.dispersionStrength ?? 0.45) * 100)}
                        onChange={(e) =>
                          onChangeConfig({ dispersionStrength: Number(e.target.value) / 100 })
                        }
                        className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                      />
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Bottle Silhouette (Industrial Form) */}
            <section className="space-y-2 border-b border-[#ECEAE3] pb-4">
              <h2 className="text-xs font-semibold text-[#171816]">Bottle Silhouette</h2>
              <div
                role="group"
                aria-label="Bottle silhouette form"
                className="grid grid-cols-2 gap-1.5"
              >
                {SILHOUETTE_OPTIONS.map((opt) => {
                  const active = config.vesselSilhouette === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        onChangeConfig({ vesselSilhouette: opt.id as VesselSilhouette })
                      }
                      aria-pressed={active}
                      className={`flex flex-col rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                        active
                          ? 'border-[#1F3A28] bg-[#1F3A28]/8 text-[#171816]'
                          : 'border-[#DFDCD3] bg-[#FAF9F6] text-[#5C5E58] hover:border-[#BFC0B9] hover:bg-white'
                      }`}
                    >
                      <span className="truncate text-[11px] font-semibold text-[#171816]">
                        {opt.label}
                      </span>
                      <span className="truncate text-[10px] text-[#666862]">{opt.styleTag}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Hardware & Form */}
            <section className="space-y-2.5 border-b border-[#ECEAE3] pb-4">
              <h2 className="text-xs font-semibold text-[#171816]">Hardware & Form</h2>
              <div className="grid grid-cols-1 gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="closure-material-select" className="text-xs text-[#5C5E58]">
                    Top Cap
                  </label>
                  <select
                    id="closure-material-select"
                    value={config.closureMaterial}
                    onChange={(e) =>
                      onChangeConfig({ closureMaterial: e.target.value as ClosureMaterialMode })
                    }
                    className="w-40 rounded-lg border border-[#DFDCD3] bg-white px-2.5 py-1 text-xs font-medium text-[#171816]"
                  >
                    {closureOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="shoulder-style-select" className="text-xs text-[#5C5E58]">
                    Shoulder
                  </label>
                  <select
                    id="shoulder-style-select"
                    value={config.shoulderStyle}
                    onChange={(e) =>
                      onChangeConfig({ shoulderStyle: e.target.value as ShoulderStyle })
                    }
                    className="w-40 rounded-lg border border-[#DFDCD3] bg-white px-2.5 py-1 text-xs font-medium text-[#171816]"
                  >
                    {shoulderOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="collar-accent-select" className="text-xs text-[#5C5E58]">
                    Collar Ring
                  </label>
                  <select
                    id="collar-accent-select"
                    value={config.collarAccent}
                    onChange={(e) =>
                      onChangeConfig({ collarAccent: e.target.value as CollarAccent })
                    }
                    className="w-40 rounded-lg border border-[#DFDCD3] bg-white px-2.5 py-1 text-xs font-medium text-[#171816]"
                  >
                    {collarAccentOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Parametric Dimensions */}
            <section className="space-y-3 border-b border-[#ECEAE3] pb-4">
              <h2 className="text-xs font-semibold text-[#171816]">Dimensions</h2>
              <div>
                <div className="flex justify-between text-xs text-[#5C5E58]">
                  <label htmlFor="bottle-height-slider">Height</label>
                  <span className="font-mono text-[#171816] tabular-nums">{config.heightMm} mm</span>
                </div>
                <input
                  id="bottle-height-slider"
                  type="range"
                  min={160}
                  max={250}
                  step={2}
                  value={config.heightMm}
                  onChange={(e) => onChangeConfig({ heightMm: Number(e.target.value) })}
                  className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-[#5C5E58]">
                  <label htmlFor="bottle-width-slider">Width</label>
                  <span className="font-mono text-[#171816] tabular-nums">{config.widthMm} mm</span>
                </div>
                <input
                  id="bottle-width-slider"
                  type="range"
                  min={54}
                  max={86}
                  step={1}
                  value={config.widthMm}
                  onChange={(e) => onChangeConfig({ widthMm: Number(e.target.value) })}
                  className="mt-1.5 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                />
              </div>
            </section>

            {/* Bottle Pattern */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-[#171816]">Bottle Pattern</h2>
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
                  className="inline-flex items-center gap-1 rounded-md border border-[#DFDCD3] bg-white px-2 py-1 text-[11px] font-medium text-[#171816] hover:border-[#BFC0B9]"
                >
                  <ImagePlus className="h-3 w-3" aria-hidden="true" />
                  <span>{hasCustomPattern ? 'Change' : 'Upload'}</span>
                </button>
              </div>

              <div
                role="group"
                aria-label="Bottle surface pattern"
                className="grid grid-cols-2 gap-1 rounded-lg bg-[#F2F0EA] p-1"
              >
                {patternOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeConfig({ patternMode: opt.id })}
                    aria-pressed={config.patternMode === opt.id}
                    className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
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
                    className={`col-span-2 rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                      config.patternMode === 'custom'
                        ? 'bg-white text-[#171816] shadow-xs'
                        : 'text-[#666862] hover:text-[#171816]'
                    }`}
                  >
                    Custom Image Pattern
                  </button>
                )}
              </div>

              {config.patternMode !== 'none' && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <div className="flex justify-between text-[11px] text-[#5C5E58]">
                      <label htmlFor="pattern-strength-slider">Strength</label>
                      <span className="font-mono tabular-nums">
                        {Math.round(config.patternOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      id="pattern-strength-slider"
                      type="range"
                      min={8}
                      max={85}
                      step={2}
                      value={Math.round(config.patternOpacity * 100)}
                      onChange={(e) =>
                        onChangeConfig({ patternOpacity: Number(e.target.value) / 100 })
                      }
                      className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] text-[#5C5E58]">
                      <label htmlFor="pattern-scale-slider">Scale</label>
                      <span className="font-mono tabular-nums">
                        {config.patternScale.toFixed(1)}×
                      </span>
                    </div>
                    <input
                      id="pattern-scale-slider"
                      type="range"
                      min={50}
                      max={200}
                      step={5}
                      value={Math.round(config.patternScale * 100)}
                      onChange={(e) =>
                        onChangeConfig({ patternScale: Number(e.target.value) / 100 })
                      }
                      className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                    />
                  </div>
                </div>
              )}
            </section>
          </>
        )}

        {activeTab === 'scene' && (
          <>
            {/* HERO & SOCIAL SCENE SETUP */}
            {layout === 'hero' && (
              <>
                <section className="space-y-2.5 border-b border-[#ECEAE3] pb-4">
                  <h2 className="text-xs font-semibold text-[#171816]">Format & Display</h2>
                  <div>
                    <p className="mb-1 text-[11px] text-[#5C5E58]">Aspect Ratio</p>
                    <div
                      role="group"
                      aria-label="Hero and social aspect ratios"
                      className="grid grid-cols-5 gap-1 rounded-lg bg-[#F2F0EA] p-1"
                    >
                      {aspectOrder.map((id) => {
                        const spec = HERO_ASPECT_SPECS[id];
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => onPatchHeroConfig({ aspectRatio: id })}
                            aria-pressed={heroConfig.aspectRatio === id}
                            title={`${spec.label} (${spec.usage})`}
                            className={`rounded-md py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                              heroConfig.aspectRatio === id
                                ? 'bg-white text-[#171816] shadow-xs'
                                : 'text-[#666862] hover:text-[#171816]'
                            }`}
                          >
                            {id}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="mb-1 text-[11px] text-[#5C5E58]">Bottle Arrangement</p>
                    <div
                      role="group"
                      aria-label="Bottle display count"
                      className="grid grid-cols-2 gap-1 rounded-lg bg-[#F2F0EA] p-1"
                    >
                      {bottleModes.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onPatchHeroConfig({ bottleMode: m.id })}
                          aria-pressed={heroConfig.bottleMode === m.id}
                          className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                            heroConfig.bottleMode === m.id
                              ? 'bg-white text-[#171816] shadow-xs'
                              : 'text-[#666862] hover:text-[#171816]'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-0.5">
                    <span className="text-[11px] text-[#5C5E58]">Floor Contact Shadow</span>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeConfig({ studioShadowEnabled: !config.studioShadowEnabled })
                      }
                      aria-pressed={config.studioShadowEnabled}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                        config.studioShadowEnabled
                          ? 'border-[#1F3A28] bg-[#1F3A28]/10 text-[#1F3A28]'
                          : 'border-[#DFDCD3] bg-white text-[#5C5E58]'
                      }`}
                    >
                      {config.studioShadowEnabled ? (
                        <Eye className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <EyeOff className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{config.studioShadowEnabled ? 'Visible' : 'Hidden'}</span>
                    </button>
                  </div>
                </section>

                <section className="space-y-2.5 border-b border-[#ECEAE3] pb-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold text-[#171816]">Room Backdrops</h2>
                    <input
                      ref={heroBgInputRef}
                      type="file"
                      tabIndex={-1}
                      aria-hidden="true"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onUploadHeroReferencePhoto(file);
                        e.currentTarget.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => heroBgInputRef.current?.click()}
                      className="inline-flex items-center gap-1 rounded-md border border-[#DFDCD3] bg-[#FAF9F6] px-2 py-1 text-[11px] font-medium text-[#171816] hover:border-[#BFC0B9]"
                    >
                      <ImagePlus className="h-3 w-3 text-[#1F3A28]" aria-hidden="true" />
                      <span>{customHeroPhotoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {customHeroPhotoUrl && (
                      <button
                        type="button"
                        onClick={onSelectCustomHeroPhoto}
                        aria-pressed={heroConfig.sceneId === 'custom'}
                        className={`flex flex-col overflow-hidden rounded-lg border text-left transition-all ${
                          heroConfig.sceneId === 'custom'
                            ? 'border-[#1F3A28] ring-2 ring-[#1F3A28]/25'
                            : 'border-[#E2DFD6] hover:border-[#BFC0B9]'
                        }`}
                      >
                        <div className="aspect-[16/9] w-full overflow-hidden bg-[#ECEAE3]">
                          <img
                            src={customHeroPhotoUrl}
                            alt="Uploaded reference photo"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="px-2 py-1">
                          <p className="truncate text-[11px] font-semibold text-[#171816]">
                            Your Photo
                          </p>
                          <p className="truncate text-[10px] text-[#666862]">Custom</p>
                        </div>
                      </button>
                    )}

                    {HERO_SCENE_PRESETS.map((scene) => {
                      const isSelected = heroConfig.sceneId === scene.id;
                      return (
                        <button
                          key={scene.id}
                          type="button"
                          onClick={() => onSelectHeroScenePreset(scene)}
                          aria-pressed={isSelected}
                          className={`flex flex-col overflow-hidden rounded-lg border text-left transition-all ${
                            isSelected
                              ? 'border-[#1F3A28] ring-2 ring-[#1F3A28]/25'
                              : 'border-[#E2DFD6] hover:border-[#BFC0B9]'
                          }`}
                        >
                          <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#ECEAE3]">
                            {scene.imageUrl ? (
                              <img
                                src={scene.imageUrl}
                                alt={scene.name}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div
                                className="relative h-full w-full"
                                style={{ background: scene.previewGradient }}
                              >
                                <span className="absolute top-1.5 right-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold text-white">
                                  3D WebGL
                                </span>
                              </div>
                            )}
                          </div>
                          <div className="px-2 py-1">
                            <p className="truncate text-[11px] font-semibold text-[#171816]">
                              {scene.name}
                            </p>
                            <p className="truncate text-[10px] text-[#666862]">{scene.roomType}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {!isNative3DHero && (
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-xs font-semibold text-[#171816]">Clean-Plate Replacer</h2>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleReplaceBrush}
                      aria-pressed={replaceBrushActive}
                      className={`flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                        replaceBrushActive
                          ? 'border-[#9B3B2B] bg-[#9B3B2B] text-white'
                          : 'border-[#DFDCD3] bg-[#FAF9F6] text-[#171816] hover:border-[#BFC0B9]'
                      }`}
                    >
                      <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{replaceBrushActive ? 'Done Erasing' : 'Replace / Erase Old Bottle'}</span>
                    </button>

                    {(replaceBrushActive || heroUndoDepth > 0) && (
                      <div className="space-y-2.5 rounded-lg border border-[#E2DFD6] bg-[#FAF9F6] p-2.5">
                        <div>
                          <div className="flex justify-between text-[11px] text-[#5C5E58]">
                            <label htmlFor="eraser-brush-size">Brush Size</label>
                            <span className="font-mono text-[#171816] tabular-nums">
                              {brushSizePx}px
                            </span>
                          </div>
                          <input
                            id="eraser-brush-size"
                            type="range"
                            min={14}
                            max={90}
                            step={2}
                            value={brushSizePx}
                            onChange={(e) => onChangeBrushSize(Number(e.target.value))}
                            className="mt-1 h-1.5 w-full cursor-pointer accent-[#9B3B2B]"
                          />
                        </div>

                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={onUndoBrush}
                            disabled={heroUndoDepth === 0}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-[#DFDCD3] bg-white px-2 py-1 text-[11px] font-medium text-[#171816] hover:bg-[#F2F0EA] disabled:opacity-45"
                          >
                            <Undo2 className="h-3 w-3" aria-hidden="true" />
                            <span>Undo ({heroUndoDepth})</span>
                          </button>
                          <button
                            type="button"
                            onClick={onRestoreOriginalPhoto}
                            disabled={heroUndoDepth === 0}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-[#DFDCD3] bg-white px-2 py-1 text-[11px] font-medium text-[#5C5E58] hover:text-[#171816] disabled:opacity-45"
                          >
                            <RotateCcw className="h-3 w-3" aria-hidden="true" />
                            <span>Restore</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </section>
                )}
              </>
            )}

            {/* GROUP SCENE COMPOSITION + LAYERS */}
            {layout === 'group' && (
              <>
                <section className="space-y-2.5 border-b border-[#ECEAE3] pb-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-semibold text-[#171816]">Group Composition</h2>
                    <button
                      type="button"
                      onClick={onResetComposition}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5C5E58] hover:text-[#171816]"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      <span>Re-align</span>
                    </button>
                  </div>
                  <div
                    role="group"
                    aria-label="Group scene composition presets"
                    className="grid grid-cols-2 gap-1 rounded-lg bg-[#F2F0EA] p-1"
                  >
                    {compositions.map((comp) => (
                      <button
                        key={comp.id}
                        type="button"
                        onClick={() => onSelectComposition(comp.id)}
                        aria-pressed={groupComposition === comp.id}
                        className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
                          groupComposition === comp.id
                            ? 'bg-white text-[#171816] shadow-xs'
                            : 'text-[#666862] hover:text-[#171816]'
                        }`}
                      >
                        {comp.label}
                      </button>
                    ))}
                  </div>
                </section>

                <section className="space-y-2 border-b border-[#ECEAE3] pb-4">
                  <h2 className="text-xs font-semibold text-[#171816]">
                    Stage Layers ({visibleGroupCount}/{bottles.length})
                  </h2>
                  <div className="space-y-1.5">
                    {bottles.map((b) => {
                      const p = groupPlacements.find((item) => item.bottleId === b.id);
                      const isSelected = selectedBottleId === b.id;
                      const isVisible = p?.visible ?? false;
                      return (
                        <div
                          key={b.id}
                          className={`flex items-center justify-between rounded-lg border px-2 py-1 ${
                            isSelected
                              ? 'border-[#1F3A28] bg-[#1F3A28]/5'
                              : 'border-[#E6E3DA] bg-[#FAF9F6]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onSelectBottle(b.id)}
                            className="flex flex-1 items-center gap-2 text-left text-xs font-medium text-[#171816]"
                          >
                            <span
                              aria-hidden="true"
                              className="h-2.5 w-2.5 rounded-full border border-black/15"
                              style={{ backgroundColor: b.bodyHex }}
                            />
                            <span className="truncate">
                              {b.code}. {b.productTitle}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdatePlacement(b.id, { visible: !isVisible })}
                            aria-label={`${isVisible ? 'Hide' : 'Show'} ${b.productTitle} in group scene`}
                            aria-pressed={isVisible}
                            className="rounded-md p-1 text-[#5C5E58] hover:bg-white hover:text-[#171816]"
                          >
                            {isVisible ? (
                              <Eye className="h-3.5 w-3.5 text-[#1F3A28]" aria-hidden="true" />
                            ) : (
                              <EyeOff className="h-3.5 w-3.5 text-[#9A9C95]" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </>
            )}

            {/* SHARED STUDIO SET + LIGHTING + 3D ANGLE (Visible in Focus/Grid/Lineup/Group) */}
            {layout !== 'hero' && (
              <>
                <section className="space-y-2.5 border-b border-[#ECEAE3] pb-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold text-[#171816]">Studio Set</h2>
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
                      className="inline-flex items-center gap-1 rounded-md border border-[#DFDCD3] bg-white px-2 py-1 text-[11px] font-medium text-[#171816] hover:border-[#BFC0B9]"
                    >
                      <ImagePlus className="h-3 w-3" aria-hidden="true" />
                      <span>{hasCustomStudioBg ? 'Replace BG' : 'Upload BG'}</span>
                    </button>
                  </div>

                  <div
                    role="group"
                    aria-label="Studio backdrop preset"
                    className="grid grid-cols-2 gap-1 rounded-lg bg-[#F2F0EA] p-1"
                  >
                    {studioBackdropOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeConfig({ studioBackdrop: opt.id })}
                        aria-pressed={config.studioBackdrop === opt.id}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
                          config.studioBackdrop === opt.id
                            ? 'bg-white text-[#171816] shadow-xs'
                            : 'text-[#666862] hover:text-[#171816]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
                          style={{ backgroundColor: opt.dot }}
                        />
                        <span className="truncate">{opt.label}</span>
                      </button>
                    ))}
                    <label
                      htmlFor="studio-custom-bg-picker"
                      className={`col-span-2 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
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
                      <span>Custom Background Color</span>
                    </label>
                  </div>
                </section>

                <section className="space-y-3 border-b border-[#ECEAE3] pb-4">
                  <h2 className="text-xs font-semibold text-[#171816]">Cinematic Lighting Environments</h2>
                  <div
                    role="group"
                    aria-label="Cinematic lighting preset"
                    className="grid grid-cols-2 gap-1 rounded-lg bg-[#F2F0EA] p-1"
                  >
                    {[
                      { id: 'minimal-neutral', label: 'Minimal Neutral' },
                      { id: 'nordic-morning', label: 'Nordic Morning' },
                      { id: 'tokyo-moody', label: 'Tokyo Moody Dusk' },
                      { id: 'california-golden', label: 'California Golden' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeConfig({ cinematicPreset: opt.id as CinematicLightingPreset })}
                        aria-pressed={(config.cinematicPreset ?? 'minimal-neutral') === opt.id}
                        className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                          (config.cinematicPreset ?? 'minimal-neutral') === opt.id
                            ? 'bg-white text-[#171816] shadow-xs'
                            : 'text-[#666862] hover:text-[#171816]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </section>

                <section className="space-y-3 border-b border-[#ECEAE3] pb-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold text-[#171816]">
                      Lighting, Shadow & Podium
                    </h2>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeConfig({ studioShadowEnabled: !config.studioShadowEnabled })
                      }
                      aria-pressed={config.studioShadowEnabled}
                      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                        config.studioShadowEnabled
                          ? 'border-[#1F3A28] bg-[#1F3A28]/10 text-[#1F3A28]'
                          : 'border-[#DFDCD3] bg-white text-[#5C5E58]'
                      }`}
                    >
                      {config.studioShadowEnabled ? (
                        <Eye className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <EyeOff className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{config.studioShadowEnabled ? 'Shadow On' : 'Hidden'}</span>
                    </button>
                  </div>
                  <div
                    role="group"
                    aria-label="Studio lighting effect"
                    className="grid grid-cols-2 gap-1 rounded-lg bg-[#F2F0EA] p-1"
                  >
                    {studioEffectOptions.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChangeConfig({ studioEffect: opt.id })}
                        aria-pressed={config.studioEffect === opt.id}
                        className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                          config.studioEffect === opt.id
                            ? 'bg-white text-[#171816] shadow-xs'
                            : 'text-[#666862] hover:text-[#171816]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="shadow-style-select" className="block text-[11px] text-[#5C5E58]">
                        Shadow Style
                      </label>
                      <select
                        id="shadow-style-select"
                        value={config.studioShadowStyle}
                        onChange={(e) =>
                          onChangeConfig({ studioShadowStyle: e.target.value as BottleShadowStyle })
                        }
                        className="mt-1 w-full rounded-md border border-[#DFDCD3] bg-white px-2 py-1 text-[11px] font-medium text-[#171816]"
                      >
                        {shadowStyleOptions.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="podium-material-select" className="block text-[11px] text-[#5C5E58]">
                        Podium Surface
                      </label>
                      <select
                        id="podium-material-select"
                        value={config.podiumMaterial}
                        onChange={(e) =>
                          onChangeConfig({ podiumMaterial: e.target.value as PodiumMaterial })
                        }
                        className="mt-1 w-full rounded-md border border-[#DFDCD3] bg-white px-2 py-1 text-[11px] font-medium text-[#171816]"
                      >
                        {podiumMaterialOptions.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-[11px] text-[#5C5E58]">
                        <label htmlFor="shadow-intensity-slider">Shadow Depth</label>
                        <span className="font-mono tabular-nums">
                          {Math.round(config.studioShadowIntensity * 100)}%
                        </span>
                      </div>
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
                        className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <div className="flex justify-between text-[11px] text-[#5C5E58]">
                          <label htmlFor="floor-reflection-slider">Reflect</label>
                          <span className="font-mono tabular-nums">
                            {Math.round(config.floorReflectivity * 100)}%
                          </span>
                        </div>
                        <input
                          id="floor-reflection-slider"
                          type="range"
                          min={0}
                          max={50}
                          step={2}
                          value={Math.round(config.floorReflectivity * 100)}
                          onChange={(e) =>
                            onChangeConfig({ floorReflectivity: Number(e.target.value) / 100 })
                          }
                          className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-[11px] text-[#5C5E58]">
                          <label htmlFor="light-angle-slider">Light</label>
                          <span className="font-mono tabular-nums">
                            {config.studioLightAngleDeg}°
                          </span>
                        </div>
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
                          className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                        />
                      </div>
                    </div>
                  </div>
                </section>

                {/* 3D Bottle Angle & Position */}
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#171816]">
                      <Box className="h-3.5 w-3.5 text-[#5C5E58]" aria-hidden="true" />
                      <span>Global 3D Angle</span>
                    </h2>
                  </div>

                  <div
                    role="group"
                    aria-label="3D angle presets"
                    className="grid grid-cols-3 gap-1 rounded-lg bg-[#F2F0EA] p-1"
                  >
                    <button
                      type="button"
                      onClick={() => updateTransform(DEFAULT_TRANSFORM)}
                      aria-pressed={
                        transform.rotateDeg === 0 &&
                        transform.posY === 0 &&
                        transform.yawDeg === 0 &&
                        transform.pitchDeg === 0
                      }
                      className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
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
                      className="rounded-md px-2 py-1 text-[11px] font-medium text-[#666862] transition-colors hover:bg-white hover:text-[#171816]"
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
                      className="rounded-md px-2 py-1 text-[11px] font-medium text-[#666862] transition-colors hover:bg-white hover:text-[#171816]"
                    >
                      Floating
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                    <div>
                      <div className="flex justify-between text-[11px] text-[#5C5E58]">
                        <label htmlFor="transform-rotate-slider">Rotate</label>
                        <span className="font-mono tabular-nums">{transform.rotateDeg}°</span>
                      </div>
                      <input
                        id="transform-rotate-slider"
                        type="range"
                        min={-35}
                        max={35}
                        step={1}
                        value={transform.rotateDeg}
                        onChange={(e) => updateTransform({ rotateDeg: Number(e.target.value) })}
                        className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-[#5C5E58]">
                        <label htmlFor="transform-yaw-slider">3D Turn</label>
                        <span className="font-mono tabular-nums">{transform.yawDeg}°</span>
                      </div>
                      <input
                        id="transform-yaw-slider"
                        type="range"
                        min={-40}
                        max={40}
                        step={2}
                        value={transform.yawDeg}
                        onChange={(e) => updateTransform({ yawDeg: Number(e.target.value) })}
                        className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-[#5C5E58]">
                        <label htmlFor="transform-x-slider">X Shift</label>
                        <span className="font-mono tabular-nums">
                          {Math.round(transform.posX * 100)}
                        </span>
                      </div>
                      <input
                        id="transform-x-slider"
                        type="range"
                        min={-18}
                        max={18}
                        step={1}
                        value={Math.round(transform.posX * 100)}
                        onChange={(e) => updateTransform({ posX: Number(e.target.value) / 100 })}
                        className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-[#5C5E58]">
                        <label htmlFor="transform-y-slider">Y Shift</label>
                        <span className="font-mono tabular-nums">
                          {Math.round(transform.posY * 100)}
                        </span>
                      </div>
                      <input
                        id="transform-y-slider"
                        type="range"
                        min={-18}
                        max={12}
                        step={1}
                        value={Math.round(transform.posY * 100)}
                        onChange={(e) => updateTransform({ posY: Number(e.target.value) / 100 })}
                        className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-[#5C5E58]">
                        <label htmlFor="transform-z-slider">Z Scale</label>
                        <span className="font-mono tabular-nums">
                          {transform.posZ.toFixed(2)}×
                        </span>
                      </div>
                      <input
                        id="transform-z-slider"
                        type="range"
                        min={72}
                        max={120}
                        step={2}
                        value={Math.round(transform.posZ * 100)}
                        onChange={(e) => updateTransform({ posZ: Number(e.target.value) / 100 })}
                        className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-[#5C5E58]">
                        <label htmlFor="transform-pitch-slider">Pitch</label>
                        <span className="font-mono tabular-nums">{transform.pitchDeg}°</span>
                      </div>
                      <input
                        id="transform-pitch-slider"
                        type="range"
                        min={-20}
                        max={20}
                        step={2}
                        value={transform.pitchDeg}
                        onChange={(e) => updateTransform({ pitchDeg: Number(e.target.value) })}
                        className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                      />
                    </div>
                  </div>
                </section>
              </>
            )}
          </>
        )}

        {activeTab === 'branding' && (
          <>
            {/* Surface Application & Visibility Toggles */}
            <section className="space-y-2.5 border-b border-[#ECEAE3] pb-4">
              <h2 className="text-xs font-semibold text-[#171816]">Brand Application</h2>
              <div
                role="group"
                aria-label="Application surface"
                className="grid grid-cols-2 gap-1 rounded-lg bg-[#F2F0EA] p-1"
              >
                {surfaceOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeConfig({ surfaceMode: opt.id })}
                    aria-pressed={config.surfaceMode === opt.id}
                    className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors ${
                      config.surfaceMode === opt.id
                        ? 'bg-white text-[#171816] shadow-xs'
                        : 'text-[#666862] hover:text-[#171816]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={onToggleGuides}
                  aria-pressed={showGuides}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                    showGuides
                      ? 'border-[#1F3A28] bg-[#1F3A28]/8 text-[#1F3A28]'
                      : 'border-[#DFDCD3] bg-white text-[#4A4C47] hover:border-[#BFC0B9]'
                  }`}
                >
                  <Ruler className="h-3 w-3" aria-hidden="true" />
                  <span>Guides</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeConfig({ showProductText: !config.showProductText })}
                  aria-pressed={config.showProductText}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                    config.showProductText
                      ? 'border-[#1F3A28] bg-[#1F3A28]/8 text-[#1F3A28]'
                      : 'border-[#DFDCD3] bg-white text-[#4A4C47] hover:border-[#BFC0B9]'
                  }`}
                >
                  <Type className="h-3 w-3" aria-hidden="true" />
                  <span>Copy</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeConfig({ enabled: !config.enabled })}
                  aria-pressed={!config.enabled}
                  className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                    !config.enabled
                      ? 'border-[#171816] bg-[#171816] text-white'
                      : 'border-[#DFDCD3] bg-white text-[#4A4C47] hover:border-[#BFC0B9]'
                  }`}
                >
                  {config.enabled ? (
                    <EyeOff className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{config.enabled ? 'Unbrand' : 'Blank'}</span>
                </button>
              </div>
            </section>

            {/* Logo Library Presets & Quick Orientation Toggle */}
            <section className="space-y-2.5 border-b border-[#ECEAE3] pb-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-[#171816]">Logo Orientation & Style</h2>
                <span className="text-[10px] font-medium text-[#666862]">Any bottle</span>
              </div>

              <div
                role="group"
                aria-label="Logo placement toggle"
                className="grid grid-cols-2 gap-1 rounded-lg bg-[#F2F0EA] p-1"
              >
                {(
                  [
                    { id: 'bottom-small', label: 'Small Bottom Logo' },
                    { id: 'vertical-large', label: 'Vertical Spine Logo' },
                  ] as const
                ).map((modeOpt) => {
                  const isActive =
                    resolveLogoPlacementMode(config) === modeOpt.id &&
                    config.labelLayout !== 'monogram-top' &&
                    config.labelLayout !== 'apothecary-band';
                  return (
                    <button
                      key={modeOpt.id}
                      type="button"
                      onClick={() => onChangeConfig(applyLogoPlacementToggle(modeOpt.id))}
                      aria-pressed={isActive}
                      className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
                        isActive
                          ? 'bg-[#1F3A28] text-white shadow-xs'
                          : 'text-[#5C5E58] hover:bg-white hover:text-[#171816]'
                      }`}
                    >
                      {modeOpt.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() =>
                    onChangeConfig({
                      labelLayout: 'monogram-top',
                      logoRotationDeg: 0,
                      logoWidthRatio: 0.48,
                      logoOffsetXRatio: 0,
                      logoPosYRatio: null,
                    })
                  }
                  aria-pressed={config.labelLayout === 'monogram-top'}
                  className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                    config.labelLayout === 'monogram-top'
                      ? 'border-[#1F3A28] bg-[#1F3A28]/10 text-[#1F3A28]'
                      : 'border-[#DFDCD3] bg-[#FAF9F6] text-[#5C5E58] hover:text-[#171816]'
                  }`}
                >
                  Monogram Crest
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onChangeConfig({
                      labelLayout: 'apothecary-band',
                      logoRotationDeg: 0,
                      logoWidthRatio: 0.44,
                      logoOffsetXRatio: 0,
                      logoPosYRatio: null,
                    })
                  }
                  aria-pressed={config.labelLayout === 'apothecary-band'}
                  className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                    config.labelLayout === 'apothecary-band'
                      ? 'border-[#1F3A28] bg-[#1F3A28]/10 text-[#1F3A28]'
                      : 'border-[#DFDCD3] bg-[#FAF9F6] text-[#5C5E58] hover:text-[#171816]'
                  }`}
                >
                  Apothecary Band
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="logo-rotation-slider">Rotation</label>
                    <span className="font-mono tabular-nums">{config.logoRotationDeg}°</span>
                  </div>
                  <input
                    id="logo-rotation-slider"
                    type="range"
                    min={-180}
                    max={180}
                    step={15}
                    value={config.logoRotationDeg}
                    onChange={(e) => onChangeConfig({ logoRotationDeg: Number(e.target.value) })}
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="logo-offsetx-slider">X Offset</label>
                    <span className="font-mono tabular-nums">
                      {Math.round(config.logoOffsetXRatio * 100)}%
                    </span>
                  </div>
                  <input
                    id="logo-offsetx-slider"
                    type="range"
                    min={-40}
                    max={40}
                    step={2}
                    value={Math.round(config.logoOffsetXRatio * 100)}
                    onChange={(e) => onChangeConfig({ logoOffsetXRatio: Number(e.target.value) / 100 })}
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="text-scale-slider">Text Scale</label>
                    <span className="font-mono tabular-nums">{config.textScale.toFixed(2)}×</span>
                  </div>
                  <input
                    id="text-scale-slider"
                    type="range"
                    min={60}
                    max={160}
                    step={5}
                    value={Math.round(config.textScale * 100)}
                    onChange={(e) => onChangeConfig({ textScale: Number(e.target.value) / 100 })}
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
              </div>
            </section>

            {/* Active Bottle Title, Tagline & Vertical Mark Text */}
            <section className="space-y-2.5 border-b border-[#ECEAE3] pb-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-[#171816]">Bottle Tagline & Copy</h2>
                <span className="truncate font-mono text-[10px] text-[#666862]">
                  {selectedBottle.code}. {selectedBottle.shortName}
                </span>
              </div>

              <div className="space-y-2">
                <div>
                  <label
                    htmlFor="brand-tab-title"
                    className="block text-[11px] font-medium text-[#5C5E58]"
                  >
                    Formula Title
                  </label>
                  <input
                    id="brand-tab-title"
                    type="text"
                    value={selectedBottle.productTitle}
                    onChange={(e) =>
                      onUpdateBottleProps(selectedBottle.id, { productTitle: e.target.value })
                    }
                    className="mt-1 w-full rounded-md border border-[#DFDCD3] bg-white px-2.5 py-1.5 text-xs text-[#171816] focus:border-[#1F3A28] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="brand-tab-tagline"
                    className="block text-[11px] font-medium text-[#5C5E58]"
                  >
                    Tagline / Subtitle
                  </label>
                  <input
                    id="brand-tab-tagline"
                    type="text"
                    value={selectedBottle.productSubtitle}
                    onChange={(e) =>
                      onUpdateBottleProps(selectedBottle.id, { productSubtitle: e.target.value })
                    }
                    className="mt-1 w-full rounded-md border border-[#DFDCD3] bg-white px-2.5 py-1.5 text-xs text-[#171816] focus:border-[#1F3A28] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="brand-tab-spine-copy"
                    className="block text-[11px] font-medium text-[#5C5E58]"
                  >
                    Vertical Spine Copy
                  </label>
                  <input
                    id="brand-tab-spine-copy"
                    type="text"
                    value={config.reusableText}
                    onChange={(e) => onChangeConfig({ reusableText: e.target.value })}
                    className="mt-1 w-full rounded-md border border-[#DFDCD3] bg-white px-2.5 py-1.5 text-xs text-[#171816] focus:border-[#1F3A28] focus:outline-none"
                  />
                </div>
              </div>
            </section>

            {/* Layout, Finish & Ink */}
            <section className="space-y-2.5 border-b border-[#ECEAE3] pb-4">
              <h2 className="text-xs font-semibold text-[#171816]">Label Layout & Finish</h2>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="label-layout-select" className="text-xs text-[#5C5E58]">
                    Layout
                  </label>
                  <select
                    id="label-layout-select"
                    value={config.labelLayout}
                    onChange={(e) => {
                      const val = e.target.value as LabelLayout;
                      onChangeConfig({
                        labelLayout: val,
                        logoOffsetXRatio: 0,
                        logoPosYRatio: null,
                        logoRotationDeg: val === 'iconic-vertical' ? -90 : 0,
                        logoWidthRatio: val === 'iconic-vertical' ? 0.58 : 0.40,
                        textOffsetXRatio: 0,
                        textPosYRatio: null,
                        reusableOffsetXRatio: 0,
                        reusablePosYRatio: null,
                        reusableRotationDeg: val === 'iconic-vertical' ? 0 : 90,
                      });
                    }}
                    className="w-40 rounded-lg border border-[#DFDCD3] bg-white px-2.5 py-1 text-xs font-medium text-[#171816]"
                  >
                    {labelLayoutOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="brand-finish-select" className="text-xs text-[#5C5E58]">
                    Mark Finish
                  </label>
                  <select
                    id="brand-finish-select"
                    value={config.brandFinish}
                    onChange={(e) =>
                      onChangeConfig({ brandFinish: e.target.value as BrandFinish })
                    }
                    className="w-40 rounded-lg border border-[#DFDCD3] bg-white px-2.5 py-1 text-xs font-medium text-[#171816]"
                  >
                    {brandFinishOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="ink-mode-select" className="text-xs text-[#5C5E58]">
                    Ink
                  </label>
                  <select
                    id="ink-mode-select"
                    value={config.inkMode}
                    onChange={(e) => onChangeConfig({ inkMode: e.target.value as InkMode })}
                    className="w-40 rounded-lg border border-[#DFDCD3] bg-white px-2.5 py-1 text-xs font-medium text-[#171816]"
                  >
                    {inkOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="logo-width-slider">Logo Width</label>
                    <span className="font-mono tabular-nums">
                      {Math.round(config.logoWidthRatio * 100)}%
                    </span>
                  </div>
                  <input
                    id="logo-width-slider"
                    type="range"
                    min={24}
                    max={80}
                    step={1}
                    value={Math.round(config.logoWidthRatio * 100)}
                    onChange={(e) =>
                      onChangeConfig({ logoWidthRatio: Number(e.target.value) / 100 })
                    }
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="bottom-offset-slider">Bottom</label>
                    <span className="font-mono tabular-nums">
                      {(config.bottomOffsetRatio * 100).toFixed(0)}%
                    </span>
                  </div>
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
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
              </div>
            </section>

            {/* Free Logo & Copy Placement Anywhere */}
            <section className="space-y-3 border-b border-[#ECEAE3] pb-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-[#171816]">
                  Free Placement & Rotation
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    onChangeConfig({
                      logoOffsetXRatio: 0,
                      logoPosYRatio: null,
                      logoRotationDeg: config.labelLayout === 'iconic-vertical' ? -90 : 0,
                      textOffsetXRatio: 0,
                      textPosYRatio: null,
                      textScale: 1.0,
                      reusableOffsetXRatio: 0,
                      reusablePosYRatio: null,
                      reusableRotationDeg: config.labelLayout === 'iconic-vertical' ? 0 : 90,
                    })
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5C5E58] hover:text-[#171816]"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="free-logo-x">Logo X</label>
                    <span className="font-mono tabular-nums">
                      {Math.round(config.logoOffsetXRatio * 100)}%
                    </span>
                  </div>
                  <input
                    id="free-logo-x"
                    type="range"
                    min={-45}
                    max={45}
                    step={1}
                    value={Math.round(config.logoOffsetXRatio * 100)}
                    onChange={(e) =>
                      onChangeConfig({ logoOffsetXRatio: Number(e.target.value) / 100 })
                    }
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="free-logo-y">Logo Y</label>
                    <span className="font-mono tabular-nums">
                      {Math.round((config.logoPosYRatio ?? defaultLogoY) * 100)}%
                    </span>
                  </div>
                  <input
                    id="free-logo-y"
                    type="range"
                    min={6}
                    max={94}
                    step={1}
                    value={Math.round((config.logoPosYRatio ?? defaultLogoY) * 100)}
                    onChange={(e) =>
                      onChangeConfig({ logoPosYRatio: Number(e.target.value) / 100 })
                    }
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] text-[#5C5E58]">
                  <label htmlFor="free-logo-rot">Logo Rotation</label>
                  <div className="flex items-center gap-1">
                    {[
                      { deg: 0, label: '0°' },
                      { deg: -90, label: '-90°' },
                      { deg: 90, label: '+90°' },
                    ].map((preset) => (
                      <button
                        key={preset.deg}
                        type="button"
                        onClick={() => onChangeConfig({ logoRotationDeg: preset.deg })}
                        aria-pressed={config.logoRotationDeg === preset.deg}
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-medium ${
                          config.logoRotationDeg === preset.deg
                            ? 'bg-[#171816] text-white'
                            : 'bg-[#F2F0EA] text-[#5C5E58] hover:text-[#171816]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                    <span className="ml-1 font-mono text-[#171816] tabular-nums">
                      {config.logoRotationDeg}°
                    </span>
                  </div>
                </div>
                <input
                  id="free-logo-rot"
                  type="range"
                  min={-180}
                  max={180}
                  step={5}
                  value={config.logoRotationDeg}
                  onChange={(e) =>
                    onChangeConfig({ logoRotationDeg: Number(e.target.value) })
                  }
                  className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="free-text-x">Text X</label>
                    <span className="font-mono tabular-nums">
                      {Math.round(config.textOffsetXRatio * 100)}%
                    </span>
                  </div>
                  <input
                    id="free-text-x"
                    type="range"
                    min={-45}
                    max={45}
                    step={1}
                    value={Math.round(config.textOffsetXRatio * 100)}
                    onChange={(e) =>
                      onChangeConfig({ textOffsetXRatio: Number(e.target.value) / 100 })
                    }
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="free-text-y">Text Y</label>
                    <span className="font-mono tabular-nums">
                      {Math.round((config.textPosYRatio ?? 0.14) * 100)}%
                    </span>
                  </div>
                  <input
                    id="free-text-y"
                    type="range"
                    min={4}
                    max={90}
                    step={1}
                    value={Math.round((config.textPosYRatio ?? 0.14) * 100)}
                    onChange={(e) =>
                      onChangeConfig({ textPosYRatio: Number(e.target.value) / 100 })
                    }
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[#5C5E58]">
                    <label htmlFor="free-text-scale">Size</label>
                    <span className="font-mono tabular-nums">
                      {Math.round(config.textScale * 100)}%
                    </span>
                  </div>
                  <input
                    id="free-text-scale"
                    type="range"
                    min={60}
                    max={160}
                    step={5}
                    value={Math.round(config.textScale * 100)}
                    onChange={(e) =>
                      onChangeConfig({ textScale: Number(e.target.value) / 100 })
                    }
                    className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                  />
                </div>
              </div>
            </section>

            {/* REUSABLE BOTTLE Engraving */}
            <section className="space-y-2.5 border-b border-[#ECEAE3] pb-4">
              <h2 className="text-xs font-semibold text-[#171816]">REUSABLE BOTTLE</h2>
              <div
                role="group"
                aria-label="Reusable bottle finish"
                className="grid grid-cols-3 gap-1 rounded-lg bg-[#F2F0EA] p-1"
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
                      className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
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
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                    !config.showReusableText
                      ? 'bg-white text-[#171816] shadow-xs'
                      : 'text-[#666862] hover:text-[#171816]'
                  }`}
                >
                  Off
                </button>
              </div>

              {config.showReusableText && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <div className="flex justify-between text-[11px] text-[#5C5E58]">
                        <label htmlFor="reusable-depth-slider">Depth</label>
                        <span className="font-mono tabular-nums">
                          {Math.round(config.reusableIntensity * 100)}%
                        </span>
                      </div>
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
                        className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-[#5C5E58]">
                        <label htmlFor="reusable-y-slider">Mark Y</label>
                        <span className="font-mono tabular-nums">
                          {Math.round((config.reusablePosYRatio ?? defaultReusableY) * 100)}%
                        </span>
                      </div>
                      <input
                        id="reusable-y-slider"
                        type="range"
                        min={3}
                        max={92}
                        step={1}
                        value={Math.round((config.reusablePosYRatio ?? defaultReusableY) * 100)}
                        onChange={(e) =>
                          onChangeConfig({ reusablePosYRatio: Number(e.target.value) / 100 })
                        }
                        className="mt-1 h-1.5 w-full cursor-pointer accent-[#1F3A28]"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#5C5E58]">Mark Angle</span>
                    <div className="flex items-center gap-1">
                      {[
                        { deg: 90, label: 'Vertical' },
                        { deg: 0, label: 'Flat 0°' },
                      ].map((ang) => (
                        <button
                          key={ang.deg}
                          type="button"
                          onClick={() => onChangeConfig({ reusableRotationDeg: ang.deg })}
                          aria-pressed={config.reusableRotationDeg === ang.deg}
                          className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                            config.reusableRotationDeg === ang.deg
                              ? 'bg-[#171816] text-white'
                              : 'bg-[#F2F0EA] text-[#5C5E58] hover:text-[#171816]'
                          }`}
                        >
                          {ang.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Brand Logo Upload */}
            <section className="space-y-2.5">
              <h2 className="text-xs font-semibold text-[#171816]">Brand Wordmark</h2>
              <div className="flex items-center gap-3 rounded-lg border border-[#E7E4DC] bg-[#FAF9F6] p-2.5">
                <div className="flex h-10 w-14 shrink-0 items-center justify-center rounded-md bg-white p-1.5 border border-[#ECEAE3]">
                  <img
                    src={logoSrc}
                    alt="Active brand logo mark"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div className="flex-1 min-w-0">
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
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#DFDCD3] bg-white px-2.5 py-1.5 text-xs font-medium text-[#171816] hover:border-[#BFC0B9]"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isCustomLogo ? 'Replace Logo' : 'Upload Logo'}</span>
                  </button>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </aside>
  );
};
