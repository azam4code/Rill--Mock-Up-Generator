import type { BottleVariant } from '../data/bottles';
import { clamp, type ExportResolution } from './mockupGeometry';

export type HeroAspectRatioId = '16:9' | '21:9' | '4:5' | '1:1' | '9:16';
export type HeroBottleMode = 'single' | 'duo' | 'trio' | 'ensemble';
export type HeroOverlayAlign = 'left' | 'right' | 'top';
export type HeroOverlayTheme = 'dark' | 'light';

export interface HeroAspectSpec {
  id: HeroAspectRatioId;
  label: string;
  usage: string;
  ratio: number;
  dimensions: Record<ExportResolution, { width: number; height: number }>;
}

export const HERO_ASPECT_SPECS: Record<HeroAspectRatioId, HeroAspectSpec> = {
  '16:9': {
    id: '16:9',
    label: '16:9 Hero',
    usage: 'Website Hero',
    ratio: 16 / 9,
    dimensions: {
      '2k': { width: 2560, height: 1440 },
      '4k': { width: 3840, height: 2160 },
      '6k': { width: 5120, height: 2880 },
      '8k': { width: 7680, height: 4320 },
    },
  },
  '21:9': {
    id: '21:9',
    label: '21:9 Banner',
    usage: 'Wide Storefront',
    ratio: 21 / 9,
    dimensions: {
      '2k': { width: 2520, height: 1080 },
      '4k': { width: 3840, height: 1646 },
      '6k': { width: 5040, height: 2160 },
      '8k': { width: 7560, height: 3240 },
    },
  },
  '4:5': {
    id: '4:5',
    label: '4:5 Social',
    usage: 'Instagram Feed',
    ratio: 4 / 5,
    dimensions: {
      '2k': { width: 1600, height: 2000 },
      '4k': { width: 2400, height: 3000 },
      '6k': { width: 3200, height: 4000 },
      '8k': { width: 4800, height: 6000 },
    },
  },
  '1:1': {
    id: '1:1',
    label: '1:1 Square',
    usage: 'Feed & Carousel',
    ratio: 1,
    dimensions: {
      '2k': { width: 2048, height: 2048 },
      '4k': { width: 3072, height: 3072 },
      '6k': { width: 4096, height: 4096 },
      '8k': { width: 6144, height: 6144 },
    },
  },
  '9:16': {
    id: '9:16',
    label: '9:16 Story',
    usage: 'Reels & Stories',
    ratio: 9 / 16,
    dimensions: {
      '2k': { width: 1440, height: 2560 },
      '4k': { width: 2160, height: 3840 },
      '6k': { width: 2880, height: 5120 },
      '8k': { width: 4320, height: 7680 },
    },
  },
};

export function getHeroExportDimensions(
  aspectRatio: HeroAspectRatioId,
  resolution: ExportResolution
): { width: number; height: number } {
  return HERO_ASPECT_SPECS[aspectRatio].dimensions[resolution];
}

export interface HeroStageConfig {
  aspectRatio: HeroAspectRatioId;
  sceneId: string;
  bottleMode: HeroBottleMode;
  anchorX: number;
  floorY: number;
  bottleScale: number;
  spacing: number;
  rotateDeg: number;
  yawDeg: number;
  pitchDeg: number;
  bgZoom: number;
  bgPanX: number;
  bgPanY: number;
  bgBlurPx: number;
  sceneWarmth: number;
  sceneExposure: number;
  shadowIntensity: number;
  lightAngleDeg: number;
  floorReflectivity: number;
  heroOverlayEnabled: boolean;
  heroOverlayAlign: HeroOverlayAlign;
  heroOverlayTheme: HeroOverlayTheme;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubcopy: string;
  heroCtaText: string;
  bakeOverlayOnExport: boolean;
}

