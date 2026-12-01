import React, { useCallback, useRef, useState } from 'react';
import {
  BOTTLE_VARIANTS,
  DEFAULT_LOGO_ASPECT_RATIO,
  DEFAULT_LOGO_URL,
  type BottleTone,
  type BottleVariant,
  type ClosureType,
} from './data/bottles';
import { HERO_SCENE_PRESETS, type HeroScenePreset } from './data/heroScenes';
import {
  buildGroupPlacements,
  createCustomBottle,
  DEFAULT_ADJUSTMENT,
  DEFAULT_BRAND_CONFIG,
  type BottleAdjustment,
  type BottleOverride,
  type BrandConfig,
  type CustomBottleInput,
  type GroupBottlePlacement,
  type GroupCompositionId,
} from './utils/mockupGeometry';
import {
  DEFAULT_HERO_STAGE_CONFIG,
  type HeroStageConfig,
} from './utils/heroSocialMath';
import {
  loadImage,
  renderGroupSceneBlob,
  renderHeroSceneBlob,
  renderMockupBlob,
  triggerBlobDownload,
  type ExportRenderOptions,
} from './utils/canvasExporter';
import { Header, type GalleryLayout } from './components/Header';
import { LeftSidebar, type LeftSidebarTab } from './components/LeftSidebar';
import { CenterStagePane } from './components/CenterStagePane';
import { RightSidebar } from './components/RightSidebar';
import { AddBottleModal } from './components/AddBottleModal';

