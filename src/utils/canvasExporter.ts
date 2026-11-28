import type { BottleVariant } from '../data/bottles';
import {
  DEFAULT_ADJUSTMENT,
  type BottleAdjustment,
  type BottleOverride,
  type BrandConfig,
  type ExportBackground,
  type ExportResolution,
  type GroupBottlePlacement,
} from './mockupGeometry';
import { getTintedLogoDataUrl, loadImage } from './vesselRenderer';
import { getHeroExportDimensions, type HeroStageConfig } from './heroSocialMath';
import { renderHeroSceneToCanvas } from './heroSceneRenderer';
import { threeSnapshotEngine } from './threeStudioEngine';

export { getTintedLogoDataUrl, loadImage };

export interface ExportRenderOptions {
  resolution?: ExportResolution;
  background?: ExportBackground;
  patternSrc?: string | null;
  studioBgSrc?: string | null;
  override?: BottleOverride;
}

export interface HeroExportRenderOptions {
  resolution?: ExportResolution;
  transparent?: boolean;
  patternSrc?: string | null;
  bgSource?: HTMLImageElement | HTMLCanvasElement | null;
  bgSrcUrl?: string | null;
}

async function safeLoadOptionalImage(src?: string | null): Promise<HTMLImageElement | null> {
  if (!src) return null;
  try {
    return await loadImage(src);
  } catch {
    return null;
  }
}

export async function renderMockupBlob(
  bottle: BottleVariant,
  logoSrc: string,
  config: BrandConfig,
  adjustment: BottleAdjustment = DEFAULT_ADJUSTMENT,
  options?: ExportRenderOptions
): Promise<Blob> {
  const [logoImg, patternImg, studioBgImg] = await Promise.all([
    safeLoadOptionalImage(logoSrc),
    safeLoadOptionalImage(options?.patternSrc),
    safeLoadOptionalImage(options?.studioBgSrc),
  ]);

  if (typeof document !== 'undefined' && document.fonts) {
    await document.fonts.ready;
  }

  const resKey = options?.resolution ?? config.exportResolution;
  const bgMode = options?.background ?? config.exportBackground;

  return threeSnapshotEngine.renderVesselExportBlob(
    bottle,
    logoImg,
    patternImg,
    studioBgImg,
    config,
    adjustment,
    resKey,
    bgMode,
    options?.override
  );
}

export async function renderGroupSceneBlob(
  bottles: BottleVariant[],
  placements: GroupBottlePlacement[],
  logoSrc: string,
  config: BrandConfig,
  adjustments: Record<string, BottleAdjustment>,
  overrides: Record<string, BottleOverride>,
  options?: ExportRenderOptions
): Promise<Blob> {
  const [logoImg, patternImg, studioBgImg] = await Promise.all([
    safeLoadOptionalImage(logoSrc),
    safeLoadOptionalImage(options?.patternSrc),
    safeLoadOptionalImage(options?.studioBgSrc),
  ]);

  if (typeof document !== 'undefined' && document.fonts) {
    await document.fonts.ready;
  }

  const resKey = options?.resolution ?? config.exportResolution;
  const bgMode = options?.background ?? config.exportBackground;

  return threeSnapshotEngine.renderGroupExportBlob(
    bottles,
    placements,
    logoImg,
    patternImg,
    studioBgImg,
    config,
    adjustments,
    overrides,
    resKey,
    bgMode
  );
}

export async function renderHeroSceneBlob(
  bottles: BottleVariant[],
  selectedBottleId: string,
  logoSrc: string,
  brandConfig: BrandConfig,
  heroConfig: HeroStageConfig,
  adjustments: Record<string, BottleAdjustment>,
  overrides: Record<string, BottleOverride>,
  options?: HeroExportRenderOptions
): Promise<Blob> {
  const [logoImg, patternImg, loadedBg] = await Promise.all([
    safeLoadOptionalImage(logoSrc),
    safeLoadOptionalImage(options?.patternSrc),
    options?.bgSource ? Promise.resolve(null) : safeLoadOptionalImage(options?.bgSrcUrl),
  ]);

  if (typeof document !== 'undefined' && document.fonts) {
    await document.fonts.ready;
  }

  const resKey = options?.resolution ?? brandConfig.exportResolution;
  const { width, height } = getHeroExportDimensions(heroConfig.aspectRatio, resKey);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  renderHeroSceneToCanvas(
    canvas,
    bottles,
    selectedBottleId,
    logoImg,
    brandConfig,
    heroConfig,
    adjustments,
    overrides,
    {
      transparent: options?.transparent ?? false,
      bgSource: options?.bgSource ?? loadedBg,
      patternImg,
      isExport: true,
      showSafeGuides: false,
    }
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode Hero & Social PNG'));
      },
      'image/png',
      1.0
    );
  });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
