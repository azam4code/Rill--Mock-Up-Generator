import type { BottleVariant } from '../data/bottles';
import {
  DEFAULT_ADJUSTMENT,
  EXPORT_DIMENSIONS,
  GROUP_EXPORT_DIMENSIONS,
  type BottleAdjustment,
  type BottleOverride,
  type BrandConfig,
  type ExportBackground,
  type ExportResolution,
  type GroupBottlePlacement,
} from './mockupGeometry';
import { getTintedLogoDataUrl, loadImage, renderVesselToCanvas } from './vesselRenderer';
import { renderGroupSceneToCanvas } from './groupSceneRenderer';
import { getHeroExportDimensions, type HeroStageConfig } from './heroSocialMath';
import { renderHeroSceneToCanvas } from './heroSceneRenderer';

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
    loadImage(logoSrc),
    safeLoadOptionalImage(options?.patternSrc),
    safeLoadOptionalImage(options?.studioBgSrc),
  ]);

  if (typeof document !== 'undefined' && document.fonts) {
    await document.fonts.ready;
  }

  const resKey = options?.resolution ?? config.exportResolution;
  const bgMode = options?.background ?? config.exportBackground;
  const { width, height } = EXPORT_DIMENSIONS[resKey];

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  renderVesselToCanvas(canvas, bottle, logoImg, config, adjustment, false, {
    transparent: bgMode === 'transparent',
    patternImg,
    studioBgImg,
    override: options?.override,
  });

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode PNG'));
      },
      'image/png',
      1.0
    );
  });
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
    loadImage(logoSrc),
    safeLoadOptionalImage(options?.patternSrc),
    safeLoadOptionalImage(options?.studioBgSrc),
  ]);

  if (typeof document !== 'undefined' && document.fonts) {
    await document.fonts.ready;
  }

  const resKey = options?.resolution ?? config.exportResolution;
  const bgMode = options?.background ?? config.exportBackground;
  const { width, height } = GROUP_EXPORT_DIMENSIONS[resKey];

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  renderGroupSceneToCanvas(
    canvas,
    bottles,
    placements,
    logoImg,
    config,
    adjustments,
    overrides,
    {
      transparent: bgMode === 'transparent',
      patternImg,
      studioBgImg,
    }
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode Group Scene PNG'));
      },
      'image/png',
      1.0
    );
  });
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
    loadImage(logoSrc),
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
