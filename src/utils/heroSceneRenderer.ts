import type { BottleVariant } from '../data/bottles';
import { HERO_SCENE_PRESETS } from '../data/heroScenes';
import {
  clamp,
  isDrawableImageSource,
  type BottleAdjustment,
  type BottleOverride,
  type BrandConfig,
} from './mockupGeometry';
import {
  computeCoverCropRect,
  computeHeroBottleInstances,
  inpaintRgbaWithMask,
  type HeroStageConfig,
} from './heroSocialMath';
import { threeSnapshotEngine } from './threeStudioEngine';

export interface RenderHeroSceneOptions {
  transparent?: boolean;
  bgSource?: HTMLImageElement | HTMLCanvasElement | null;
  patternImg?: HTMLImageElement | null;
  isExport?: boolean;
  showSafeGuides?: boolean;
}

function drawHeroTypographyOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  heroConfig: HeroStageConfig
): void {
  const align = heroConfig.heroOverlayAlign;
  const isLightText = heroConfig.heroOverlayTheme === 'light';
  const inkMain = isLightText ? '#F7F5F0' : '#171816';
  const inkSub = isLightText ? 'rgba(247, 245, 240, 0.84)' : 'rgba(23, 24, 22, 0.76)';
  const scrimRgb = isLightText ? '14, 16, 15' : '246, 244, 238';

  ctx.save();

  // Measured contrast scrim behind text side so copy stays >4.5:1 legible over any photo
  if (align === 'left') {
    const grad = ctx.createLinearGradient(0, 0, w * 0.62, 0);
    grad.addColorStop(0, `rgba(${scrimRgb}, ${isLightText ? 0.68 : 0.78})`);
    grad.addColorStop(0.65, `rgba(${scrimRgb}, ${isLightText ? 0.34 : 0.42})`);
    grad.addColorStop(1, `rgba(${scrimRgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w * 0.64, h);
  } else if (align === 'right') {
    const grad = ctx.createLinearGradient(w, 0, w * 0.38, 0);
    grad.addColorStop(0, `rgba(${scrimRgb}, ${isLightText ? 0.68 : 0.78})`);
    grad.addColorStop(0.65, `rgba(${scrimRgb}, ${isLightText ? 0.34 : 0.42})`);
    grad.addColorStop(1, `rgba(${scrimRgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(w * 0.36, 0, w * 0.64, h);
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, h * 0.48);
    grad.addColorStop(0, `rgba(${scrimRgb}, ${isLightText ? 0.68 : 0.76})`);
    grad.addColorStop(0.7, `rgba(${scrimRgb}, ${isLightText ? 0.25 : 0.3})`);
    grad.addColorStop(1, `rgba(${scrimRgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h * 0.5);
  }

  const isPortrait = h > w;
  const padX = w * 0.068;
  const maxBlockW = align === 'top' ? w * 0.84 : w * (isPortrait ? 0.82 : 0.42);
  const blockX =
    align === 'right' ? w - padX - maxBlockW : align === 'top' ? w * 0.5 : padX;
  ctx.textAlign = align === 'top' ? 'center' : 'left';
  ctx.textBaseline = 'top';

  const eyeSize = clamp(Math.round(Math.min(w, h) * 0.017), 12, 54);
  const headSize = clamp(Math.round(Math.min(w, h) * (isPortrait ? 0.056 : 0.064)), 22, 168);
  const subSize = clamp(Math.round(Math.min(w, h) * 0.021), 13, 62);
  const ctaSize = clamp(Math.round(Math.min(w, h) * 0.018), 12, 52);

  let curY = align === 'top' ? h * 0.075 : h * 0.24;

  // Eyebrow
  if (heroConfig.heroEyebrow.trim()) {
    ctx.font = `600 ${eyeSize}px "Plus Jakarta Sans", "Outfit", sans-serif`;
    ctx.fillStyle = inkSub;
    ctx.fillText(heroConfig.heroEyebrow.trim().toUpperCase(), blockX, curY);
    curY += eyeSize * 1.95;
  }

  // Wrapped Headline
  if (heroConfig.heroHeadline.trim()) {
    ctx.font = `600 ${headSize}px "Plus Jakarta Sans", "Outfit", sans-serif`;
    ctx.fillStyle = inkMain;
    const words = heroConfig.heroHeadline.trim().split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxBlockW && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);

    for (const line of lines.slice(0, 3)) {
      ctx.fillText(line, blockX, curY);
      curY += headSize * 1.1;
    }
    curY += headSize * 0.32;
  }

  // Subcopy
  if (heroConfig.heroSubcopy.trim()) {
    ctx.font = `400 ${subSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = inkSub;
    const words = heroConfig.heroSubcopy.trim().split(/\s+/);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxBlockW && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);

    for (const line of lines.slice(0, 3)) {
      ctx.fillText(line, blockX, curY);
      curY += subSize * 1.45;
    }
    curY += subSize * 0.85;
  }

  // Minimal editorial CTA button
  if (heroConfig.heroCtaText.trim()) {
    ctx.font = `600 ${ctaSize}px "Plus Jakarta Sans", sans-serif`;
    const ctaText = heroConfig.heroCtaText.trim();
    const textW = ctx.measureText(ctaText).width;
    const btnPadX = ctaSize * 1.5;
    const btnPadY = ctaSize * 0.78;
    const btnW = textW + btnPadX * 2;
    const btnH = ctaSize + btnPadY * 2;
    const btnX = align === 'top' ? blockX - btnW * 0.5 : blockX;
    const r = Math.min(btnH * 0.25, 12 * (w / 1440));

    ctx.fillStyle = isLightText ? '#F7F5F0' : '#171816';
    ctx.beginPath();
    ctx.roundRect(btnX, curY, btnW, btnH, r);
    ctx.fill();

    ctx.fillStyle = isLightText ? '#171816' : '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ctaText, btnX + btnW * 0.5, curY + btnH * 0.5);
  }

  ctx.restore();
}

export function renderHeroSceneToCanvas(
  canvas: HTMLCanvasElement,
  bottles: BottleVariant[],
  selectedBottleId: string,
  logoImg: HTMLImageElement | null,
  brandConfig: BrandConfig,
  heroConfig: HeroStageConfig,
  adjustments: Record<string, BottleAdjustment>,
  overrides: Record<string, BottleOverride>,
  options?: RenderHeroSceneOptions
): void {
  const width = canvas.width;
  const height = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const transparent = options?.transparent ?? false;
  const isExport = options?.isExport ?? false;
  const resScale = width / 1600;

  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const bgSource = options?.bgSource ?? null;
  const instances = computeHeroBottleInstances(bottles, selectedBottleId, heroConfig);
  const sharedFloorY = height * clamp(heroConfig.floorY, 0.5, 0.96);
  const preset = HERO_SCENE_PRESETS.find((p) => p.id === heroConfig.sceneId);

  if (preset?.threeSceneKind && !transparent) {
    // Native 3D WebGL architectural room (countertop, backsplash, millwork, props + grounded 3D bottles)
    threeSnapshotEngine.renderHero3DSceneToCanvas(
      canvas,
      preset.threeSceneKind,
      instances,
      logoImg,
      options?.patternImg ?? null,
      brandConfig,
      heroConfig,
      adjustments,
      overrides,
      isExport ? 16 : 11
    );

    if (Math.abs(heroConfig.sceneWarmth) > 1) {
      ctx.save();
      if (heroConfig.sceneWarmth > 0) {
        ctx.fillStyle = `rgba(255, 198, 128, ${clamp(heroConfig.sceneWarmth / 320, 0, 0.12)})`;
      } else {
        ctx.fillStyle = `rgba(170, 208, 255, ${clamp(-heroConfig.sceneWarmth / 320, 0, 0.12)})`;
      }
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
  } else {
    // 1. Interior / Reference Photo Background Layer with Zoom, Pan, Bokeh Blur & Warmth Match
    if (!transparent) {
      let drewBg = false;
      if (isDrawableImageSource(bgSource)) {
        const srcW =
          bgSource instanceof HTMLImageElement ? bgSource.naturalWidth : bgSource.width;
        const srcH =
          bgSource instanceof HTMLImageElement ? bgSource.naturalHeight : bgSource.height;
        const crop = computeCoverCropRect(
          srcW,
          srcH,
          width,
          height,
          heroConfig.bgZoom,
          heroConfig.bgPanX,
          heroConfig.bgPanY
        );

        ctx.save();
        try {
          const filters: string[] = [];
          if (heroConfig.bgBlurPx > 0.2) {
            filters.push(`blur(${(heroConfig.bgBlurPx * (width / 1200)).toFixed(1)}px)`);
          }
          if (Math.abs(heroConfig.sceneExposure - 1) > 0.01) {
            filters.push(`brightness(${heroConfig.sceneExposure.toFixed(2)})`);
          }
          if (filters.length > 0 && typeof ctx.filter === 'string') {
            ctx.filter = filters.join(' ');
          }
          // Slight bleed when blurred so frame edges stay solid without dark halos
          const blurPad =
            heroConfig.bgBlurPx > 0.2 ? Math.round(heroConfig.bgBlurPx * (width / 600)) : 0;
          ctx.drawImage(
            bgSource,
            crop.sx,
            crop.sy,
            crop.sw,
            crop.sh,
            -blurPad,
            -blurPad,
            width + blurPad * 2,
            height + blurPad * 2
          );
          drewBg = true;
        } catch {
          drewBg = false;
        } finally {
          ctx.restore();
        }

        // Atmospheric warmth / cool daylight balance
        if (drewBg && Math.abs(heroConfig.sceneWarmth) > 1) {
          ctx.save();
          if (heroConfig.sceneWarmth > 0) {
            ctx.fillStyle = `rgba(255, 198, 128, ${clamp(heroConfig.sceneWarmth / 260, 0, 0.16)})`;
          } else {
            ctx.fillStyle = `rgba(170, 208, 255, ${clamp(-heroConfig.sceneWarmth / 260, 0, 0.16)})`;
          }
          ctx.fillRect(0, 0, width, height);
          ctx.restore();
        }
      }
      if (!drewBg) {
        // Clean fallback architectural neutral cyclorama while scene image loads
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, preset?.id === 'basalt-spa' ? '#2B2D2C' : '#EFECE5');
        grad.addColorStop(1, preset?.id === 'basalt-spa' ? '#1B1D1C' : '#DDD6C9');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }
    }

    // 2. Render 3D Bottle Ensemble + Contact/Cast Shadows via shared WebGL Three.js engine
    const threeBottlesCanvas = threeSnapshotEngine.renderHeroBottlesToCanvas(
      width,
      height,
      instances,
      logoImg,
      options?.patternImg ?? null,
      brandConfig,
      heroConfig,
      adjustments,
      overrides,
      isExport ? 14 : 9
    );
    ctx.drawImage(threeBottlesCanvas, 0, 0, width, height);
  }

  // 5. Optional Editorial Website Hero Copy Overlay
  if (!transparent && heroConfig.heroOverlayEnabled && (!isExport || heroConfig.bakeOverlayOnExport)) {
    drawHeroTypographyOverlay(ctx, width, height, heroConfig);
  }

  // 6. Non-destructive Safe-Zone & Counter Horizon Guide Overlay in Preview
  if (!isExport && options?.showSafeGuides) {
    ctx.save();
    ctx.setLineDash([6 * resScale, 5 * resScale]);
    ctx.strokeStyle = 'rgba(31, 58, 40, 0.55)';
    ctx.lineWidth = Math.max(1, 1.4 * resScale);
    ctx.strokeRect(width * 0.06, height * 0.08, width * 0.88, height * 0.84);

    // Counter floor plane guide line
    ctx.strokeStyle = 'rgba(155, 59, 43, 0.65)';
    ctx.beginPath();
    ctx.moveTo(0, sharedFloorY);
    ctx.lineTo(width, sharedFloorY);
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Applies a brush stroke in stage coordinates onto an offscreen working canvas
 * and inpaints the masked region seamlessly from surrounding background texture.
 */
export function applyBrushInpaintToWorkingCanvas(
  workingCanvas: HTMLCanvasElement,
  strokePointsNorm: { x: number; y: number }[],
  brushRadiusNorm: number,
  heroConfig: HeroStageConfig,
  stageAspectRatio: number
): boolean {
  const w = workingCanvas.width;
  const h = workingCanvas.height;
  if (w < 4 || h < 4 || strokePointsNorm.length === 0) return false;

  const ctx = workingCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;

  // Map normalized stage coordinates -> working canvas pixel coordinates via computeCoverCropRect
  const virtualStageW = 1000 * stageAspectRatio;
  const virtualStageH = 1000;
  const crop = computeCoverCropRect(
    w,
    h,
    virtualStageW,
    virtualStageH,
    heroConfig.bgZoom,
    heroConfig.bgPanX,
    heroConfig.bgPanY
  );

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = w;
  maskCanvas.height = h;
  const mCtx = maskCanvas.getContext('2d', { willReadFrequently: true });
  if (!mCtx) return false;

  const brushPx = Math.max(8, brushRadiusNorm * crop.sw);
  mCtx.strokeStyle = 'rgba(255,255,255,1)';
  mCtx.fillStyle = 'rgba(255,255,255,1)';
  mCtx.lineCap = 'round';
  mCtx.lineJoin = 'round';
  mCtx.lineWidth = brushPx * 2;

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;

  mCtx.beginPath();
  strokePointsNorm.forEach((pt, idx) => {
    const px = crop.sx + pt.x * crop.sw;
    const py = crop.sy + pt.y * crop.sh;
    minX = Math.min(minX, px);
    minY = Math.min(minY, py);
    maxX = Math.max(maxX, px);
    maxY = Math.max(maxY, py);
    if (idx === 0) mCtx.moveTo(px, py);
    else mCtx.lineTo(px, py);
  });
  if (strokePointsNorm.length === 1) {
    const px = crop.sx + strokePointsNorm[0].x * crop.sw;
    const py = crop.sy + strokePointsNorm[0].y * crop.sh;
    mCtx.arc(px, py, brushPx, 0, Math.PI * 2);
    mCtx.fill();
  } else {
    mCtx.stroke();
  }

  // Compute tight ROI box around stroke + generous context border for crisp fast inpainting
  const margin = Math.round(brushPx * 1.6 + 28);
  const rx = clamp(Math.floor(minX - margin), 0, w - 1);
  const ry = clamp(Math.floor(minY - margin), 0, h - 1);
  const rx2 = clamp(Math.ceil(maxX + margin), rx + 2, w);
  const ry2 = clamp(Math.ceil(maxY + margin), ry + 2, h);
  const rw = rx2 - rx;
  const rh = ry2 - ry;

  const imgData = ctx.getImageData(rx, ry, rw, rh);
  const maskData = mCtx.getImageData(rx, ry, rw, rh);
  const maskAlpha = new Uint8ClampedArray(rw * rh);
  for (let i = 0; i < rw * rh; i++) {
    maskAlpha[i] = maskData.data[i * 4 + 3];
  }

  const repaired = inpaintRgbaWithMask(imgData.data, maskAlpha, rw, rh, 16);
  imgData.data.set(repaired);
  ctx.putImageData(imgData, rx, ry);
  return true;
}