export const DEFAULT_HERO_STAGE_CONFIG: HeroStageConfig = {
  aspectRatio: '16:9',
  sceneId: '3d-plaster-oak',
  bottleMode: 'trio',
  anchorX: 0.56,
  floorY: 0.72,
  bottleScale: 0.96,
  spacing: 0.105,
  rotateDeg: 0,
  yawDeg: 8,
  pitchDeg: 0,
  bgZoom: 1.0,
  bgPanX: 0,
  bgPanY: 0,
  bgBlurPx: 0,
  sceneWarmth: 8,
  sceneExposure: 1.0,
  shadowIntensity: 0.76,
  lightAngleDeg: 38,
  floorReflectivity: 0.08,
  heroOverlayEnabled: false,
  heroOverlayAlign: 'left',
  heroOverlayTheme: 'dark',
  heroEyebrow: 'REFILLABLE BOTANICAL HOME CARE',
  heroHeadline: 'Refillable vessels built for daily rituals.',
  heroSubcopy:
    'Concentrated plant-based formulas housed in permanent tactile vessels for kitchen, bath, and glass.',
  heroCtaText: 'Shop the Collection',
  bakeOverlayOnExport: true,
};

export interface HeroBottleInstance {
  bottle: BottleVariant;
  x: number;
  y: number;
  zScale: number;
  rotateDeg: number;
  yawDeg: number;
}

/**
 * Selects and places 1, 2, 3, or 5 bottles onto the hero/social counter plane
 * centered at (anchorX, floorY), respecting portrait vs landscape aspect ratios.
 */
export function computeHeroBottleInstances(
  bottles: BottleVariant[],
  selectedBottleId: string,
  cfg: HeroStageConfig
): HeroBottleInstance[] {
  if (bottles.length === 0) return [];
  const selectedIdx = Math.max(
    0,
    bottles.findIndex((b) => b.id === selectedBottleId)
  );
  const pickAt = (offset: number) => bottles[(selectedIdx + offset) % bottles.length];

  const isPortrait = cfg.aspectRatio === '4:5' || cfg.aspectRatio === '9:16';
  const isUltraWide = cfg.aspectRatio === '21:9';
  const spreadFactor = isPortrait ? 0.68 : isUltraWide ? 1.15 : 1.0;
  const stepX = clamp(cfg.spacing * spreadFactor, 0.05, 0.24);

  if (cfg.bottleMode === 'single' || bottles.length === 1) {
    return [
      {
        bottle: pickAt(0),
        x: clamp(cfg.anchorX, 0.14, 0.86),
        y: 0,
        zScale: 1.0,
        rotateDeg: cfg.rotateDeg,
        yawDeg: cfg.yawDeg,
      },
    ];
  }

  if (cfg.bottleMode === 'duo') {
    return [
      {
        bottle: pickAt(1),
        x: clamp(cfg.anchorX - stepX * 0.54, 0.12, 0.88),
        y: -0.012,
        zScale: 0.93,
        rotateDeg: cfg.rotateDeg * 0.7,
        yawDeg: clamp(cfg.yawDeg + 10, -45, 45),
      },
      {
        bottle: pickAt(0),
        x: clamp(cfg.anchorX + stepX * 0.54, 0.12, 0.88),
        y: 0.008,
        zScale: 1.0,
        rotateDeg: cfg.rotateDeg,
        yawDeg: clamp(cfg.yawDeg - 8, -45, 45),
      },
    ];
  }

  if (cfg.bottleMode === 'trio') {
    return [
      {
        bottle: pickAt(1),
        x: clamp(cfg.anchorX - stepX * 1.05, 0.1, 0.9),
        y: -0.015,
        zScale: 0.91,
        rotateDeg: cfg.rotateDeg * 0.65,
        yawDeg: clamp(cfg.yawDeg + 14, -45, 45),
      },
      {
        bottle: pickAt(2),
        x: clamp(cfg.anchorX + stepX * 1.05, 0.1, 0.9),
        y: -0.01,
        zScale: 0.94,
        rotateDeg: cfg.rotateDeg * 0.65,
        yawDeg: clamp(cfg.yawDeg - 14, -45, 45),
      },
      {
        bottle: pickAt(0),
        x: clamp(cfg.anchorX, 0.1, 0.9),
        y: 0.012,
        zScale: 1.02,
        rotateDeg: cfg.rotateDeg,
        yawDeg: cfg.yawDeg,
      },
    ];
  }

  // 'ensemble': up to 5 bottles staggered naturally across counter
  const count = Math.min(5, bottles.length);
  const instances: HeroBottleInstance[] = [];
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) - 0.5 : 0;
    const isBack = i % 2 === 1;
    instances.push({
      bottle: bottles[i],
      x: clamp(cfg.anchorX + t * stepX * 3.1, 0.08, 0.92),
      y: isBack ? -0.015 : 0.01,
      zScale: isBack ? 0.91 : 0.99,
      rotateDeg: cfg.rotateDeg * 0.5,
      yawDeg: clamp(cfg.yawDeg - t * 26, -45, 45),
    });
  }
  return instances.sort((a, b) => a.zScale - b.zScale);
}

