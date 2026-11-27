import type { BottleVariant } from '../data/bottles';
import {
  clamp,
  computeParametricBounds,
  DEFAULT_ADJUSTMENT,
  DEFAULT_TRANSFORM,
  sortPlacementsByDepth,
  type BottleAdjustment,
  type BottleOverride,
  type BrandConfig,
  type GroupBottlePlacement,
} from './mockupGeometry';
import {
  drawBottleAndBranding,
  drawBottleFloorShadow,
  renderStudioEnvironment,
} from './vesselRenderer';

export interface RenderGroupSceneOptions {
  transparent?: boolean;
  patternImg?: HTMLImageElement | null;
  studioBgImg?: HTMLImageElement | null;
}

export function renderGroupSceneToCanvas(
  canvas: HTMLCanvasElement,
  bottles: BottleVariant[],
  placements: GroupBottlePlacement[],
  logoImg: HTMLImageElement | null,
  config: BrandConfig,
  adjustments: Record<string, BottleAdjustment>,
  overrides: Record<string, BottleOverride>,
  options?: RenderGroupSceneOptions
): void {
  const width = canvas.width;
  const height = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const transparent = options?.transparent ?? config.exportBackground === 'transparent';
  const resScale = width / 1600;

  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const sharedFloorY = height * 0.875;
  const horizonY = height * 0.785;
  const podiumW = width * 0.86;
  const podiumDepth = height * 0.068;

  // 1. Shared architectural studio wall, floor, textured podium & sunlight / gobo atmosphere
  const palette = renderStudioEnvironment(
    ctx,
    width,
    height,
    horizonY,
    width * 0.5,
    sharedFloorY,
    podiumW,
    podiumDepth,
    config,
    transparent,
    options?.studioBgImg ?? null,
    resScale
  );

  const ordered = sortPlacementsByDepth(placements.filter((p) => p.visible));
  const bottleById = new Map(bottles.map((b) => [b.id, b]));
  const bounds = computeParametricBounds(config.heightMm, config.widthMm);
  const cellH = height * 0.94;
  const cellW = cellH * (896 / 1200);
  const bw = bounds.bodyWidth * cellW;
  const bodyH = (bounds.baseY - bounds.shoulderY) * cellH + bw * 0.45;

  // 2. Shared Floor Cast Shadows + Contact AO (rendered before all bottles so foreground objects sit cleanly atop back shadows)
  for (const placement of ordered) {
    const bottle = bottleById.get(placement.bottleId);
    if (!bottle) continue;
    const zScale = clamp(placement.zScale, 0.65, 1.2);
    const centerX = placement.x * width;
    const floorOffsetPx = placement.y * height;
    const rotRad = (clamp(placement.rotateDeg, -45, 45) * Math.PI) / 180;
    const elevationPx = Math.max(
      0,
      -floorOffsetPx + Math.abs(Math.sin(rotRad)) * bw * 0.35 + (1 - zScale) * bw * 0.25
    );
    const shadowFloorY = sharedFloorY + Math.max(0, floorOffsetPx * 0.35);

    drawBottleFloorShadow(
      ctx,
      centerX,
      shadowFloorY,
      bw * zScale,
      bodyH * zScale,
      elevationPx,
      1,
      config,
      transparent,
      resScale * zScale
    );
  }

  // 3. Depth-sorted Vessels, Glass Refraction, Collars & Cylindrical Ink Wrapping
  for (const placement of ordered) {
    const bottle = bottleById.get(placement.bottleId);
    if (!bottle) continue;

    const adj = adjustments[bottle.id] ?? DEFAULT_ADJUSTMENT;
    const override = overrides[bottle.id];
    const zScale = clamp(placement.zScale, 0.65, 1.2);
    const screenX = placement.x * width;
    const screenFloorY = sharedFloorY + placement.y * height;

    const localConfig: BrandConfig = {
      ...config,
      transform: {
        ...DEFAULT_TRANSFORM,
        rotateDeg: placement.rotateDeg,
        yawDeg: placement.yawDeg,
        pitchDeg: config.transform?.pitchDeg ?? 0,
      },
    };

    ctx.save();
    ctx.translate(screenX, screenFloorY);
    ctx.scale(zScale, zScale);
    ctx.translate(-cellW * 0.5, -cellH * bounds.baseY);

    drawBottleAndBranding(ctx, cellW, cellH, bottle, logoImg, localConfig, adj, false, {
      transparent,
      patternImg: options?.patternImg,
      override: override ? { ...override, useCustomPose: false } : undefined,
      palette,
      drawShadow: false,
      drawFloorReflection: placement.y >= -0.03,
    });

    ctx.restore();
  }
}
