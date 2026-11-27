import type { BottleTone, BottleVariant, ClosureType, CylinderBounds } from '../data/bottles';

export type InkMode = 'adaptive' | 'deep-forest' | 'matte-black' | 'warm-stone';
export type SurfaceMode = 'direct-print' | 'matte-label';
export type ReusableFinish = 'ingrained' | 'metallic' | 'embossed' | 'simple';
export type VesselMaterial =
  | 'matte-fiber'
  | 'brushed-aluminum'
  | 'architectural-glass'
  | 'satin-ceramic';
export type ClosureMaterialMode = 'match-vessel' | 'satin-obsidian' | 'brushed-metal';
export type ShoulderStyle = 'tapered' | 'chamfered' | 'rounded';
export type ExportResolution = '4k' | '2k';
export type ExportBackground = 'studio' | 'transparent';

export type BottlePatternMode =
  | 'none'
  | 'fluted'
  | 'linen'
  | 'terrazzo'
  | 'contours'
  | 'dew'
  | 'custom';

export type StudioBackdropPreset =
  | 'minimal'
  | 'two-tone'
  | 'limestone'
  | 'slate-plinth'
  | 'botanical-olive'
  | 'obsidian'
  | 'custom';

export type StudioEffectPreset =
  | 'soft'
  | 'sunlight-slash'
  | 'botanical-shadow'
  | 'podium'
  | 'vignette';

export type BottleShadowStyle =
  | 'soft-contact'
  | 'editorial-cast'
  | 'floating-drop'
  | 'long-sun';

export interface BottleTransform {
  /** Horizontal offset as fraction of canvas width (-0.25 .. 0.25) */
  posX: number;
  /** Vertical offset as fraction of canvas height (-0.25 .. 0.20, negative lifts/floats bottle) */
  posY: number;
  /** Depth / zoom scale Z (0.72 .. 1.25) */
  posZ: number;
  /** In-plane Z roll angle in degrees (-35 .. 35) */
  rotateDeg: number;
  /** Horizontal 3D cylinder yaw turn in degrees (-45 .. 45) */
  yawDeg: number;
  /** Vertical 3D camera pitch tilt in degrees (-25 .. 25) */
  pitchDeg: number;
}

export const DEFAULT_TRANSFORM: BottleTransform = {
  posX: 0,
  posY: 0,
  posZ: 1,
  rotateDeg: 0,
  yawDeg: 0,
  pitchDeg: 0,
};

export const VESSEL_COLOR_SWATCHES: { name: string; hex: string; tone: BottleTone }[] = [
  { name: 'Warm Mineral Stone', hex: '#D5CDC0', tone: 'cream' },
  { name: 'Mineral Pistachio Sage', hex: '#9EB096', tone: 'sage' },
  { name: 'Deep Botanical Forest', hex: '#243829', tone: 'forest' },
  { name: 'Obsidian Mineral', hex: '#2D2E2B', tone: 'forest' },
  { name: 'Brushed Olive Bronze', hex: '#4F573C', tone: 'forest' },
  { name: 'Taupe Sand', hex: '#BFB29B', tone: 'cream' },
];

export const CLOSURE_OPTIONS: { id: ClosureType; label: string }[] = [
  { id: 'disc-top', label: 'Flush Disc-Top Cap' },
  { id: 'tall-disc-top', label: 'Tall Architectural Disc-Top' },
  { id: 'ergonomic-trigger', label: 'Ergonomic Trigger Sprayer' },
  { id: 'fine-mist', label: 'Precision Fine-Mist Trigger' },
  { id: 'heavy-trigger', label: 'Architectural Heavy-Duty Trigger' },
  { id: 'pump', label: 'Precision Dispensing Pump' },
];

export const EXPORT_DIMENSIONS: Record<
  ExportResolution,
  { width: number; height: number; label: string; shortLabel: string }