export interface CoverCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

/**
 * Computes source crop rectangle inside an image of size (imgW x imgH) to fill (destW x destH)
 * with zoom >= 1 and normalized pan offsets [-0.5..0.5].
 */
export function computeCoverCropRect(
  imgW: number,
  imgH: number,
  destW: number,
  destH: number,
  zoom = 1,
  panX = 0,
  panY = 0
): CoverCropRect {
  const safeImgW = Math.max(1, imgW);
  const safeImgH = Math.max(1, imgH);
  const safeDestW = Math.max(1, destW);
  const safeDestH = Math.max(1, destH);
  const z = clamp(zoom, 1, 2.5);

  const imgRatio = safeImgW / safeImgH;
  const destRatio = safeDestW / safeDestH;

  let baseSw = safeImgW;
  let baseSh = safeImgH;
  if (imgRatio > destRatio) {
    baseSw = safeImgH * destRatio;
  } else {
    baseSh = safeImgW / destRatio;
  }

  const sw = baseSw / z;
  const sh = baseSh / z;
  const maxShiftX = Math.max(0, (safeImgW - sw) * 0.5);
  const maxShiftY = Math.max(0, (safeImgH - sh) * 0.5);

  const sx = clamp((safeImgW - sw) * 0.5 + clamp(panX, -1, 1) * maxShiftX, 0, safeImgW - sw);
  const sy = clamp((safeImgH - sh) * 0.5 + clamp(panY, -1, 1) * maxShiftY, 0, safeImgH - sh);

  return { sx, sy, sw, sh };
}

/**
 * Clean-plate texture inpainting for removing existing bottles/clutter from uploaded
 * reference images without requiring an external AI API key.
 * Interpolates masked pixels from horizontal + vertical boundary spans and performs
 * multi-pass Laplacian smoothing inside the masked zone with feathered edges.
 */
