import type { BottleTone, BottleVariant, ClosureType, CylinderBounds } from '../data/bottles';
import {
  clamp,
  computeCylinderWarpSlices,
  computeParametricBounds,
  computePlacementMetrics,
  DEFAULT_ADJUSTMENT,
  DEFAULT_TRANSFORM,
  isDrawableImageSource,
  shouldUseAnonymousCors,
  type BottleAdjustment,
  type BottleOverride,
  type BottlePatternMode,
  type BrandConfig,
  type BrandFinish,
  type CinematicLightingPreset,
  type ClosureMaterialMode,
  type CollarAccent,
  type PlacementMetrics,
  type PodiumMaterial,
  type ReusableFinish,
  type ShoulderStyle,
  type StudioBackdropPreset,
  type VesselMaterial,
} from './mockupGeometry';

interface Rgb {
  r: number;
  g: number;
  b: number;
}

const tintedLogoCache = new Map<string, HTMLCanvasElement>();
let fiberPatternCanvas: HTMLCanvasElement | null = null;
let brushedPatternCanvas: HTMLCanvasElement | null = null;
let linenPatternCanvas: HTMLCanvasElement | null = null;
let mineralFleckCanvas: HTMLCanvasElement | null = null;
let oakGrainCanvas: HTMLCanvasElement | null = null;
let travertineCanvas: HTMLCanvasElement | null = null;

function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 213, g: 205, b: 192 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbStr(c: Rgb, a = 1): string {
  return `rgba(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)}, ${a})`;
}

function mixRgb(a: Rgb, b: Rgb, t: number): Rgb {
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  };
}

function adjustLightness(c: Rgb, factor: number): Rgb {
  if (factor >= 0) {
    return mixRgb(c, { r: 255, g: 255, b: 255 }, Math.min(1, factor));
  }
  return mixRgb(c, { r: 10, g: 12, b: 10 }, Math.min(1, -factor));
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const trimmed = src?.trim() ?? '';
    if (!trimmed) {
      reject(new Error('Image source is empty'));
      return;
    }

    const img = new Image();
    const origin = typeof window !== 'undefined' ? window.location.origin : undefined;
    if (shouldUseAnonymousCors(trimmed, origin)) {
      img.crossOrigin = 'anonymous';
    }

    let settled = false;
    const finalize = async () => {
      if (settled) return;
      if (!isDrawableImageSource(img)) {
        settled = true;
        reject(new Error(`Image loaded in broken state: ${trimmed}`));
        return;
      }
      if (typeof img.decode === 'function') {
        try {
          await img.decode();
        } catch {
          settled = true;
          reject(new Error(`Image failed to decode: ${trimmed}`));
          return;
        }
      }
      if (!isDrawableImageSource(img)) {
        settled = true;
        reject(new Error(`Image decoded in broken state: ${trimmed}`));
        return;
      }
      settled = true;
      resolve(img);
    };

    img.onload = () => {
      void finalize();
    };
    img.onerror = () => {
      if (settled) return;
      settled = true;
      reject(new Error(`Failed to load image: ${trimmed}`));
    };
    img.src = trimmed;
    if (img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
      void finalize();
    }
  });
}

function getFiberNoiseCanvas(): HTMLCanvasElement {
  if (fiberPatternCanvas) return fiberPatternCanvas;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(256, 256);
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let i = 0; i < img.data.length; i += 4) {
      const v = rand() > 0.5 ? 246 : 20;
      const a = Math.round(rand() * 14);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = a;
    }
    ctx.putImageData(img, 0, 0);
  }
  fiberPatternCanvas = c;
  return c;
}

function getBrushedMetalCanvas(): HTMLCanvasElement {
  if (brushedPatternCanvas) return brushedPatternCanvas;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    let seed = 97;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let y = 0; y < 256; y++) {
      const light = rand() > 0.48;
      const alpha = (0.012 + rand() * 0.044).toFixed(3);
      ctx.fillStyle = light ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
      ctx.fillRect(0, y, 256, 1);
    }
  }
  brushedPatternCanvas = c;
  return c;
}

function getLinenPatternCanvas(): HTMLCanvasElement {
  if (linenPatternCanvas) return linenPatternCanvas;
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 96; x += 6) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, 96);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(20,22,18,0.16)';
    for (let y = 0; y < 96; y += 6) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(96, y + 0.5);
      ctx.stroke();
    }
  }
  linenPatternCanvas = c;
  return c;
}