> = {
  '4k': {
    width: 2868,
    height: 3840,
    label: '4K Ultra HD (2868 × 3840)',
    shortLabel: '4K · 2868×3840',
  },
  '2k': {
    width: 1792,
    height: 2400,
    label: '2K Studio (1792 × 2400)',
    shortLabel: '2K · 1792×2400',
  },
};

export interface BrandConfig {
  /** Whether branding overlay is visible */
  enabled: boolean;
  /** Width of the logo relative to cylinder diameter (e.g., 0.40 = 40%) */
  logoWidthRatio: number;
  /** Distance from the bottom edge of the label area to the bottom edge of the lockup, as fraction of label height */
  bottomOffsetRatio: number;
  /** Ink finish style for logo + product title/subtitle */
  inkMode: InkMode;
  /** Direct silkscreen on bottle vs. subtle matte paper label backing */
  surfaceMode: SurfaceMode;
  /** Ink opacity (0.5 - 1.0) */
  inkOpacity: number;
  /** Aspect ratio (width / height) of the loaded logo image */
  logoAspectRatio: number;
  /** Show product title + subtitle directly beneath logo */
  showProductText: boolean;
  /** Show vertical REUSABLE BOTTLE mark in upper-middle body */
  showReusableText: boolean;
  /** Vertical bottle mark text */
  reusableText: string;
  /** Surface relief/finish style for REUSABLE BOTTLE */
  reusableFinish: ReusableFinish;
  /** Strength/opacity of the REUSABLE BOTTLE finish (0.25 - 1.0) */
  reusableIntensity: number;
  /** Vessel material shader */
  vesselMaterial: VesselMaterial;
  /** Closure / top material mode */
  closureMaterial: ClosureMaterialMode;
  /** Shoulder geometry silhouette */
  shoulderStyle: ShoulderStyle;
  /** Parametric cylinder body height in mm (shared identically across all bottles) */
  heightMm: number;
  /** Parametric cylinder body diameter in mm (shared identically across all bottles) */
  widthMm: number;
  /** Export output resolution preset */
  exportResolution: ExportResolution;
  /** Export background mode */
  exportBackground: ExportBackground;
  /** Subtle surface pattern mode (default 'none' = off) */
  patternMode: BottlePatternMode;
  /** Pattern strength/opacity (0.08 - 0.85) */
  patternOpacity: number;
  /** Pattern scale multiplier (0.5 - 2.0) */
  patternScale: number;
  /** Studio backdrop palette preset */
  studioBackdrop: StudioBackdropPreset;
  /** Custom studio background color when studioBackdrop === 'custom' */
  studioCustomBgHex: string;
  /** Studio lighting / architectural gobo effect */
  studioEffect: StudioEffectPreset;
  /** Bottle cast / floor shadow style */
  studioShadowStyle: BottleShadowStyle;
  /** Studio shadow intensity (0 - 1.4) */
  studioShadowIntensity: number;
  /** Directional studio light angle in degrees (-75 .. 75) */
  studioLightAngleDeg: number;
  /** 3D position / angle / rotation transform for the bottle */
  transform: BottleTransform;
}

export interface BottleAdjustment {
  offsetX: number; // normalized shift relative to cylinder width (-0.2 .. +0.2)
  offsetY: number; // normalized shift relative to label height (-0.2 .. +0.2)
  scaleMultiplier: number; // multiplier around 1.0 (0.6 .. 1.5)
}

export interface NormalizedRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextAnchor {
  centerX: number;
  topY: number;
  /** Font size as fraction of image WIDTH (use `cqi` in CSS, `* width` in Canvas) */
  fontSizeW: number;
  /** Max allowed text block width as fraction of image WIDTH */
  maxWidthW: number;
}

export interface VerticalMarkAnchor {
  centerX: number;
  centerY: number;
  /** Font size as fraction of image WIDTH */
  fontSizeW: number;
  /** Available vertical span as fraction of image HEIGHT */
  spanHeightH: number;
}

export interface PlacementMetrics {
  bounds: CylinderBounds;
  labelArea: NormalizedRect;
  logoRect: NormalizedRect;
  titleAnchor: TextAnchor;
  subtitleAnchor: TextAnchor;
  lockupBottomY: number;
  reusableAnchor: VerticalMarkAnchor;
  resolvedInkHex: string;
  resolvedInkName: string;
}