export function inpaintRgbaWithMask(
  rgba: Uint8ClampedArray,
  maskAlpha: Uint8ClampedArray,
  width: number,
  height: number,
  passes = 14
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba);
  const total = width * height;
  if (total === 0 || rgba.length < total * 4 || maskAlpha.length < total) {
    return out;
  }

  const mask = new Float32Array(total);
  const workR = new Float32Array(total);
  const workG = new Float32Array(total);
  const workB = new Float32Array(total);
  const maskedIndices: number[] = [];

  for (let i = 0; i < total; i++) {
    const m = maskAlpha[i] / 255;
    mask[i] = m;
    const p = i * 4;
    workR[i] = rgba[p];
    workG[i] = rgba[p + 1];
    workB[i] = rgba[p + 2];
    if (m > 0.04) {
      maskedIndices.push(i);
    }
  }

  if (maskedIndices.length === 0) {
    return out;
  }

  // Pass 1: Seed every masked pixel with weighted horizontal & vertical unmasked boundary spans
  // so countertops, horizontal wall seams, and vertical plaster gradients stay aligned.
  const leftIdx = new Int32Array(total).fill(-1);
  const rightIdx = new Int32Array(total).fill(-1);
  const topIdx = new Int32Array(total).fill(-1);
  const botIdx = new Int32Array(total).fill(-1);

  for (let y = 0; y < height; y++) {
    let lastClean = -1;
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      const idx = rowOff + x;
      if (mask[idx] <= 0.04) lastClean = x;
      leftIdx[idx] = lastClean;
    }
    lastClean = -1;
    for (let x = width - 1; x >= 0; x--) {
      const idx = rowOff + x;
      if (mask[idx] <= 0.04) lastClean = x;
      rightIdx[idx] = lastClean;
    }
  }

  for (let x = 0; x < width; x++) {
    let lastClean = -1;
    for (let y = 0; y < height; y++) {
      const idx = y * width + x;
      if (mask[idx] <= 0.04) lastClean = y;
      topIdx[idx] = lastClean;
    }
    lastClean = -1;
    for (let y = height - 1; y >= 0; y--) {
      const idx = y * width + x;
      if (mask[idx] <= 0.04) lastClean = y;
      botIdx[idx] = lastClean;
    }
  }

  for (const idx of maskedIndices) {
    const x = idx % width;
    const y = Math.floor(idx / width);
    const lx = leftIdx[idx];
    const rx = rightIdx[idx];
    const ty = topIdx[idx];
    const by = botIdx[idx];

    let accR = 0;
    let accG = 0;
    let accB = 0;
    let accW = 0;

    if (lx >= 0 && rx >= 0 && rx > lx) {
      const span = rx - lx;
      const tx = (x - lx) / span;
      const pL = (y * width + lx) * 4;
      const pR = (y * width + rx) * 4;
      const wH = 1.65 / Math.max(4, span * 0.25);
      accR += (rgba[pL] * (1 - tx) + rgba[pR] * tx) * wH;
      accG += (rgba[pL + 1] * (1 - tx) + rgba[pR + 1] * tx) * wH;
      accB += (rgba[pL + 2] * (1 - tx) + rgba[pR + 2] * tx) * wH;
      accW += wH;
    } else if (lx >= 0 || rx >= 0) {
      const sx = lx >= 0 ? lx : rx;
      const p = (y * width + sx) * 4;
      const wH = 0.85;
      accR += rgba[p] * wH;
      accG += rgba[p + 1] * wH;
      accB += rgba[p + 2] * wH;
      accW += wH;
    }

    if (ty >= 0 && by >= 0 && by > ty) {
      const span = by - ty;
      const tY = (y - ty) / span;
      const pT = (ty * width + x) * 4;
      const pB = (by * width + x) * 4;
      const wV = 0.7 / Math.max(4, span * 0.25);
      accR += (rgba[pT] * (1 - tY) + rgba[pB] * tY) * wV;
      accG += (rgba[pT + 1] * (1 - tY) + rgba[pB + 1] * tY) * wV;
      accB += (rgba[pT + 2] * (1 - tY) + rgba[pB + 2] * tY) * wV;
      accW += wV;
    } else if (ty >= 0 || by >= 0) {
      const sy = ty >= 0 ? ty : by;
      const p = (sy * width + x) * 4;
      const wV = 0.4;
      accR += rgba[p] * wV;
      accG += rgba[p + 1] * wV;
      accB += rgba[p + 2] * wV;
      accW += wV;
    }

    if (accW > 0) {
      workR[idx] = accR / accW;
      workG[idx] = accG / accW;
      workB[idx] = accB / accW;
    }
  }

  // Pass 2: Iterative neighborhood smoothing inside mask to eliminate seam ridges
  const nextR = new Float32Array(workR);
  const nextG = new Float32Array(workG);
  const nextB = new Float32Array(workB);

  for (let pass = 0; pass < passes; pass++) {
    for (const idx of maskedIndices) {
      const x = idx % width;
      const y = Math.floor(idx / width);
      let sr = workR[idx] * 0.5;
      let sg = workG[idx] * 0.5;
      let sb = workB[idx] * 0.5;
      let sw = 0.5;

      const neighbors: [number, number, number][] = [
        [x - 1, y, 1.3],
        [x + 1, y, 1.3],
        [x, y - 1, 0.75],
        [x, y + 1, 0.75],
      ];

      for (const [nx, ny, w] of neighbors) {
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          const nIdx = ny * width + nx;
          sr += workR[nIdx] * w;
          sg += workG[nIdx] * w;
          sb += workB[nIdx] * w;
          sw += w;
        }
      }

      nextR[idx] = sr / sw;
      nextG[idx] = sg / sw;
      nextB[idx] = sb / sw;
    }

    for (const idx of maskedIndices) {
      workR[idx] = nextR[idx];
      workG[idx] = nextG[idx];
      workB[idx] = nextB[idx];
    }
  }

  // Blend repaired values smoothly using mask feathering + micro film grain so patch isn't waxy
  for (const idx of maskedIndices) {
    const m = mask[idx];
    const p = idx * 4;
    const hash = ((idx * 2654435761) >>> 24) / 255 - 0.5;
    const grain = hash * 3.5 * m;

    out[p] = clamp(Math.round(rgba[p] * (1 - m) + (workR[idx] + grain) * m), 0, 255);
    out[p + 1] = clamp(Math.round(rgba[p + 1] * (1 - m) + (workG[idx] + grain) * m), 0, 255);
    out[p + 2] = clamp(Math.round(rgba[p + 2] * (1 - m) + (workB[idx] + grain) * m), 0, 255);
  }

  return out;
}