function getMineralFleckCanvas(): HTMLCanvasElement {
  if (mineralFleckCanvas) return mineralFleckCanvas;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const palette = [
      'rgba(32, 36, 30, 0.34)',
      'rgba(92, 86, 74, 0.28)',
      'rgba(255, 252, 244, 0.36)',
      'rgba(62, 74, 60, 0.26)',
    ];
    for (let i = 0; i < 160; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const r = 1.1 + rand() * 3.6;
      ctx.fillStyle = palette[i % palette.length];
      ctx.beginPath();
      const sides = 4 + Math.floor(rand() * 3);
      for (let s = 0; s < sides; s++) {
        const ang = (s / sides) * Math.PI * 2 + rand() * 0.4;
        const rad = r * (0.6 + rand() * 0.6);
        const px = x + Math.cos(ang) * rad;
        const py = y + Math.sin(ang) * rad;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
  mineralFleckCanvas = c;
  return c;
}

function getTravertineTextureCanvas(): HTMLCanvasElement {
  if (travertineCanvas) return travertineCanvas;
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 180;
  const ctx = c.getContext('2d');
  if (ctx) {
    let seed = 313;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    // Subtle organic sediment bands & porous stone pits
    for (let i = 0; i < 26; i++) {
      const y = rand() * 180;
      const h = 1.5 + rand() * 5;
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(255, 250, 240, ${(0.08 + rand() * 0.14).toFixed(2)})`
          : `rgba(110, 92, 68, ${(0.06 + rand() * 0.1).toFixed(2)})`;
      ctx.fillRect(0, y, 320, h);
    }
    for (let i = 0; i < 140; i++) {
      const x = rand() * 320;
      const y = rand() * 180;
      const w = 2 + rand() * 12;
      const h = 0.8 + rand() * 2;
      ctx.fillStyle = `rgba(88, 72, 54, ${(0.08 + rand() * 0.14).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  travertineCanvas = c;
  return c;
}

function getOakGrainCanvas(): HTMLCanvasElement {
  if (oakGrainCanvas) return oakGrainCanvas;
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 180;
  const ctx = c.getContext('2d');
  if (ctx) {
    let seed = 881;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    for (let y = 0; y < 180; y += 3) {
      const alpha = (0.04 + rand() * 0.11).toFixed(3);
      ctx.strokeStyle = rand() > 0.35 ? `rgba(74, 48, 24, ${alpha})` : `rgba(245, 224, 194, ${alpha})`;
      ctx.lineWidth = 0.9 + rand() * 1.3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(100, y + (rand() - 0.5) * 4, 220, y + (rand() - 0.5) * 4, 320, y);
      ctx.stroke();
    }
  }
  oakGrainCanvas = c;
  return c;
}

export function buildTintedLogoCanvas(
  logoImg: HTMLImageElement,
  hex: string,
  maxWidth = 1400
): HTMLCanvasElement | null {
  if (!isDrawableImageSource(logoImg)) {
    return null;
  }

  const key = `${logoImg.src}::${hex}::${maxWidth}`;
  const cached = tintedLogoCache.get(key);
  if (cached) return cached;

  const scale = Math.min(1, maxWidth / Math.max(1, logoImg.naturalWidth));
  const w = Math.max(1, Math.round(logoImg.naturalWidth * scale));
  const h = Math.max(1, Math.round(logoImg.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let imgData: ImageData;
  try {
    ctx.drawImage(logoImg, 0, 0, w, h);
    imgData = ctx.getImageData(0, 0, w, h);
  } catch {
    return null;
  }
  const data = imgData.data;

  let hasTransparency = false;
  for (let i = 3; i < data.length; i += 16) {
    if (data[i] < 245) {
      hasTransparency = true;
      break;
    }
  }

  const target = hexToRgb(hex);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];

      let outAlpha = a;
      if (!hasTransparency) {
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const derivedAlpha = Math.round(Math.max(0, Math.min(1, (0.9 - lum) / 0.45)) * 255);
        outAlpha = Math.round((a / 255) * derivedAlpha);
      }

      if (outAlpha === 0) {
        data[i + 3] = 0;
        continue;
      }

      data[i] = target.r;
      data[i + 1] = target.g;
      data[i + 2] = target.b;
      data[i + 3] = outAlpha;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  tintedLogoCache.set(key, canvas);
  return canvas;
}

export async function getTintedLogoDataUrl(logoSrc: string, hex: string): Promise<string> {
  const img = await loadImage(logoSrc);
  const canvas = buildTintedLogoCanvas(img, hex, 1200);
  if (!canvas) {
    throw new Error(`Unable to tint logo image: ${logoSrc}`);
  }
  return canvas.toDataURL('image/png');
}

export interface BackdropPalette {
  wallTop: string;
  wallHorizon: string;
  floorNear: string;
  floorFront: string;
  horizonSharpness: number;
  plinthColor: string;
  plinthEdge: string;
  bounceTint: string;
  isDark: boolean;
}

export function resolveBackdropPalette(
  preset: StudioBackdropPreset,
  customHex: string,
  cinematicPreset?: CinematicLightingPreset
): BackdropPalette {
  let basePalette: BackdropPalette;
  switch (preset) {
    case 'two-tone':
      basePalette = {
        wallTop: '#EAE3D6',
        wallHorizon: '#DDD4C3',
        floorNear: '#C8B9A2',
        floorFront: '#D8CEBC',
        horizonSharpness: 0.9,
        plinthColor: '#D6CCB9',
        plinthEdge: '#B8AA93',
        bounceTint: '#DFD2BC',
        isDark: false,
      };
      break;
    case 'limestone':
      basePalette = {
        wallTop: '#E5DCCD',
        wallHorizon: '#D4C7B2',
        floorNear: '#C5B69D',
        floorFront: '#DBD0BE',
        horizonSharpness: 0.58,
        plinthColor: '#D4C8B4',
        plinthEdge: '#B2A48D',
        bounceTint: '#E6D6BC',
        isDark: false,
      };
      break;
    case 'slate-plinth':
      basePalette = {
        wallTop: '#E4E7EA',
        wallHorizon: '#D4D8DD',
        floorNear: '#C3C8CE',
        floorFront: '#D4D8DD',
        horizonSharpness: 0.85,
        plinthColor: '#CBD0D6',
        plinthEdge: '#AEB4BC',
        bounceTint: '#DCE4EE',
        isDark: false,
      };
      break;
    case 'botanical-olive':
      basePalette = {
        wallTop: '#C5CCB8',
        wallHorizon: '#B2BBA4',
        floorNear: '#C9C4B4',
        floorFront: '#DBD6C8',
        horizonSharpness: 0.72,
        plinthColor: '#C5C7B8',
        plinthEdge: '#9EA391',
        bounceTint: '#C8D3B8',
        isDark: false,
      };
      break;
    case 'obsidian':
      basePalette = {
        wallTop: '#2E312F',
        wallHorizon: '#1D1F1E',
        floorNear: '#161817',
        floorFront: '#222523',
        horizonSharpness: 0.78,
        plinthColor: '#2B2E2C',
        plinthEdge: '#151716',
        bounceTint: '#8FA396',
        isDark: true,
      };
      break;
    case 'custom': {
      const base = hexToRgb(customHex);
      const lum = (0.299 * base.r + 0.587 * base.g + 0.114 * base.b) / 255;
      basePalette = {
        wallTop: rgbStr(adjustLightness(base, 0.12)),
        wallHorizon: rgbStr(base),
        floorNear: rgbStr(adjustLightness(base, -0.14)),
        floorFront: rgbStr(adjustLightness(base, -0.04)),
        horizonSharpness: 0.78,
        plinthColor: rgbStr(adjustLightness(base, -0.06)),
        plinthEdge: rgbStr(adjustLightness(base, -0.24)),
        bounceTint: rgbStr(adjustLightness(base, 0.18)),
        isDark: lum < 0.32,
      };
      break;
    }
    case 'minimal':
    default:
      basePalette = {
        wallTop: '#F5F4F0',
        wallHorizon: '#EEEDE8',
        floorNear: '#EAE9E3',
        floorFront: '#F4F3EE',
        horizonSharpness: 0.16,
        plinthColor: '#E8E5DC',
        plinthEdge: '#D2CEC3',
        bounceTint: '#F4F1E8',
        isDark: false,
      };
      break;
  }

  if (cinematicPreset === 'nordic-morning') {
    return {
      wallTop: '#E6EEF4',
      wallHorizon: '#D6E2EC',
      floorNear: '#C0D2E0',
      floorFront: '#D0DFEE',
      horizonSharpness: 0.72,
      plinthColor: '#C8D6E4',
      plinthEdge: '#9AB4C8',
      bounceTint: '#E2EAF2',
      isDark: false,
    };
  }
  if (cinematicPreset === 'tokyo-moody') {
    return {
      wallTop: '#1E2824',
      wallHorizon: '#141C18',
      floorNear: '#0E1412',
      floorFront: '#18201C',
      horizonSharpness: 0.84,
      plinthColor: '#1A2420',
      plinthEdge: '#0A0F0D',
      bounceTint: '#58A892',
      isDark: true,
    };
  }
  if (cinematicPreset === 'california-golden') {
    return {
      wallTop: '#F4EAD8',
      wallHorizon: '#E8D6B8',
      floorNear: '#D2B894',
      floorFront: '#E0CCAB',
      horizonSharpness: 0.65,
      plinthColor: '#E2CEB0',
      plinthEdge: '#B89B72',
      bounceTint: '#F6E4C4',
      isDark: false,
    };
  }

  return basePalette;
}

function drawArchitecturalPodium(
  ctx: CanvasRenderingContext2D,
  slabLeft: number,
  slabW: number,
  slabTopY: number,
  slabTopDepth: number,
  slabFrontH: number,
  podiumMaterial: PodiumMaterial,
  palette: BackdropPalette,
  resScale: number
): void {
  const matStyle = (() => {
    switch (podiumMaterial) {
      case 'oak':
        return {
          deckTop: '#DFC7A7',
          deckBot: '#C9AD87',
          faceL: '#9B7B54',
          faceMid: '#BD9B72',
          faceR: '#8B6D49',
          rim: 'rgba(255, 244, 224, 0.42)',
        };
      case 'basalt':
        return {
          deckTop: '#3C3F3E',
          deckBot: '#292B2A',
          faceL: '#1B1D1C',
          faceMid: '#2D302E',
          faceR: '#161817',
          rim: 'rgba(220, 230, 225, 0.24)',
        };
      case 'concrete':
        return {
          deckTop: '#DEDFE0',
          deckBot: '#C8CBCE',
          faceL: '#A4A8AD',
          faceMid: '#BFC3C7',
          faceR: '#989CA1',
          rim: 'rgba(255, 255, 255, 0.48)',
        };
      case 'travertine':
      default:
        return {
          deckTop: palette.isDark ? '#4B453C' : '#E9DEC9',
          deckBot: palette.isDark ? '#38332C' : '#D5C6AE',
          faceL: palette.isDark ? '#2B2620' : '#B6A389',
          faceMid: palette.isDark ? '#3E372F' : '#CEBEA4',
          faceR: palette.isDark ? '#24201B' : '#A8957B',
          rim: palette.isDark ? 'rgba(245, 232, 208, 0.2)' : 'rgba(255, 252, 244, 0.5)',
        };
    }
  })();

  ctx.save();

  // Floor contact ambient occlusion under plinth
  const plinthBotY = slabTopY + slabTopDepth * 0.55 + slabFrontH;
  const underGrad = ctx.createLinearGradient(0, plinthBotY, 0, plinthBotY + slabFrontH * 0.9);
  underGrad.addColorStop(0, 'rgba(12, 14, 12, 0.34)');
  underGrad.addColorStop(0.5, 'rgba(12, 14, 12, 0.12)');
  underGrad.addColorStop(1, 'rgba(12, 14, 12, 0)');
  ctx.fillStyle = underGrad;
  ctx.fillRect(slabLeft - slabW * 0.06, plinthBotY, slabW * 1.12, slabFrontH * 0.9);

  // Perspective deck surface
  const deckInset = Math.min(slabW * 0.1, slabTopDepth * 1.15);
  const deckTopY = slabTopY - slabTopDepth * 0.45;
  const deckBotY = slabTopY + slabTopDepth * 0.55;

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(slabLeft + deckInset, deckTopY);
  ctx.lineTo(slabLeft + slabW - deckInset, deckTopY);
  ctx.lineTo(slabLeft + slabW, deckBotY);
  ctx.lineTo(slabLeft, deckBotY);
  ctx.closePath();
  ctx.clip();

  const deckGrad = ctx.createLinearGradient(0, deckTopY, 0, deckBotY);
  deckGrad.addColorStop(0, matStyle.deckTop);
  deckGrad.addColorStop(1, matStyle.deckBot);
  ctx.fillStyle = deckGrad;
  ctx.fillRect(slabLeft, deckTopY, slabW, deckBotY - deckTopY);

  // Procedural material texture over top deck
  const texCanvas =
    podiumMaterial === 'oak'
      ? getOakGrainCanvas()
      : podiumMaterial === 'travertine'
        ? getTravertineTextureCanvas()
        : getFiberNoiseCanvas();
  const pat = ctx.createPattern(texCanvas, 'repeat');
  if (pat) {
    if (typeof DOMMatrix !== 'undefined' && typeof pat.setTransform === 'function') {
      pat.setTransform(new DOMMatrix().scale(resScale * 1.1, resScale * 0.7));
    }
    ctx.globalAlpha = podiumMaterial === 'concrete' || podiumMaterial === 'basalt' ? 0.55 : 0.75;
    ctx.fillStyle = pat;
    ctx.fillRect(slabLeft, deckTopY, slabW, deckBotY - deckTopY);
  }
  ctx.restore();

  // Crisp bevelled top chamfer highlight
  ctx.fillStyle = matStyle.rim;
  ctx.fillRect(slabLeft, deckBotY - 1.5 * resScale, slabW, 2 * resScale);

  // Front vertical slab face
  ctx.save();
  ctx.beginPath();
  ctx.rect(slabLeft, deckBotY, slabW, slabFrontH);
  ctx.clip();

  const faceGrad = ctx.createLinearGradient(slabLeft, 0, slabLeft + slabW, 0);
  faceGrad.addColorStop(0, matStyle.faceL);
  faceGrad.addColorStop(0.26, matStyle.faceMid);
  faceGrad.addColorStop(0.74, matStyle.faceR);
  faceGrad.addColorStop(1, matStyle.faceL);
  ctx.fillStyle = faceGrad;
  ctx.fillRect(slabLeft, deckBotY, slabW, slabFrontH);

  if (pat) {
    if (typeof DOMMatrix !== 'undefined' && typeof pat.setTransform === 'function') {
      pat.setTransform(new DOMMatrix().scale(resScale * 1.1, resScale * 0.9));
    }
    ctx.globalAlpha = podiumMaterial === 'concrete' || podiumMaterial === 'basalt' ? 0.48 : 0.7;
    ctx.fillStyle = pat;
    ctx.fillRect(slabLeft, deckBotY, slabW, slabFrontH);
  }
  ctx.restore();

  ctx.restore();
}

export function drawStudioEffects(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  floorAnchorX: number,
  floorAnchorY: number,
  podiumW: number,
  podiumDepth: number,
  config: BrandConfig,
  palette: BackdropPalette,
  resScale: number
): void {
  const lightRad = (clamp(config.studioLightAngleDeg, -75, 75) * Math.PI) / 180;

  if (config.studioEffect === 'soft') {
    const softGrad = ctx.createRadialGradient(
      w * 0.28,
      h * 0.22,
      w * 0.05,
      w * 0.48,
      h * 0.42,
      w * 0.95
    );
    softGrad.addColorStop(0, palette.isDark ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.46)');
    softGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = softGrad;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (config.studioEffect === 'sunlight-slash') {
    ctx.save();
    ctx.fillStyle = palette.isDark ? 'rgba(0,0,0,0.28)' : 'rgba(34, 28, 20, 0.20)';
    ctx.fillRect(0, 0, w, h);

    const shiftX = Math.tan(lightRad) * h * 0.56;
    const beamGrad = ctx.createLinearGradient(0, 0, w, h);
    beamGrad.addColorStop(0, 'rgba(255, 251, 240, 0.72)');
    beamGrad.addColorStop(0.5, 'rgba(255, 247, 230, 0.48)');
    beamGrad.addColorStop(1, 'rgba(255, 244, 224, 0.20)');

    if (typeof ctx.filter === 'string') {
      ctx.filter = `blur(${Math.round(8 * resScale)}px)`;
    }
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.04, 0);
    ctx.lineTo(w * 0.62, 0);
    ctx.lineTo(w * 0.62 + shiftX, h);
    ctx.lineTo(w * 0.04 + shiftX, h);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w * 0.70, 0);
    ctx.lineTo(w * 0.90, 0);
    ctx.lineTo(w * 0.90 + shiftX, h);
    ctx.lineTo(w * 0.70 + shiftX, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  if (config.studioEffect === 'botanical-shadow') {
    ctx.save();
    const keyGrad = ctx.createRadialGradient(w * 0.25, h * 0.18, w * 0.05, w * 0.5, h * 0.45, w * 0.9);
    keyGrad.addColorStop(0, 'rgba(255, 252, 242, 0.28)');
    keyGrad.addColorStop(1, 'rgba(255, 252, 242, 0)');
    ctx.fillStyle = keyGrad;
    ctx.fillRect(0, 0, w, h);

    if (typeof ctx.filter === 'string') {
      ctx.filter = `blur(${Math.round(11 * resScale)}px)`;
    }
    const shadowAlpha = palette.isDark ? 0.42 : 0.17;
    ctx.fillStyle = `rgba(22, 28, 20, ${shadowAlpha})`;
    ctx.strokeStyle = `rgba(22, 28, 20, ${shadowAlpha * 0.9})`;

    const originX = lightRad >= 0 ? -w * 0.04 : w * 1.04;
    const dir = lightRad >= 0 ? 1 : -1;

    ctx.lineWidth = 10 * resScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(originX, h * 0.14);
    ctx.quadraticCurveTo(w * 0.5 + dir * w * 0.05, h * 0.34, w * 0.5 + dir * w * 0.28, h * 0.66);
    ctx.stroke();

    const leaves = [
      { t: 0.18, len: 0.22, ang: -0.55 },
      { t: 0.32, len: 0.26, ang: 0.38 },
      { t: 0.46, len: 0.24, ang: -0.48 },
      { t: 0.62, len: 0.21, ang: 0.44 },
      { t: 0.78, len: 0.17, ang: -0.35 },
    ];

    for (const lf of leaves) {
      const px = originX + dir * w * (0.14 + lf.t * 0.52);
      const py = h * (0.16 + lf.t * 0.45);
      const leafLen = w * lf.len;
      const leafW = leafLen * 0.26;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(lf.ang * dir);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(leafLen * 0.45, -leafW, leafLen, 0);
      ctx.quadraticCurveTo(leafLen * 0.45, leafW, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.ellipse(w * 0.16, h * 0.88, w * 0.24, h * 0.06, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (config.studioEffect === 'podium') {
    drawArchitecturalPodium(
      ctx,
      floorAnchorX - podiumW / 2,
      podiumW,
      floorAnchorY - podiumDepth * 0.1,
      podiumDepth,
      podiumDepth * 1.15,
      config.podiumMaterial ?? 'travertine',
      palette,
      resScale
    );
    return;
  }

  if (config.studioEffect === 'vignette') {
    ctx.save();
    const vigGrad = ctx.createRadialGradient(
      floorAnchorX,
      horizonY * 0.65,
      w * 0.18,
      floorAnchorX,
      h * 0.5,
      w * 0.92
    );
    vigGrad.addColorStop(0, 'rgba(255,255,255,0.16)');
    vigGrad.addColorStop(0.55, 'rgba(0,0,0,0)');
    vigGrad.addColorStop(1, 'rgba(10, 12, 10, 0.30)');
    ctx.fillStyle = vigGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

export function renderStudioEnvironment(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  horizonY: number,
  podiumAnchorX: number,
  podiumFloorY: number,
  podiumW: number,
  podiumDepth: number,
  config: BrandConfig,
  transparent: boolean,
  studioBgImg: HTMLImageElement | null,
  resScale: number
): BackdropPalette {
  const palette = resolveBackdropPalette(config.studioBackdrop, config.studioCustomBgHex);
  if (transparent) return palette;

  let drewCustomBg = false;
  if (config.studioBackdrop === 'custom' && isDrawableImageSource(studioBgImg)) {
    const imgRatio = studioBgImg.naturalWidth / Math.max(1, studioBgImg.naturalHeight);
    const canvasRatio = w / h;
    let drawW = w;
    let drawH = h;
    let dx = 0;
    let dy = 0;
    if (imgRatio > canvasRatio) {
      drawW = h * imgRatio;
      dx = (w - drawW) / 2;
    } else {
      drawH = w / imgRatio;
      dy = (h - drawH) / 2;
    }
    try {
      ctx.drawImage(studioBgImg, dx, dy, drawW, drawH);
      drewCustomBg = true;
    } catch {
      drewCustomBg = false;
    }
  }
  if (!drewCustomBg) {
    const wallGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    wallGrad.addColorStop(0, palette.wallTop);
    wallGrad.addColorStop(1, palette.wallHorizon);
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, horizonY + 2);

    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    floorGrad.addColorStop(0, palette.floorNear);
    floorGrad.addColorStop(1, palette.floorFront);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    if (palette.horizonSharpness > 0.25) {
      ctx.fillStyle = palette.isDark
        ? `rgba(0,0,0,${0.25 * palette.horizonSharpness})`
        : `rgba(42,36,28,${0.08 * palette.horizonSharpness})`;
      ctx.fillRect(0, horizonY, w, Math.max(1, 1.5 * resScale));
    }

    if (config.studioBackdrop === 'limestone') {
      const pat = ctx.createPattern(getFiberNoiseCanvas(), 'repeat');
      if (pat) {
        if (typeof DOMMatrix !== 'undefined' && typeof pat.setTransform === 'function') {
          pat.setTransform(new DOMMatrix().scale(resScale * 0.9, resScale * 0.9));
        }
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = pat;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    }
  }

  drawStudioEffects(
    ctx,
    w,
    h,
    horizonY,
    podiumAnchorX,
    podiumFloorY,
    podiumW,
    podiumDepth,
    config,
    palette,
    resScale
  );

  return palette;
}

export function drawBottleFloorShadow(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  floorY: number,
  bw: number,
  bodyH: number,
  elevationPx: number,
  scaleZ: number,
  config: BrandConfig,
  transparent: boolean,
  resScale: number
): void {
  const shadowIntensity = clamp(config.studioShadowIntensity, 0, 1.4);
  if (shadowIntensity <= 0.01) return;

  const lightRad = (clamp(config.studioLightAngleDeg, -75, 75) * Math.PI) / 180;
  const spread = 1 + elevationPx / (bw * 1.15);
  const fade = 1 / (1 + elevationPx / (bw * 1.45));
  const shadowCenterX = centerX + Math.sin(lightRad) * (bw * 0.10 + elevationPx * 0.30);
  const shadowFloorY = floorY + bw * 0.012;

  if (!transparent) {
    if (config.studioShadowStyle === 'long-sun') {
      // True stretched bottle silhouette cast onto the studio floor along light angle
      const reachX = Math.sin(lightRad) * bodyH * 0.85 * spread;
      const reachY = -bw * 0.28 * spread;
      const dir = reachX >= 0 ? 1 : -1;
      const anchorX = centerX;
      const anchorY = shadowFloorY;
      const shoulderT = 0.68;
      const shX = anchorX + reachX * shoulderT;
      const shY = anchorY + reachY * shoulderT;
      const neckX = anchorX + reachX * 0.82;
      const neckY = anchorY + reachY * 0.82;
      const tipX = anchorX + reachX;
      const tipY = anchorY + reachY;

      const halfB = bw * 0.47 * scaleZ;
      const halfNeck = bw * 0.16 * scaleZ;

      ctx.save();
      if (typeof ctx.filter === 'string') {
        ctx.filter = `blur(${Math.round((2.6 + elevationPx * 0.07) * resScale)}px)`;
      }
      const sunGrad = ctx.createLinearGradient(anchorX, anchorY, tipX, tipY);
      sunGrad.addColorStop(0, `rgba(16, 18, 14, ${0.34 * shadowIntensity * fade})`);
      sunGrad.addColorStop(0.55, `rgba(16, 18, 14, ${0.18 * shadowIntensity * fade})`);
      sunGrad.addColorStop(1, 'rgba(16, 18, 14, 0)');
      ctx.fillStyle = sunGrad;

      ctx.beginPath();
      ctx.moveTo(anchorX - halfB, anchorY);
      ctx.lineTo(anchorX + halfB, anchorY);
      ctx.lineTo(shX + halfB * 0.92, shY + (dir > 0 ? bw * 0.05 : -bw * 0.05));
      ctx.lineTo(neckX + halfNeck, neckY + bw * 0.02);
      ctx.lineTo(tipX + halfNeck * 1.15, tipY);
      ctx.lineTo(tipX - halfNeck * 1.15, tipY);
      ctx.lineTo(neckX - halfNeck, neckY - bw * 0.02);
      ctx.lineTo(shX - halfB * 0.92, shY - (dir > 0 ? bw * 0.05 : -bw * 0.05));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (
      config.studioShadowStyle === 'editorial-cast' ||
      config.studioShadowStyle === 'floating-drop'
    ) {
      const isFloating = config.studioShadowStyle === 'floating-drop' || elevationPx > bw * 0.08;
      const castOffset = Math.sin(lightRad) * bw * (isFloating ? 0.28 : 0.34);
      const rx = bw * (isFloating ? 0.92 : 0.86) * spread * scaleZ;
      const ry = bw * (isFloating ? 0.095 : 0.072) * spread * scaleZ;

      ctx.save();
      const castGrad = ctx.createRadialGradient(
        shadowCenterX + castOffset * 0.65,
        shadowFloorY + bw * 0.015,
        bw * 0.08,
        shadowCenterX + castOffset,
        shadowFloorY + bw * 0.02,
        rx
      );
      castGrad.addColorStop(0, `rgba(18, 20, 16, ${0.21 * shadowIntensity * fade})`);
      castGrad.addColorStop(0.5, `rgba(18, 20, 16, ${0.09 * shadowIntensity * fade})`);
      castGrad.addColorStop(1, 'rgba(18, 20, 16, 0)');
      ctx.fillStyle = castGrad;
      ctx.beginPath();
      ctx.ellipse(
        shadowCenterX + castOffset,
        shadowFloorY + bw * 0.02,
        rx,
        ry,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
    }
  }

  // Tight alpha-only AO contact/drop ellipse beneath bottle (works on Studio & Transparent PNG)
  ctx.save();
  const aoRx = bw * 0.56 * spread * scaleZ;
  const aoRy = bw * 0.048 * spread * scaleZ;
  const aoGrad = ctx.createRadialGradient(
    shadowCenterX,
    shadowFloorY,
    bw * 0.05,
    shadowCenterX,
    shadowFloorY,
    aoRx
  );
  const aoBaseAlpha = (transparent ? 0.30 : 0.36) * shadowIntensity * fade;
  aoGrad.addColorStop(0, `rgba(12, 14, 11, ${Math.min(0.75, aoBaseAlpha)})`);
  aoGrad.addColorStop(0.65, `rgba(12, 14, 11, ${Math.min(0.45, aoBaseAlpha * 0.38)})`);
  aoGrad.addColorStop(1, 'rgba(12, 14, 11, 0)');
  ctx.fillStyle = aoGrad;
  ctx.beginPath();
  ctx.ellipse(shadowCenterX, shadowFloorY, aoRx, aoRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

interface VesselGeometryPx {
  left: number;
  right: number;
  cx: number;
  bw: number;
  shoulderY: number;
  neckBottomY: number;
  neckLeft: number;
  neckRight: number;
  neckWidth: number;
  baseY: number;
  baseCurveDrop: number;
  pitchSin: number;
  yawRad: number;
}

function getVesselGeometryPx(
  bounds: CylinderBounds,
  shoulderStyle: ShoulderStyle,
  w: number,
  h: number,
  yawDeg: number,
  pitchDeg: number
): VesselGeometryPx {
  const cx = bounds.centerX * w;
  const bw = bounds.bodyWidth * w;
  const left = cx - bw / 2;
  const right = cx + bw / 2;
  const shoulderY = bounds.shoulderY * h;
  const baseY = bounds.baseY * h;

  const neckWidth = bw * 0.31;
  const neckLeft = cx - neckWidth / 2;
  const neckRight = cx + neckWidth / 2;

  const shoulderHeight =
    shoulderStyle === 'tapered'
      ? bw * 0.25
      : shoulderStyle === 'chamfered'
        ? bw * 0.18
        : bw * 0.24;

  const neckBottomY = shoulderY - shoulderHeight;
  const pitchRad = (clamp(pitchDeg, -25, 25) * Math.PI) / 180;
  const pitchSin = Math.sin(pitchRad);
  const yawRad = (clamp(yawDeg, -45, 45) * Math.PI) / 180;
  const baseCurveDrop = bw * Math.max(0.015, 0.045 + pitchSin * 0.06);

  return {
    left,
    right,
    cx,
    bw,
    shoulderY,
    neckBottomY,
    neckLeft,
    neckRight,
    neckWidth,
    baseY,
    baseCurveDrop,
    pitchSin,
    yawRad,
  };
}

function traceVesselPath(
  ctx: CanvasRenderingContext2D,
  g: VesselGeometryPx,
  shoulderStyle: ShoulderStyle
): void {
  const rBottom = g.bw * 0.08;
  ctx.beginPath();
  ctx.moveTo(g.neckLeft, g.neckBottomY);

  if (shoulderStyle === 'tapered') {
    ctx.lineTo(g.left + g.bw * 0.03, g.shoulderY - g.bw * 0.035);
    ctx.quadraticCurveTo(g.left, g.shoulderY - g.bw * 0.01, g.left, g.shoulderY + g.bw * 0.03);
  } else if (shoulderStyle === 'chamfered') {
    ctx.bezierCurveTo(
      g.neckLeft - g.bw * 0.04,
      g.neckBottomY + (g.shoulderY - g.neckBottomY) * 0.35,
      g.left,
      g.shoulderY - g.bw * 0.11,
      g.left,
      g.shoulderY + g.bw * 0.05
    );
  } else {
    ctx.bezierCurveTo(
      g.neckLeft - g.bw * 0.12,
      g.neckBottomY + (g.shoulderY - g.neckBottomY) * 0.05,
      g.left,
      g.shoulderY - g.bw * 0.16,
      g.left,
      g.shoulderY + g.bw * 0.06
    );
  }

  ctx.lineTo(g.left, g.baseY - rBottom);
  ctx.quadraticCurveTo(g.left, g.baseY, g.left + rBottom, g.baseY + g.baseCurveDrop * 0.35);

  ctx.quadraticCurveTo(
    g.cx,
    g.baseY + g.baseCurveDrop,
    g.right - rBottom,
    g.baseY + g.baseCurveDrop * 0.35
  );
  ctx.quadraticCurveTo(g.right, g.baseY, g.right, g.baseY - rBottom);

  if (shoulderStyle === 'tapered') {
    ctx.lineTo(g.right, g.shoulderY + g.bw * 0.03);
    ctx.quadraticCurveTo(
      g.right,
      g.shoulderY - g.bw * 0.01,
      g.right - g.bw * 0.03,
      g.shoulderY - g.bw * 0.035
    );
    ctx.lineTo(g.neckRight, g.neckBottomY);
  } else if (shoulderStyle === 'chamfered') {
    ctx.lineTo(g.right, g.shoulderY + g.bw * 0.05);
    ctx.bezierCurveTo(
      g.right,
      g.shoulderY - g.bw * 0.11,
      g.neckRight + g.bw * 0.04,
      g.neckBottomY + (g.shoulderY - g.neckBottomY) * 0.35,
      g.neckRight,
      g.neckBottomY
    );
  } else {
    ctx.lineTo(g.right, g.shoulderY + g.bw * 0.06);
    ctx.bezierCurveTo(
      g.right,
      g.shoulderY - g.bw * 0.16,
      g.neckRight + g.bw * 0.12,
      g.neckBottomY + (g.shoulderY - g.neckBottomY) * 0.05,
      g.neckRight,
      g.neckBottomY
    );
  }

  ctx.closePath();
}

function drawGlassDipTube(
  ctx: CanvasRenderingContext2D,
  g: VesselGeometryPx,
  closureType: ClosureType
): void {
  if (closureType === 'disc-top' || closureType === 'tall-disc-top') return;

  const endX = g.left + g.bw * 0.18;
  const endY = g.baseY - g.bw * 0.06;
  const tubeW = Math.max(2, g.bw * 0.022);
  const ctrlX = g.cx + g.bw * 0.05;
  const ctrlY = (g.shoulderY + g.baseY) * 0.52;

  ctx.save();
  ctx.lineCap = 'round';

  // Soft outer refraction edge of internal dip tube
  ctx.strokeStyle = 'rgba(20, 24, 20, 0.24)';
  ctx.lineWidth = tubeW * 1.45;
  ctx.beginPath();
  ctx.moveTo(g.cx, g.neckBottomY);
  ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
  ctx.stroke();

  // Translucent frosted straw body
  ctx.strokeStyle = 'rgba(246, 248, 246, 0.44)';
  ctx.lineWidth = tubeW * 0.92;
  ctx.beginPath();
  ctx.moveTo(g.cx, g.neckBottomY);
  ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
  ctx.stroke();

  // Crisp inner highlight filament
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = Math.max(0.8, tubeW * 0.28);
  ctx.beginPath();
  ctx.moveTo(g.cx - tubeW * 0.22, g.neckBottomY);
  ctx.quadraticCurveTo(ctrlX - tubeW * 0.22, ctrlY, endX - tubeW * 0.2, endY);
  ctx.stroke();
  ctx.restore();
}

function drawCylinderMaterialPass(
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  width: number,
  height: number,
  baseHex: string,
  material: VesselMaterial,
  isGlassBody = false,
  shoulderY?: number,
  resScale = 1,
  lightShift = 0,
  pitchSin = 0,
  closureType?: ClosureType,
  glassGeometry?: VesselGeometryPx
): void {
  const base = hexToRgb(baseHex);
  const grad = ctx.createLinearGradient(left, top, left + width, top);
  const shiftStop = (s: number) => clamp(s + lightShift * 0.25, 0.02, 0.98);

  if (material === 'matte-fiber') {
    grad.addColorStop(0, rgbStr(adjustLightness(base, -0.22)));
    grad.addColorStop(shiftStop(0.08), rgbStr(adjustLightness(base, -0.04)));
    grad.addColorStop(shiftStop(0.22), rgbStr(adjustLightness(base, 0.19)));
    grad.addColorStop(shiftStop(0.36), rgbStr(adjustLightness(base, 0.12)));
    grad.addColorStop(shiftStop(0.58), rgbStr(base));
    grad.addColorStop(shiftStop(0.84), rgbStr(adjustLightness(base, -0.23)));
    grad.addColorStop(0.95, rgbStr(adjustLightness(base, -0.07)));
    grad.addColorStop(1, rgbStr(adjustLightness(base, -0.25)));
    ctx.fillStyle = grad;
    ctx.fillRect(left, top, width, height);

    const pat = ctx.createPattern(getFiberNoiseCanvas(), 'repeat');
    if (pat) {
      if (typeof DOMMatrix !== 'undefined' && typeof pat.setTransform === 'function') {
        const grainScale = Math.max(0.65, resScale * 0.55);
        pat.setTransform(new DOMMatrix().scale(grainScale, grainScale));
      }
      ctx.fillStyle = pat;
      ctx.fillRect(left, top, width, height);
    }
  } else if (material === 'brushed-aluminum') {
    grad.addColorStop(0, rgbStr(adjustLightness(base, -0.36)));
    grad.addColorStop(shiftStop(0.08), rgbStr(adjustLightness(base, -0.06)));
    grad.addColorStop(shiftStop(0.22), rgbStr(adjustLightness(base, 0.48)));
    grad.addColorStop(shiftStop(0.31), rgbStr(adjustLightness(base, 0.2)));
    grad.addColorStop(shiftStop(0.54), rgbStr(adjustLightness(base, -0.14)));
    grad.addColorStop(shiftStop(0.76), rgbStr(adjustLightness(base, -0.36)));
    grad.addColorStop(0.9, rgbStr(adjustLightness(base, 0.18)));
    grad.addColorStop(1, rgbStr(adjustLightness(base, -0.34)));
    ctx.fillStyle = grad;
    ctx.fillRect(left, top, width, height);

    const pat = ctx.createPattern(getBrushedMetalCanvas(), 'repeat');
    if (pat) {
      if (typeof DOMMatrix !== 'undefined' && typeof pat.setTransform === 'function') {
        const brushScale = Math.max(0.7, resScale * 0.65);
        pat.setTransform(new DOMMatrix().scale(brushScale, brushScale));
      }
      ctx.fillStyle = pat;
      ctx.fillRect(left, top, width, height);
    }
  } else if (material === 'satin-ceramic') {
    grad.addColorStop(0, rgbStr(adjustLightness(base, -0.18)));
    grad.addColorStop(shiftStop(0.11), rgbStr(adjustLightness(base, 0.1)));
    grad.addColorStop(shiftStop(0.26), rgbStr(adjustLightness(base, 0.36)));
    grad.addColorStop(shiftStop(0.37), rgbStr(adjustLightness(base, 0.15)));
    grad.addColorStop(shiftStop(0.64), rgbStr(adjustLightness(base, -0.08)));
    grad.addColorStop(shiftStop(0.87), rgbStr(adjustLightness(base, -0.19)));
    grad.addColorStop(0.96, rgbStr(adjustLightness(base, 0.08)));
    grad.addColorStop(1, rgbStr(adjustLightness(base, -0.22)));
    ctx.fillStyle = grad;
    ctx.fillRect(left, top, width, height);
  } else {
    grad.addColorStop(0, rgbStr(adjustLightness(base, -0.46)));
    grad.addColorStop(0.045, rgbStr(adjustLightness(base, -0.15), isGlassBody ? 0.85 : 1));
    grad.addColorStop(0.085, rgbStr(adjustLightness(base, 0.34), isGlassBody ? 0.72 : 1));
    grad.addColorStop(shiftStop(0.18), rgbStr(adjustLightness(base, 0.16), isGlassBody ? 0.56 : 1));
    grad.addColorStop(0.5, rgbStr(base, isGlassBody ? 0.62 : 1));
    grad.addColorStop(0.84, rgbStr(adjustLightness(base, -0.2), isGlassBody ? 0.72 : 1));
    grad.addColorStop(0.92, rgbStr(adjustLightness(base, 0.26), isGlassBody ? 0.84 : 1));
    grad.addColorStop(0.965, rgbStr(adjustLightness(base, -0.36)));
    grad.addColorStop(1, rgbStr(adjustLightness(base, -0.48)));
    ctx.fillStyle = grad;
    ctx.fillRect(left, top, width, height);

    if (isGlassBody) {
      if (glassGeometry && closureType) {
        drawGlassDipTube(ctx, glassGeometry, closureType);
      }

      const bodyTop = shoulderY ? Math.max(top + height * 0.24, shoulderY + width * 0.14) : top + height * 0.26;
      const puntTop = top + height - width * 0.13;
      const liquidGrad = ctx.createLinearGradient(left, bodyTop, left + width, bodyTop);
      liquidGrad.addColorStop(0, rgbStr(adjustLightness(base, -0.38), 0.38));
      liquidGrad.addColorStop(0.24, rgbStr(adjustLightness(base, 0.08), 0.24));
      liquidGrad.addColorStop(0.74, rgbStr(adjustLightness(base, -0.18), 0.34));
      liquidGrad.addColorStop(1, rgbStr(adjustLightness(base, -0.42), 0.44));
      ctx.fillStyle = liquidGrad;
      ctx.fillRect(left + width * 0.05, bodyTop, width * 0.9, Math.max(0, puntTop - bodyTop));

      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.fillRect(left + width * 0.042, top, width * 0.016, height);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.fillRect(left + width * 0.942, top, width * 0.014, height);

      ctx.strokeStyle = rgbStr(adjustLightness(base, 0.48), 0.68);
      ctx.lineWidth = Math.max(1.2, width * 0.007);
      ctx.beginPath();
      ctx.ellipse(
        left + width / 2,
        bodyTop,
        width * 0.445,
        Math.max(1.5, width * (0.032 + pitchSin * 0.04)),
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();

      const puntGrad = ctx.createLinearGradient(0, puntTop, 0, top + height);
      puntGrad.addColorStop(0, rgbStr(adjustLightness(base, -0.22), 0.4));
      puntGrad.addColorStop(0.38, rgbStr(adjustLightness(base, 0.35), 0.62));
      puntGrad.addColorStop(1, rgbStr(adjustLightness(base, -0.48), 0.85));
      ctx.fillStyle = puntGrad;
      ctx.fillRect(left, puntTop, width, top + height - puntTop);

      const specX1 = left + width * clamp(0.16 + lightShift * 0.14, 0.06, 0.72);
      const spec1 = ctx.createLinearGradient(specX1, 0, specX1 + width * 0.08, 0);
      spec1.addColorStop(0, 'rgba(255,255,255,0)');
      spec1.addColorStop(0.5, 'rgba(255,255,255,0.52)');
      spec1.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = spec1;
      ctx.fillRect(specX1, top, width * 0.08, height);

      const specX2 = left + width * clamp(0.27 + lightShift * 0.14, 0.14, 0.82);
      const spec2 = ctx.createLinearGradient(specX2, 0, specX2 + width * 0.09, 0);
      spec2.addColorStop(0, 'rgba(255,255,255,0)');
      spec2.addColorStop(0.5, 'rgba(255,255,255,0.22)');
      spec2.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = spec2;
      ctx.fillRect(specX2, top, width * 0.09, height);
    }
  }
}

function drawVesselPatternOverlay(
  ctx: CanvasRenderingContext2D,
  g: VesselGeometryPx,
  patternMode: BottlePatternMode,
  patternOpacity: number,
  patternScale: number,
  baseHex: string,
  tone: BottleTone,
  patternImg: HTMLImageElement | null,
  resScale: number
): void {
  if (patternMode === 'none') return;

  const strength = clamp(patternOpacity, 0.05, 0.9);
  const pScale = clamp(patternScale, 0.5, 2.0);
  const top = g.neckBottomY;
  const bodyTop = g.shoulderY;
  const totalH = g.baseY + g.baseCurveDrop - top;
  const isDark = tone === 'forest';

  ctx.save();
  if (patternMode === 'fluted') {
    const ribCount = Math.round(14 / pScale);
    for (let i = 0; i < ribCount; i++) {
      const a0 = -Math.PI / 2 + (i / ribCount) * Math.PI;
      const a1 = -Math.PI / 2 + ((i + 1) / ribCount) * Math.PI;
      const x0 = g.cx + (Math.sin(a0) * g.bw) / 2;
      const x1 = g.cx + (Math.sin(a1) * g.bw) / 2;
      const rw = x1 - x0;
      if (rw <= 0.5) continue;

      const ribGrad = ctx.createLinearGradient(x0, 0, x1, 0);
      ribGrad.addColorStop(0, `rgba(14, 16, 14, ${0.42 * strength})`);
      ribGrad.addColorStop(0.32, `rgba(255, 255, 255, ${0.38 * strength})`);
      ribGrad.addColorStop(0.65, `rgba(255, 255, 255, ${0.1 * strength})`);
      ribGrad.addColorStop(1, `rgba(14, 16, 14, ${0.35 * strength})`);
      ctx.fillStyle = ribGrad;
      ctx.fillRect(x0, bodyTop, rw + 0.5, g.baseY + g.baseCurveDrop - bodyTop);
    }
  } else if (patternMode === 'linen') {
    const pat = ctx.createPattern(getLinenPatternCanvas(), 'repeat');
    if (pat) {
      if (typeof DOMMatrix !== 'undefined' && typeof pat.setTransform === 'function') {
        const s = resScale * 0.65 * pScale;
        pat.setTransform(new DOMMatrix().scale(s, s));
      }
      ctx.globalAlpha = strength * 0.85;
      ctx.fillStyle = pat;
      ctx.fillRect(g.left, top, g.bw, totalH);
    }
  } else if (patternMode === 'terrazzo') {
    const pat = ctx.createPattern(getMineralFleckCanvas(), 'repeat');
    if (pat) {
      if (typeof DOMMatrix !== 'undefined' && typeof pat.setTransform === 'function') {
        const s = resScale * 0.8 * pScale;
        pat.setTransform(new DOMMatrix().scale(s, s));
      }
      ctx.globalAlpha = strength * 0.95;
      ctx.fillStyle = pat;
      ctx.fillRect(g.left, top, g.bw, totalH);
    }
  } else if (patternMode === 'contours') {
    ctx.strokeStyle = isDark
      ? `rgba(255, 252, 245, ${0.32 * strength})`
      : `rgba(24, 59, 51, ${0.26 * strength})`;
    ctx.lineWidth = Math.max(1, 1.3 * resScale * pScale);
    const stepY = g.bw * 0.14 * pScale;
    let idx = 0;
    for (let y = bodyTop + stepY * 0.5; y < g.baseY; y += stepY) {
      ctx.beginPath();
      const amp = g.bw * 0.045 * (idx % 2 === 0 ? 1 : -0.75);
      ctx.moveTo(g.left, y);
      ctx.bezierCurveTo(
        g.left + g.bw * 0.32,
        y + amp,
        g.left + g.bw * 0.68,
        y - amp,
        g.right,
        y + amp * 0.4
      );
      ctx.stroke();
      idx++;
    }
  } else if (patternMode === 'dew') {
    let seed = 701;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const dropCount = Math.round(48 / Math.sqrt(pScale));
    for (let i = 0; i < dropCount; i++) {
      const dx = g.left + g.bw * (0.06 + rand() * 0.88);
      const dy = bodyTop + (g.baseY - bodyTop) * (0.04 + rand() * 0.92);
      const r = g.bw * (0.008 + rand() * 0.017) * pScale;

      ctx.fillStyle = `rgba(10, 14, 10, ${0.24 * strength})`;
      ctx.beginPath();
      ctx.ellipse(dx + r * 0.18, dy + r * 0.38, r * 0.95, r * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();

      const dGrad = ctx.createRadialGradient(
        dx - r * 0.3,
        dy - r * 0.35,
        r * 0.1,
        dx,
        dy,
        r
      );
      dGrad.addColorStop(0, `rgba(255, 255, 255, ${0.72 * strength})`);
      dGrad.addColorStop(0.55, `rgba(240, 245, 242, ${0.18 * strength})`);
      dGrad.addColorStop(1, `rgba(20, 24, 20, ${0.22 * strength})`);
      ctx.fillStyle = dGrad;
      ctx.beginPath();
      ctx.ellipse(dx, dy, r * 0.88, r * 1.08, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 255, 255, ${0.88 * strength})`;
      ctx.beginPath();
      ctx.arc(dx - r * 0.28, dy - r * 0.34, Math.max(0.8, r * 0.22), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (patternMode === 'custom' && isDrawableImageSource(patternImg)) {
    try {
      const pat = ctx.createPattern(patternImg, 'repeat');
      if (pat) {
        const targetTileW = g.bw * 0.65 * pScale;
        const scaleFactor = targetTileW / patternImg.naturalWidth;
        if (typeof DOMMatrix !== 'undefined' && typeof pat.setTransform === 'function') {
          pat.setTransform(new DOMMatrix().translate(g.left, bodyTop).scale(scaleFactor, scaleFactor));
        }
        ctx.globalAlpha = strength;
        ctx.fillStyle = pat;
        ctx.fillRect(g.left, top, g.bw, totalH);
      }
    } catch {
      // Skip unreadable custom pattern image cleanly
    }
  }

  const baseRgb = hexToRgb(baseHex);
  const wrapGrad = ctx.createLinearGradient(g.left, 0, g.right, 0);
  wrapGrad.addColorStop(0, rgbStr(adjustLightness(baseRgb, -0.35), 0.32));
  wrapGrad.addColorStop(0.22, 'rgba(255, 255, 255, 0.18)');
  wrapGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
  wrapGrad.addColorStop(0.86, rgbStr(adjustLightness(baseRgb, -0.35), 0.28));
  wrapGrad.addColorStop(1, rgbStr(adjustLightness(baseRgb, -0.45), 0.36));
  ctx.globalAlpha = 1;
  ctx.fillStyle = wrapGrad;
  ctx.fillRect(g.left, top, g.bw, totalH);
  ctx.restore();
}

function resolveClosureAppearance(
  bottle: BottleVariant,
  vesselMaterial: VesselMaterial,
  closureMode: ClosureMaterialMode
): { hex: string; material: VesselMaterial } {
  if (closureMode === 'satin-obsidian') {
    return { hex: '#1E201E', material: 'satin-ceramic' };
  }
  if (closureMode === 'brushed-metal') {
    return { hex: '#B9B5AC', material: 'brushed-aluminum' };
  }
  const mat: VesselMaterial =
    vesselMaterial === 'architectural-glass' ? 'satin-ceramic' : vesselMaterial;
  return { hex: bottle.bodyHex, material: mat };
}

function resolveCollarRingStyle(
  collarAccent: CollarAccent,
  closureHex: string,
  closureMat: VesselMaterial
): { hex: string; material: VesselMaterial } {
  switch (collarAccent) {
    case 'brass':
      return { hex: '#B9985A', material: 'brushed-aluminum' };
    case 'chrome':
      return { hex: '#D4D7DA', material: 'brushed-aluminum' };
    case 'obsidian':
      return { hex: '#1B1D1B', material: 'satin-ceramic' };
    case 'match':
    default:
      return { hex: closureHex, material: closureMat };
  }
}

function drawClosurePart(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  hex: string,
  material: VesselMaterial,
  resScale = 1,
  lightShift = 0
): void {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();
  drawCylinderMaterialPass(ctx, x, y, w, h, hex, material, false, undefined, resScale, lightShift);
  ctx.restore();
}

function drawClosure(
  ctx: CanvasRenderingContext2D,
  g: VesselGeometryPx,
  closureType: ClosureType,
  hex: string,
  material: VesselMaterial,
  collarAccent: CollarAccent,
  resScale: number
): void {
  const baseRgb = hexToRgb(hex);
  const darkLine = rgbStr(adjustLightness(baseRgb, -0.45), 0.35);
  const highlightLine = rgbStr(adjustLightness(baseRgb, 0.35), 0.35);
  const seamPx = Math.max(1, 1.5 * resScale);
  const edgeInset = Math.max(1, 1.5 * resScale);
  const lightShift = Math.sin(g.yawRad);
  const yawCos = Math.max(0.58, Math.cos(g.yawRad));
  const yawSignShift = Math.sin(g.yawRad) * g.bw * 0.08;

  const collarW = g.neckWidth * 1.08;
  const collarX = g.cx - collarW / 2;

  const ringStyle = resolveCollarRingStyle(collarAccent, hex, material);
  const neckCollarH = g.bw * (collarAccent === 'match' ? 0.045 : 0.062);
  const neckCollarY = g.neckBottomY - neckCollarH;
  drawClosurePart(
    ctx,
    g.neckLeft - edgeInset * 1.4,
    neckCollarY,
    g.neckWidth + edgeInset * 2.8,
    neckCollarH + 4 * resScale,
    2 * resScale,
    ringStyle.hex,
    ringStyle.material,
    resScale,
    lightShift
  );
  if (collarAccent !== 'match') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(
      g.neckLeft - edgeInset,
      neckCollarY + resScale,
      g.neckWidth + edgeInset * 2,
      Math.max(1, resScale)
    );
  }

  const closureSeatY = neckCollarY;

  if (closureType === 'disc-top' || closureType === 'tall-disc-top') {
    const capH = closureType === 'tall-disc-top' ? g.bw * 0.40 : g.bw * 0.32;
    const capW = g.neckWidth * 1.12;
    const capX = g.cx - capW / 2;
    const capY = closureSeatY - capH;

    drawClosurePart(ctx, capX, capY, capW, capH, capW * 0.07, hex, material, resScale, lightShift);

    ctx.save();
    const discRx = capW * 0.46;
    const discRy = Math.max(1.5, capW * (0.06 + g.pitchSin * 0.09));
    ctx.fillStyle = rgbStr(adjustLightness(baseRgb, 0.16), 0.58);
    ctx.beginPath();
    ctx.ellipse(g.cx, capY + capW * 0.055, discRx, discRy, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = darkLine;
    ctx.lineWidth = Math.max(1, g.bw * 0.006);
    ctx.beginPath();
    ctx.ellipse(
      g.cx,
      capY + capW * 0.06,
      capW * 0.36,
      Math.max(1, discRy * 0.68),
      0,
      0.1,
      Math.PI - 0.1
    );
    ctx.stroke();

    ctx.fillStyle = darkLine;
    ctx.fillRect(capX + edgeInset, closureSeatY - seamPx, capW - edgeInset * 2, seamPx);
    ctx.restore();
    return;
  }

  if (closureType === 'pump') {
    const collarH = g.bw * 0.24;
    const collarY = closureSeatY - collarH;
    drawClosurePart(ctx, collarX, collarY, collarW, collarH, collarW * 0.05, hex, material, resScale, lightShift);

    ctx.fillStyle = highlightLine;
    ctx.fillRect(collarX + 2 * resScale, collarY + resScale, collarW - 4 * resScale, 1.3 * resScale);
    ctx.fillStyle = darkLine;
    ctx.fillRect(collarX + edgeInset, closureSeatY - seamPx, collarW - edgeInset * 2, seamPx);

    const stemW = collarW * 0.46;
    const stemH = g.bw * 0.15;
    const stemX = g.cx - stemW / 2;
    const stemY = collarY - stemH;
    drawClosurePart(ctx, stemX, stemY, stemW, stemH + 2 * resScale, 2 * resScale, hex, material, resScale, lightShift);

    const headH = g.bw * 0.11;
    const headRight = g.cx + collarW * 0.36 * yawCos + yawSignShift;
    const headLeft = g.cx - g.bw * 0.40 * yawCos + yawSignShift;
    const headTop = stemY - headH * 0.72;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(headLeft, headTop + headH * 0.45);
    ctx.quadraticCurveTo(
      g.cx - g.bw * 0.12 * yawCos + yawSignShift,
      headTop,
      headRight - 4 * resScale,
      headTop
    );
    ctx.quadraticCurveTo(headRight, headTop, headRight, headTop + headH * 0.4);
    ctx.lineTo(headRight, headTop + headH * 0.88);
    ctx.lineTo(g.cx - stemW * 0.45, headTop + headH * 0.88);
    ctx.quadraticCurveTo(
      g.cx - g.bw * 0.18 * yawCos + yawSignShift,
      headTop + headH * 0.62,
      headLeft,
      headTop + headH * 0.72
    );
    ctx.closePath();
    ctx.clip();
    drawCylinderMaterialPass(
      ctx,
      headLeft,
      headTop,
      headRight - headLeft,
      headH,
      hex,
      material,
      false,
      undefined,
      resScale,
      lightShift
    );
    const spoutSheen = ctx.createLinearGradient(0, headTop, 0, headTop + headH);
    spoutSheen.addColorStop(0, 'rgba(255,255,255,0.22)');
    spoutSheen.addColorStop(0.5, 'rgba(255,255,255,0)');
    spoutSheen.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = spoutSheen;
    ctx.fillRect(headLeft, headTop, headRight - headLeft, headH);
    ctx.restore();
    return;
  }

  const isFineMist = closureType === 'fine-mist';
  const isHeavy = closureType === 'heavy-trigger';

  const collarH = isFineMist ? g.bw * 0.25 : g.bw * 0.22;
  const collarY = closureSeatY - collarH;
  drawClosurePart(ctx, collarX, collarY, collarW, collarH, collarW * 0.05, hex, material, resScale, lightShift);

  ctx.fillStyle = highlightLine;
  ctx.fillRect(collarX + 2 * resScale, collarY + resScale, collarW - 4 * resScale, 1.2 * resScale);
  ctx.fillStyle = darkLine;
  ctx.fillRect(collarX + edgeInset, closureSeatY - seamPx, collarW - edgeInset * 2, seamPx);

  const riserW = collarW * (isFineMist ? 0.56 : 0.66);
  const riserH = g.bw * (isFineMist ? 0.18 : 0.11);
  const riserX = g.cx - riserW / 2;
  const riserY = collarY - riserH;
  drawClosurePart(ctx, riserX, riserY, riserW, riserH + 2 * resScale, 2 * resScale, hex, material, resScale, lightShift);

  const leverTop = riserY - g.bw * 0.03;
  const leverBot = collarY + collarH * 0.72;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(riserX + riserW * 0.2, leverTop);
  ctx.lineTo(riserX - g.bw * 0.05 * yawCos, leverTop + g.bw * 0.04);
  ctx.bezierCurveTo(
    g.cx - g.bw * 0.28 * yawCos + yawSignShift,
    leverTop + (leverBot - leverTop) * 0.35,
    g.cx - g.bw * 0.34 * yawCos + yawSignShift,
    leverBot - g.bw * 0.04,
    g.cx - g.bw * (isHeavy ? 0.42 : 0.38) * yawCos + yawSignShift,
    leverBot
  );
  ctx.lineTo(g.cx - g.bw * (isHeavy ? 0.34 : 0.31) * yawCos + yawSignShift, leverBot + g.bw * 0.02);
  ctx.bezierCurveTo(
    g.cx - g.bw * 0.23 * yawCos + yawSignShift,
    leverBot - g.bw * 0.04,
    g.cx - g.bw * 0.18 * yawCos + yawSignShift,
    leverTop + (leverBot - leverTop) * 0.45,
    riserX + riserW * 0.28,
    leverTop + g.bw * 0.09
  );
  ctx.closePath();
  ctx.clip();
  drawCylinderMaterialPass(
    ctx,
    g.cx - g.bw * 0.46,
    leverTop,
    g.bw * 0.50,
    leverBot - leverTop + 10 * resScale,
    hex,
    material,
    false,
    undefined,
    resScale,
    lightShift
  );
  ctx.restore();

  const headBaseY = riserY + 2 * resScale;
  const headTopY = headBaseY - g.bw * (isHeavy ? 0.28 : isFineMist ? 0.23 : 0.25);
  const nozzleX = g.cx - g.bw * (isHeavy ? 0.46 : isFineMist ? 0.38 : 0.43) * yawCos + yawSignShift;
  const tailX = g.cx + g.bw * (isHeavy ? 0.36 : 0.32) * yawCos + yawSignShift;

  ctx.save();
  ctx.beginPath();
  if (isFineMist) {
    ctx.moveTo(nozzleX, headTopY + g.bw * 0.07);
    ctx.quadraticCurveTo(
      g.cx - g.bw * 0.05 * yawCos + yawSignShift,
      headTopY - g.bw * 0.04,
      tailX - g.bw * 0.04,
      headTopY + g.bw * 0.04
    );
    ctx.quadraticCurveTo(tailX + g.bw * 0.04, headBaseY - g.bw * 0.04, tailX, headBaseY);
    ctx.lineTo(riserX - g.bw * 0.06, headBaseY);
    ctx.quadraticCurveTo(
      g.cx - g.bw * 0.22 * yawCos + yawSignShift,
      headTopY + g.bw * 0.14,
      nozzleX,
      headTopY + g.bw * 0.14
    );
  } else {
    ctx.moveTo(nozzleX, headTopY + g.bw * 0.03);
    ctx.lineTo(g.cx - g.bw * 0.04 * yawCos + yawSignShift, headTopY);
    ctx.bezierCurveTo(
      g.cx + g.bw * 0.24 * yawCos + yawSignShift,
      headTopY,
      tailX,
      headTopY + g.bw * 0.1,
      tailX,
      headBaseY - g.bw * 0.02
    );
    ctx.quadraticCurveTo(tailX, headBaseY + g.bw * 0.03, riserX + riserW, headBaseY + g.bw * 0.02);
    ctx.lineTo(riserX - g.bw * 0.05, headBaseY + g.bw * 0.02);
    ctx.lineTo(nozzleX + g.bw * 0.04, headTopY + g.bw * 0.15);
    ctx.lineTo(nozzleX, headTopY + g.bw * 0.15);
  }
  ctx.closePath();
  ctx.clip();

  drawCylinderMaterialPass(
    ctx,
    nozzleX,
    headTopY - 4 * resScale,
    tailX - nozzleX + 8 * resScale,
    headBaseY - headTopY + 12 * resScale,
    hex,
    material,
    false,
    undefined,
    resScale,
    lightShift
  );
  const topSheen = ctx.createLinearGradient(0, headTopY, 0, headBaseY);
  topSheen.addColorStop(0, 'rgba(255,255,255,0.22)');
  topSheen.addColorStop(0.35, 'rgba(255,255,255,0.03)');
  topSheen.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = topSheen;
  ctx.fillRect(
    nozzleX,
    headTopY - 4 * resScale,
    tailX - nozzleX + 8 * resScale,
    headBaseY - headTopY + 12 * resScale
  );
  ctx.restore();

  drawClosurePart(
    ctx,
    nozzleX - g.bw * 0.025,
    headTopY + g.bw * 0.055,
    g.bw * 0.035,
    g.bw * 0.075,
    2 * resScale,
    hex,
    material,
    resScale,
    lightShift
  );
}

function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  letterSpacingPx: number,
  maxWidthPx?: number,
  align: 'center' | 'left' = 'center'
): void {
  if (!text) return;
  const chars = Array.from(text);
  const widths = chars.map((ch) => ctx.measureText(ch).width);
  let totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + letterSpacingPx * Math.max(0, chars.length - 1);

  let scale = 1;
  if (maxWidthPx && totalWidth > maxWidthPx) {
    scale = maxWidthPx / totalWidth;
    totalWidth = maxWidthPx;
  }

  ctx.save();
  if (scale < 1) {
    ctx.translate(centerX, y);
    ctx.scale(scale, scale);
    ctx.translate(-centerX, -y);
  }

  let cursorX = align === 'center' ? centerX - totalWidth / scale / 2 : centerX;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + letterSpacingPx;
  }
  ctx.restore();
}

function drawReusableVerticalMark(
  ctx: CanvasRenderingContext2D,
  text: string,
  tone: BottleTone,
  vesselMaterial: VesselMaterial,
  finish: ReusableFinish,
  intensity: number,
  cx: number,
  cy: number,
  fontSize: number,
  maxSpan: number,
  resScale: number
): void {
  const cleanText = text.trim();
  if (!cleanText) return;

  const tracking = fontSize * 0.16;
  const isDarkSurface = tone === 'forest';

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 2);
  ctx.font = `500 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.textBaseline = 'middle';

  const chars = Array.from(cleanText);
  const measuredW =
    chars.reduce((acc, c) => acc + ctx.measureText(c).width, 0) +
    tracking * Math.max(0, chars.length - 1);

  if (finish === 'ingrained') {
    if (vesselMaterial === 'architectural-glass') {
      ctx.globalAlpha = 0.28 * intensity;
      ctx.fillStyle = isDarkSurface ? 'rgba(0, 0, 0, 0.5)' : 'rgba(28, 32, 26, 0.35)';
      drawSpacedText(ctx, cleanText, -0.7 * resScale, -0.8 * resScale, tracking, maxSpan);

      ctx.globalAlpha = 0.62 * intensity;
      ctx.fillStyle = isDarkSurface ? 'rgba(245, 248, 244, 0.8)' : 'rgba(255, 255, 255, 0.88)';
      drawSpacedText(ctx, cleanText, 0, 0, tracking, maxSpan);
    } else {
      ctx.globalAlpha = 0.55 * intensity;
      ctx.fillStyle = isDarkSurface ? 'rgba(196, 218, 200, 0.34)' : 'rgba(255, 253, 248, 0.65)';
      drawSpacedText(ctx, cleanText, 0.9 * resScale, 1.1 * resScale, tracking, maxSpan);

      ctx.globalAlpha = 0.65 * intensity;
      ctx.fillStyle = isDarkSurface ? 'rgba(4, 10, 6, 0.72)' : 'rgba(48, 42, 34, 0.34)';
      drawSpacedText(ctx, cleanText, -0.9 * resScale, -1.0 * resScale, tracking, maxSpan);

      ctx.globalAlpha = 0.42 * intensity;
      ctx.fillStyle = isDarkSurface ? '#0A160E' : '#574E42';
      drawSpacedText(ctx, cleanText, 0, 0, tracking, maxSpan);
    }
  } else if (finish === 'embossed') {
    ctx.globalAlpha = 0.5 * intensity;
    ctx.fillStyle = isDarkSurface ? 'rgba(4, 10, 6, 0.75)' : 'rgba(45, 40, 32, 0.32)';
    drawSpacedText(ctx, cleanText, 1.1 * resScale, 1.3 * resScale, tracking, maxSpan);

    ctx.globalAlpha = 0.72 * intensity;
    ctx.fillStyle = isDarkSurface ? 'rgba(180, 205, 186, 0.36)' : 'rgba(255, 254, 250, 0.72)';
    drawSpacedText(ctx, cleanText, -0.9 * resScale, -0.9 * resScale, tracking, maxSpan);

    ctx.globalAlpha = 0.36 * intensity;
    ctx.fillStyle = isDarkSurface ? '#4E6B50' : '#D9D1C3';
    drawSpacedText(ctx, cleanText, 0, 0, tracking, maxSpan);
  } else if (finish === 'metallic') {
    const halfSpan = Math.min(measuredW, maxSpan) / 2;
    const metalGrad = ctx.createLinearGradient(-halfSpan, -fontSize / 2, halfSpan, fontSize / 2);
    if (tone === 'sage') {
      metalGrad.addColorStop(0, '#8E9599');
      metalGrad.addColorStop(0.28, '#EFF2F3');
      metalGrad.addColorStop(0.54, '#7E868B');
      metalGrad.addColorStop(0.8, '#E4E8EA');
      metalGrad.addColorStop(1, '#8A9195');
    } else {
      metalGrad.addColorStop(0, '#8C7E69');
      metalGrad.addColorStop(0.28, '#F4EFE4');
      metalGrad.addColorStop(0.55, '#9F9078');
      metalGrad.addColorStop(0.82, '#EFE7D6');
      metalGrad.addColorStop(1, '#857762');
    }

    ctx.globalAlpha = 0.25 * intensity;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    drawSpacedText(ctx, cleanText, 0.7 * resScale, 0.9 * resScale, tracking, maxSpan);

    ctx.globalAlpha = Math.min(1, Math.max(0.05, 0.74 * intensity));
    ctx.fillStyle = metalGrad;
    drawSpacedText(ctx, cleanText, 0, 0, tracking, maxSpan);
  } else {
    ctx.globalAlpha = 0.28 * intensity;
    ctx.fillStyle = isDarkSurface ? '#DDE3DB' : '#4C4A43';
    drawSpacedText(ctx, cleanText, 0, 0, tracking, maxSpan);
  }

  ctx.restore();
}

function applyBrandFinishShader(
  bCtx: CanvasRenderingContext2D,
  w: number,
  h: number,
  finish: BrandFinish,
  bodyHex: string
): void {
  if (finish === 'silkscreen') return;

  bCtx.save();
  bCtx.globalCompositeOperation = 'source-atop';

  if (finish === 'brass-foil' || finish === 'silver-foil') {
    const grad = bCtx.createLinearGradient(0, 0, w, h * 0.9);
    if (finish === 'brass-foil') {
      grad.addColorStop(0, '#8A6F3A');
      grad.addColorStop(0.25, '#DFC487');
      grad.addColorStop(0.45, '#FAF0D0');
      grad.addColorStop(0.66, '#AE8F50');
      grad.addColorStop(0.86, '#E8CE92');
      grad.addColorStop(1, '#816733');
    } else {
      grad.addColorStop(0, '#7D8489');
      grad.addColorStop(0.24, '#D9DFE3');
      grad.addColorStop(0.44, '#FFFFFF');
      grad.addColorStop(0.68, '#959DA2');
      grad.addColorStop(0.88, '#E4E8EC');
      grad.addColorStop(1, '#798085');
    }
    bCtx.fillStyle = grad;
    bCtx.fillRect(0, 0, w, h);
  } else if (finish === 'blind-deboss') {
    const rgb = hexToRgb(bodyHex);
    const debossGrad = bCtx.createLinearGradient(0, 0, 0, h);
    debossGrad.addColorStop(0, rgbStr(adjustLightness(rgb, -0.26), 0.95));
    debossGrad.addColorStop(1, rgbStr(adjustLightness(rgb, -0.16), 0.95));
    bCtx.fillStyle = debossGrad;
    bCtx.fillRect(0, 0, w, h);
  }

  bCtx.restore();
}

/**
 * Renders the flat front cylindrical label strip at high supersampling, ready to be wrapped
 * horizontally across the curved bottle front hemisphere via slice mapping.
 */
function buildBrandStripCanvas(
  bottle: BottleVariant,
  logoImg: HTMLImageElement | null,
  config: BrandConfig,
  adjustment: BottleAdjustment,
  metrics: PlacementMetrics,
  stripW: number,
  stripH: number,
  labelTopPx: number,
  labelHeightPx: number,
  canvasHeight: number
): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = Math.max(64, Math.round(stripW));
  off.height = Math.max(64, Math.round(stripH));
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const inkHex = metrics.resolvedInkHex;
  const s = stripW / 320;
  const layout = config.labelLayout ?? 'minimal-center';

  // Matte Paper Label Backing (only drawn in offscreen strip so paper wraps cylindrically too)
  if (config.surfaceMode === 'matte-label') {
    const padX = stripW * 0.055;
    const padY = stripH * 0.018;
    ctx.save();
    ctx.fillStyle = 'rgba(244, 240, 233, 0.96)';
    ctx.beginPath();
    ctx.roundRect(padX, padY, stripW - padX * 2, stripH - padY * 2, 5 * s);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 22, 18, 0.08)';
    ctx.lineWidth = Math.max(1, 1.2 * s);
    ctx.stroke();
    ctx.restore();
  }

  const adjX = adjustment.offsetX * stripW * 0.45;
  const adjY = -adjustment.offsetY * stripH * 0.45;
  const scaleMult = adjustment.scaleMultiplier;
  const logoMaxW = Math.max(1200, Math.round(stripW * 1.4));
  const tintedLogo = isDrawableImageSource(logoImg)
    ? buildTintedLogoCanvas(logoImg, inkHex, logoMaxW)
    : null;

  const drawLogoAt = (cx: number, topY: number, widthPx: number) => {
    if (!tintedLogo) return 0;
    const hPx = widthPx / Math.max(0.2, config.logoAspectRatio);
    ctx.drawImage(tintedLogo, cx - widthPx / 2, topY, widthPx, hPx);
    return hPx;
  };

  if (layout === 'side-spine') {
    // Editorial two-column asymmetrical layout inspired by contemporary apothecary packaging
    const leftX = stripW * 0.13 + adjX;
    const colMaxW = stripW * 0.56;
    const logoW = stripW * clamp(config.logoWidthRatio * 0.68 * scaleMult, 0.16, 0.46);
    if (tintedLogo) {
      const hPx = logoW / Math.max(0.2, config.logoAspectRatio);
      ctx.drawImage(tintedLogo, leftX, stripH * 0.09 + adjY, logoW, hPx);
    }

    if (config.showProductText) {
      const titleFont = stripW * 0.096 * scaleMult;
      const subFont = stripW * 0.047 * scaleMult;
      const titleY = stripH * 0.66 - config.bottomOffsetRatio * stripH * 0.25 + adjY;

      ctx.fillStyle = inkHex;
      ctx.textBaseline = 'top';
      ctx.font = `700 ${titleFont}px "Plus Jakarta Sans", sans-serif`;
      drawSpacedText(ctx, bottle.productTitle, leftX, titleY, titleFont * 0.02, colMaxW, 'left');

      ctx.font = `500 ${subFont}px "DM Sans", sans-serif`;
      drawSpacedText(
        ctx,
        bottle.productSubtitle,
        leftX,
        titleY + titleFont * 1.24,
        0,
        colMaxW,
        'left'
      );

      ctx.globalAlpha = 0.68;
      ctx.font = `500 ${subFont * 0.88}px "DM Sans", sans-serif`;
      drawSpacedText(
        ctx,
        bottle.capacityLabel || '500 ml',
        leftX,
        stripH * 0.87 + adjY,
        subFont * 0.05,
        colMaxW,
        'left'
      );
      ctx.globalAlpha = 1;
    }

    // Large architectural vertical brand mark along right spine
    if (config.showReusableText) {
      const spineText = config.reusableText.trim() || 'REUSABLE BOTTLE';
      ctx.save();
      ctx.translate(stripW * 0.83, stripH * 0.50);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = inkHex;
      ctx.globalAlpha = 0.38 * config.reusableIntensity;
      ctx.font = `600 ${stripW * 0.088}px "Plus Jakarta Sans", sans-serif`;
      ctx.textBaseline = 'middle';
      drawSpacedText(ctx, spineText, 0, 0, stripW * 0.018, stripH * 0.78, 'center');
      ctx.restore();
    }
  } else if (layout === 'apothecary-band') {
    const cx = stripW * 0.5 + adjX;
    const padX = stripW * 0.11;
    const bandTop = stripH * 0.12 + adjY;
    const bandBot = stripH * 0.86 + adjY;
    const lineW = Math.max(1.2, 1.6 * s);

    ctx.strokeStyle = inkHex;
    ctx.lineWidth = lineW;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(padX, bandTop);
    ctx.lineTo(stripW - padX, bandTop);
    ctx.moveTo(padX, bandBot);
    ctx.lineTo(stripW - padX, bandBot);
    ctx.stroke();

    // Inner subtle hairline rule
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    ctx.moveTo(padX, bandBot - stripH * 0.11);
    ctx.lineTo(stripW - padX, bandBot - stripH * 0.11);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const logoW = stripW * clamp(config.logoWidthRatio * 0.92 * scaleMult, 0.24, 0.62);
    const logoTop = bandTop + stripH * 0.08;
    const logoH = drawLogoAt(cx, logoTop, logoW);

    if (config.showProductText) {
      const titleFont = stripW * 0.095 * scaleMult;
      const subFont = stripW * 0.045 * scaleMult;
      const titleY = Math.max(logoTop + logoH + stripH * 0.08, stripH * 0.46 + adjY);

      ctx.fillStyle = inkHex;
      ctx.textBaseline = 'top';
      ctx.font = `700 ${titleFont}px "Plus Jakarta Sans", sans-serif`;
      drawSpacedText(ctx, bottle.productTitle, cx, titleY, titleFont * 0.05, stripW * 0.76, 'center');

      ctx.font = `500 ${subFont}px "DM Sans", sans-serif`;
      drawSpacedText(
        ctx,
        bottle.productSubtitle,
        cx,
        titleY + titleFont * 1.32,
        0,
        stripW * 0.78,
        'center'
      );
    }

    const footerY = bandBot - stripH * 0.055;
    ctx.fillStyle = inkHex;
    ctx.globalAlpha = 0.72;
    ctx.font = `600 ${stripW * 0.036}px "DM Sans", sans-serif`;
    ctx.textBaseline = 'middle';
    const footerTxt = config.showReusableText
      ? `${bottle.capacityLabel || '500 ml'} · ${config.reusableText}`
      : bottle.capacityLabel || '500 ml';
    drawSpacedText(ctx, footerTxt, cx, footerY, stripW * 0.006, stripW * 0.76, 'center');
    ctx.globalAlpha = 1;
  } else if (layout === 'monogram-top') {
    const cx = stripW * 0.5 + adjX;
    const logoW = stripW * clamp(config.logoWidthRatio * 0.96 * scaleMult, 0.24, 0.64);
    drawLogoAt(cx, stripH * 0.08 + adjY, logoW);

    if (config.showReusableText) {
      drawReusableVerticalMark(
        ctx,
        config.reusableText,
        bottle.tone,
        config.vesselMaterial,
        config.reusableFinish,
        config.reusableIntensity,
        cx,
        stripH * 0.44 + adjY,
        Math.min(stripW * 0.072, stripH * 0.048),
        stripH * 0.38,
        s
      );
    }

    if (config.showProductText) {
      const titleFont = stripW * 0.095 * scaleMult;
      const subFont = stripW * 0.045 * scaleMult;
      const bottomBase = stripH * (1 - clamp(config.bottomOffsetRatio, 0.02, 0.26)) + adjY;
      const titleY = bottomBase - titleFont * 1.8;

      ctx.fillStyle = inkHex;
      ctx.textBaseline = 'top';
      ctx.font = `700 ${titleFont}px "Plus Jakarta Sans", sans-serif`;
      drawSpacedText(ctx, bottle.productTitle, cx, titleY, titleFont * 0.04, stripW * 0.84, 'center');

      ctx.font = `500 ${subFont}px "DM Sans", sans-serif`;
      drawSpacedText(
        ctx,
        bottle.productSubtitle,
        cx,
        titleY + titleFont * 1.24,
        0,
        stripW * 0.88,
        'center'
      );
    }
  } else {
    // 'minimal-center': Classic rill layout aligned cleanly with parametric anchor points
    const cx = stripW * 0.5 + adjX;
    const toStripY = (normY: number) =>
      ((normY * canvasHeight - labelTopPx) / Math.max(1, labelHeightPx)) * stripH;

    if (config.showReusableText) {
      drawReusableVerticalMark(
        ctx,
        config.reusableText,
        bottle.tone,
        config.vesselMaterial,
        config.reusableFinish,
        config.reusableIntensity,
        cx,
        toStripY(metrics.reusableAnchor.centerY),
        Math.min(stripW * 0.082, stripH * 0.048),
        (metrics.reusableAnchor.spanHeightH / Math.max(0.05, metrics.labelArea.height)) * stripH,
        s
      );
    }

    const logoW = stripW * clamp((config.logoWidthRatio / 0.86) * scaleMult, 0.18, 0.84);
    const logoH = logoW / Math.max(0.2, config.logoAspectRatio);
    const logoY = toStripY(metrics.logoRect.y);
    if (tintedLogo) {
      ctx.drawImage(tintedLogo, cx - logoW / 2, logoY, logoW, logoH);
    }

    if (config.showProductText) {
      const titleFont = stripW * 0.095 * scaleMult;
      const subFont = stripW * 0.045 * scaleMult;
      const titleY = toStripY(metrics.titleAnchor.topY);
      const subY = toStripY(metrics.subtitleAnchor.topY);

      ctx.fillStyle = inkHex;
      ctx.textBaseline = 'top';
      ctx.font = `700 ${titleFont}px "Plus Jakarta Sans", sans-serif`;
      drawSpacedText(ctx, bottle.productTitle, cx, titleY, titleFont * 0.03, stripW * 0.9, 'center');

      ctx.font = `500 ${subFont}px "DM Sans", sans-serif`;
      drawSpacedText(
        ctx,
        bottle.productSubtitle,
        cx,
        subY,
        0,
        stripW * 0.94,
        'center'
      );
    }
  }

  applyBrandFinishShader(ctx, off.width, off.height, config.brandFinish ?? 'silkscreen', bottle.bodyHex);
  return off;
}

export interface DrawBottleCallOptions {
  transparent?: boolean;
  patternImg?: HTMLImageElement | null;
  override?: BottleOverride;
  palette?: BackdropPalette;
  drawShadow?: boolean;
  drawFloorReflection?: boolean;
}

export function drawBottleAndBranding(
  ctx: CanvasRenderingContext2D,
  canvasWidth: number,
  canvasHeight: number,
  bottle: BottleVariant,
  logoImg: HTMLImageElement | null,
  config: BrandConfig,
  adjustment: BottleAdjustment = DEFAULT_ADJUSTMENT,
  showGuides = false,
  options?: DrawBottleCallOptions
): { metrics: PlacementMetrics; g: VesselGeometryPx } {
  const resScale = canvasWidth / 896;
  const transparent = options?.transparent ?? config.exportBackground === 'transparent';
  const override = options?.override;
  const transform =
    override?.useCustomPose && override.transform
      ? override.transform
      : config.transform ?? DEFAULT_TRANSFORM;
  const patternMode = override?.patternMode ?? config.patternMode ?? 'none';

  const metrics = computePlacementMetrics(
    bottle.bounds,
    bottle.tone,
    config,
    adjustment,
    canvasWidth / canvasHeight,
    transform.yawDeg
  );
  const g = getVesselGeometryPx(
    metrics.bounds,
    config.shoulderStyle,
    canvasWidth,
    canvasHeight,
    transform.yawDeg,
    transform.pitchDeg
  );

  const tx = transform.posX * canvasWidth;
  const ty = transform.posY * canvasHeight;
  const rotRad = (clamp(transform.rotateDeg, -45, 45) * Math.PI) / 180;
  const scaleZ = clamp(transform.posZ, 0.62, 1.3);
  const elevationPx = Math.max(
    0,
    -ty + Math.abs(Math.sin(rotRad)) * g.bw * 0.42 + Math.max(0, 1 - scaleZ) * canvasHeight * 0.14
  );

  if (options?.drawShadow !== false) {
    drawBottleFloorShadow(
      ctx,
      g.cx + tx,
      g.baseY + Math.max(0, ty * 0.35),
      g.bw,
      g.baseY - g.neckBottomY + g.bw * 0.45,
      elevationPx,
      scaleZ,
      config,
      transparent,
      resScale
    );
  }

  // Shallow studio mirror floor reflection below upright grounded bottle (with smooth vertical fade)
  const refl = !transparent ? clamp(config.floorReflectivity ?? 0, 0, 0.5) : 0;
  if (
    refl > 0.01 &&
    options?.drawFloorReflection !== false &&
    Math.abs(rotRad) < 0.08 &&
    elevationPx < g.bw * 0.14
  ) {
    const reflectFade = refl * (1 - elevationPx / (g.bw * 0.25));
    const floorY = g.baseY + Math.max(0, ty * 0.35) + g.bw * 0.01;
    const reflectH = Math.min(canvasHeight - floorY, g.bw * 0.65);
    if (reflectFade > 0.01 && reflectH > 10) {
      const refW = Math.max(16, Math.round(g.bw * 1.2 * scaleZ));
      const refH = Math.max(12, Math.round(reflectH));
      const refCanvas = document.createElement('canvas');
      refCanvas.width = refW;
      refCanvas.height = refH;
      const rCtx = refCanvas.getContext('2d');
      if (rCtx) {
        rCtx.save();
        rCtx.translate(refW * 0.5, 0);
        rCtx.scale(scaleZ, -scaleZ * 0.62);
        rCtx.translate(-g.cx, -g.baseY);
        traceVesselPath(rCtx, g, config.shoulderStyle);
        rCtx.clip();
        drawCylinderMaterialPass(
          rCtx,
          g.left,
          g.neckBottomY,
          g.bw,
          g.baseY + g.baseCurveDrop - g.neckBottomY,
          bottle.bodyHex,
          config.vesselMaterial,
          config.vesselMaterial === 'architectural-glass',
          g.shoulderY,
          resScale,
          Math.sin(g.yawRad),
          g.pitchSin
        );
        rCtx.restore();

        // Vertical fade-out mask into the studio floor
        rCtx.save();
        rCtx.globalCompositeOperation = 'destination-in';
        const fadeGrad = rCtx.createLinearGradient(0, 0, 0, refH);
        fadeGrad.addColorStop(0, 'rgba(255,255,255,0.85)');
        fadeGrad.addColorStop(0.45, 'rgba(255,255,255,0.32)');
        fadeGrad.addColorStop(1, 'rgba(255,255,255,0)');
        rCtx.fillStyle = fadeGrad;
        rCtx.fillRect(0, 0, refW, refH);
        rCtx.restore();

        ctx.save();
        ctx.globalAlpha = reflectFade * 0.65;
        ctx.drawImage(refCanvas, g.cx + tx - refW * 0.5, floorY);
        ctx.restore();
      }
    }
  }

  // Apply 3D Transform (X, Y, Z scale, Roll Rotation) around vessel center
  const pivotX = g.cx;
  const pivotY = (g.neckBottomY + g.baseY) * 0.5;

  ctx.save();
  ctx.translate(pivotX + tx, pivotY + ty);
  ctx.rotate(rotRad);
  ctx.scale(scaleZ, scaleZ);
  ctx.translate(-pivotX, -pivotY);

  // Closure / Cap / Sprayer + Split Metallic Collar Accent
  const closureAppearance = resolveClosureAppearance(
    bottle,
    config.vesselMaterial,
    config.closureMaterial
  );
  drawClosure(
    ctx,
    g,
    bottle.closureType,
    closureAppearance.hex,
    closureAppearance.material,
    config.collarAccent ?? 'match',
    resScale
  );

  // Vessel Body + Glass Dip Tube + Subtle Patterns + Specular/Bounce Rim Lighting
  const lightShift = Math.sin(g.yawRad);
  ctx.save();
  traceVesselPath(ctx, g, config.shoulderStyle);
  ctx.clip();

  drawCylinderMaterialPass(
    ctx,
    g.left,
    g.neckBottomY,
    g.bw,
    g.baseY + g.baseCurveDrop - g.neckBottomY,
    bottle.bodyHex,
    config.vesselMaterial,
    config.vesselMaterial === 'architectural-glass',
    g.shoulderY,
    resScale,
    lightShift,
    g.pitchSin,
    bottle.closureType,
    g
  );

  drawVesselPatternOverlay(
    ctx,
    g,
    patternMode,
    config.patternOpacity ?? 0.3,
    config.patternScale ?? 1,
    bottle.bodyHex,
    bottle.tone,
    options?.patternImg ?? null,
    resScale
  );

  // Environment bounce rim light along outer edges matching active studio backdrop palette
  if (!transparent && options?.palette) {
    const bounceRgb = hexToRgb(options.palette.bounceTint);
    const bounceGrad = ctx.createLinearGradient(g.left, 0, g.right, 0);
    bounceGrad.addColorStop(0, rgbStr(bounceRgb, 0.34));
    bounceGrad.addColorStop(0.08, rgbStr(bounceRgb, 0));
    bounceGrad.addColorStop(0.92, rgbStr(bounceRgb, 0));
    bounceGrad.addColorStop(1, rgbStr(bounceRgb, 0.30));
    ctx.fillStyle = bounceGrad;
    ctx.fillRect(g.left, g.neckBottomY, g.bw, g.baseY + g.baseCurveDrop - g.neckBottomY);
  }

  const shoulderBevelGrad = ctx.createLinearGradient(0, g.neckBottomY, 0, g.shoulderY + g.bw * 0.08);
  shoulderBevelGrad.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
  shoulderBevelGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.08)');
  shoulderBevelGrad.addColorStop(0.9, 'rgba(0, 0, 0, 0.04)');
  shoulderBevelGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = shoulderBevelGrad;
  ctx.fillRect(g.left, g.neckBottomY, g.bw, g.shoulderY - g.neckBottomY + g.bw * 0.08);

  const neckShadowGrad = ctx.createLinearGradient(0, g.neckBottomY, 0, g.neckBottomY + g.bw * 0.06);
  neckShadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.22)');
  neckShadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = neckShadowGrad;
  ctx.fillRect(g.neckLeft - g.bw * 0.08, g.neckBottomY, g.neckWidth + g.bw * 0.16, g.bw * 0.06);

  const heelGrad = ctx.createLinearGradient(0, g.baseY - g.bw * 0.08, 0, g.baseY + g.baseCurveDrop);
  heelGrad.addColorStop(0, 'rgba(0,0,0,0)');
  heelGrad.addColorStop(1, 'rgba(0,0,0,0.16)');
  ctx.fillStyle = heelGrad;
  ctx.fillRect(g.left, g.baseY - g.bw * 0.08, g.bw, g.bw * 0.08 + g.baseCurveDrop);
  ctx.restore();

  // Crisp vessel outline rim
  ctx.save();
  traceVesselPath(ctx, g, config.shoulderStyle);
  ctx.strokeStyle = transparent ? 'rgba(20, 22, 18, 0.11)' : 'rgba(20, 22, 18, 0.08)';
  ctx.lineWidth = Math.max(1, canvasWidth * 0.0014);
  ctx.stroke();
  ctx.restore();

  // High-Res Cylindrical Ink Wrapping across curved bottle hemisphere
  if (config.enabled) {
    ctx.save();
    traceVesselPath(ctx, g, config.shoulderStyle);
    ctx.clip();

    const labelTopPx = metrics.labelArea.y * canvasHeight;
    const labelHeightPx = metrics.labelArea.height * canvasHeight;
    const brandSupersample = clamp(Math.round(g.bw * 2.6), 440, 1800);
    const brandCanvas = buildBrandStripCanvas(
      bottle,
      logoImg,
      config,
      adjustment,
      metrics,
      brandSupersample,
      Math.round((brandSupersample * labelHeightPx) / Math.max(1, g.bw * 0.86)),
      labelTopPx,
      labelHeightPx,
      canvasHeight
    );

    const slices = computeCylinderWarpSlices(
      g.cx,
      g.bw * 0.5,
      (60 * Math.PI) / 180,
      transform.yawDeg,
      transform.pitchDeg,
      52
    );

    const baseOpacity =
      config.brandFinish === 'blind-deboss' ? clamp(config.inkOpacity, 0.5, 0.92) : config.inkOpacity;

    for (const sl of slices) {
      if (!sl.visible) continue;
      const sx = sl.srcNormX * brandCanvas.width;
      const sw = Math.max(1, sl.srcNormW * brandCanvas.width);
      ctx.globalAlpha = clamp(baseOpacity * sl.lightFactor, 0.18, 1);
      ctx.drawImage(
        brandCanvas,
        sx,
        0,
        sw,
        brandCanvas.height,
        sl.destX,
        labelTopPx + sl.verticalArcY,
        sl.destW + 0.45,
        labelHeightPx
      );
    }

    // Subtle softbox cylindrical gloss pass over inked surface
    ctx.globalAlpha = 1;
    const inkGloss = ctx.createLinearGradient(g.left, 0, g.right, 0);
    inkGloss.addColorStop(0, 'rgba(10, 12, 10, 0.14)');
    inkGloss.addColorStop(0.24, 'rgba(255, 255, 255, 0.12)');
    inkGloss.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
    inkGloss.addColorStop(1, 'rgba(10, 12, 10, 0.16)');
    ctx.fillStyle = inkGloss;
    ctx.fillRect(g.left, labelTopPx, g.bw, labelHeightPx);
    ctx.restore();
  }

  // Optional Studio Alignment Guides
  if (showGuides) {
    ctx.save();
    ctx.setLineDash([4 * resScale, 4 * resScale]);
    ctx.strokeStyle = 'rgba(31, 58, 40, 0.55)';
    ctx.lineWidth = Math.max(1, canvasWidth * 0.0014);

    ctx.beginPath();
    ctx.moveTo(metrics.bounds.centerX * canvasWidth, canvasHeight * 0.12);
    ctx.lineTo(metrics.bounds.centerX * canvasWidth, canvasHeight * 0.92);
    ctx.stroke();

    ctx.strokeRect(
      metrics.labelArea.x * canvasWidth,
      metrics.labelArea.y * canvasHeight,
      metrics.labelArea.width * canvasWidth,
      metrics.labelArea.height * canvasHeight
    );

    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(155, 59, 43, 0.65)';
    ctx.beginPath();
    ctx.moveTo(canvasWidth * 0.14, metrics.lockupBottomY * canvasHeight);
    ctx.lineTo(canvasWidth * 0.86, metrics.lockupBottomY * canvasHeight);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(31, 58, 40, 0.45)';
    ctx.beginPath();
    ctx.moveTo(canvasWidth * 0.14, metrics.bounds.shoulderY * canvasHeight);
    ctx.lineTo(canvasWidth * 0.86, metrics.bounds.shoulderY * canvasHeight);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
  return { metrics, g };
}

export interface RenderVesselOptions {
  transparent?: boolean;
  patternImg?: HTMLImageElement | null;
  studioBgImg?: HTMLImageElement | null;
  override?: BottleOverride;
}

export function renderVesselToCanvas(
  canvas: HTMLCanvasElement,
  bottle: BottleVariant,
  logoImg: HTMLImageElement | null,
  config: BrandConfig,
  adjustment: BottleAdjustment = DEFAULT_ADJUSTMENT,
  showGuides = false,
  options?: RenderVesselOptions
): void {
  const width = canvas.width;
  const height = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const resScale = width / 896;
  const transparent = options?.transparent ?? config.exportBackground === 'transparent';

  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const bounds = computeParametricBounds(config.heightMm, config.widthMm);
  const cx = bounds.centerX * width;
  const bw = bounds.bodyWidth * width;
  const baseY = bounds.baseY * height;
  const horizonY = (bounds.baseY - 0.045) * height;
  const podiumW = Math.max(bw * 2.1, width * 0.56);
  const podiumDepth = bw * 0.16;

  const palette = renderStudioEnvironment(
    ctx,
    width,
    height,
    horizonY,
    cx,
    baseY,
    podiumW,
    podiumDepth,
    config,
    transparent,
    options?.studioBgImg ?? null,
    resScale
  );

  drawBottleAndBranding(ctx, width, height, bottle, logoImg, config, adjustment, showGuides, {
    transparent,
    patternImg: options?.patternImg,
    override: options?.override,
    palette,
    drawShadow: true,
    drawFloorReflection: true,
  });
}