export const DEFAULT_BRAND_CONFIG: BrandConfig = {
  enabled: true,
  logoWidthRatio: 0.40,
  bottomOffsetRatio: 0.045,
  inkMode: 'adaptive',
  surfaceMode: 'direct-print',
  inkOpacity: 0.94,
  logoAspectRatio: 2880 / 1728,
  showProductText: true,
  showReusableText: true,
  reusableText: 'REUSABLE BOTTLE',
  reusableFinish: 'ingrained',
  reusableIntensity: 0.72,
  vesselMaterial: 'matte-fiber',
  closureMaterial: 'match-vessel',
  shoulderStyle: 'tapered',
  heightMm: 210,
  widthMm: 68,
  exportResolution: '4k',
  exportBackground: 'studio',
  patternMode: 'none',
  patternOpacity: 0.30,
  patternScale: 1.0,
  studioBackdrop: 'minimal',
  studioCustomBgHex: '#E5DDD0',
  studioEffect: 'soft',
  studioShadowStyle: 'editorial-cast',
  studioShadowIntensity: 0.8,
  studioLightAngleDeg: 32,
  transform: DEFAULT_TRANSFORM,
};

export const DEFAULT_ADJUSTMENT: BottleAdjustment = {
  offsetX: 0,
  offsetY: 0,
  scaleMultiplier: 1,
};

const LABEL_TOP_INSET_RATIO = 0.085;
const LABEL_BOTTOM_INSET_RATIO = 0.07;
const LABEL_SIDE_COVERAGE_RATIO = 0.86;

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function normalizeHex(hex: string): string {
  const clean = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean
      .split('')
      .map((c) => c + c)
      .join('')
      .toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `#${clean.toUpperCase()}`;
  }
  return '#D5CDC0';
}

/**
 * Infers adaptive bottle tone ('cream' | 'sage' | 'forest') from any custom hex color
 * using WCAG relative luminance so text & REUSABLE BOTTLE relief remain crisp.
 */
export function inferBottleTone(hex: string): BottleTone {
  const normalized = normalizeHex(hex).slice(1);
  const num = parseInt(normalized, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;

  const toLin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const lum = 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);

  if (lum < 0.22) return 'forest';
  if (g >= r + 8 && g >= b + 6 && lum < 0.58) return 'sage';
  return 'cream';
}

export interface CustomBottleInput {
  productTitle: string;
  productSubtitle: string;
  bodyHex: string;
  bodyColorName?: string;
  closureType: ClosureType;
  capacityLabel?: string;
}

export function createCustomBottle(
  input: CustomBottleInput,
  existingBottles: BottleVariant[]
): BottleVariant {
  const cleanTitle = input.productTitle.trim().toUpperCase() || 'BOTANICAL';
  const cleanSubtitle = input.productSubtitle.trim() || 'Refillable Home Care Concentrate';
  const bodyHex = normalizeHex(input.bodyHex);
  const tone = inferBottleTone(bodyHex);
  const closureMeta = CLOSURE_OPTIONS.find((c) => c.id === input.closureType) ?? CLOSURE_OPTIONS[0];
  const colorMatch = VESSEL_COLOR_SWATCHES.find(
    (sw) => sw.hex.toLowerCase() === bodyHex.toLowerCase()
  );
  const bodyColorName = input.bodyColorName?.trim() || colorMatch?.name || `Custom (${bodyHex})`;

  const nextNum =
    existingBottles.reduce((max, b) => {
      const parsed = parseInt(b.code, 10);
      return Number.isFinite(parsed) ? Math.max(max, parsed) : max;
    }, existingBottles.length) + 1;
  const code = String(nextNum).padStart(2, '0');
  const slug = cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'custom';
  const id = `custom-${slug}-${code}-${Date.now().toString(36).slice(-4)}`;

  return {
    id,
    code,
    name: `${bodyColorName.split(' ').slice(-1)[0]} Vessel, ${closureMeta.label}`,
    shortName: `${cleanTitle} · ${closureMeta.label.split(' ').slice(-1)[0]}`,
    productTitle: cleanTitle,
    productSubtitle: cleanSubtitle,
    bodyColorName,
    bodyHex,
    closureType: input.closureType,
    closureName: closureMeta.label,
    closureHex: bodyHex,
    tone,
    capacityLabel: input.capacityLabel?.trim() || '500 ml',
    imageUrl: '',
    prompt: `Custom parametric studio vessel (${bodyColorName}, ${bodyHex}) with ${closureMeta.label} closure for ${cleanTitle} — ${cleanSubtitle}.`,
    bounds: {
      centerX: 0.5,
      bodyWidth: 0.27,
      shoulderY: 0.42,
      baseY: 0.89,
    },
  };
}

