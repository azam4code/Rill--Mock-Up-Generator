import React, { useState } from 'react';
import { Download, SlidersHorizontal } from 'lucide-react';
import {
  BOTTLE_VARIANTS,
  DEFAULT_LOGO_ASPECT_RATIO,
  DEFAULT_LOGO_URL,
  type BottleTone,
  type BottleVariant,
  type ClosureType,
} from './data/bottles';
import {
  computePlacementMetrics,
  createCustomBottle,
  DEFAULT_ADJUSTMENT,
  DEFAULT_BRAND_CONFIG,
  EXPORT_DIMENSIONS,
  type BottleAdjustment,
  type BrandConfig,
  type CustomBottleInput,
} from './utils/mockupGeometry';
import {
  loadImage,
  renderMockupBlob,
  triggerBlobDownload,
  type ExportRenderOptions,
} from './utils/canvasExporter';
import { Header, type ActiveSection } from './components/Header';
import { ControlBar, type GalleryLayout } from './components/ControlBar';
import { BottleStage } from './components/BottleStage';
import { BottleInspector } from './components/BottleInspector';
import { PromptsAndSpecs } from './components/PromptsAndSpecs';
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
  const [layout, setLayout] = useState<GalleryLayout>('grid');
  const [showGuides, setShowGuides] = useState(false);
  const [selectedBottleId, setSelectedBottleId] = useState<string>(BOTTLE_VARIANTS[0].id);
  const [adjustments, setAdjustments] = useState<Record<string, BottleAdjustment>>({});
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [exportProgress, setExportProgress] = useState<{ current: number; total: number } | null>(
    null
  );
  const [activeSection, setActiveSection] = useState<ActiveSection>('lineup');

  const selectedBottle = bottles.find((b) => b.id === selectedBottleId) ?? bottles[0];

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
        setLogoSrc(dataUrl);
        setIsCustomLogo(true);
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
    setBottles((prev) => [...prev, newBottle]);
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
    setBottles((prev) => [...prev, copy]);
    setSelectedBottleId(copy.id);
  };

  const handleRemoveBottle = (bottleId: string) => {
    if (bottles.length <= 1) return;
    setBottles((prev) => {
      const next = prev.filter((b) => b.id !== bottleId);
      if (selectedBottleId === bottleId && next[0]) {
        setSelectedBottleId(next[0].id);
      }
      return next;
    });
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
          }
        );
        triggerBlobDownload(blob, buildExportFilename(bottle));
        await new Promise((r) => setTimeout(r, 180));
      }
    } finally {
      setExportProgress(null);
    }
  };

  const handleNavigate = (section: ActiveSection) => {
    setActiveSection(section);
    const target = document.getElementById(section);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectForInspector = (bottleId: string) => {
    setSelectedBottleId(bottleId);
    handleNavigate('inspector');
  };

  const materialLabels: Record<BrandConfig['vesselMaterial'], string> = {
    'matte-fiber': 'Matte Fiber',
    'brushed-aluminum': 'Brushed Aluminum',
    'architectural-glass': 'Architectural Glass',
    'satin-ceramic': 'Satin Ceramic',
  };

  const nextCode = String(
    bottles.reduce((max, b) => {
      const parsed = parseInt(b.code, 10);
      return Number.isFinite(parsed) ? Math.max(max, parsed) : max;
    }, bottles.length) + 1
  ).padStart(2, '0');

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#171816]">
      <Header
        bottleCount={bottles.length}
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onExportAll={handleExportAll}
        exportProgress={exportProgress}
      />

      <main className="mx-auto max-w-[1360px] px-6 py-8 sm:py-10">
        {/* Compact Studio Hero Summary */}
        <section id="lineup" className="scroll-mt-20 space-y-6">
          <div className="flex flex-col gap-6 border-b border-[#E2DFD6] pb-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-wide text-[#5C5E58]">
                Parametric Studio Vessels · {bottles.length} Active Vessels
              </p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#171816] sm:text-4xl [text-wrap:balance]">
                Unified vessel mockups for the rill collection
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#5C5E58] sm:text-[15px]">
                Apply unified tones or custom hex finishes, add custom bottles, wrap subtle surface
                patterns, and art-direct studio lighting, shadows, and 3D angles across all{' '}
                {bottles.length} bottles.
              </p>
            </div>

            {/* Active Spec Summary Card */}
            <div className="flex items-center gap-4 rounded-xl border border-[#E2DFD6] bg-white px-4 py-3 shrink-0">
              <div className="flex h-12 w-20 items-center justify-center rounded-lg bg-[#F5F4F0] p-2">
                <img
                  src={logoSrc}
                  alt="Active brand logo mark"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
              <div className="text-xs">
                <p className="font-semibold text-[#171816]">
                  {materialLabels[config.vesselMaterial]}
                </p>
                <p className="mt-0.5 text-[#666862] font-mono tabular-nums">
                  {config.heightMm} × {config.widthMm} mm ·{' '}
                  {EXPORT_DIMENSIONS[config.exportResolution].shortLabel} ·{' '}
                  {config.exportBackground === 'transparent' ? 'Transparent' : 'Studio'}
                </p>
              </div>
            </div>
          </div>

          <ControlBar
            bottleCount={bottles.length}
            config={config}
            onChangeConfig={handlePatchConfig}
            layout={layout}
            onChangeLayout={setLayout}
            showGuides={showGuides}
            onToggleGuides={() => setShowGuides((g) => !g)}
            isCustomLogo={isCustomLogo}
            onUploadLogo={handleUploadLogo}
            hasCustomPattern={patternSrc !== null}
            onUploadPattern={handleUploadPattern}
            hasCustomStudioBg={studioBgSrc !== null}
            onUploadStudioBg={handleUploadStudioBg}
            activeGlobalHex={activeGlobalHex}
            onApplyColorToAll={handleApplyColorToAll}
            onResetVesselColors={handleResetVesselColors}
            onOpenAddBottle={() => setIsAddBottleOpen(true)}
            onResetAll={handleResetAll}
          />

          {/* Bottle Mockup Showcase */}
          {layout === 'grid' ? (
            <div
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
              data-testid="mockup-grid"
            >
              {bottles.map((bottle) => {
                const adj = adjustments[bottle.id] ?? DEFAULT_ADJUSTMENT;
                const metrics = computePlacementMetrics(
                  bottle.bounds,
                  bottle.tone,
                  config,
                  adj,
                  896 / 1200,
                  config.transform?.yawDeg ?? 0
                );
                const isSelected = bottle.id === selectedBottle.id;
                const isDownloading = downloadingId === bottle.id;

                return (
                  <article
                    key={bottle.id}
                    className={`group flex flex-col overflow-hidden rounded-xl border bg-white transition-all duration-150 ${
                      isSelected
                        ? 'border-[#1F3A28] ring-1 ring-[#1F3A28]/20'
                        : 'border-[#E2DFD6] hover:border-[#C8C5BB]'
                    }`}
                  >
                    <div className="relative">
                      <BottleStage
                        bottle={bottle}
                        logoSrc={logoSrc}
                        patternSrc={patternSrc}
                        studioBgSrc={studioBgSrc}
                        config={config}
                        adjustment={adj}
                        showGuides={showGuides}
                      />
                    </div>

                    <div className="flex flex-1 flex-col justify-between gap-4 border-t border-[#ECEAE3] p-4 sm:p-5">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs text-[#666862]">
                          <span className="font-mono tabular-nums">
                            {bottle.code} · {config.heightMm} × {config.widthMm} mm
                          </span>
                          <span>{metrics.resolvedInkName}</span>
                        </div>
                        <h2 className="mt-1 text-base font-semibold text-[#171816]">
                          {bottle.productTitle} — {bottle.name}
                        </h2>
                        <p className="mt-0.5 text-xs text-[#5C5E58]">
                          {bottle.productSubtitle} · {bottle.closureName}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleSelectForInspector(bottle.id)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#DFDCD3] bg-white px-3 py-2 text-xs font-medium text-[#171816] transition-colors hover:bg-[#F5F4F0] whitespace-nowrap"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Inspect</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadSingle(bottle)}
                          disabled={isDownloading}
                          aria-label={`Download ${bottle.name} PNG`}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#171816] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1F3A28] disabled:opacity-60 whitespace-nowrap"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isDownloading ? 'Saving...' : 'Download PNG'}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            /* Normalized Scale Lineup Strip (scales cleanly for 6 or more vessels) */
            <div
              className="overflow-x-auto rounded-xl border border-[#E2DFD6] bg-white p-4 sm:p-6"
              data-testid="mockup-lineup"
            >
              <div className="relative grid auto-cols-[minmax(180px,1fr)] grid-flow-col gap-3">
                {bottles.map((bottle) => {
                  const adj = adjustments[bottle.id] ?? DEFAULT_ADJUSTMENT;
                  const isSelected = bottle.id === selectedBottle.id;

                  return (
                    <div
                      key={bottle.id}
                      className={`flex flex-col overflow-hidden rounded-lg border transition-colors ${
                        isSelected ? 'border-[#1F3A28]' : 'border-[#ECEAE3]'
                      }`}
                    >
                      <BottleStage
                        bottle={bottle}
                        logoSrc={logoSrc}
                        patternSrc={patternSrc}
                        studioBgSrc={studioBgSrc}
                        config={config}
                        adjustment={adj}
                        showGuides={showGuides}
                        renderResolution={480}
                      />
                      <div className="flex flex-col gap-2 border-t border-[#ECEAE3] bg-white p-3">
                        <p className="font-mono text-[11px] text-[#666862] tabular-nums">
                          {bottle.code} · {bottle.productTitle}
                        </p>
                        <p className="truncate text-xs font-semibold text-[#171816]">
                          {bottle.shortName}
                        </p>
                        <div className="flex items-center gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => handleSelectForInspector(bottle.id)}
                            className="flex-1 rounded-md border border-[#DFDCD3] px-2 py-1.5 text-[11px] font-medium text-[#171816] hover:bg-[#F5F4F0]"
                          >
                            Inspect
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadSingle(bottle)}
                            aria-label={`Download ${bottle.name} PNG`}
                            className="rounded-md bg-[#171816] px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-[#1F3A28]"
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
        </section>

        {/* Single-Bottle Inspector */}
        <div className="mt-14">
          <BottleInspector
            bottles={bottles}
            bottle={selectedBottle}
            onSelectBottle={setSelectedBottleId}
            logoSrc={logoSrc}
            patternSrc={patternSrc}
            studioBgSrc={studioBgSrc}
            config={config}
            onChangeConfig={handlePatchConfig}
            adjustment={adjustments[selectedBottle.id] ?? DEFAULT_ADJUSTMENT}
            onChangeAdjustment={handleChangeAdjustment}
            onResetAdjustment={handleResetAdjustment}
            onApplyToAll={handleApplyToAll}
            onUpdateBottleProps={handleUpdateBottleProps}
            onApplyColorToAll={handleApplyColorToAll}
            onDuplicateBottle={handleDuplicateBottle}
            onRemoveBottle={handleRemoveBottle}
            showGuides={showGuides}
            onDownloadSingle={handleDownloadSingle}
            isDownloading={downloadingId === selectedBottle.id}
          />
        </div>

        {/* Placement Spec Table & Source Prompts */}
        <div className="mt-14">
          <PromptsAndSpecs
            bottles={bottles}
            config={config}
            adjustments={adjustments}
            onSelectForInspector={handleSelectForInspector}
          />
        </div>
      </main>

      <AddBottleModal
        open={isAddBottleOpen}
        nextCode={nextCode}
        onClose={() => setIsAddBottleOpen(false)}
        onAdd={handleAddBottle}
      />

      <footer className="mt-16 border-t border-[#E2DFD6] bg-white">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-2 px-6 py-6 text-xs text-[#666862] sm:flex-row sm:items-center sm:justify-between">
          <p>rill Packaging Mockup Studio — {bottles.length} Botanical Home Care Vessels</p>
          <p className="font-mono tabular-nums">
            {EXPORT_DIMENSIONS[config.exportResolution].width} ×{' '}
            {EXPORT_DIMENSIONS[config.exportResolution].height} px (
            {config.exportResolution.toUpperCase()}) ·{' '}
            {config.exportBackground === 'transparent' ? 'Transparent PNG' : 'Studio Backdrop'}
          </p>
        </div>
      </footer>
    </div>
  );
}
