import * as THREE from 'three';
import type { BottleTone, BottleVariant } from '../data/bottles';
import {
  clamp,
  computePhysicalLabelLayout,
  DEFAULT_ADJUSTMENT,
  isDrawableImageSource,
  type BottleAdjustment,
  type BottlePatternMode,
  type BrandConfig,
  type BrandFinish,
  type PodiumMaterial,
  type ReusableFinish,
  type VesselMaterial,
} from './mockupGeometry';
import { buildTintedLogoCanvas } from './vesselRenderer';

export interface VesselTextureSet {
  albedoMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

export interface PodiumTextureSet {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  dispose: () => void;
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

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
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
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

function getBaseVesselMaterialPbr(mat: VesselMaterial): {
  roughness: number;
  metalness: number;
  clearcoat: number;
  bumpContrast: number;
} {
  switch (mat) {
    case 'brushed-aluminum':
      return { roughness: 0.24, metalness: 0.90, clearcoat: 0.12, bumpContrast: 0.14 };
    case 'satin-ceramic':
      return { roughness: 0.34, metalness: 0.04, clearcoat: 0.55, bumpContrast: 0.08 };
    case 'architectural-glass':
      return { roughness: 0.14, metalness: 0.0, clearcoat: 1.0, bumpContrast: 0.06 };
    case 'matte-fiber':
    default:
      return { roughness: 0.84, metalness: 0.02, clearcoat: 0.05, bumpContrast: 0.22 };
  }
}

function drawSeamlessPatternPass(
  albedoCtx: CanvasRenderingContext2D,
  roughCtx: CanvasRenderingContext2D,
  bumpCtx: CanvasRenderingContext2D,
  w: number,
  h: number,
  patternMode: BottlePatternMode,
  opacity: number,
  patternScale: number,
  bodyHex: string,
  tone: BottleTone,
  patternImg: HTMLImageElement | null,
  pxPerMm: number
): void {
  if (patternMode === 'none') return;
  const strength = clamp(opacity, 0.08, 0.85);
  const pScale = clamp(patternScale, 0.5, 2.0);
  const isDark = tone === 'forest';
  const baseRgb = hexToRgb(bodyHex);

  if (patternMode === 'fluted') {
    // Seamless integer flute count across 360° circumference
    const ribCount = Math.max(16, Math.round(32 / pScale));
    const ribW = w / ribCount;
    for (let i = 0; i < ribCount; i++) {
      const rx = i * ribW;
      const g = albedoCtx.createLinearGradient(rx, 0, rx + ribW, 0);
      g.addColorStop(0, `rgba(12, 14, 12, ${(0.22 * strength).toFixed(3)})`);
      g.addColorStop(0.28, `rgba(255, 255, 255, ${(0.20 * strength).toFixed(3)})`);
      g.addColorStop(0.65, `rgba(255, 255, 255, 0)`);
      g.addColorStop(1, `rgba(12, 14, 12, ${(0.20 * strength).toFixed(3)})`);
      albedoCtx.fillStyle = g;
      albedoCtx.fillRect(rx, 0, ribW + 0.5, h);

      // Height ramp in bump map for crisp fluted specular ridges
      const bg = bumpCtx.createLinearGradient(rx, 0, rx + ribW, 0);
      bg.addColorStop(0, `rgba(40, 40, 40, ${(0.85 * strength).toFixed(3)})`);
      bg.addColorStop(0.5, `rgba(235, 235, 235, ${(0.85 * strength).toFixed(3)})`);
      bg.addColorStop(1, `rgba(40, 40, 40, ${(0.85 * strength).toFixed(3)})`);
      bumpCtx.fillStyle = bg;
      bumpCtx.fillRect(rx, 0, ribW + 0.5, h);
    }
    return;
  }

  if (patternMode === 'linen') {
    const step = Math.max(4, Math.round(1.6 * pxPerMm * pScale));
    albedoCtx.save();
    albedoCtx.globalAlpha = strength * 0.42;
    albedoCtx.strokeStyle = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(22,26,20,0.18)';
    albedoCtx.lineWidth = Math.max(1, step * 0.28);
    bumpCtx.save();
    bumpCtx.globalAlpha = strength * 0.72;
    bumpCtx.strokeStyle = 'rgb(210,210,210)';
    bumpCtx.lineWidth = Math.max(1, step * 0.34);

    for (let x = 0; x < w; x += step) {
      albedoCtx.beginPath();
      albedoCtx.moveTo(x, 0);
      albedoCtx.lineTo(x, h);
      albedoCtx.stroke();
      bumpCtx.beginPath();
      bumpCtx.moveTo(x, 0);
      bumpCtx.lineTo(x, h);
      bumpCtx.stroke();
    }
    for (let y = 0; y < h; y += step) {
      albedoCtx.beginPath();
      albedoCtx.moveTo(0, y);
      albedoCtx.lineTo(w, y);
      albedoCtx.stroke();
      bumpCtx.beginPath();
      bumpCtx.moveTo(0, y);
      bumpCtx.lineTo(w, y);
      bumpCtx.stroke();
    }
    albedoCtx.restore();
    bumpCtx.restore();
    return;
  }

  if (patternMode === 'terrazzo') {
    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const count = Math.round(520 / pScale);
    const fleckPalette = [
      rgbStr(adjustLightness(baseRgb, -0.45), 0.75 * strength),
      rgbStr(adjustLightness(baseRgb, 0.35), 0.72 * strength),
      `rgba(38, 42, 36, ${(0.52 * strength).toFixed(3)})`,
      `rgba(248, 244, 236, ${(0.62 * strength).toFixed(3)})`,
    ];
    for (let i = 0; i < count; i++) {
      const fx = rand() * w;
      const fy = rand() * h;
      const r = (0.7 + rand() * 2.1) * pxPerMm * Math.sqrt(pScale);
      const col = fleckPalette[i % fleckPalette.length];
      albedoCtx.fillStyle = col;
      albedoCtx.beginPath();
      const sides = 5;
      for (let s = 0; s < sides; s++) {
        const ang = (s / sides) * Math.PI * 2 + rand() * 0.5;
        const rad = r * (0.6 + rand() * 0.55);
        const px = fx + Math.cos(ang) * rad;
        const py = fy + Math.sin(ang) * rad;
        if (s === 0) albedoCtx.moveTo(px, py);
        else albedoCtx.lineTo(px, py);
      }
      albedoCtx.closePath();
      albedoCtx.fill();

      // Glossy mineral specks in roughness map
      roughCtx.fillStyle = `rgba(52, 52, 52, ${(0.6 * strength).toFixed(3)})`;
      roughCtx.beginPath();
      roughCtx.arc(fx, fy, r * 0.8, 0, Math.PI * 2);
      roughCtx.fill();
    }
    return;
  }

  if (patternMode === 'contours') {
    albedoCtx.save();
    bumpCtx.save();
    const lines = Math.max(8, Math.round(14 / pScale));
    albedoCtx.strokeStyle = isDark
      ? `rgba(245, 240, 230, ${(0.24 * strength).toFixed(3)})`
      : `rgba(24, 34, 28, ${(0.18 * strength).toFixed(3)})`;
    albedoCtx.lineWidth = Math.max(1, 0.35 * pxPerMm);
    bumpCtx.strokeStyle = `rgba(215, 215, 215, ${(0.6 * strength).toFixed(3)})`;
    bumpCtx.lineWidth = Math.max(1, 0.4 * pxPerMm);

    for (let i = 0; i < lines; i++) {
      const baseY = (i / lines) * h;
      const amp = 6 * pxPerMm * pScale;
      const cycles = 2; // Integer cycles ensure 360° U=0..1 seam continuity!
      albedoCtx.beginPath();
      bumpCtx.beginPath();
      const steps = 96;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const x = u * w;
        const y =
          baseY +
          Math.sin(u * Math.PI * 2 * cycles + i * 0.65) * amp +
          Math.cos(u * Math.PI * 2 * (cycles + 1) - i * 0.4) * amp * 0.4;
        if (s === 0) {
          albedoCtx.moveTo(x, y);
          bumpCtx.moveTo(x, y);
        } else {
          albedoCtx.lineTo(x, y);
          bumpCtx.lineTo(x, y);
        }
      }
      albedoCtx.stroke();
      bumpCtx.stroke();
    }
    albedoCtx.restore();
    bumpCtx.restore();
    return;
  }