/**
 * Computes identical normalized cylinder bounds for ALL bottles based on
 * user-controlled vessel height (mm) and width/diameter (mm).
 * Preserves top headroom for triggers/pumps and pins all bases to a shared floor line.
 */
export function computeParametricBounds(heightMm: number, widthMm: number): CylinderBounds {
  const clampedH = clamp(heightMm, 150, 260);
  const clampedW = clamp(widthMm, 50, 92);

  const baseY = 0.89;
  const bodyHeightNorm = 0.34 + ((clampedH - 150) / (260 - 150)) * 0.24; // 0.34 .. 0.58
  const shoulderY = clamp(baseY - bodyHeightNorm, 0.28, 0.56);

  const bodyWidth = clamp(0.18 + ((clampedW - 50) / (92 - 50)) * 0.16, 0.18, 0.34); // 0.18 .. 0.34

  return {
    centerX: 0.5,
    bodyWidth,
    shoulderY,
    baseY,
  };
}

export function resolveInkStyle(
  inkMode: InkMode,
  tone: BottleTone,
  surfaceMode: SurfaceMode
): { hex: string; name: string } {
  if (surfaceMode === 'matte-label') {
    if (inkMode === 'matte-black') {
      return { hex: '#141514', name: 'Matte Black' };
    }
    return { hex: '#183B33', name: 'Deep Forest' };
  }

  switch (inkMode) {
    case 'matte-black':
      return { hex: '#141514', name: 'Matte Black' };
    case 'warm-stone':
      return { hex: '#EDE7DC', name: 'Warm Stone' };
    case 'deep-forest':
      return { hex: '#183B33', name: 'Deep Forest' };
    case 'adaptive':
    default:
      if (tone === 'forest') {
        return { hex: '#ECE6DA', name: 'Warm Stone' };
      }
      return { hex: '#183B33', name: 'Deep Forest' };
  }
}

/**
 * Computes exact normalized [0..1] coordinates in vessel-local space for:
 * - The parametric cylinder bounds (uniform across all bottles)
 * - The cylindrical label zone
 * - The bottom-center lockup (rill logo + Product Title + Product Subtitle)
 * - The vertical REUSABLE BOTTLE mark centered in the upper-middle cylinder body
 */
