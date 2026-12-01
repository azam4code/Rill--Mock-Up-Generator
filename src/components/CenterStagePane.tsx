import React, { useCallback, useEffect, useState } from 'react';
import {
  Columns3,
  Download,
  Eye,
  EyeOff,
  Frame,
  Grid2x2,
  Maximize2,
  Move,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { BottleVariant } from '../data/bottles';
import { HERO_SCENE_PRESETS } from '../data/heroScenes';
import {
  applyLogoPlacementToggle,
  clamp,
  computePlacementMetrics,
  DEFAULT_ADJUSTMENT,
  resolveLogoPlacementMode,
  STAGE_ZOOM_LIMITS,
  type BottleAdjustment,
  type BottleOverride,
  type BrandConfig,
  type GroupBottlePlacement,
  type LogoPlacementMode,
} from '../utils/mockupGeometry';
import { HERO_ASPECT_SPECS, type HeroStageConfig } from '../utils/heroSocialMath';
import type { ExportRenderOptions } from '../utils/canvasExporter';
import type { StageInteractionMode } from '../utils/threeStudioEngine';
import type { GalleryLayout } from './Header';
import { BottleStage, type StagePanSignal, type StageZoomSignal } from './BottleStage';
import { GroupSceneStage } from './GroupSceneStage';
import { HeroSocialStage } from './HeroSocialStage';

interface CenterStagePaneProps {
  layout: GalleryLayout;
  onChangeLayout: (layout: GalleryLayout) => void;
  bottles: BottleVariant[];
  selectedBottle: BottleVariant;
  onSelectBottle: (bottleId: string) => void;
  logoSrc: string;
  patternSrc: string | null;
  studioBgSrc: string | null;
  config: BrandConfig;
  onChangeConfig: (patch: Partial<BrandConfig>) => void;
  adjustments: Record<string, BottleAdjustment>;
  overrides: Record<string, BottleOverride>;
  showGuides: boolean;
  onToggleGuides: () => void;
  onToggleShadow: () => void;
  downloadingId: string | null;
  onDownloadSingle: (bottle: BottleVariant, options?: ExportRenderOptions) => Promise<void>;
  // Group scene props
  groupPlacements: GroupBottlePlacement[];
  // Hero & Social props
  heroConfig: HeroStageConfig;
  activeHeroSceneUrl: string;
  replaceBrushActive: boolean;
  brushSizePx: number;
  resetPlateSignal: number;
  undoPlateSignal: number;
  onHeroUndoDepthChange: (depth: number) => void;
  onHeroWorkingCanvasReady: (canvas: HTMLCanvasElement | null) => void;
  onPatchHeroConfig: (patch: { anchorX?: number; floorY?: number }) => void;
  onResetHeroView: () => void;
}

export const CenterStagePane: React.FC<CenterStagePaneProps> = ({
  layout,
  onChangeLayout,
  bottles,
  selectedBottle,
  onSelectBottle,
  logoSrc,
  patternSrc,
  studioBgSrc,
  config,
  onChangeConfig,
  adjustments,
  overrides,
  showGuides,
  onToggleGuides,
  onToggleShadow,
  downloadingId,
  onDownloadSingle,
  groupPlacements,
  heroConfig,
  activeHeroSceneUrl,
  replaceBrushActive,
  brushSizePx,
  resetPlateSignal,
  undoPlateSignal,
  onHeroUndoDepthChange,
  onHeroWorkingCanvasReady,
  onPatchHeroConfig,
  onResetHeroView,
}) => {
  const [cameraResetSignal, setCameraResetSignal] = useState(0);
  const [zoomSignal, setZoomSignal] = useState<StageZoomSignal | null>(null);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [interactionMode, setInteractionMode] = useState<StageInteractionMode>('orbit');
  const [panNorm, setPanNorm] = useState<number>(0);
  const [panSignal, setPanSignal] = useState<StagePanSignal | null>(null);

  useEffect(() => {
    setZoomScale(1);
    setZoomSignal(null);
    setPanNorm(0);
    setPanSignal(null);
    setInteractionMode('orbit');
  }, [layout]);

  const handleSliderZoom = (rawScale: number) => {
    const next = clamp(
      Math.round(rawScale * 100) / 100,
      STAGE_ZOOM_LIMITS.minScale,
      STAGE_ZOOM_LIMITS.maxScale
    );
    setZoomScale(next);
    setZoomSignal((prev) => ({ seq: (prev?.seq ?? 0) + 1, scale: next, immediate: true }));
  };

  const handlePresetZoom = (scale: 1 | 2.5 | 4.5) => {
    setZoomScale(scale);
    setZoomSignal((prev) => ({ seq: (prev?.seq ?? 0) + 1, scale, immediate: false }));
  };

  const handleZoomStep = (stepFactor: number) => {
    setZoomSignal((prev) => ({ seq: (prev?.seq ?? 0) + 1, stepFactor }));
  };

  const handleStageZoomChange = useCallback((nextScale: number) => {
    setZoomScale(nextScale);
  }, []);

  const handleSliderPan = (rawPan: number) => {
    const next = clamp(Math.round(rawPan * 100) / 100, -1, 1);
    setPanNorm(next);
    setPanSignal((prev) => ({ seq: (prev?.seq ?? 0) + 1, panNorm: next, immediate: true }));
  };

  const handlePresetPan = (nextPan: -1 | 0 | 1) => {
    setPanNorm(nextPan);
    setPanSignal((prev) => ({ seq: (prev?.seq ?? 0) + 1, panNorm: nextPan, immediate: false }));
  };

  const handleStagePanChange = useCallback((nextPan: number) => {
    setPanNorm(nextPan);
  }, []);

  const logoPlacementMode: LogoPlacementMode = resolveLogoPlacementMode(config);
  const handleToggleLogoMode = (mode: LogoPlacementMode) => {
    onChangeConfig(applyLogoPlacementToggle(mode));
  };

  const selectedAdj = adjustments[selectedBottle.id] ?? DEFAULT_ADJUSTMENT;
  const selectedOverride = overrides[selectedBottle.id];
  const selectedYaw =
    selectedOverride?.useCustomPose && selectedOverride.transform
      ? selectedOverride.transform.yawDeg
      : config.transform?.yawDeg ?? 0;
  const selectedMetrics = computePlacementMetrics(
    selectedBottle.bounds,
    selectedBottle.tone,
    config,
    selectedAdj,
    896 / 1200,
    selectedYaw
  );

  const materialLabels: Record<BrandConfig['vesselMaterial'], string> = {
    'matte-fiber': 'Matte Fiber',
    'brushed-aluminum': 'Brushed Aluminum',
    'architectural-glass': 'Architectural Glass',
    'satin-ceramic': 'Satin Ceramic',
  };

  const activeHeroPreset = HERO_SCENE_PRESETS.find((s) => s.id === heroConfig.sceneId);
  const heroAspect = HERO_ASPECT_SPECS[heroConfig.aspectRatio];
  const visibleGroupCount = groupPlacements.filter((p) => p.visible).length;

  const mobileModes: { id: GalleryLayout; label: string; icon: React.ReactNode }[] = [
    { id: 'focus', label: 'Bottle', icon: <Maximize2 className="h-3 w-3" aria-hidden="true" /> },
    { id: 'grid', label: 'Grid', icon: <Grid2x2 className="h-3 w-3" aria-hidden="true" /> },
    { id: 'lineup', label: 'Lineup', icon: <Columns3 className="h-3 w-3" aria-hidden="true" /> },
    { id: 'group', label: 'Group', icon: <Sparkles className="h-3 w-3" aria-hidden="true" /> },
    { id: 'hero', label: 'Hero', icon: <Frame className="h-3 w-3" aria-hidden="true" /> },
  ];

  return (
    <main
      id="studio-stage"
      aria-label="Live product stage"
      className="flex min-w-0 flex-1 flex-col bg-[#EAE7DF] lg:h-full"
    >
      {/* Slim Docked Stage Status & Quick Canvas Tools */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#DCD8CE] bg-[#F2F0EA]/95 px-4 py-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {layout === 'hero' ? (
            <>
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#1F3A28]" aria-hidden="true" />
              <span className="truncate text-xs font-semibold text-[#171816]">
                Hero & Social · {activeHeroPreset ? activeHeroPreset.name : 'Custom Photo'}
              </span>
              <span className="hidden truncate text-xs text-[#666862] xl:inline font-mono tabular-nums">
                {heroAspect.label}
              </span>
            </>
          ) : layout === 'group' ? (
            <>
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#1F3A28]" aria-hidden="true" />
              <span className="truncate text-xs font-semibold text-[#171816]">
                Group Scene · {visibleGroupCount} of {bottles.length} Vessels Visible
              </span>
              <span className="hidden truncate text-xs text-[#666862] xl:inline font-mono tabular-nums">
                {materialLabels[config.vesselMaterial]}
              </span>
            </>
          ) : (
            <>
              <span
                aria-hidden="true"
                className="h-3 w-3 shrink-0 rounded-full border border-black/20"
                style={{ backgroundColor: selectedBottle.bodyHex }}
              />
              <span className="truncate text-xs font-semibold text-[#171816]">
                {selectedBottle.code}. {selectedBottle.productTitle} — {selectedBottle.bodyColorName}
              </span>
              <span className="hidden truncate text-xs text-[#666862] xl:inline font-mono tabular-nums">
                {materialLabels[config.vesselMaterial]} · {config.heightMm}×{config.widthMm} mm
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Mobile / Tablet compact view switcher */}
          <div
            role="group"
            aria-label="Mobile view switcher"
            className="flex md:hidden items-center rounded-md bg-[#E4E0D6] p-0.5 mr-1"
          >
            {mobileModes.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeLayout(m.id)}
                aria-pressed={layout === m.id}
                className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium ${
                  layout === m.id ? 'bg-white text-[#171816] shadow-xs' : 'text-[#5C5E58]'
                }`}
              >
                {m.icon}
                <span>{m.label}</span>
              </button>
            ))}
          </div>

          {layout !== 'hero' && (
            <div
              role="group"
              aria-label="Logo orientation quick toggle"
              className="hidden sm:inline-flex items-center rounded-md border border-[#D8D4C9] bg-white p-0.5"
            >
              {(
                [
                  { id: 'bottom-small', label: 'Bottom Logo' },
                  { id: 'vertical-large', label: 'Vertical Logo' },
                ] as const
              ).map((opt) => {
                const active = logoPlacementMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleToggleLogoMode(opt.id)}
                    aria-pressed={active}
                    className={`rounded px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#1F3A28] text-white'
                        : 'text-[#5C5E58] hover:text-[#171816]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleShadow}
            aria-pressed={config.studioShadowEnabled}
            aria-label={config.studioShadowEnabled ? 'Hide bottle shadow' : 'Show bottle shadow'}
            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
              config.studioShadowEnabled
                ? 'border-[#1F3A28] bg-[#1F3A28]/10 text-[#1F3A28]'
                : 'border-[#D8D4C9] bg-white text-[#5C5E58] hover:border-[#BFC0B9]'
            }`}
          >
            {config.studioShadowEnabled ? (
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{config.studioShadowEnabled ? 'Shadow On' : 'No Shadow'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleGuides}
            aria-pressed={showGuides}
            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
              showGuides
                ? 'border-[#1F3A28] bg-[#1F3A28]/10 text-[#1F3A28]'
                : 'border-[#D8D4C9] bg-white text-[#4A4C47] hover:border-[#BFC0B9]'
            }`}
          >
            <Ruler className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Guides</span>
          </button>

          {(layout === 'focus' || layout === 'group') && (
            <button
              type="button"
              onClick={() => {
                setZoomScale(1);
                setPanNorm(0);
                setCameraResetSignal((n) => n + 1);
              }}
              aria-label="Reset 3D camera angle"
              className="inline-flex items-center gap-1 rounded-md border border-[#D8D4C9] bg-white px-2.5 py-1 text-xs font-medium whitespace-nowrap text-[#5C5E58] hover:text-[#171816]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset 3D</span>
            </button>
          )}

          {layout === 'hero' && (
            <button
              type="button"
              onClick={onResetHeroView}
              className="inline-flex items-center gap-1 rounded-md border border-[#D8D4C9] bg-white px-2.5 py-1 text-xs font-medium whitespace-nowrap text-[#5C5E58] hover:text-[#171816]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset View</span>
            </button>
          )}
        </div>
      </div>

      {/* Centered Always-Visible Product Stage */}
      <div className="flex flex-1 min-h-0 flex-col items-center overflow-y-auto p-3 lg:p-4">
        {layout === 'focus' && (
          <div
            className="my-auto flex w-full max-w-[min(432px,max(310px,calc((100vh-248px)*0.746)))] flex-col items-center justify-center"
            data-testid="focus-bottle-stage"
          >
            <div className="relative w-full overflow-hidden rounded-xl border border-[#D7D3C9] bg-[#F5F4F0] shadow-sm">
              <BottleStage
                bottle={selectedBottle}
                logoSrc={logoSrc}
                patternSrc={patternSrc}
                studioBgSrc={studioBgSrc}
                config={config}
                adjustment={selectedAdj}
                override={selectedOverride}
                showGuides={showGuides}
                interactive
                inspectLabel={false}
                cameraResetSignal={cameraResetSignal}
                zoomSignal={zoomSignal}
                onZoomChange={handleStageZoomChange}
                interactionMode={interactionMode}
                panSignal={panSignal}
                onPanChange={handleStagePanChange}
                renderResolution={1200}
              />
            </div>

            <div
              className="mt-2.5 flex w-full flex-col gap-1.5 rounded-lg border border-[#D7D3C9] bg-[#F7F6F2] px-3 py-1.5 shadow-xs"
              data-testid="stage-zoom-bar"
            >
              <div className="flex w-full items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleZoomStep(1.25)}
                  aria-label="Zoom out 3D bottle"
                  className="rounded p-1 text-[#4A4C47] hover:bg-[#EAE6DC] hover:text-[#171816]"
                >
                  <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <label
                  htmlFor="stage-zoom-slider"
                  className="shrink-0 select-none text-[11px] font-medium text-[#5C5E58]"
                >
                  Zoom
                </label>
                <input
                  id="stage-zoom-slider"
                  type="range"
                  min={STAGE_ZOOM_LIMITS.minScale}
                  max={STAGE_ZOOM_LIMITS.maxScale}
                  step={STAGE_ZOOM_LIMITS.step}
                  value={zoomScale}
                  onChange={(e) => handleSliderZoom(parseFloat(e.target.value))}
                  aria-label="3D mockup zoom level"
                  className="h-1.5 min-w-[84px] flex-1 cursor-pointer accent-[#1F3A28]"
                />
                <button
                  type="button"
                  onClick={() => handleZoomStep(0.8)}
                  aria-label="Zoom in closer on bottle"
                  className="rounded p-1 text-[#4A4C47] hover:bg-[#EAE6DC] hover:text-[#171816]"
                >
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span
                  data-testid="stage-zoom-readout"
                  className="w-9 shrink-0 text-right font-mono text-[11px] font-semibold text-[#171816] tabular-nums"
                >
                  {zoomScale.toFixed(1)}×
                </span>
                <div
                  role="group"
                  aria-label="Quick zoom presets"
                  className="hidden sm:inline-flex items-center gap-0.5 border-l border-[#E0DDD3] pl-2"
                >
                  {([1, 2.5, 4.5] as const).map((preset) => {
                    const isActive = Math.abs(zoomScale - preset) < 0.15;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handlePresetZoom(preset)}
                        aria-pressed={isActive}
                        className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums transition-colors ${
                          isActive
                            ? 'bg-[#171816] text-white'
                            : 'text-[#5C5E58] hover:bg-[#EAE6DC] hover:text-[#171816]'
                        }`}
                      >
                        {preset === 1 ? '1×' : `${preset}×`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                className="flex w-full items-center gap-2 border-t border-[#E6E3DA] pt-1.5"
                data-testid="stage-pan-bar"
              >
                <div
                  role="group"
                  aria-label="Drag navigation mode"
                  className="inline-flex shrink-0 items-center rounded bg-[#EAE6DC] p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setInteractionMode('orbit')}
                    aria-pressed={interactionMode === 'orbit'}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                      interactionMode === 'orbit'
                        ? 'bg-white text-[#171816] shadow-xs'
                        : 'text-[#5C5E58] hover:text-[#171816]'
                    }`}
                  >
                    Orbit
                  </button>
                  <button
                    type="button"
                    onClick={() => setInteractionMode('pan')}
                    aria-pressed={interactionMode === 'pan'}
                    className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                      interactionMode === 'pan'
                        ? 'bg-[#1F3A28] text-white shadow-xs'
                        : 'text-[#5C5E58] hover:text-[#171816]'
                    }`}
                  >
                    <Move className="h-2.5 w-2.5" aria-hidden="true" />
                    <span>Pan</span>
                  </button>
                </div>

                <label
                  htmlFor="stage-pan-slider"
                  className="shrink-0 select-none text-[11px] font-medium text-[#5C5E58]"
                >
                  Scan Y
                </label>
                <input
                  id="stage-pan-slider"
                  type="range"
                  min={-1}
                  max={1}
                  step={0.02}
                  value={panNorm}
                  onChange={(e) => handleSliderPan(parseFloat(e.target.value))}
                  aria-label="Scan vertically between bottle base and top closure"
                  className="h-1.5 min-w-[76px] flex-1 cursor-pointer accent-[#1F3A28]"
                />
                <div
                  role="group"
                  aria-label="Quick vertical scan regions"
                  className="inline-flex shrink-0 items-center gap-0.5"
                >
                  {(
                    [
                      { value: -1, label: 'Base' },
                      { value: 0, label: 'Mid' },
                      { value: 1, label: 'Top' },
                    ] as const
                  ).map((region) => {
                    const isActive = Math.abs(panNorm - region.value) < 0.14;
                    return (
                      <button
                        key={region.label}
                        type="button"
                        onClick={() => handlePresetPan(region.value)}
                        aria-pressed={isActive}
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                          isActive
                            ? 'bg-[#171816] text-white'
                            : 'text-[#5C5E58] hover:bg-[#EAE6DC] hover:text-[#171816]'
                        }`}
                      >
                        {region.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-[11px] text-[#5C5E58] font-mono tabular-nums">
              <span>{selectedBottle.productTitle}</span>
              <span aria-hidden="true">·</span>
              <span>Ink: {selectedMetrics.resolvedInkName}</span>
              <span aria-hidden="true">·</span>
              <span>
                Drag to {interactionMode === 'pan' ? 'pan' : 'orbit'} · Wheel to zoom · Shift+Scroll
                or Scan Y for top & base
              </span>
            </div>
          </div>
        )}

        {layout === 'grid' && (
          <div
            className="my-auto grid w-full max-w-[1040px] grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
            data-testid="mockup-grid"
          >
            {bottles.map((bottle) => {
              const adj = adjustments[bottle.id] ?? DEFAULT_ADJUSTMENT;
              const override = overrides[bottle.id];
              const isSelected = bottle.id === selectedBottle.id;
              const isDownloading = downloadingId === bottle.id;

              return (
                <article
                  key={bottle.id}
                  onClick={() => onSelectBottle(bottle.id)}
                  className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-white transition-all duration-150 ${
                    isSelected
                      ? 'border-[#1F3A28] ring-2 ring-[#1F3A28]/20'
                      : 'border-[#D7D3C9] hover:border-[#B6B2A7]'
                  }`}
                >
                  <BottleStage
                    bottle={bottle}
                    logoSrc={logoSrc}
                    patternSrc={patternSrc}
                    studioBgSrc={studioBgSrc}
                    config={config}
                    adjustment={adj}
                    override={override}
                    showGuides={showGuides}
                    renderResolution={640}
                  />

                  <div className="flex flex-1 flex-col justify-between gap-2.5 border-t border-[#ECEAE3] p-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#666862] font-mono tabular-nums">
                        <span>{bottle.code}</span>
                        <span>{bottle.bodyColorName}</span>
                      </div>
                      <h2 className="mt-0.5 truncate text-sm font-semibold text-[#171816]">
                        {bottle.productTitle} — {bottle.name}
                      </h2>
                      <p className="truncate text-[11px] text-[#5C5E58]">
                        {bottle.productSubtitle}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectBottle(bottle.id);
                          onChangeLayout('focus');
                        }}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-[#DFDCD3] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#171816] hover:bg-[#F5F4F0] whitespace-nowrap"
                      >
                        <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                        <span>Inspect</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDownloadSingle(bottle);
                        }}
                        disabled={isDownloading}
                        aria-label={`Download ${bottle.name} PNG`}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded-md bg-[#171816] px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-[#1F3A28] disabled:opacity-60 whitespace-nowrap"
                      >
                        <Download className="h-3 w-3" aria-hidden="true" />
                        <span>{isDownloading ? 'Saving...' : 'Download PNG'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {layout === 'lineup' && (
          <div
            className="my-auto w-full max-w-[1140px] overflow-x-auto rounded-xl border border-[#D7D3C9] bg-white p-4"
            data-testid="mockup-lineup"
          >
            <div className="grid auto-cols-[minmax(168px,1fr)] grid-flow-col gap-3">
              {bottles.map((bottle) => {
                const adj = adjustments[bottle.id] ?? DEFAULT_ADJUSTMENT;
                const isSelected = bottle.id === selectedBottle.id;

                return (
                  <div
                    key={bottle.id}
                    onClick={() => onSelectBottle(bottle.id)}
                    className={`flex cursor-pointer flex-col overflow-hidden rounded-lg border transition-colors ${
                      isSelected ? 'border-[#1F3A28] ring-2 ring-[#1F3A28]/20' : 'border-[#ECEAE3]'
                    }`}
                  >
                    <BottleStage
                      bottle={bottle}
                      logoSrc={logoSrc}
                      patternSrc={patternSrc}
                      studioBgSrc={studioBgSrc}
                      config={config}
                      adjustment={adj}
                      override={overrides[bottle.id]}
                      showGuides={showGuides}
                      renderResolution={480}
                    />
                    <div className="flex flex-col gap-1.5 border-t border-[#ECEAE3] bg-white p-2.5">
                      <p className="font-mono text-[10px] text-[#666862] tabular-nums">
                        {bottle.code} · {bottle.productTitle}
                      </p>
                      <p className="truncate text-xs font-semibold text-[#171816]">
                        {bottle.shortName}
                      </p>
                      <div className="flex items-center gap-1 pt-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectBottle(bottle.id);
                            onChangeLayout('focus');
                          }}
                          className="flex-1 rounded border border-[#DFDCD3] px-2 py-1 text-[11px] font-medium text-[#171816] hover:bg-[#F5F4F0]"
                        >
                          Inspect
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDownloadSingle(bottle);
                          }}
                          aria-label={`Download ${bottle.name} PNG`}
                          className="rounded bg-[#171816] px-2 py-1 text-[11px] font-medium text-white hover:bg-[#1F3A28]"
                        >
                          PNG
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {layout === 'group' && (
          <div className="my-auto w-full max-w-[920px]">
            <GroupSceneStage
              bottles={bottles}
              placements={groupPlacements}
              logoSrc={logoSrc}
              patternSrc={patternSrc}
              studioBgSrc={studioBgSrc}
              config={config}
              adjustments={adjustments}
              overrides={overrides}
              cameraResetSignal={cameraResetSignal}
              zoomSignal={zoomSignal}
              onZoomChange={handleStageZoomChange}
              interactionMode={interactionMode}
              panSignal={panSignal}
              onPanChange={handleStagePanChange}
            />
            <div
              className="mx-auto mt-2.5 flex w-full max-w-[560px] flex-col gap-1.5 rounded-lg border border-[#D7D3C9] bg-[#F7F6F2] px-3 py-1.5 shadow-xs"
              data-testid="stage-zoom-bar"
            >
              <div className="flex w-full items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleZoomStep(1.25)}
                  aria-label="Zoom out 3D group scene"
                  className="rounded p-1 text-[#4A4C47] hover:bg-[#EAE6DC] hover:text-[#171816]"
                >
                  <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <label
                  htmlFor="stage-zoom-slider"
                  className="shrink-0 select-none text-[11px] font-medium text-[#5C5E58]"
                >
                  Zoom
                </label>
                <input
                  id="stage-zoom-slider"
                  type="range"
                  min={STAGE_ZOOM_LIMITS.minScale}
                  max={STAGE_ZOOM_LIMITS.maxScale}
                  step={STAGE_ZOOM_LIMITS.step}
                  value={zoomScale}
                  onChange={(e) => handleSliderZoom(parseFloat(e.target.value))}
                  aria-label="3D mockup zoom level"
                  className="h-1.5 min-w-[120px] flex-1 cursor-pointer accent-[#1F3A28]"
                />
                <button
                  type="button"
                  onClick={() => handleZoomStep(0.8)}
                  aria-label="Zoom in closer on 3D group scene"
                  className="rounded p-1 text-[#4A4C47] hover:bg-[#EAE6DC] hover:text-[#171816]"
                >
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span
                  data-testid="stage-zoom-readout"
                  className="w-10 shrink-0 text-right font-mono text-[11px] font-semibold text-[#171816] tabular-nums"
                >
                  {zoomScale.toFixed(1)}×
                </span>
                <div
                  role="group"
                  aria-label="Quick zoom presets"
                  className="hidden sm:inline-flex items-center gap-0.5 border-l border-[#E0DDD3] pl-2"
                >
                  {([1, 2.5, 4.5] as const).map((preset) => {
                    const isActive = Math.abs(zoomScale - preset) < 0.15;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handlePresetZoom(preset)}
                        aria-pressed={isActive}
                        className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-medium tabular-nums transition-colors ${
                          isActive
                            ? 'bg-[#171816] text-white'
                            : 'text-[#5C5E58] hover:bg-[#EAE6DC] hover:text-[#171816]'
                        }`}
                      >
                        {preset === 1 ? '1×' : `${preset}×`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex w-full items-center gap-2 border-t border-[#E6E3DA] pt-1.5">
                <div
                  role="group"
                  aria-label="Drag navigation mode"
                  className="inline-flex shrink-0 items-center rounded bg-[#EAE6DC] p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setInteractionMode('orbit')}
                    aria-pressed={interactionMode === 'orbit'}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                      interactionMode === 'orbit'
                        ? 'bg-white text-[#171816] shadow-xs'
                        : 'text-[#5C5E58] hover:text-[#171816]'
                    }`}
                  >
                    Orbit
                  </button>
                  <button
                    type="button"
                    onClick={() => setInteractionMode('pan')}
                    aria-pressed={interactionMode === 'pan'}
                    className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                      interactionMode === 'pan'
                        ? 'bg-[#1F3A28] text-white shadow-xs'
                        : 'text-[#5C5E58] hover:text-[#171816]'
                    }`}
                  >
                    <Move className="h-2.5 w-2.5" aria-hidden="true" />
                    <span>Pan</span>
                  </button>
                </div>

                <label
                  htmlFor="stage-group-pan-slider"
                  className="shrink-0 select-none text-[11px] font-medium text-[#5C5E58]"
                >
                  Scan Y
                </label>
                <input
                  id="stage-group-pan-slider"
                  type="range"
                  min={-1}
                  max={1}
                  step={0.02}
                  value={panNorm}
                  onChange={(e) => handleSliderPan(parseFloat(e.target.value))}
                  aria-label="Scan vertically between bottle bases and closures"
                  className="h-1.5 min-w-[90px] flex-1 cursor-pointer accent-[#1F3A28]"
                />
                <div
                  role="group"
                  aria-label="Quick vertical scan regions"
                  className="inline-flex shrink-0 items-center gap-0.5"
                >
                  {(
                    [
                      { value: -1, label: 'Base' },
                      { value: 0, label: 'Mid' },
                      { value: 1, label: 'Top' },
                    ] as const
                  ).map((region) => {
                    const isActive = Math.abs(panNorm - region.value) < 0.14;
                    return (
                      <button
                        key={region.label}
                        type="button"
                        onClick={() => handlePresetPan(region.value)}
                        aria-pressed={isActive}
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                          isActive
                            ? 'bg-[#171816] text-white'
                            : 'text-[#5C5E58] hover:bg-[#EAE6DC] hover:text-[#171816]'
                        }`}
                      >
                        {region.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <p className="mt-2 text-center font-mono text-[11px] text-[#5C5E58]">
              Interactive 3D Group Ensemble · Drag to {interactionMode === 'pan' ? 'pan' : 'orbit'}{' '}
              · Wheel to zoom · Shift+Scroll or Scan Y for top & base
            </p>
          </div>
        )}

        {layout === 'hero' && (
          <div className="my-auto w-full max-w-[940px]">
            <HeroSocialStage
              bottles={bottles}
              selectedBottleId={selectedBottle.id}
              logoSrc={logoSrc}
              patternSrc={patternSrc}
              sceneImageUrl={activeHeroSceneUrl}
              brandConfig={config}
              heroConfig={heroConfig}
              adjustments={adjustments}
              overrides={overrides}
              showGuides={showGuides}
              replaceBrushActive={replaceBrushActive}
              brushSizePx={brushSizePx}
              resetPlateSignal={resetPlateSignal}
              undoPlateSignal={undoPlateSignal}
              onUndoDepthChange={onHeroUndoDepthChange}
              onWorkingCanvasReady={onHeroWorkingCanvasReady}
              onMoveAnchor={onPatchHeroConfig}
            />
          </div>
        )}
      </div>
    </main>
  );
};
