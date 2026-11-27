import type { BottleVariant } from '../data/bottles';
import {
  DEFAULT_ADJUSTMENT,
  EXPORT_DIMENSIONS,
  type BottleAdjustment,
  type BrandConfig,
  type ExportBackground,
  type ExportResolution,
} from './mockupGeometry';
import { getTintedLogoDataUrl, loadImage, renderVesselToCanvas } from './vesselRenderer';

export { getTintedLogoDataUrl, loadImage };

export interface ExportRenderOptions {
  resolution?: ExportResolution;
  background?: ExportBackground;
  patternSrc?: string | null;
  studioBgSrc?: string | null;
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