export function computePlacementMetrics(
  _legacyBounds: CylinderBounds,
  tone: BottleTone,
  config: BrandConfig,
  adjustment: BottleAdjustment = DEFAULT_ADJUSTMENT,
  imageAspectRatio = 896 / 1200,
  yawDegOverride?: number
): PlacementMetrics {
  const bounds = computeParametricBounds(config.heightMm, config.widthMm);
  const bodyHeight = Math.max(0.1, bounds.baseY - bounds.shoulderY);

  const yawDeg = clamp(yawDegOverride ?? config.transform?.yawDeg ?? 0, -45, 45);
  const yawRad = (yawDeg * Math.PI) / 180;
  const yawForeshorten = Math.max(0.72, Math.cos(yawRad));
  const yawCenterShift = Math.sin(yawRad) * bounds.bodyWidth * 0.24;

  const labelTop = bounds.shoulderY + bodyHeight * LABEL_TOP_INSET_RATIO;
  const labelBottom = bounds.baseY - bodyHeight * LABEL_BOTTOM_INSET_RATIO;
  const labelHeight = Math.max(0.05, labelBottom - labelTop);
  const labelWidth = bounds.bodyWidth * LABEL_SIDE_COVERAGE_RATIO * yawForeshorten;
  const labelX = bounds.centerX + yawCenterShift - labelWidth / 2;

  const labelArea: NormalizedRect = {
    x: labelX,
    y: labelTop,
    width: labelWidth,
    height: labelHeight,
  };

  const widthRatio = clamp(config.logoWidthRatio * adjustment.scaleMultiplier, 0.16, 0.78);
  const logoWidth = bounds.bodyWidth * widthRatio * yawForeshorten;
  const logoHeight =
    (bounds.bodyWidth * widthRatio * imageAspectRatio) / Math.max(0.2, config.logoAspectRatio);

  const logoCenterX = bounds.centerX + yawCenterShift + adjustment.offsetX * bounds.bodyWidth;
  const logoX = logoCenterX - logoWidth / 2;

  const titleFontSizeW = bounds.bodyWidth * 0.082 * adjustment.scaleMultiplier;
  const subtitleFontSizeW = bounds.bodyWidth * 0.039 * adjustment.scaleMultiplier;
  const titleHeightH = titleFontSizeW * imageAspectRatio;
  const subtitleHeightH = subtitleFontSizeW * imageAspectRatio;

  const logoToTitleGap = config.showProductText ? logoHeight * 0.32 : 0;
  const titleToSubGap = config.showProductText ? titleHeightH * 0.16 : 0;
  const textBlockHeight = config.showProductText
    ? logoToTitleGap + titleHeightH + titleToSubGap + subtitleHeightH * 1.25
    : 0;

  const totalLockupHeight = logoHeight + textBlockHeight;

  const offsetFromBottom = clamp(config.bottomOffsetRatio + adjustment.offsetY, 0.01, 0.6);
  const lockupBottomY = labelBottom - labelHeight * offsetFromBottom;
  const logoY = lockupBottomY - totalLockupHeight;

  const titleTopY = logoY + logoHeight + logoToTitleGap;
  const subtitleTopY = titleTopY + titleHeightH + titleToSubGap;

  // Upper-middle space above the bottom-center lockup for vertical REUSABLE BOTTLE mark
  const upperZoneTop = labelTop + labelHeight * 0.08;
  const upperZoneBottom = Math.max(upperZoneTop + 0.08, logoY - labelHeight * 0.08);
  const reusableCenterY = (upperZoneTop + upperZoneBottom) / 2;
  const reusableFontSizeW = Math.min(bounds.bodyWidth * 0.072, bodyHeight * 0.042);
  const reusableSpanHeightH = Math.min(upperZoneBottom - upperZoneTop, labelHeight * 0.54);

  const { hex, name } = resolveInkStyle(config.inkMode, tone, config.surfaceMode);

  return {
    bounds,
    labelArea,
    logoRect: {
      x: logoX,
      y: logoY,
      width: logoWidth,
      height: logoHeight,
    },
    titleAnchor: {
      centerX: logoCenterX,
      topY: titleTopY,
      fontSizeW: titleFontSizeW,
      maxWidthW: labelWidth * 0.96,
    },
    subtitleAnchor: {
      centerX: logoCenterX,
      topY: subtitleTopY,
      fontSizeW: subtitleFontSizeW,
      maxWidthW: labelWidth * 0.98,
    },
    lockupBottomY,
    reusableAnchor: {
      centerX: logoCenterX,
      centerY: reusableCenterY,
      fontSizeW: reusableFontSizeW,
      spanHeightH: reusableSpanHeightH,
    },
    resolvedInkHex: hex,
    resolvedInkName: name,
  };
}

export function computeLineupScaleFactor(): number {
  return 1;
}

export function computeLineupFloorShiftPct(): number {
  return 0;
}
