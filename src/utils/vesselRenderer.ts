import type { BottleTone, BottleVariant, ClosureType, CylinderBounds } from '../data/bottles';
import {
  clamp,
  computePlacementMetrics,
  DEFAULT_ADJUSTMENT,
  DEFAULT_TRANSFORM,
  type BottleAdjustment,
  type BottlePatternMode,
  type BrandConfig,
  type ClosureMaterialMode,
  type PlacementMetrics,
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
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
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
      const a = Math.round(rand() * 13);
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
      const alpha = (0.012 + rand() * 0.042).toFixed(3);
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

export function buildTintedLogoCanvas(
  logoImg: HTMLImageElement,
  hex: string,
  maxWidth = 960
): HTMLCanvasElement {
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
  if (!ctx) return canvas;

  ctx.drawImage(logoImg, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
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

      const nx = w > 1 ? x / (w - 1) : 0.5;
      const sheenFactor = 0.94 + 0.08 * Math.sin(nx * Math.PI);

      data[i] = Math.min(255, Math.round(target.r * sheenFactor));
      data[i + 1] = Math.min(255, Math.round(target.g * sheenFactor));
      data[i + 2] = Math.min(255, Math.round(target.b * sheenFactor));
      data[i + 3] = outAlpha;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  tintedLogoCache.set(key, canvas);
  return canvas;
}

export async function getTintedLogoDataUrl(logoSrc: string, hex: string): Promise<string> {
  const img = await loadImage(logoSrc);
  const canvas = buildTintedLogoCanvas(img, hex, 960);
  return canvas.toDataURL('image/png');
}

interface BackdropPalette {
  wallTop: string;
  wallHorizon: string;
  floorNear: string;
  floorFront: string;
  horizonSharpness: number; // 0 = cyclorama seamless, 1 = crisp architectural edge
  plinthColor: string;
  plinthEdge: string;
  isDark: boolean;
}

function resolveBackdropPalette(
  preset: StudioBackdropPreset,
  customHex: string
): BackdropPalette {
  switch (preset) {
    case 'two-tone':
      return {
        wallTop: '#EAE3D6',
        wallHorizon: '#DDD4C3',
        floorNear: '#C8B9A2',
        floorFront: '#D8CEBC',
        horizonSharpness: 0.9,
        plinthColor: '#D6CCB9',
        plinthEdge: '#B8AA93',
        isDark: false,
      };
    case 'limestone':
      return {
        wallTop: '#E2D8C8',
        wallHorizon: '#D4C7B2',
        floorNear: '#C7B8A0',
        floorFront: '#D9CEBC',
        horizonSharpness: 0.55,
        plinthColor: '#D4C8B4',
        plinthEdge: '#B2A48D',
        isDark: false,
      };
    case 'slate-plinth':
      return {
        wallTop: '#E4E7EA',
        wallHorizon: '#D4D8DD',
        floorNear: '#C3C8CE',
        floorFront: '#D4D8DD',
        horizonSharpness: 0.85,
        plinthColor: '#CBD0D6',
        plinthEdge: '#AEB4BC',
        isDark: false,
      };
    case 'botanical-olive':
      return {
        wallTop: '#C5CCB8',
        wallHorizon: '#B2BBA4',
        floorNear: '#C9C4B4',
        floorFront: '#DBD6C8',
        horizonSharpness: 0.72,
        plinthColor: '#C5C7B8',
        plinthEdge: '#9EA391',
        isDark: false,
      };
    case 'obsidian':
      return {
        wallTop: '#2D302E',
        wallHorizon: '#1D1F1E',
        floorNear: '#171918',
        floorFront: '#222523',
        horizonSharpness: 0.75,
        plinthColor: '#292C2A',
        plinthEdge: '#151716',
        isDark: true,
      };
    case 'custom': {
      const base = hexToRgb(customHex);
      const lum = (0.299 * base.r + 0.587 * base.g + 0.114 * base.b) / 255;
      return {
        wallTop: rgbStr(adjustLightness(base, 0.12)),
        wallHorizon: rgbStr(base),
        floorNear: rgbStr(adjustLightness(base, -0.14)),
        floorFront: rgbStr(adjustLightness(base, -0.04)),
        horizonSharpness: 0.78,
        plinthColor: rgbStr(adjustLightness(base, -0.06)),
        plinthEdge: rgbStr(adjustLightness(base, -0.24)),
        isDark: lum < 0.32,
      };
    }
    case 'minimal':
    default:
      return {
        wallTop: '#F5F4F0',
        wallHorizon: '#EEEDE8',
        floorNear: '#EAE9E3',
        floorFront: '#F4F3EE',
        horizonSharpness: 0.15,
        plinthColor: '#E8E5DC',
        plinthEdge: '#D2CEC3',
        isDark: false,
      };
  }
}

function drawStudioEffects(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bounds: CylinderBounds,
  config: BrandConfig,
  palette: BackdropPalette,
  resScale: number
): void {
  const cx = bounds.centerX * w;
  const bw = bounds.bodyWidth * w;
  const baseY = bounds.baseY * h;
  const horizonY = (bounds.baseY - 0.045) * h;
  const lightRad = (clamp(config.studioLightAngleDeg, -75, 75) * Math.PI) / 180;

  if (config.studioEffect === 'soft') {
    const softGrad = ctx.createRadialGradient(
      w * 0.28,
      h * 0.22,
      w * 0.05,
      w * 0.45,
      h * 0.42,
      w * 0.95
    );
    softGrad.addColorStop(0, palette.isDark ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.45)');
    softGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = softGrad;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  if (config.studioEffect === 'sunlight-slash') {
    ctx.save();
    // Ambient room shade outside the architectural sunlight window beam
    ctx.fillStyle = palette.isDark ? 'rgba(0,0,0,0.28)' : 'rgba(34, 28, 20, 0.22)';
    ctx.fillRect(0, 0, w, h);

    // Warm angled architectural window light beam slicing across wall and floor
    const shiftX = Math.tan(lightRad) * h * 0.56;
    const beamGrad = ctx.createLinearGradient(0, 0, w, h);
    beamGrad.addColorStop(0, 'rgba(255, 251, 240, 0.72)');
    beamGrad.addColorStop(0.5, 'rgba(255, 247, 230, 0.48)');
    beamGrad.addColorStop(1, 'rgba(255, 244, 224, 0.22)');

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

    // Secondary narrow architectural window mullion slash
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
    const slabW = Math.max(bw * 2.1, w * 0.56);
    const slabTopY = baseY - bw * 0.015;
    const slabTopDepth = bw * 0.16;
    const slabFrontH = bw * 0.18;
    const slabLeft = cx - slabW / 2;

    ctx.save();
    const underGrad = ctx.createLinearGradient(0, slabTopY + slabTopDepth + slabFrontH, 0, slabTopY + slabTopDepth + slabFrontH + bw * 0.14);
    underGrad.addColorStop(0, 'rgba(14, 16, 14, 0.24)');
    underGrad.addColorStop(1, 'rgba(14, 16, 14, 0)');
    ctx.fillStyle = underGrad;
    ctx.fillRect(slabLeft - bw * 0.12, slabTopY + slabTopDepth + slabFrontH, slabW + bw * 0.24, bw * 0.14);

    const deckInset = bw * 0.14;
    const deckGrad = ctx.createLinearGradient(0, slabTopY - slabTopDepth * 0.45, 0, slabTopY + slabTopDepth * 0.55);
    deckGrad.addColorStop(0, palette.wallTop);
    deckGrad.addColorStop(1, palette.plinthColor);
    ctx.fillStyle = deckGrad;
    ctx.beginPath();
    ctx.moveTo(slabLeft + deckInset, slabTopY - slabTopDepth * 0.45);
    ctx.lineTo(slabLeft + slabW - deckInset, slabTopY - slabTopDepth * 0.45);
    ctx.lineTo(slabLeft + slabW, slabTopY + slabTopDepth * 0.55);
    ctx.lineTo(slabLeft, slabTopY + slabTopDepth * 0.55);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
    ctx.fillRect(slabLeft, slabTopY + slabTopDepth * 0.55 - 1.5 * resScale, slabW, 2 * resScale);

    const faceGrad = ctx.createLinearGradient(slabLeft, 0, slabLeft + slabW, 0);
    faceGrad.addColorStop(0, palette.plinthEdge);
    faceGrad.addColorStop(0.28, palette.plinthColor);
    faceGrad.addColorStop(0.75, palette.plinthEdge);
    faceGrad.addColorStop(1, palette.floorNear);
    ctx.fillStyle = faceGrad;
    ctx.fillRect(slabLeft, slabTopY + slabTopDepth * 0.55, slabW, slabFrontH);
    ctx.restore();
    return;
  }

  if (config.studioEffect === 'vignette') {
    ctx.save();
    const vigGrad = ctx.createRadialGradient(cx, horizonY * 0.65, bw * 0.7, cx, h * 0.5, w * 0.92);
    vigGrad.addColorStop(0, 'rgba(255,255,255,0.16)');
    vigGrad.addColorStop(0.55, 'rgba(0,0,0,0)');
    vigGrad.addColorStop(1, 'rgba(10, 12, 10, 0.28)');
    ctx.fillStyle = vigGrad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

function drawStudioBackdropAndFloorShadow(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bounds: CylinderBounds,
  config: BrandConfig,
  transparent: boolean,
  studioBgImg: HTMLImageElement | null,
  resScale: number
): void {
  const cx = bounds.centerX * w;
  const bw = bounds.bodyWidth * w;
  const baseY = bounds.baseY * h;
  const transform = config.transform ?? DEFAULT_TRANSFORM;

  if (!transparent) {
    const palette = resolveBackdropPalette(config.studioBackdrop, config.studioCustomBgHex);
    const horizonY = (bounds.baseY - 0.045) * h;

    if (config.studioBackdrop === 'custom' && studioBgImg) {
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
      ctx.drawImage(studioBgImg, dx, dy, drawW, drawH);
    } else {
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
          ctx.globalAlpha = 0.75;
          ctx.fillStyle = pat;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
        }
      }
    }

    drawStudioEffects(ctx, w, h, bounds, config, palette, resScale);
  }

  // Dynamic studio floor shadow projected from bottle's 3D transform (posX, posY, posZ, rotateDeg)
  const tx = transform.posX * w;
  const ty = transform.posY * h;
  const scaleZ = clamp(transform.posZ, 0.65, 1.3);
  const rotRad = (clamp(transform.rotateDeg, -45, 45) * Math.PI) / 180;
  const lightRad = (clamp(config.studioLightAngleDeg, -75, 75) * Math.PI) / 180;

  // Height above the studio floor increases when lifted (ty < 0) or tilted
  const elevationPx = Math.max(
    0,
    -ty + Math.abs(Math.sin(rotRad)) * bw * 0.42 + Math.max(0, 1 - scaleZ) * h * 0.14
  );
  const shadowIntensity = clamp(config.studioShadowIntensity, 0, 1.4);
  if (shadowIntensity <= 0.01) return;

  const spread = 1 + elevationPx / (bw * 1.15);
  const fade = 1 / (1 + elevationPx / (bw * 1.45));
  const shadowCenterX = cx + tx + Math.sin(lightRad) * (bw * 0.12 + elevationPx * 0.32);
  const shadowFloorY = baseY + Math.max(0, ty * 0.35) + bw * 0.012;

  if (!transparent) {
    if (config.studioShadowStyle === 'long-sun') {
      // Crisp-edged diagonal bottle cast silhouette projected cleanly across the floor
      const reachX = Math.sin(lightRad) * bw * (1.35 + Math.abs(Math.tan(lightRad)) * 0.55) * spread;
      const reachY = -bw * 0.16 * spread;
      const anchorX = cx + tx;
      const anchorY = shadowFloorY;
      const endX = anchorX + reachX;
      const endY = anchorY + reachY;
      const baseHalfW = bw * 0.44 * scaleZ;
      const tipHalfW = bw * 0.28 * spread * scaleZ;

      ctx.save();
      if (typeof ctx.filter === 'string') {
        ctx.filter = `blur(${Math.round((3.5 + elevationPx * 0.08) * resScale)}px)`;
      }
      const sunGrad = ctx.createLinearGradient(anchorX, anchorY, endX, endY);
      sunGrad.addColorStop(0, `rgba(16, 18, 14, ${0.34 * shadowIntensity * fade})`);
      sunGrad.addColorStop(0.55, `rgba(16, 18, 14, ${0.18 * shadowIntensity * fade})`);
      sunGrad.addColorStop(1, 'rgba(16, 18, 14, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.moveTo(anchorX - baseHalfW, anchorY);
      ctx.lineTo(anchorX + baseHalfW, anchorY);
      ctx.lineTo(endX + tipHalfW, endY);
      ctx.quadraticCurveTo(endX + reachX * 0.1, endY - bw * 0.06, endX - tipHalfW, endY);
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
      castGrad.addColorStop(0, `rgba(18, 20, 16, ${0.2 * shadowIntensity * fade})`);
      castGrad.addColorStop(0.5, `rgba(18, 20, 16, ${0.085 * shadowIntensity * fade})`);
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

  // Tight alpha-only AO contact/drop ellipse beneath bottle (works on both Studio & Transparent PNG)
  ctx.save();
  const aoRx = bw * 0.58 * spread * scaleZ;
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

  ctx.quadraticCurveTo(g.cx, g.baseY + g.baseCurveDrop, g.right - rBottom, g.baseY + g.baseCurveDrop * 0.35);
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
  pitchSin = 0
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
      const bodyTop = shoulderY ? Math.max(top + height * 0.24, shoulderY + width * 0.14) : top + height * 0.26;
      const puntTop = top + height - width * 0.13;
      const liquidGrad = ctx.createLinearGradient(left, bodyTop, left + width, bodyTop);
      liquidGrad.addColorStop(0, rgbStr(adjustLightness(base, -0.38), 0.38));
      liquidGrad.addColorStop(0.24, rgbStr(adjustLightness(base, 0.08), 0.24));
      liquidGrad.addColorStop(0.74, rgbStr(adjustLightness(base, -0.18), 0.34));
      liquidGrad.addColorStop(1, rgbStr(adjustLightness(base, -0.42), 0.44));
      ctx.fillStyle = liquidGrad;
      ctx.fillRect(left + width * 0.05, bodyTop, width * 0.9, Math.max(0, puntTop - bodyTop));

      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.fillRect(left + width * 0.042, top, width * 0.016, height);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(left + width * 0.942, top, width * 0.014, height);

      ctx.strokeStyle = rgbStr(adjustLightness(base, 0.48), 0.65);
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
    // True 3D architectural fluted vertical ribs wrapped around cylinder angle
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
    // Minimal luxury condensation micro-droplets with curved specular rim highlights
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

      // Subtle shadow below droplet
      ctx.fillStyle = `rgba(10, 14, 10, ${0.24 * strength})`;
      ctx.beginPath();
      ctx.ellipse(dx + r * 0.18, dy + r * 0.38, r * 0.95, r * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Translucent spherical water dome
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

      // Crisp micro-specular dot
      ctx.fillStyle = `rgba(255, 255, 255, ${0.88 * strength})`;
      ctx.beginPath();
      ctx.arc(dx - r * 0.28, dy - r * 0.34, Math.max(0.8, r * 0.22), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (patternMode === 'custom' && patternImg && patternImg.naturalWidth > 0) {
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
  }

  // Re-apply subtle cylindrical shading wrap on top of pattern so it hugs the 3D curvature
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

  const neckCollarH = g.bw * 0.045;
  const neckCollarY = g.neckBottomY - neckCollarH;
  drawClosurePart(
    ctx,
    g.neckLeft - edgeInset,
    neckCollarY,
    g.neckWidth + edgeInset * 2,
    neckCollarH + 4 * resScale,
    2 * resScale,
    hex,
    material,
    resScale,
    lightShift
  );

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
    ctx.ellipse(g.cx, capY + capW * 0.06, capW * 0.36, Math.max(1, discRy * 0.68), 0, 0.1, Math.PI - 0.1);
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
    ctx.quadraticCurveTo(g.cx - g.bw * 0.12 * yawCos + yawSignShift, headTop, headRight - 4 * resScale, headTop);
    ctx.quadraticCurveTo(headRight, headTop, headRight, headTop + headH * 0.4);
    ctx.lineTo(headRight, headTop + headH * 0.88);
    ctx.lineTo(g.cx - stemW * 0.45, headTop + headH * 0.88);
    ctx.quadraticCurveTo(g.cx - g.bw * 0.18 * yawCos + yawSignShift, headTop + headH * 0.62, headLeft, headTop + headH * 0.72);
    ctx.closePath();
    ctx.clip();
    drawCylinderMaterialPass(ctx, headLeft, headTop, headRight - headLeft, headH, hex, material, false, undefined, resScale, lightShift);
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
    ctx.quadraticCurveTo(g.cx - g.bw * 0.05 * yawCos + yawSignShift, headTopY - g.bw * 0.04, tailX - g.bw * 0.04, headTopY + g.bw * 0.04);
    ctx.quadraticCurveTo(tailX + g.bw * 0.04, headBaseY - g.bw * 0.04, tailX, headBaseY);
    ctx.lineTo(riserX - g.bw * 0.06, headBaseY);
    ctx.quadraticCurveTo(g.cx - g.bw * 0.22 * yawCos + yawSignShift, headTopY + g.bw * 0.14, nozzleX, headTopY + g.bw * 0.14);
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
  maxWidthPx?: number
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

  let cursorX = centerX - totalWidth / scale / 2;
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
  metrics: PlacementMetrics,
  canvasWidth: number,
  canvasHeight: number
): void {
  const cleanText = text.trim();
  if (!cleanText) return;

  const s = canvasWidth / 896;
  const cx = metrics.reusableAnchor.centerX * canvasWidth;
  const cy = metrics.reusableAnchor.centerY * canvasHeight;
  const fontSize = metrics.reusableAnchor.fontSizeW * canvasWidth;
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
  const maxSpan = metrics.reusableAnchor.spanHeightH * canvasHeight;

  if (finish === 'ingrained') {
    if (vesselMaterial === 'architectural-glass') {
      ctx.globalAlpha = 0.28 * intensity;
      ctx.fillStyle = isDarkSurface ? 'rgba(0, 0, 0, 0.5)' : 'rgba(28, 32, 26, 0.35)';
      drawSpacedText(ctx, cleanText, -0.7 * s, -0.8 * s, tracking, maxSpan);

      ctx.globalAlpha = 0.62 * intensity;
      ctx.fillStyle = isDarkSurface ? 'rgba(245, 248, 244, 0.8)' : 'rgba(255, 255, 255, 0.88)';
      drawSpacedText(ctx, cleanText, 0, 0, tracking, maxSpan);
    } else {
      ctx.globalAlpha = 0.55 * intensity;
      ctx.fillStyle = isDarkSurface ? 'rgba(196, 218, 200, 0.34)' : 'rgba(255, 253, 248, 0.65)';
      drawSpacedText(ctx, cleanText, 0.9 * s, 1.1 * s, tracking, maxSpan);

      ctx.globalAlpha = 0.65 * intensity;
      ctx.fillStyle = isDarkSurface ? 'rgba(4, 10, 6, 0.72)' : 'rgba(48, 42, 34, 0.34)';
      drawSpacedText(ctx, cleanText, -0.9 * s, -1.0 * s, tracking, maxSpan);

      ctx.globalAlpha = 0.42 * intensity;
      ctx.fillStyle = isDarkSurface ? '#0A160E' : '#574E42';
      drawSpacedText(ctx, cleanText, 0, 0, tracking, maxSpan);
    }
  } else if (finish === 'embossed') {
    ctx.globalAlpha = 0.5 * intensity;
    ctx.fillStyle = isDarkSurface ? 'rgba(4, 10, 6, 0.75)' : 'rgba(45, 40, 32, 0.32)';
    drawSpacedText(ctx, cleanText, 1.1 * s, 1.3 * s, tracking, maxSpan);

    ctx.globalAlpha = 0.72 * intensity;
    ctx.fillStyle = isDarkSurface ? 'rgba(180, 205, 186, 0.36)' : 'rgba(255, 254, 250, 0.72)';
    drawSpacedText(ctx, cleanText, -0.9 * s, -0.9 * s, tracking, maxSpan);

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
    drawSpacedText(ctx, cleanText, 0.7 * s, 0.9 * s, tracking, maxSpan);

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

export interface RenderVesselOptions {
  transparent?: boolean;
  patternImg?: HTMLImageElement | null;
  studioBgImg?: HTMLImageElement | null;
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
  const transform = config.transform ?? DEFAULT_TRANSFORM;

  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const metrics = computePlacementMetrics(
    bottle.bounds,
    bottle.tone,
    config,
    adjustment,
    width / height,
    transform.yawDeg
  );
  const g = getVesselGeometryPx(
    metrics.bounds,
    config.shoulderStyle,
    width,
    height,
    transform.yawDeg,
    transform.pitchDeg
  );

  // 1. Studio backdrop, lighting effects, architectural podium & dynamic ground shadow
  drawStudioBackdropAndFloorShadow(
    ctx,
    width,
    height,
    metrics.bounds,
    config,
    transparent,
    options?.studioBgImg ?? null,
    resScale
  );

  // 2. Apply Bottle 3D Transform (X, Y, Z scale, Roll Rotation) around vessel center
  const pivotX = g.cx;
  const pivotY = (g.neckBottomY + g.baseY) * 0.5;
  const tx = transform.posX * width;
  const ty = transform.posY * height;
  const rotRad = (clamp(transform.rotateDeg, -45, 45) * Math.PI) / 180;
  const scaleZ = clamp(transform.posZ, 0.65, 1.3);

  ctx.save();
  ctx.translate(pivotX + tx, pivotY + ty);
  ctx.rotate(rotRad);
  ctx.scale(scaleZ, scaleZ);
  ctx.translate(-pivotX, -pivotY);

  // 3. Closure / Cap / Sprayer
  const closureAppearance = resolveClosureAppearance(
    bottle,
    config.vesselMaterial,
    config.closureMaterial
  );
  drawClosure(ctx, g, bottle.closureType, closureAppearance.hex, closureAppearance.material, resScale);

  // 4. Vessel Body + Subtle Patterns + Cylindrical Shading Wrap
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
    g.pitchSin
  );

  drawVesselPatternOverlay(
    ctx,
    g,
    config.patternMode ?? 'none',
    config.patternOpacity ?? 0.3,
    config.patternScale ?? 1,
    bottle.bodyHex,
    bottle.tone,
    options?.patternImg ?? null,
    resScale
  );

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
  ctx.lineWidth = Math.max(1, width * 0.0014);
  ctx.stroke();
  ctx.restore();

  // 5. Branding (clipped lightly to vessel silhouette when yawed so ink never floats off edges)
  if (config.enabled) {
    ctx.save();
    traceVesselPath(ctx, g, config.shoulderStyle);
    ctx.clip();

    if (config.surfaceMode === 'matte-label') {
      const lx = metrics.labelArea.x * width;
      const ly = metrics.labelArea.y * height;
      const lw = metrics.labelArea.width * width;
      const lh = metrics.labelArea.height * height;

      ctx.save();
      const grad = ctx.createLinearGradient(lx, ly, lx + lw, ly);
      grad.addColorStop(0, 'rgba(232, 227, 217, 0.94)');
      grad.addColorStop(0.32, 'rgba(247, 244, 238, 0.97)');
      grad.addColorStop(0.68, 'rgba(242, 238, 230, 0.96)');
      grad.addColorStop(1, 'rgba(220, 214, 203, 0.93)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(lx, ly, lw, lh, 4 * resScale);
      ctx.fill();

      ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
      ctx.lineWidth = Math.max(1, resScale);
      ctx.stroke();
      ctx.restore();
    }

    if (config.showReusableText) {
      drawReusableVerticalMark(
        ctx,
        config.reusableText,
        bottle.tone,
        config.vesselMaterial,
        config.reusableFinish,
        config.reusableIntensity,
        metrics,
        width,
        height
      );
    }

    if (logoImg) {
      const logoRenderMaxW = Math.max(1400, Math.round(width * 0.65));
      const tintedLogo = buildTintedLogoCanvas(logoImg, metrics.resolvedInkHex, logoRenderMaxW);
      const dx = metrics.logoRect.x * width;
      const dy = metrics.logoRect.y * height;
      const dw = metrics.logoRect.width * width;
      const dh = metrics.logoRect.height * height;

      ctx.save();
      ctx.globalAlpha = config.inkOpacity;
      ctx.drawImage(tintedLogo, dx, dy, dw, dh);
      ctx.restore();
    }

    if (config.showProductText) {
      const titleFontPx = metrics.titleAnchor.fontSizeW * width;
      const subtitleFontPx = metrics.subtitleAnchor.fontSizeW * width;
      const titleCenterX = metrics.titleAnchor.centerX * width;
      const titleTopPx = metrics.titleAnchor.topY * height;
      const subtitleTopPx = metrics.subtitleAnchor.topY * height;

      ctx.save();
      ctx.globalAlpha = config.inkOpacity;
      ctx.fillStyle = metrics.resolvedInkHex;
      ctx.textBaseline = 'top';

      ctx.font = `700 ${titleFontPx}px "Plus Jakarta Sans", sans-serif`;
      drawSpacedText(
        ctx,
        bottle.productTitle,
        titleCenterX,
        titleTopPx,
        titleFontPx * 0.03,
        metrics.titleAnchor.maxWidthW * width
      );

      ctx.font = `500 ${subtitleFontPx}px "DM Sans", sans-serif`;
      drawSpacedText(
        ctx,
        bottle.productSubtitle,
        titleCenterX,
        subtitleTopPx,
        0,
        metrics.subtitleAnchor.maxWidthW * width
      );
      ctx.restore();
    }

    ctx.restore();
  }

  // 6. Optional Studio Alignment Guides
  if (showGuides) {
    ctx.save();
    ctx.setLineDash([4 * resScale, 4 * resScale]);
    ctx.strokeStyle = 'rgba(31, 58, 40, 0.55)';
    ctx.lineWidth = Math.max(1, width * 0.0014);

    ctx.beginPath();
    ctx.moveTo(metrics.bounds.centerX * width, height * 0.12);
    ctx.lineTo(metrics.bounds.centerX * width, height * 0.92);
    ctx.stroke();

    ctx.strokeRect(
      metrics.labelArea.x * width,
      metrics.labelArea.y * height,
      metrics.labelArea.width * width,
      metrics.labelArea.height * height
    );

    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(155, 59, 43, 0.65)';
    ctx.beginPath();
    ctx.moveTo(width * 0.14, metrics.lockupBottomY * height);
    ctx.lineTo(width * 0.86, metrics.lockupBottomY * height);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(31, 58, 40, 0.45)';
    ctx.beginPath();
    ctx.moveTo(width * 0.14, metrics.bounds.shoulderY * height);
    ctx.lineTo(width * 0.86, metrics.bounds.shoulderY * height);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