export default function App() {
  const [bottles, setBottles] = useState<BottleVariant[]>(BOTTLE_VARIANTS);
  const [config, setConfig] = useState<BrandConfig>(DEFAULT_BRAND_CONFIG);
  const [logoSrc, setLogoSrc] = useState<string>(DEFAULT_LOGO_URL);
  const [isCustomLogo, setIsCustomLogo] = useState(false);
  const [patternSrc, setPatternSrc] = useState<string | null>(null);
  const [studioBgSrc, setStudioBgSrc] = useState<string | null>(null);
  const [activeGlobalHex, setActiveGlobalHex] = useState<string | null>(null);
  const [isAddBottleOpen, setIsAddBottleOpen] = useState(false);
  const [layout, setLayout] = useState<GalleryLayout>('focus');
  const [leftTab, setLeftTab] = useState<LeftSidebarTab>('vessel');
  const [showGuides, setShowGuides] = useState(false);
  const [selectedBottleId, setSelectedBottleId] = useState<string>(BOTTLE_VARIANTS[0].id);
  const [adjustments, setAdjustments] = useState<Record<string, BottleAdjustment>>({});
  const [bottleOverrides, setBottleOverrides] = useState<Record<string, BottleOverride>>({});
  const [groupComposition, setGroupComposition] = useState<GroupCompositionId>('editorial-lineup');
  const [groupPlacements, setGroupPlacements] = useState<GroupBottlePlacement[]>(() =>
    buildGroupPlacements(BOTTLE_VARIANTS, 'editorial-lineup')
  );
  const [isExportingGroup, setIsExportingGroup] = useState(false);
  const [heroConfig, setHeroConfig] = useState<HeroStageConfig>(DEFAULT_HERO_STAGE_CONFIG);
  const [customHeroBgSrc, setCustomHeroBgSrc] = useState<string | null>(null);
  const [replaceBrushActive, setReplaceBrushActive] = useState(false);
  const [brushSizePx, setBrushSizePx] = useState(38);
  const [heroUndoDepth, setHeroUndoDepth] = useState(0);
  const [resetPlateSignal, setResetPlateSignal] = useState(0);
  const [undoPlateSignal, setUndoPlateSignal] = useState(0);
  const heroWorkingCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isExportingHero, setIsExportingHero] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [exportProgress, setExportProgress] = useState<{ current: number; total: number } | null>(
    null
  );

  const selectedBottle = bottles.find((b) => b.id === selectedBottleId) ?? bottles[0];

  const handleChangeLayout = (nextLayout: GalleryLayout) => {
    setLayout(nextLayout);
    if (nextLayout === 'hero' || nextLayout === 'group') {
      setLeftTab('scene');
    }
    if (nextLayout !== 'hero') {
      setReplaceBrushActive(false);
    }
  };

  const handlePatchConfig = (patch: Partial<BrandConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleUploadLogo = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') return;
      const dataUrl = reader.result;
      try {
        const img = await loadImage(dataUrl);
        const ratio =
          img.naturalWidth > 0 && img.naturalHeight > 0
            ? img.naturalWidth / img.naturalHeight
            : DEFAULT_LOGO_ASPECT_RATIO;
        setLogoSrc(dataUrl);
        setIsCustomLogo(true);
        setConfig((prev) => ({ ...prev, logoAspectRatio: ratio, enabled: true }));
      } catch {
        // Ignore corrupted or un-decodable uploaded image files so current logo stays intact
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadPattern = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      setPatternSrc(reader.result);
      setConfig((prev) => ({ ...prev, patternMode: 'custom' }));
    };
    reader.readAsDataURL(file);
  };

  const handleUploadStudioBg = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      setStudioBgSrc(reader.result);
      setConfig((prev) => ({ ...prev, studioBackdrop: 'custom' }));
    };
    reader.readAsDataURL(file);
  };

  const handleResetAll = () => {
    setBottles(BOTTLE_VARIANTS);
    setConfig(DEFAULT_BRAND_CONFIG);
    setLogoSrc(DEFAULT_LOGO_URL);
    setIsCustomLogo(false);
    setPatternSrc(null);
    setStudioBgSrc(null);
    setActiveGlobalHex(null);
    setAdjustments({});
    setBottleOverrides({});
    setGroupComposition('editorial-lineup');
    setGroupPlacements(buildGroupPlacements(BOTTLE_VARIANTS, 'editorial-lineup'));
    setHeroConfig(DEFAULT_HERO_STAGE_CONFIG);
    setCustomHeroBgSrc(null);
    setReplaceBrushActive(false);
    setShowGuides(false);
    setSelectedBottleId(BOTTLE_VARIANTS[0].id);
  };

  const handleUpdateBottleProps = (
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
  ) => {
    if (patch.bodyHex) {
      setActiveGlobalHex(null);
    }
    setBottles((prev) =>
      prev.map((item) => (item.id === bottleId ? { ...item, ...patch } : item))
    );
  };

  const handleApplyColorToAll = (swatch: { hex: string; name: string; tone: BottleTone }) => {
    setActiveGlobalHex(swatch.hex);
    setBottles((prev) =>
      prev.map((item) => ({
        ...item,
        bodyHex: swatch.hex,
        bodyColorName: swatch.name,
        tone: swatch.tone,
        closureHex: swatch.hex,
      }))
    );
  };

  const handleResetVesselColors = () => {
    setActiveGlobalHex(null);
    setBottles((prev) =>
      prev.map((item) => {
        const orig = BOTTLE_VARIANTS.find((v) => v.id === item.id);
        return orig
          ? {
              ...item,
              bodyHex: orig.bodyHex,
              bodyColorName: orig.bodyColorName,
              tone: orig.tone,
              closureHex: orig.closureHex,
            }
          : item;
      })
    );
  };

  const handleAddBottle = (input: CustomBottleInput) => {
    const newBottle = createCustomBottle(input, bottles);
    const nextBottles = [...bottles, newBottle];
    setBottles(nextBottles);
    setGroupPlacements(buildGroupPlacements(nextBottles, groupComposition));
    setSelectedBottleId(newBottle.id);
    setActiveGlobalHex(null);
  };

  const handleDuplicateBottle = (bottleId: string) => {
    const source = bottles.find((b) => b.id === bottleId);
    if (!source) return;
    const copy = createCustomBottle(
      {
        productTitle: source.productTitle,
        productSubtitle: source.productSubtitle,
        bodyHex: source.bodyHex,
        bodyColorName: source.bodyColorName,
        closureType: source.closureType,
        capacityLabel: source.capacityLabel,
      },
      bottles
    );
    const nextBottles = [...bottles, copy];
    setBottles(nextBottles);
    setGroupPlacements(buildGroupPlacements(nextBottles, groupComposition));
    setSelectedBottleId(copy.id);
  };

  const handleRemoveBottle = (bottleId: string) => {
    if (bottles.length <= 1) return;
    const nextBottles = bottles.filter((b) => b.id !== bottleId);
    setBottles(nextBottles);
    setGroupPlacements(buildGroupPlacements(nextBottles, groupComposition));
    if (selectedBottleId === bottleId && nextBottles[0]) {
      setSelectedBottleId(nextBottles[0].id);
    }
  };

  const handleChangeAdjustment = (bottleId: string, patch: Partial<BottleAdjustment>) => {
    setAdjustments((prev) => ({
      ...prev,
      [bottleId]: {
        ...(prev[bottleId] ?? DEFAULT_ADJUSTMENT),
        ...patch,
      },
    }));
  };

  const handleResetAdjustment = (bottleId: string) => {
    setAdjustments((prev) => {
      const next = { ...prev };
      delete next[bottleId];
      return next;
    });
  };

  const handleApplyToAll = (sourceAdj: BottleAdjustment) => {
    const next: Record<string, BottleAdjustment> = {};
    for (const b of bottles) {
      next[b.id] = { ...sourceAdj };
    }
    setAdjustments(next);
  };

  const handleChangeOverride = (bottleId: string, patch: Partial<BottleOverride>) => {
    setBottleOverrides((prev) => ({
      ...prev,
      [bottleId]: {
        ...(prev[bottleId] ?? {}),
        ...patch,
      },
    }));
  };

  const handleResetOverride = (bottleId: string) => {
    setBottleOverrides((prev) => {
      const next = { ...prev };
      delete next[bottleId];
      return next;
    });
  };

  const handleSelectComposition = (comp: GroupCompositionId) => {
    setGroupComposition(comp);
    setGroupPlacements(buildGroupPlacements(bottles, comp));
  };

  const handleUpdatePlacement = (bottleId: string, patch: Partial<GroupBottlePlacement>) => {
    setGroupPlacements((prev) =>
      prev.map((item) => (item.bottleId === bottleId ? { ...item, ...patch } : item))
    );
  };

  const handleResetComposition = () => {
    setGroupPlacements(buildGroupPlacements(bottles, groupComposition));
  };

  const handleDownloadGroup = async (transparentBg = false) => {
    setIsExportingGroup(true);
    try {
      const blob = await renderGroupSceneBlob(
        bottles,
        groupPlacements,
        logoSrc,
        config,
        adjustments,
        bottleOverrides,
        {
          resolution: config.exportResolution,
          background: transparentBg ? 'transparent' : config.exportBackground,
          patternSrc,
          studioBgSrc,
        }
      );
      const bgPart =
        transparentBg || config.exportBackground === 'transparent' ? '-transparent' : '';
      triggerBlobDownload(
        blob,
        `rill-group-${groupComposition}-${config.exportResolution}${bgPart}.png`
      );
    } finally {
      setIsExportingGroup(false);
    }
  };

  const activeHeroSceneUrl =
    heroConfig.sceneId === 'custom' && customHeroBgSrc
      ? customHeroBgSrc
      : (HERO_SCENE_PRESETS.find((s) => s.id === heroConfig.sceneId)?.imageUrl ?? '');

  const handlePatchHeroConfig = useCallback((patch: Partial<HeroStageConfig>) => {
    setHeroConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSelectHeroScenePreset = (preset: HeroScenePreset) => {
    setReplaceBrushActive(false);
    setHeroConfig((prev) => ({
      ...prev,
      sceneId: preset.id,
      floorY: preset.defaultFloorY,
      anchorX: preset.defaultAnchorX,
      bottleScale: preset.defaultScale,
      lightAngleDeg: preset.defaultLightAngleDeg,
      sceneWarmth: preset.defaultWarmth,
      shadowIntensity: preset.defaultShadowIntensity,
      floorReflectivity: preset.defaultReflectivity,
      heroOverlayTheme: preset.defaultOverlayTheme,
      bgZoom: 1,
      bgPanX: 0,
      bgPanY: 0,
    }));
  };

  const handleUploadHeroReferencePhoto = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      setCustomHeroBgSrc(reader.result);
      setHeroConfig((prev) => ({
        ...prev,
        sceneId: 'custom',
        bgZoom: 1,
        bgPanX: 0,
        bgPanY: 0,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleResetHeroView = () => {
    const preset = HERO_SCENE_PRESETS.find((s) => s.id === heroConfig.sceneId);
    setHeroConfig((prev) => ({
      ...DEFAULT_HERO_STAGE_CONFIG,
      aspectRatio: prev.aspectRatio,
      sceneId: prev.sceneId,
      floorY: preset?.defaultFloorY ?? DEFAULT_HERO_STAGE_CONFIG.floorY,
      anchorX: preset?.defaultAnchorX ?? DEFAULT_HERO_STAGE_CONFIG.anchorX,
      bottleScale: preset?.defaultScale ?? DEFAULT_HERO_STAGE_CONFIG.bottleScale,
      lightAngleDeg: preset?.defaultLightAngleDeg ?? DEFAULT_HERO_STAGE_CONFIG.lightAngleDeg,
      sceneWarmth: preset?.defaultWarmth ?? DEFAULT_HERO_STAGE_CONFIG.sceneWarmth,
      shadowIntensity: preset?.defaultShadowIntensity ?? DEFAULT_HERO_STAGE_CONFIG.shadowIntensity,
      floorReflectivity:
        preset?.defaultReflectivity ?? DEFAULT_HERO_STAGE_CONFIG.floorReflectivity,
      heroOverlayTheme:
        preset?.defaultOverlayTheme ?? DEFAULT_HERO_STAGE_CONFIG.heroOverlayTheme,
    }));
  };

  const handleHeroWorkingCanvasReady = useCallback((canvas: HTMLCanvasElement | null) => {
    heroWorkingCanvasRef.current = canvas;
  }, []);

  const handleExportHero = async (transparentBottlesOnly = false) => {
    setIsExportingHero(true);
    try {
      const blob = await renderHeroSceneBlob(
        bottles,
        selectedBottle.id,
        logoSrc,
        config,
        heroConfig,
        adjustments,
        bottleOverrides,
        {
          resolution: config.exportResolution,
          transparent: transparentBottlesOnly,
          patternSrc,
          bgSource: heroWorkingCanvasRef.current,
          bgSrcUrl: activeHeroSceneUrl,
        }
      );
      const ratioSlug = heroConfig.aspectRatio.replace(':', 'x');
      const transSlug = transparentBottlesOnly ? '-bottles-transparent' : '';
      triggerBlobDownload(
        blob,
        `rill-hero-${heroConfig.sceneId}-${ratioSlug}-${config.exportResolution}${transSlug}.png`
      );
    } finally {
      setIsExportingHero(false);
    }
  };

  const buildExportFilename = (
    bottle: BottleVariant,
    options?: ExportRenderOptions
  ): string => {
    const res = options?.resolution ?? config.exportResolution;
    const bg = options?.background ?? config.exportBackground;
    const brandPart = config.enabled ? 'rill-mockup' : 'unbranded';
    const bgPart = bg === 'transparent' ? '-transparent' : '';
    return `${bottle.code}-${bottle.id}-${brandPart}-${res}${bgPart}.png`;
  };

  const handleDownloadSingle = async (bottle: BottleVariant, options?: ExportRenderOptions) => {
    setDownloadingId(bottle.id);
    try {
      const blob = await renderMockupBlob(
        bottle,
        logoSrc,
        config,
        adjustments[bottle.id] ?? DEFAULT_ADJUSTMENT,
        {
          ...options,
          patternSrc,
          studioBgSrc,
          override: options?.override ?? bottleOverrides[bottle.id],
        }
      );
      triggerBlobDownload(blob, buildExportFilename(bottle, options));
    } finally {
      setDownloadingId(null);
    }
  };

  const handleExportAll = async () => {
    if (exportProgress) return;
    setExportProgress({ current: 0, total: bottles.length });
    try {
      for (let i = 0; i < bottles.length; i++) {
        const bottle = bottles[i];
        setExportProgress({ current: i + 1, total: bottles.length });
        const blob = await renderMockupBlob(
          bottle,
          logoSrc,
          config,
          adjustments[bottle.id] ?? DEFAULT_ADJUSTMENT,
          {
            patternSrc,
            studioBgSrc,
            override: bottleOverrides[bottle.id],
          }
        );
        triggerBlobDownload(blob, buildExportFilename(bottle));
        await new Promise((r) => setTimeout(r, 180));
      }
    } finally {
      setExportProgress(null);
    }
  };

  const nextCode = String(
    bottles.reduce((max, b) => {
      const parsed = parseInt(b.code, 10);
      return Number.isFinite(parsed) ? Math.max(max, parsed) : max;
    }, bottles.length) + 1
  ).padStart(2, '0');

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F5F1] text-[#171816] lg:h-screen lg:overflow-hidden">
      <Header
        bottleCount={bottles.length}
        layout={layout}
        onChangeLayout={handleChangeLayout}
        onOpenAddBottle={() => setIsAddBottleOpen(true)}
        onResetAll={handleResetAll}
        onExportAll={handleExportAll}
        exportProgress={exportProgress}
        exportResolution={config.exportResolution}
      />

      {/* 3-Pane Studio Workbench: Left Settings | Always-Visible Center Stage | Right Colors & Export */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="order-2 flex lg:order-1 lg:h-full">
          <LeftSidebar
            layout={layout}
            activeTab={leftTab}
            onChangeTab={setLeftTab}
            bottles={bottles}
            selectedBottle={selectedBottle}
            onUpdateBottleProps={handleUpdateBottleProps}
            config={config}
            onChangeConfig={handlePatchConfig}
            showGuides={showGuides}
            onToggleGuides={() => setShowGuides((g) => !g)}
            logoSrc={logoSrc}
            isCustomLogo={isCustomLogo}
            onUploadLogo={handleUploadLogo}
            hasCustomPattern={patternSrc !== null}
            onUploadPattern={handleUploadPattern}
            hasCustomStudioBg={studioBgSrc !== null}
            onUploadStudioBg={handleUploadStudioBg}
            activeGlobalHex={activeGlobalHex}
            onApplyColorToAll={handleApplyColorToAll}
            onResetVesselColors={handleResetVesselColors}
            groupComposition={groupComposition}
            groupPlacements={groupPlacements}
            selectedBottleId={selectedBottle.id}
            onSelectComposition={handleSelectComposition}
            onSelectBottle={setSelectedBottleId}
            onUpdatePlacement={handleUpdatePlacement}
            onResetComposition={handleResetComposition}
            heroConfig={heroConfig}
            customHeroPhotoUrl={customHeroBgSrc}
            replaceBrushActive={replaceBrushActive}
            brushSizePx={brushSizePx}
            heroUndoDepth={heroUndoDepth}
            onPatchHeroConfig={handlePatchHeroConfig}
            onSelectHeroScenePreset={handleSelectHeroScenePreset}
            onSelectCustomHeroPhoto={() =>
              setHeroConfig((prev) => ({ ...prev, sceneId: 'custom' }))
            }
            onUploadHeroReferencePhoto={handleUploadHeroReferencePhoto}
            onToggleReplaceBrush={() => setReplaceBrushActive((v) => !v)}
            onChangeBrushSize={setBrushSizePx}
            onUndoBrush={() => setUndoPlateSignal((s) => s + 1)}
            onRestoreOriginalPhoto={() => setResetPlateSignal((s) => s + 1)}
          />
        </div>

        <div className="order-1 flex min-w-0 flex-1 lg:order-2 lg:h-full">
          <CenterStagePane
            layout={layout}
            onChangeLayout={handleChangeLayout}
            bottles={bottles}
            selectedBottle={selectedBottle}
            onSelectBottle={setSelectedBottleId}
            logoSrc={logoSrc}
            patternSrc={patternSrc}
            studioBgSrc={studioBgSrc}
            config={config}
            onChangeConfig={handlePatchConfig}
            adjustments={adjustments}
            overrides={bottleOverrides}
            showGuides={showGuides}
            onToggleGuides={() => setShowGuides((g) => !g)}
            onToggleShadow={() =>
              handlePatchConfig({ studioShadowEnabled: !config.studioShadowEnabled })
            }
            downloadingId={downloadingId}
            onDownloadSingle={handleDownloadSingle}
            groupPlacements={groupPlacements}
            heroConfig={heroConfig}
            activeHeroSceneUrl={activeHeroSceneUrl}
            replaceBrushActive={replaceBrushActive}
            brushSizePx={brushSizePx}
            resetPlateSignal={resetPlateSignal}
            undoPlateSignal={undoPlateSignal}
            onHeroUndoDepthChange={setHeroUndoDepth}
            onHeroWorkingCanvasReady={handleHeroWorkingCanvasReady}
            onPatchHeroConfig={handlePatchHeroConfig}
            onResetHeroView={handleResetHeroView}
          />
        </div>

        <div className="order-3 flex lg:h-full">
          <RightSidebar
            layout={layout}
            bottles={bottles}
            bottle={selectedBottle}
            onSelectBottle={setSelectedBottleId}
            config={config}
            onChangeConfig={handlePatchConfig}
            adjustment={adjustments[selectedBottle.id] ?? DEFAULT_ADJUSTMENT}
            override={bottleOverrides[selectedBottle.id]}
            onChangeOverride={handleChangeOverride}
            onResetOverride={handleResetOverride}
            onChangeAdjustment={handleChangeAdjustment}
            onResetAdjustment={handleResetAdjustment}
            onApplyToAll={handleApplyToAll}
            onUpdateBottleProps={handleUpdateBottleProps}
            onApplyColorToAll={handleApplyColorToAll}
            onDuplicateBottle={handleDuplicateBottle}
            onRemoveBottle={handleRemoveBottle}
            onDownloadSingle={handleDownloadSingle}
            isDownloadingSingle={downloadingId === selectedBottle.id}
            groupPlacements={groupPlacements}
            onUpdatePlacement={handleUpdatePlacement}
            onDownloadGroup={handleDownloadGroup}
            isExportingGroup={isExportingGroup}
            heroConfig={heroConfig}
            onPatchHeroConfig={handlePatchHeroConfig}
            onExportHero={handleExportHero}
            isExportingHero={isExportingHero}
          />
        </div>
      </div>

      <AddBottleModal
        open={isAddBottleOpen}
        nextCode={nextCode}
        onClose={() => setIsAddBottleOpen(false)}
        onAdd={handleAddBottle}
      />
    </div>
  );
}