  if (patternMode === 'dew') {
    let seed = 701;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const dropCount = Math.round(115 / Math.sqrt(pScale));
    for (let i = 0; i < dropCount; i++) {
      const dx = rand() * w;
      const dy = (0.04 + rand() * 0.92) * h;
      const r = (0.85 + rand() * 1.95) * pxPerMm * Math.sqrt(pScale);

      // Tactile water dome in bumpMap + ultra-smooth specular 0.06 roughness
      const bumpGrad = bumpCtx.createRadialGradient(dx, dy, 0, dx, dy, r);
      bumpGrad.addColorStop(0, `rgba(255, 255, 255, ${clamp(0.95 * strength, 0.25, 1)})`);
      bumpGrad.addColorStop(0.75, `rgba(210, 210, 210, ${clamp(0.8 * strength, 0.2, 1)})`);
      bumpGrad.addColorStop(1, 'rgba(128, 128, 128, 0)');
      bumpCtx.fillStyle = bumpGrad;
      bumpCtx.beginPath();
      bumpCtx.ellipse(dx, dy, r * 0.9, r * 1.12, 0, 0, Math.PI * 2);
      bumpCtx.fill();

      roughCtx.fillStyle = `rgba(14, 14, 14, ${clamp(0.92 * strength, 0.3, 1)})`;
      roughCtx.beginPath();
      roughCtx.ellipse(dx, dy, r * 0.9, r * 1.12, 0, 0, Math.PI * 2);
      roughCtx.fill();

      // Subtle translucent rim sparkle on albedo
      const aGrad = albedoCtx.createRadialGradient(dx - r * 0.28, dy - r * 0.3, r * 0.08, dx, dy, r);
      aGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.55 * strength).toFixed(3)})`);
      aGrad.addColorStop(0.65, `rgba(255, 255, 255, ${(0.08 * strength).toFixed(3)})`);
      aGrad.addColorStop(1, `rgba(15, 20, 16, ${(0.18 * strength).toFixed(3)})`);
      albedoCtx.fillStyle = aGrad;
      albedoCtx.beginPath();
      albedoCtx.ellipse(dx, dy, r * 0.9, r * 1.12, 0, 0, Math.PI * 2);
      albedoCtx.fill();
    }
    return;
  }

  if (patternMode === 'custom' && isDrawableImageSource(patternImg)) {
    try {
      const pat = albedoCtx.createPattern(patternImg, 'repeat');
      if (pat) {
        const targetTileW = (w * 0.25) * pScale;
        const scaleFactor = targetTileW / patternImg.naturalWidth;
        if (typeof DOMMatrix !== 'undefined' && typeof pat.setTransform === 'function') {
          pat.setTransform(new DOMMatrix().scale(scaleFactor, scaleFactor));
        }
        albedoCtx.save();
        albedoCtx.globalAlpha = strength;
        albedoCtx.fillStyle = pat;
        albedoCtx.fillRect(0, 0, w, h);
        albedoCtx.restore();
      }
    } catch {
      // Ignore unreadable custom pattern source cleanly
    }
  }
}

function drawReusableMarkOnCanvas(
  ctx: CanvasRenderingContext2D,
  bumpCtx: CanvasRenderingContext2D,
  metalCtx: CanvasRenderingContext2D,
  roughCtx: CanvasRenderingContext2D,
  text: string,
  tone: BottleTone,
  vesselMaterial: VesselMaterial,
  finish: ReusableFinish,
  intensity: number,
  cx: number,
  cy: number,
  fontSizePx: number,
  maxSpanPx: number,
  rotationDeg = 90
): void {
  const cleanText = text.trim();
  if (!cleanText) return;
  const tracking = fontSizePx * 0.16;
  const isDarkSurface = tone === 'forest';
  const rotRad = (rotationDeg * Math.PI) / 180;

  const drawOriented = (
    targetCtx: CanvasRenderingContext2D,
    dx: number,
    dy: number,
    fillStyle: string | CanvasGradient,
    alpha: number
  ) => {
    targetCtx.save();
    targetCtx.translate(cx + dx, cy + dy);
    targetCtx.rotate(rotRad);
    targetCtx.font = `500 ${fontSizePx}px "Plus Jakarta Sans", sans-serif`;
    targetCtx.textBaseline = 'middle';
    targetCtx.globalAlpha = alpha;
    targetCtx.fillStyle = fillStyle;
    drawSpacedText(targetCtx, cleanText, 0, 0, tracking, maxSpanPx, 'center');
    targetCtx.restore();
  };

  if (finish === 'ingrained') {
    if (vesselMaterial === 'architectural-glass') {
      drawOriented(
        ctx,
        0,
        0,
        isDarkSurface ? 'rgba(245, 248, 244, 0.85)' : 'rgba(255, 255, 255, 0.90)',
        0.72 * intensity
      );
      drawOriented(bumpCtx, 0, 0, 'rgb(70, 70, 70)', 0.9 * intensity);
      drawOriented(roughCtx, 0, 0, 'rgb(190, 190, 190)', 0.9);
    } else {
      drawOriented(
        ctx,
        0,
        0,
        isDarkSurface ? '#0A160E' : '#584E42',
        0.56 * intensity
      );
      drawOriented(bumpCtx, 0, 0, 'rgb(45, 45, 45)', 0.95 * intensity);
      drawOriented(roughCtx, 0, 0, 'rgb(215, 215, 215)', 0.85);
    }
  } else if (finish === 'embossed') {
    drawOriented(
      ctx,
      0,
      0,
      isDarkSurface ? '#4C6850' : '#EAE3D5',
      0.52 * intensity
    );
    drawOriented(bumpCtx, 0, 0, 'rgb(240, 240, 240)', 0.95 * intensity);
    drawOriented(roughCtx, 0, 0, 'rgb(110, 110, 110)', 0.75);
  } else if (finish === 'metallic') {
    drawOriented(
      ctx,
      0,
      0,
      tone === 'sage' ? '#DCE2E6' : '#E7DEC9',
      clamp(0.86 * intensity, 0.25, 1)
    );
    drawOriented(metalCtx, 0, 0, 'rgb(230, 230, 230)', clamp(intensity, 0.3, 1));
    drawOriented(roughCtx, 0, 0, 'rgb(44, 44, 44)', 0.95);
    drawOriented(bumpCtx, 0, 0, 'rgb(175, 175, 175)', 0.7);
  } else {
    drawOriented(
      ctx,
      0,
      0,
      isDarkSurface ? '#DDE3DB' : '#4C4A43',
      0.42 * intensity
    );
  }
}

function applyBrandFinishToMasks(
  inkCtx: CanvasRenderingContext2D,
  roughCtx: CanvasRenderingContext2D,
  metalCtx: CanvasRenderingContext2D,
  bumpCtx: CanvasRenderingContext2D,
  inkCanvas: HTMLCanvasElement,
  finish: BrandFinish,
  bodyHex: string
): void {
  const w = inkCanvas.width;
  const h = inkCanvas.height;

  // Use offscreen mask copy to stamp ink roughness/metalness/bump accurately where ink exists
  if (finish === 'brass-foil' || finish === 'silver-foil') {
    const grad = inkCtx.createLinearGradient(0, 0, w, h * 0.9);
    if (finish === 'brass-foil') {
      grad.addColorStop(0, '#8A6B32');
      grad.addColorStop(0.28, '#C8A75E');
      grad.addColorStop(0.52, '#F2E0A8');
      grad.addColorStop(0.75, '#A28141');
      grad.addColorStop(1, '#7A5D28');
    } else {
      grad.addColorStop(0, '#363C40');
      grad.addColorStop(0.26, '#9AA3AA');
      grad.addColorStop(0.50, '#EEF2F5');
      grad.addColorStop(0.74, '#4F575D');
      grad.addColorStop(1, '#303539');
    }
    inkCtx.save();
    inkCtx.globalCompositeOperation = 'source-atop';
    inkCtx.fillStyle = grad;
    inkCtx.fillRect(0, 0, w, h);
    inkCtx.restore();
  } else if (finish === 'blind-deboss') {
    const rgb = hexToRgb(bodyHex);
    inkCtx.save();
    inkCtx.globalCompositeOperation = 'source-atop';
    inkCtx.fillStyle = rgbStr(adjustLightness(rgb, -0.22), 0.92);
    inkCtx.fillRect(0, 0, w, h);
    inkCtx.restore();
  }

  // Stamp roughness/metalness/bump maps wherever brand ink pixels exist
  const mTmp = document.createElement('canvas');
  mTmp.width = w;
  mTmp.height = h;
  const mt = mTmp.getContext('2d');
  if (!mt) return;

  // Roughness mask for brand layer
  mt.clearRect(0, 0, w, h);
  mt.drawImage(inkCanvas, 0, 0);
  mt.globalCompositeOperation = 'source-in';
  const rByte =
    finish === 'brass-foil' || finish === 'silver-foil'
      ? 38
      : finish === 'blind-deboss'
        ? 220
        : 68;
  mt.fillStyle = `rgb(${rByte}, ${rByte}, ${rByte})`;
  mt.fillRect(0, 0, w, h);
  roughCtx.drawImage(mTmp, 0, 0);

  // Metalness mask for foil finishes
  if (finish === 'brass-foil' || finish === 'silver-foil') {
    mt.globalCompositeOperation = 'source-over';
    mt.clearRect(0, 0, w, h);
    mt.drawImage(inkCanvas, 0, 0);
    mt.globalCompositeOperation = 'source-in';
    mt.fillStyle = 'rgb(235, 235, 235)';
    mt.fillRect(0, 0, w, h);
    metalCtx.drawImage(mTmp, 0, 0);
  }

  // Tactile bump height (recessed for blind-deboss, subtle ink thickness for silkscreen/foil)
  mt.globalCompositeOperation = 'source-over';
  mt.clearRect(0, 0, w, h);
  mt.drawImage(inkCanvas, 0, 0);
  mt.globalCompositeOperation = 'source-in';
  const bByte = finish === 'blind-deboss' ? 40 : 185;
  mt.fillStyle = `rgb(${bByte}, ${bByte}, ${bByte})`;
  mt.fillRect(0, 0, w, h);
  bumpCtx.drawImage(mTmp, 0, 0);
}

/**
 * Generates seamless 360° PBR textures (Albedo, Roughness, Metalness, Bump) for a bottle's cylindrical torso.
 * All branding elements are positioned strictly in millimeter space so bottle height adjustments never warp text.
 */
export function buildBottlePbrTextures(
  bottle: BottleVariant,
  logoImg: HTMLImageElement | null,
  patternImg: HTMLImageElement | null,
  config: BrandConfig,
  adjustment: BottleAdjustment = DEFAULT_ADJUSTMENT,
  maxAnisotropy = 4,
  pxPerMm = 16.0,
  overridePatternMode?: BottlePatternMode
): VesselTextureSet {
  const phys = computePhysicalLabelLayout(bottle.tone, config, adjustment);
  const patternMode = overridePatternMode ?? config.patternMode ?? 'none';
  const isGlass = config.vesselMaterial === 'architectural-glass';

  const texW = clamp(Math.round(phys.circumferenceMm * pxPerMm), 1024, 4096);
  const texH = clamp(Math.round(phys.torsoHeightMm * pxPerMm), 768, 3072);
  const actualPxPerMm = texW / phys.circumferenceMm;

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = texW;
  albedoCanvas.height = texH;
  const aCtx = albedoCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = texW;
  roughCanvas.height = texH;
  const rCtx = roughCanvas.getContext('2d')!;

  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = texW;
  metalCanvas.height = texH;
  const mCtx = metalCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = texW;
  bumpCanvas.height = texH;
  const bCtx = bumpCanvas.getContext('2d')!;

  const pbr = getBaseVesselMaterialPbr(config.vesselMaterial);
  const baseRoughByte = Math.round(pbr.roughness * 255);
  const baseMetalByte = Math.round(pbr.metalness * 255);

  rCtx.fillStyle = `rgb(${baseRoughByte},${baseRoughByte},${baseRoughByte})`;
  rCtx.fillRect(0, 0, texW, texH);
  mCtx.fillStyle = `rgb(${baseMetalByte},${baseMetalByte},${baseMetalByte})`;
  mCtx.fillRect(0, 0, texW, texH);
  bCtx.fillStyle = 'rgb(128,128,128)';
  bCtx.fillRect(0, 0, texW, texH);

  // 1. Base vessel coat + subtle material micro-texture
  if (!isGlass) {
    aCtx.fillStyle = bottle.bodyHex;
    aCtx.fillRect(0, 0, texW, texH);

    // Subtle organic fiber / brushed metallic grain
    let seed = 42;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    if (config.vesselMaterial === 'brushed-aluminum') {
      for (let y = 0; y < texH; y += 2) {
        const l = rand() > 0.5;
        aCtx.fillStyle = l ? 'rgba(255,255,255,0.032)' : 'rgba(0,0,0,0.032)';
        aCtx.fillRect(0, y, texW, 1.5);
        bCtx.fillStyle = l ? 'rgba(155,155,155,0.5)' : 'rgba(105,105,105,0.5)';
        bCtx.fillRect(0, y, texW, 1);
      }
    } else if (config.vesselMaterial === 'matte-fiber') {
      const speckCount = Math.round((texW * texH) / 620);
      for (let i = 0; i < speckCount; i++) {
        const x = rand() * texW;
        const y = rand() * texH;
        const r = Math.max(0.8, 0.25 * pxPerMm);
        const l = rand() > 0.5;
        aCtx.fillStyle = l ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.025)';
        aCtx.fillRect(x, y, r, r);
        bCtx.fillStyle = l ? 'rgba(146,146,146,0.5)' : 'rgba(110,110,110,0.5)';
        bCtx.fillRect(x, y, r, r);
      }
    }
  } else {
    aCtx.clearRect(0, 0, texW, texH);
  }

  // 2. Seamless 360° physical surface pattern (fluted ribs, linen, dew, terrazzo, contours)
  drawSeamlessPatternPass(
    aCtx,
    rCtx,
    bCtx,
    texW,
    texH,
    patternMode,
    config.patternOpacity ?? 0.3,
    config.patternScale ?? 1,
    bottle.bodyHex,
    bottle.tone,
    patternImg,
    actualPxPerMm
  );

  // 3. Millimeter-locked cylindrical front branding lockup (centered on U = 0.5 front face)
  if (config.enabled) {
    const mmToPx = actualPxPerMm;
    const frontW = phys.frontArcMm * mmToPx;
    const frontLeft = texW * 0.5 - frontW * 0.5;
    const frontCx = texW * 0.5 + adjustment.offsetX * (phys.widthMm * mmToPx * 0.92);
    const yFromBottom = (mm: number) => texH - mm * mmToPx;
    const yFromBottomRatio = (ratio: number) => texH * (1 - clamp(ratio, 0.03, 0.94));

    // Matte Paper Label Backing (distinct paper fiber roughness + raised die-cut edge in bumpMap)
    if (config.surfaceMode === 'matte-label') {
      const padX = frontW * 0.05;
      const padTop = 7 * mmToPx;
      const padBot = 6 * mmToPx;
      const labelW = frontW - padX * 2;
      const labelH = Math.max(24, texH - padTop - padBot);
      const rad = Math.max(2, 1.4 * mmToPx);

      aCtx.save();
      aCtx.fillStyle = '#F4F0E8';
      aCtx.beginPath();
      aCtx.roundRect(frontLeft + padX, padTop, labelW, labelH, rad);
      aCtx.fill();
      aCtx.strokeStyle = 'rgba(20, 22, 18, 0.12)';
      aCtx.lineWidth = Math.max(1, 0.25 * mmToPx);
      aCtx.stroke();
      aCtx.restore();

      rCtx.save();
      rCtx.fillStyle = 'rgb(232,232,232)';
      rCtx.beginPath();
      rCtx.roundRect(frontLeft + padX, padTop, labelW, labelH, rad);
      rCtx.fill();
      rCtx.restore();

      bCtx.save();
      bCtx.fillStyle = 'rgb(168,168,168)';
      bCtx.beginPath();
      bCtx.roundRect(frontLeft + padX, padTop, labelW, labelH, rad);
      bCtx.fill();
      bCtx.restore();
    }

    // Draw brand lockup into isolated transparent buffer first so foil/deboss/gloss shaders stamp cleanly
    const inkCanvas = document.createElement('canvas');
    inkCanvas.width = texW;
    inkCanvas.height = texH;
    const iCtx = inkCanvas.getContext('2d')!;
    iCtx.imageSmoothingEnabled = true;
    iCtx.imageSmoothingQuality = 'high';

    const inkHex = phys.resolvedInkHex;
    const layout = config.labelLayout ?? 'minimal-center';
    const tintedLogo = isDrawableImageSource(logoImg)
      ? buildTintedLogoCanvas(logoImg, inkHex, Math.max(1800, Math.round(frontW * 1.65)))
      : null;

    const scaleMult = clamp(adjustment.scaleMultiplier, 0.7, 1.4);
    const textScale = clamp(config.textScale ?? 1.0, 0.6, 1.6);
    const logoRotRad = ((config.logoRotationDeg ?? 0) * Math.PI) / 180;
    const logoCx = frontCx + (config.logoOffsetXRatio ?? 0) * frontW * 1.15;
    const textCx = frontCx + (config.textOffsetXRatio ?? 0) * frontW * 1.15;
    const reusableCx = frontCx + (config.reusableOffsetXRatio ?? 0) * frontW * 1.15;

    const drawRotatedLogoAt = (cx: number, cy: number, wPx: number, hPx: number, rotRad: number) => {
      if (!tintedLogo) return;
      iCtx.save();
      iCtx.translate(cx, cy);
      iCtx.rotate(rotRad);
      iCtx.drawImage(tintedLogo, -wPx * 0.5, -hPx * 0.5, wPx, hPx);
      iCtx.restore();
    };

    const drawCustomOrPresetText = (
      defaultTitleY: number,
      defaultSubY: number,
      titleSizePx: number,
      subSizePx: number,
      align: 'center' | 'left',
      xAnchor: number,
      maxW: number,
      trackingMult = 0.03
    ) => {
      if (!config.showProductText) return;
      const tSize = titleSizePx * textScale;
      const sSize = subSizePx * textScale;
      const tY =
        config.textPosYRatio !== null && config.textPosYRatio !== undefined
          ? yFromBottomRatio(config.textPosYRatio) - (tSize + sSize * 1.35)
          : defaultTitleY;
      const sY =
        config.textPosYRatio !== null && config.textPosYRatio !== undefined
          ? tY + tSize * 1.14
          : defaultSubY;

      iCtx.fillStyle = inkHex;
      iCtx.textBaseline = 'top';
      iCtx.font = `700 ${tSize}px "Plus Jakarta Sans", sans-serif`;
      drawSpacedText(iCtx, bottle.productTitle, xAnchor, tY, tSize * trackingMult, maxW, align);

      iCtx.font = `500 ${sSize}px "DM Sans", sans-serif`;
      drawSpacedText(iCtx, bottle.productSubtitle, xAnchor, sY, 0, maxW * 1.04, align);
    };

    if (layout === 'iconic-vertical') {
      // Apple/Braun minimalist drum layout matching reference image:
      // Huge rotated rill logo at torso chest, crisp bottom title + subtitle, subtle base mark
      const rot = config.logoRotationDeg !== undefined ? logoRotRad : -Math.PI / 2;
      const bigLogoW = clamp(phys.logoWMm * 1.25, 34, 68) * mmToPx;
      const bigLogoH = bigLogoW / Math.max(0.2, config.logoAspectRatio);
      const logoCy =
        config.logoPosYRatio !== null && config.logoPosYRatio !== undefined
          ? yFromBottomRatio(config.logoPosYRatio)
          : yFromBottomRatio(0.55) - adjustment.offsetY * texH * 0.35;

      drawRotatedLogoAt(logoCx, logoCy, bigLogoW, bigLogoH, rot);

      const titleFont = phys.titleFontMm * 1.10 * mmToPx;
      const subFont = phys.subtitleFontMm * 0.96 * mmToPx;
      const lockupBaseY = yFromBottomRatio(0.11) - adjustment.offsetY * texH * 0.25;
      const titleY = lockupBaseY - titleFont * 1.18 - subFont * 1.25;
      const subY = titleY + titleFont * 1.12;
      drawCustomOrPresetText(titleY, subY, titleFont, subFont, 'center', textCx, frontW * 0.88, 0.04);

      if (config.showReusableText) {
        const reuseY =
          config.reusablePosYRatio !== null && config.reusablePosYRatio !== undefined
            ? yFromBottomRatio(config.reusablePosYRatio)
            : yFromBottomRatio(0.042);
        drawReusableMarkOnCanvas(
          aCtx,
          bCtx,
          mCtx,
          rCtx,
          config.reusableText,
          bottle.tone,
          config.vesselMaterial,
          config.reusableFinish,
          config.reusableIntensity * 0.72,
          reusableCx,
          reuseY,
          phys.reusableFontMm * 0.72 * mmToPx,
          frontW * 0.65,
          config.reusableRotationDeg ?? 0
        );
      }
    } else if (layout === 'side-spine') {
      const leftX = frontLeft + frontW * 0.10 + (adjustment.offsetX + (config.logoOffsetXRatio ?? 0)) * frontW * 0.55;
      const textLeftX = frontLeft + frontW * 0.10 + (adjustment.offsetX + (config.textOffsetXRatio ?? 0)) * frontW * 0.55;
      const colMaxW = frontW * 0.58;
      const logoW = clamp(phys.logoWMm * 0.84, 16, 48) * mmToPx;
      const logoH = logoW / Math.max(0.2, config.logoAspectRatio);
      const logoCy =
        config.logoPosYRatio !== null && config.logoPosYRatio !== undefined
          ? yFromBottomRatio(config.logoPosYRatio)
          : yFromBottomRatio(0.72) - adjustment.offsetY * texH * 0.35;

      drawRotatedLogoAt(leftX + logoW * 0.5, logoCy, logoW, logoH, logoRotRad);

      if (config.showProductText) {
        const titleFont = phys.titleFontMm * 0.96 * mmToPx * textScale;
        const subFont = phys.subtitleFontMm * 0.96 * mmToPx * textScale;
        const lockupBotY =
          config.textPosYRatio !== null && config.textPosYRatio !== undefined
            ? yFromBottomRatio(config.textPosYRatio)
            : yFromBottom(phys.lockupBottomFromTorsoBottomMm);
        const capY = lockupBotY - subFont * 0.9;
        const subY = capY - subFont * 2.0;
        const titleY = subY - titleFont * 1.24;

        iCtx.fillStyle = inkHex;
        iCtx.textBaseline = 'top';
        iCtx.font = `700 ${titleFont}px "Plus Jakarta Sans", sans-serif`;
        drawSpacedText(iCtx, bottle.productTitle, textLeftX, titleY, titleFont * 0.02, colMaxW, 'left');

        iCtx.font = `500 ${subFont}px "DM Sans", sans-serif`;
        drawSpacedText(iCtx, bottle.productSubtitle, textLeftX, subY, 0, colMaxW, 'left');

        iCtx.globalAlpha = 0.72;
        iCtx.font = `500 ${subFont * 0.88}px "DM Sans", sans-serif`;
        drawSpacedText(
          iCtx,
          bottle.capacityLabel || '500 ml',
          textLeftX,
          capY,
          subFont * 0.05,
          colMaxW,
          'left'
        );
        iCtx.globalAlpha = 1;
      }

      if (config.showReusableText) {
        const spineText = config.reusableText.trim() || 'REUSABLE BOTTLE';
        const spineY =
          config.reusablePosYRatio !== null && config.reusablePosYRatio !== undefined
            ? yFromBottomRatio(config.reusablePosYRatio)
            : texH * 0.5;
        const spineX =
          frontLeft + frontW * 0.85 + (config.reusableOffsetXRatio ?? 0) * frontW * 0.45;
        iCtx.save();
        iCtx.translate(spineX, spineY);
        iCtx.rotate(((config.reusableRotationDeg ?? -90) * Math.PI) / 180);
        iCtx.fillStyle = inkHex;
        iCtx.globalAlpha = 0.44 * config.reusableIntensity;
        iCtx.font = `600 ${phys.reusableFontMm * 1.15 * mmToPx}px "Plus Jakarta Sans", sans-serif`;
        iCtx.textBaseline = 'middle';
        drawSpacedText(
          iCtx,
          spineText,
          0,
          0,
          phys.reusableFontMm * 0.24 * mmToPx,
          texH * 0.72,
          'center'
        );
        iCtx.restore();
      }
    } else if (layout === 'apothecary-band') {
      const padX = frontW * 0.09;
      const bandBotY = yFromBottom(phys.bottomOffsetMm);
      const bandH = clamp(92 * scaleMult, 70, phys.torsoHeightMm - 18) * mmToPx;
      const bandTopY = Math.max(10 * mmToPx, bandBotY - bandH);
      const lineW = Math.max(1.4, 0.36 * mmToPx);

      iCtx.strokeStyle = inkHex;
      iCtx.lineWidth = lineW;
      iCtx.globalAlpha = 0.58;
      iCtx.beginPath();
      iCtx.moveTo(frontLeft + padX, bandTopY);
      iCtx.lineTo(frontLeft + frontW - padX, bandTopY);
      iCtx.moveTo(frontLeft + padX, bandBotY);
      iCtx.lineTo(frontLeft + frontW - padX, bandBotY);
      iCtx.stroke();

      const innerLineY = bandBotY - 10 * mmToPx;
      iCtx.globalAlpha = 0.3;
      iCtx.beginPath();
      iCtx.moveTo(frontLeft + padX, innerLineY);
      iCtx.lineTo(frontLeft + frontW - padX, innerLineY);
      iCtx.stroke();
      iCtx.globalAlpha = 1;

      const logoW = clamp(phys.logoWMm * 0.94, 18, phys.frontArcMm * 0.68) * mmToPx;
      const logoH = logoW / Math.max(0.2, config.logoAspectRatio);
      const defaultLogoCy = bandTopY + 9 * mmToPx + logoH * 0.5;
      const logoCy =
        config.logoPosYRatio !== null && config.logoPosYRatio !== undefined
          ? yFromBottomRatio(config.logoPosYRatio)
          : defaultLogoCy;
      drawRotatedLogoAt(logoCx, logoCy, logoW, logoH, logoRotRad);

      const titleFont = phys.titleFontMm * 0.96 * mmToPx;
      const subFont = phys.subtitleFontMm * 0.96 * mmToPx;
      const defaultTitleY = bandTopY + 9 * mmToPx + logoH + 7 * mmToPx;
      drawCustomOrPresetText(
        defaultTitleY,
        defaultTitleY + titleFont * 1.24,
        titleFont,
        subFont,
        'center',
        textCx,
        frontW * 0.80,
        0.05
      );

      iCtx.fillStyle = inkHex;
      iCtx.globalAlpha = 0.74;
      iCtx.font = `600 ${phys.subtitleFontMm * 0.82 * mmToPx}px "DM Sans", sans-serif`;
      iCtx.textBaseline = 'middle';
      const footerTxt = config.showReusableText
        ? `${bottle.capacityLabel || '500 ml'} · ${config.reusableText}`
        : bottle.capacityLabel || '500 ml';
      drawSpacedText(
        iCtx,
        footerTxt,
        reusableCx,
        (innerLineY + bandBotY) * 0.5,
        0.5 * mmToPx,
        frontW * 0.78,
        'center'
      );
      iCtx.globalAlpha = 1;
    } else if (layout === 'monogram-top') {
      const logoW = clamp(phys.logoWMm * 0.98, 18, phys.frontArcMm * 0.72) * mmToPx;
      const logoH = logoW / Math.max(0.2, config.logoAspectRatio);
      const logoCy =
        config.logoPosYRatio !== null && config.logoPosYRatio !== undefined
          ? yFromBottomRatio(config.logoPosYRatio)
          : yFromBottomRatio(0.76) - adjustment.offsetY * texH * 0.3;
      drawRotatedLogoAt(logoCx, logoCy, logoW, logoH, logoRotRad);

      const titleFont = phys.titleFontMm * mmToPx;
      const subFont = phys.subtitleFontMm * mmToPx;
      const lockupBotY = yFromBottom(phys.lockupBottomFromTorsoBottomMm);
      const subY = lockupBotY - subFont * 1.15;
      const titleY = subY - titleFont * 1.24;
      drawCustomOrPresetText(titleY, subY, titleFont, subFont, 'center', textCx, frontW * 0.88, 0.04);

      if (config.showReusableText) {
        const reuseY =
          config.reusablePosYRatio !== null && config.reusablePosYRatio !== undefined
            ? yFromBottomRatio(config.reusablePosYRatio)
            : texH * 0.46;
        drawReusableMarkOnCanvas(
          aCtx,
          bCtx,
          mCtx,
          rCtx,
          config.reusableText,
          bottle.tone,
          config.vesselMaterial,
          config.reusableFinish,
          config.reusableIntensity,
          reusableCx,
          reuseY,
          phys.reusableFontMm * mmToPx,
          phys.reusableSpanMm * mmToPx,
          config.reusableRotationDeg ?? 90
        );
      }
    } else {
      // 'minimal-center': Signature rill bottle layout in fixed physical millimeters + free overrides
      const logoW = phys.logoWMm * mmToPx;
      const logoH = phys.logoHMm * mmToPx;
      const logoCenterY =
        config.logoPosYRatio !== null && config.logoPosYRatio !== undefined
          ? yFromBottomRatio(config.logoPosYRatio)
          : yFromBottom(phys.logoCenterFromTorsoBottomMm);
      const logoTop = logoCenterY - logoH * 0.5;

      drawRotatedLogoAt(logoCx, logoCenterY, logoW, logoH, logoRotRad);

      const titleFont = phys.titleFontMm * mmToPx;
      const subFont = phys.subtitleFontMm * mmToPx;
      const defaultTitleY = logoTop + logoH + logoH * 0.32;
      const defaultSubY = defaultTitleY + titleFont * 1.16;
      drawCustomOrPresetText(
        defaultTitleY,
        defaultSubY,
        titleFont,
        subFont,
        'center',
        textCx,
        frontW * 0.92,
        0.03
      );

      if (config.showReusableText) {
        const reuseY =
          config.reusablePosYRatio !== null && config.reusablePosYRatio !== undefined
            ? yFromBottomRatio(config.reusablePosYRatio)
            : yFromBottom(phys.reusableCenterFromTorsoBottomMm);
        drawReusableMarkOnCanvas(
          aCtx,
          bCtx,
          mCtx,
          rCtx,
          config.reusableText,
          bottle.tone,
          config.vesselMaterial,
          config.reusableFinish,
          config.reusableIntensity,
          reusableCx,
          reuseY,
          phys.reusableFontMm * mmToPx,
          phys.reusableSpanMm * mmToPx,
          config.reusableRotationDeg ?? 90
        );
      }
    }

    // Apply metallic foil / blind deboss / silkscreen gloss & bump masks
    applyBrandFinishToMasks(
      iCtx,
      rCtx,
      mCtx,
      bCtx,
      inkCanvas,
      config.brandFinish ?? 'silkscreen',
      bottle.bodyHex
    );

    const finish = config.brandFinish ?? 'silkscreen';
    const baseOpacity =
      finish === 'blind-deboss'
        ? clamp(config.inkOpacity, 0.55, 0.95)
        : config.inkOpacity;
    aCtx.save();
    aCtx.globalAlpha = baseOpacity;
    if (finish === 'silver-foil' || finish === 'brass-foil') {
      aCtx.shadowColor = 'rgba(12, 16, 12, 0.42)';
      aCtx.shadowBlur = Math.max(1.2, 0.18 * actualPxPerMm);
      aCtx.shadowOffsetY = Math.max(0.8, 0.14 * actualPxPerMm);
    }
    aCtx.drawImage(inkCanvas, 0, 0);
    aCtx.restore();
  }

  // Clean 3px top & bottom border bleed so shoulder/heel Lathe vertices clamp cleanly to vessel body without ink smearing
  if (!isGlass) {
    aCtx.fillStyle = bottle.bodyHex;
    aCtx.fillRect(0, 0, texW, 3);
    aCtx.fillRect(0, texH - 3, texW, 3);
  } else {
    aCtx.clearRect(0, 0, texW, 3);
    aCtx.clearRect(0, texH - 3, texW, 3);
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.ClampToEdgeWrapping;
  albedoMap.minFilter = THREE.LinearMipmapLinearFilter;
  albedoMap.magFilter = THREE.LinearFilter;
  albedoMap.anisotropy = maxAnisotropy;
  albedoMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.anisotropy = maxAnisotropy;
  roughnessMap.needsUpdate = true;

  const metalnessMap = new THREE.CanvasTexture(metalCanvas);
  metalnessMap.wrapS = THREE.RepeatWrapping;
  metalnessMap.wrapT = THREE.ClampToEdgeWrapping;
  metalnessMap.anisotropy = maxAnisotropy;
  metalnessMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.anisotropy = maxAnisotropy;
  bumpMap.needsUpdate = true;

  return {
    albedoMap,
    roughnessMap,
    metalnessMap,
    bumpMap,
    dispose: () => {
      albedoMap.dispose();
      roughnessMap.dispose();
      metalnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

/**
 * Generates procedural PBR albedo + roughness + bump maps for the 3D architectural studio podium.
 */
export function buildPodiumTextures(
  material: PodiumMaterial,
  maxAnisotropy = 4
): PodiumTextureSet {
  const size = 512;
  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  let seed = 313;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  if (material === 'oak') {
    aCtx.fillStyle = '#D6B994';
    aCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = 'rgb(165,165,165)';
    rCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = 'rgb(132,132,132)';
    bCtx.fillRect(0, 0, size, size);

    for (let y = 0; y < size; y += 3) {
      const dark = rand() > 0.35;
      aCtx.strokeStyle = dark
        ? `rgba(88, 56, 26, ${(0.06 + rand() * 0.14).toFixed(2)})`
        : `rgba(250, 232, 204, ${(0.06 + rand() * 0.1).toFixed(2)})`;
      aCtx.lineWidth = 1.2 + rand() * 1.8;
      aCtx.beginPath();
      aCtx.moveTo(0, y);
      aCtx.bezierCurveTo(size * 0.33, y + (rand() - 0.5) * 6, size * 0.66, y + (rand() - 0.5) * 6, size, y);
      aCtx.stroke();

      bCtx.strokeStyle = dark ? 'rgb(96,96,96)' : 'rgb(154,154,154)';
      bCtx.lineWidth = 1.2;
      bCtx.beginPath();
      bCtx.moveTo(0, y);
      bCtx.lineTo(size, y);
      bCtx.stroke();
    }
  } else if (material === 'basalt') {
    aCtx.fillStyle = '#2B2D2C';
    aCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = 'rgb(156,156,156)';
    rCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = 'rgb(128,128,128)';
    bCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 650; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const rad = 1 + rand() * 4;
      aCtx.fillStyle =
        rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(8,10,8,0.14)';
      aCtx.beginPath();
      aCtx.arc(x, y, rad, 0, Math.PI * 2);
      aCtx.fill();

      bCtx.fillStyle = rand() > 0.5 ? 'rgb(150,150,150)' : 'rgb(98,98,98)';
      bCtx.beginPath();
      bCtx.arc(x, y, rad * 0.8, 0, Math.PI * 2);
      bCtx.fill();
    }
  } else if (material === 'concrete') {
    aCtx.fillStyle = '#CFD2D4';
    aCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = 'rgb(188,188,188)';
    rCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = 'rgb(128,128,128)';
    bCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 420; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const rad = 2 + rand() * 14;
      aCtx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(82,86,90,0.05)';
      aCtx.beginPath();
      aCtx.arc(x, y, rad, 0, Math.PI * 2);
      aCtx.fill();
      bCtx.fillStyle = rand() > 0.5 ? 'rgb(142,142,142)' : 'rgb(112,112,112)';
      bCtx.beginPath();
      bCtx.arc(x, y, rad * 0.4, 0, Math.PI * 2);
      bCtx.fill();
    }
  } else {
    // Travertine stone
    aCtx.fillStyle = '#E1D5C1';
    aCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = 'rgb(175,175,175)';
    rCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = 'rgb(128,128,128)';
    bCtx.fillRect(0, 0, size, size);

    for (let i = 0; i < 36; i++) {
      const y = rand() * size;
      const h = 2 + rand() * 8;
      aCtx.fillStyle =
        i % 2 === 0 ? 'rgba(255, 250, 240, 0.14)' : 'rgba(130, 112, 86, 0.08)';
      aCtx.fillRect(0, y, size, h);
    }
    for (let i = 0; i < 240; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const rw = 2 + rand() * 14;
      const rh = 1 + rand() * 2.5;
      aCtx.fillStyle = 'rgba(104, 88, 66, 0.12)';
      aCtx.beginPath();
      aCtx.ellipse(x, y, rw * 0.5, rh * 0.5, 0, 0, Math.PI * 2);
      aCtx.fill();
      bCtx.fillStyle = 'rgb(88,88,88)';
      bCtx.beginPath();
      bCtx.ellipse(x, y, rw * 0.5, rh * 0.5, 0, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  const map = new THREE.CanvasTexture(aCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);
  map.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  return {
    map,
    roughnessMap,
    bumpMap,
    dispose: () => {
      map.dispose();
      roughnessMap.dispose();
      bumpMap.dispose();
    },
  };
}

let cachedContactTex: THREE.CanvasTexture | null = null;

export function getSoftContactShadowTexture(): THREE.CanvasTexture {
  if (cachedContactTex) return cachedContactTex;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.04, size * 0.5, size * 0.5, size * 0.5);
  grad.addColorStop(0, 'rgba(14, 16, 14, 0.92)');
  grad.addColorStop(0.45, 'rgba(14, 16, 14, 0.45)');
  grad.addColorStop(0.8, 'rgba(14, 16, 14, 0.12)');
  grad.addColorStop(1, 'rgba(14, 16, 14, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  cachedContactTex = tex;
  return tex;
}
