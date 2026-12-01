import type { BottleTone, BottleVariant, ClosureType, CylinderBounds } from '../data/bottles';

export type InkMode = 'adaptive' | 'deep-forest' | 'matte-black' | 'warm-stone';
export type SurfaceMode = 'direct-print' | 'matte-label';
export type ReusableFinish = 'ingrained' | 'metallic' | 'embossed' | 'simple';
export type BrandFinish = 'silkscreen' | 'brass-foil' | 'silver-foil' | 'blind-deboss';
export type LabelLayout =
  | 'minimal-center'
  | 'iconic-vertical'
  | 'side-spine'
  | 'apothecary-band'
  | 'monogram-top';
export type VesselMaterial =
  | 'matte-fiber'
  | 'brushed-aluminum'
  | 'architectural-glass'
  | 'satin-ceramic';
export type VesselSilhouette =
  | 'atelier-taper'
  | 'cupertino-monolith'
  | 'apothecary-dome'
  | 'kyoto-column'
  | 'oval-flask'
  | 'stockholm-prism';
export type ClosureMaterialMode = 'match-vessel' | 'satin-obsidian' | 'deep-forest' | 'brushed-metal';
export type CollarAccent = 'match' | 'brass' | 'chrome' | 'obsidian';
export type ShoulderStyle = 'tapered' | 'chamfered' | 'rounded';
export type ExportResolution = '8k' | '6k' | '4k' | '2k';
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

export type CinematicLightingPreset =
  | 'minimal-neutral'
  | 'nordic-morning'
  | 'tokyo-moody'
  | 'california-golden';

export type StudioEffectPreset =
  | 'soft'
  | 'sunlight-slash'
  | 'botanical-shadow'
  | 'podium'
  | 'vignette';

export type PodiumMaterial = 'travertine' | 'concrete' | 'oak' | 'basalt';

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

export interface BottleOverride {
  useCustomPose?: boolean;
  transform?: BottleTransform;
  patternMode?: BottlePatternMode;
}

export type GroupCompositionId = 'editorial-lineup' | 'hero-trio' | 'elevated-cascade' | 'dynamic-float';

export interface GroupBottlePlacement {
  bottleId: string;
  visible: boolean;
  /** Normalized horizontal center [0.08..0.92] on group canvas */
  x: number;
  /** Normalized vertical offset relative to shared floor [-0.30..0.12] */
  y: number;
  /** Depth scale (smaller = further back, larger = foreground hero) [0.65..1.18] */
  zScale: number;
  /** Tilt roll in degrees */
  rotateDeg: number;
  /** Horizontal cylinder yaw turn */
  yawDeg: number;
}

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

export const SILHOUETTE_OPTIONS: { id: VesselSilhouette; label: string; styleTag: string }[] = [
  { id: 'atelier-taper', label: 'Atelier Taper', styleTag: 'Botanical Standard' },
  { id: 'cupertino-monolith', label: 'Cupertino Monolith', styleTag: 'Apple / Braun Drum' },
  { id: 'apothecary-dome', label: 'Milanese Dome', styleTag: 'Aesop Apothecary' },
  { id: 'kyoto-column', label: 'Kyoto Column', styleTag: 'Muji Stepped' },
  { id: 'oval-flask', label: 'Studio Oval Flask', styleTag: 'Sculpted Oval' },
  { id: 'stockholm-prism', label: 'Stockholm Prism', styleTag: 'Soft Squircle' },
];

export const EXPORT_DIMENSIONS: Record<
  ExportResolution,
  { width: number; height: number; label: string; shortLabel: string }
> = {
  '8k': {
    width: 5376,
    height: 7200,
    label: '8K Master (5376 × 7200)',
    shortLabel: '8K · 5376×7200',
  },
  '6k': {
    width: 3584,
    height: 4800,
    label: '6K Master (3584 × 4800)',
    shortLabel: '6K · 3584×4800',
  },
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

export const GROUP_EXPORT_DIMENSIONS: Record<
  ExportResolution,
  { width: number; height: number; label: string }
> = {
  '8k': { width: 6144, height: 3840, label: '8K Wide (6144 × 3840)' },
  '6k': { width: 4608, height: 2880, label: '6K Wide (4608 × 2880)' },
  '4k': { width: 3840, height: 2400, label: '4K Wide (3840 × 2400)' },
  '2k': { width: 2560, height: 1600, label: '2K Wide (2560 × 1600)' },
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
  /** Editorial label layout architecture */
  labelLayout: LabelLayout;
  /** Metallic foil, deboss, or silkscreen finish on main brand mark & title */
  brandFinish: BrandFinish;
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
  /** Industrial 3D bottle silhouette form */
  vesselSilhouette: VesselSilhouette;
  /** Closure / top material mode */
  closureMaterial: ClosureMaterialMode;
  /** Split metallic neck collar ring accent */
  collarAccent: CollarAccent;
  /** Shoulder geometry silhouette */
  shoulderStyle: ShoulderStyle;
  /** Parametric cylinder body height in mm (shared identically across all bottles) */
  heightMm: number;
  /** Parametric cylinder body diameter in mm (shared identically across all bottles) */
  widthMm: number;
  /** Independent Logo horizontal offset relative to front center (-0.45 .. 0.45) */
  logoOffsetXRatio: number;
  /** Independent Logo vertical center position (0.06 bottom .. 0.94 top), null follows layout preset */
  logoPosYRatio: number | null;
  /** Logo rotation angle in degrees (-180 .. 180, e.g. -90 for vertical mark) */
  logoRotationDeg: number;
  /** Independent Product Title/Subtitle horizontal offset (-0.45 .. 0.45) */
  textOffsetXRatio: number;
  /** Independent Product Title/Subtitle vertical anchor (0.04 bottom .. 0.90 top), null follows layout preset */
  textPosYRatio: number | null;
  /** Product Title/Subtitle scale multiplier (0.6 .. 1.6) */
  textScale: number;
  /** Independent Reusable mark horizontal offset (-0.45 .. 0.45) */
  reusableOffsetXRatio: number;
  /** Independent Reusable mark vertical center (0.03 bottom .. 0.92 top), null follows layout preset */
  reusablePosYRatio: number | null;
  /** Reusable mark rotation in degrees (-90, 0, 90) */
  reusableRotationDeg: number;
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
  /** Architectural podium surface material */
  podiumMaterial: PodiumMaterial;
  /** Shallow wet/gloss mirror floor reflection strength (0 - 0.5) */
  floorReflectivity: number;
  /** Toggle bottle contact and floor shadows on/off */
  studioShadowEnabled: boolean;
  /** Bottle cast / floor shadow style */
  studioShadowStyle: BottleShadowStyle;
  /** Studio shadow intensity (0 - 1.4) */
  studioShadowIntensity: number;
  /** Directional studio light angle in degrees (-75 .. 75) */
  studioLightAngleDeg: number;
  /** Curated cinematic lighting preset environment */
  cinematicPreset: CinematicLightingPreset;
  /** Subsurface scattering intensity for ceramic and glass materials (0 - 1) */
  sssIntensity: number;
  /** Optical chromatic dispersion fringe strength for glass edges (0 - 1) */
  dispersionStrength: number;
  /** 3D position / angle / rotation transform for the bottle */
  transform: BottleTransform;
}

export interface BottleAdjustment {
  offsetX: number;
  offsetY: number;
  scaleMultiplier: number;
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
  fontSizeW: number;
  maxWidthW: number;
}

export interface VerticalMarkAnchor {
  centerX: number;
  centerY: number;
  fontSizeW: number;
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

export interface StudioLookPreset {
  id: string;
  name: string;
  tagline: string;
  patch: Partial<BrandConfig>;
}

export const STUDIO_LOOK_PRESETS: StudioLookPreset[] = [
  {
    id: 'clean-minimal',
    name: 'Clean Minimal',
    tagline: 'Neutral cyclorama · Matte Fiber',
    patch: {
      vesselSilhouette: 'atelier-taper',
      vesselMaterial: 'matte-fiber',
      closureMaterial: 'match-vessel',
      collarAccent: 'match',
      labelLayout: 'minimal-center',
      logoWidthRatio: 0.40,
      logoRotationDeg: 0,
      logoOffsetXRatio: 0,
      logoPosYRatio: null,
      textOffsetXRatio: 0,
      textPosYRatio: null,
      textScale: 1,
      brandFinish: 'silkscreen',
      patternMode: 'none',
      studioBackdrop: 'minimal',
      studioEffect: 'soft',
      studioShadowEnabled: true,
      studioShadowStyle: 'soft-contact',
      floorReflectivity: 0,
      transform: DEFAULT_TRANSFORM,
    },
  },
  {
    id: 'cupertino-vertical',
    name: 'Cupertino Vertical',
    tagline: 'Monolith drum · Large vertical logo · Obsidian cap',
    patch: {
      vesselSilhouette: 'cupertino-monolith',
      vesselMaterial: 'matte-fiber',
      closureMaterial: 'deep-forest',
      collarAccent: 'match',
      shoulderStyle: 'chamfered',
      labelLayout: 'iconic-vertical',
      logoWidthRatio: 0.58,
      logoRotationDeg: -90,
      logoOffsetXRatio: 0,
      logoPosYRatio: null,
      textOffsetXRatio: 0,
      textPosYRatio: null,
      textScale: 1,
      reusablePosYRatio: null,
      reusableRotationDeg: 0,
      brandFinish: 'silkscreen',
      patternMode: 'none',
      studioBackdrop: 'minimal',
      studioEffect: 'soft',
      studioShadowEnabled: true,
      studioShadowStyle: 'soft-contact',
      floorReflectivity: 0,
      transform: DEFAULT_TRANSFORM,
    },
  },
  {
    id: 'sunlit-limestone',
    name: 'Sunlit Limestone',
    tagline: 'Travertine plinth · Window slash · Brass collar',
    patch: {
      vesselSilhouette: 'apothecary-dome',
      vesselMaterial: 'satin-ceramic',
      closureMaterial: 'match-vessel',
      collarAccent: 'brass',
      labelLayout: 'apothecary-band',
      logoRotationDeg: 0,
      logoOffsetXRatio: 0,
      logoPosYRatio: null,
      textOffsetXRatio: 0,
      textPosYRatio: null,
      brandFinish: 'brass-foil',
      patternMode: 'none',
      studioBackdrop: 'limestone',
      studioEffect: 'sunlight-slash',
      podiumMaterial: 'travertine',
      studioShadowEnabled: true,
      studioShadowStyle: 'long-sun',
      studioLightAngleDeg: 36,
      floorReflectivity: 0,
      transform: DEFAULT_TRANSFORM,
    },
  },
  {
    id: 'botanical-olive',
    name: 'Botanical Olive',
    tagline: 'Leaf gobo shadow · Side spine · Dew drops',
    patch: {
      vesselSilhouette: 'atelier-taper',
      vesselMaterial: 'matte-fiber',
      closureMaterial: 'match-vessel',
      collarAccent: 'obsidian',
      labelLayout: 'side-spine',
      logoRotationDeg: 0,
      logoOffsetXRatio: 0,
      logoPosYRatio: null,
      textOffsetXRatio: 0,
      textPosYRatio: null,
      brandFinish: 'silkscreen',
      patternMode: 'dew',
      patternOpacity: 0.34,
      studioBackdrop: 'botanical-olive',
      studioEffect: 'botanical-shadow',
      studioShadowEnabled: true,
      studioShadowStyle: 'soft-contact',
      floorReflectivity: 0.08,
      transform: DEFAULT_TRANSFORM,
    },
  },
  {
    id: 'obsidian-aluminum',
    name: 'Obsidian Metal',
    tagline: 'Kyoto column · Brushed metal · Silver foil',
    patch: {
      vesselSilhouette: 'kyoto-column',
      vesselMaterial: 'brushed-aluminum',
      closureMaterial: 'brushed-metal',
      collarAccent: 'chrome',
      labelLayout: 'side-spine',
      logoRotationDeg: 0,
      logoOffsetXRatio: 0,
      logoPosYRatio: null,
      textOffsetXRatio: 0,
      textPosYRatio: null,
      brandFinish: 'silver-foil',
      patternMode: 'fluted',
      patternOpacity: 0.24,
      studioBackdrop: 'obsidian',
      studioEffect: 'podium',
      podiumMaterial: 'basalt',
      studioShadowEnabled: true,
      studioShadowStyle: 'soft-contact',
      floorReflectivity: 0.26,
      transform: DEFAULT_TRANSFORM,
    },
  },
  {
    id: 'frosted-glass-dew',
    name: 'Glass Atelier',
    tagline: 'Stockholm prism glass · Dip tube · Mirror floor',
    patch: {
      vesselSilhouette: 'stockholm-prism',
      vesselMaterial: 'architectural-glass',
      closureMaterial: 'satin-obsidian',
      collarAccent: 'chrome',
      labelLayout: 'minimal-center',
      logoRotationDeg: 0,
      logoOffsetXRatio: 0,
      logoPosYRatio: null,
      textOffsetXRatio: 0,
      textPosYRatio: null,
      brandFinish: 'silkscreen',
      patternMode: 'dew',
      patternOpacity: 0.32,
      studioBackdrop: 'slate-plinth',
      studioEffect: 'soft',
      studioShadowEnabled: true,
      studioShadowStyle: 'floating-drop',
      floorReflectivity: 0.32,
      transform: DEFAULT_TRANSFORM,
    },
  },
];

export const DEFAULT_BRAND_CONFIG: BrandConfig = {
  enabled: true,
  logoWidthRatio: 0.40,
  bottomOffsetRatio: 0.045,
  inkMode: 'adaptive',
  labelLayout: 'minimal-center',
  brandFinish: 'silkscreen',
  surfaceMode: 'direct-print',
  inkOpacity: 0.94,
  logoAspectRatio: 2880 / 1728,
  showProductText: true,
  showReusableText: true,
  reusableText: 'REUSABLE BOTTLE',
  reusableFinish: 'ingrained',
  reusableIntensity: 0.72,
  vesselMaterial: 'matte-fiber',
  vesselSilhouette: 'atelier-taper',
  closureMaterial: 'match-vessel',
  collarAccent: 'match',
  shoulderStyle: 'tapered',
  heightMm: 210,
  widthMm: 68,
  logoOffsetXRatio: 0,
  logoPosYRatio: null,
  logoRotationDeg: 0,
  textOffsetXRatio: 0,
  textPosYRatio: null,
  textScale: 1.0,
  reusableOffsetXRatio: 0,
  reusablePosYRatio: null,
  reusableRotationDeg: 90,
  exportResolution: '4k',
  exportBackground: 'studio',
  patternMode: 'none',
  patternOpacity: 0.30,
  patternScale: 1.0,
  studioBackdrop: 'minimal',
  studioCustomBgHex: '#E5DDD0',
  studioEffect: 'soft',
  podiumMaterial: 'travertine',
  floorReflectivity: 0,
  studioShadowEnabled: true,
  studioShadowStyle: 'editorial-cast',
  studioShadowIntensity: 0.8,
  studioLightAngleDeg: 32,
  cinematicPreset: 'minimal-neutral',
  sssIntensity: 0.52,
  dispersionStrength: 0.40,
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

export function computeParametricBounds(heightMm: number, widthMm: number): CylinderBounds {
  const clampedH = clamp(heightMm, 150, 260);
  const clampedW = clamp(widthMm, 50, 92);

  const baseY = 0.89;
  const bodyHeightNorm = 0.34 + ((clampedH - 150) / (260 - 150)) * 0.24;
  const shoulderY = clamp(baseY - bodyHeightNorm, 0.28, 0.56);
  const bodyWidth = clamp(0.18 + ((clampedW - 50) / (92 - 50)) * 0.16, 0.18, 0.34);

  return {
    centerX: 0.5,
    bodyWidth,
    shoulderY,
    baseY,
  };
}

export interface PhysicalLabelLayout {
  widthMm: number;
  heightMm: number;
  heelHeightMm: number;
  shoulderHeightMm: number;
  torsoHeightMm: number;
  circumferenceMm: number;
  /** Width of the front label zone arc in mm (~114 deg cylinder wrap) */
  frontArcMm: number;
  /** Physical width of the logo mark in mm (independent of heightMm) */
  logoWMm: number;
  /** Physical height of the logo mark in mm (independent of heightMm) */
  logoHMm: number;
  /** Physical font size of product category title in mm (independent of heightMm) */
  titleFontMm: number;
  /** Physical font size of product formula subtitle in mm (independent of heightMm) */
  subtitleFontMm: number;
  /** Physical font size of vertical REUSABLE BOTTLE mark in mm */
  reusableFontMm: number;
  /** Distance from heel bottom edge of torso to bottom of brand lockup in mm */
  bottomOffsetMm: number;
  /** Vertical center of lockup bottom relative to torso top (mm from bottom of torso) */
  lockupBottomFromTorsoBottomMm: number;
  /** Vertical center of logo from bottom of torso in mm */
  logoCenterFromTorsoBottomMm: number;
  /** Vertical center of REUSABLE BOTTLE mark from bottom of torso in mm */
  reusableCenterFromTorsoBottomMm: number;
  /** Max available span height for vertical REUSABLE BOTTLE mark in mm */
  reusableSpanMm: number;
  resolvedInkHex: string;
  resolvedInkName: string;
}

export function getVesselSectionMm(
  heightMm: number,
  widthMm: number,
  shoulderStyle: ShoulderStyle
): {
  heightMm: number;
  widthMm: number;
  radiusMm: number;
  heelHeightMm: number;
  shoulderHeightMm: number;
  torsoHeightMm: number;
} {
  const h = clamp(heightMm, 150, 260);
  const w = clamp(widthMm, 50, 92);
  const r = w * 0.5;
  const heelHeightMm = clamp(w * 0.08, 4.2, 7.5);
  const shoulderHeightMm =
    shoulderStyle === 'tapered'
      ? r * 0.72
      : shoulderStyle === 'chamfered'
        ? r * 0.48
        : r * 0.62;
  const torsoHeightMm = Math.max(48, h - heelHeightMm - shoulderHeightMm);
  return {
    heightMm: h,
    widthMm: w,
    radiusMm: r,
    heelHeightMm,
    shoulderHeightMm,
    torsoHeightMm,
  };
}

/**
 * Computes physical millimeter-locked branding dimensions so adjusting vessel height
 * extends/retracts upper breathing room without ever shrinking or squishing logos or text.
 */
export function computePhysicalLabelLayout(
  tone: BottleTone,
  config: BrandConfig,
  adjustment: BottleAdjustment = DEFAULT_ADJUSTMENT
): PhysicalLabelLayout {
  const sec = getVesselSectionMm(config.heightMm, config.widthMm, config.shoulderStyle);
  const circumferenceMm = Math.PI * sec.widthMm;
  const frontArcMm = circumferenceMm * (114 / 360);

  const scaleMult = clamp(adjustment.scaleMultiplier, 0.7, 1.35);
  const widthRatio = clamp(config.logoWidthRatio * scaleMult, 0.16, 0.78);
  const logoWMm = sec.widthMm * widthRatio;
  const logoHMm = logoWMm / Math.max(0.2, config.logoAspectRatio);

  const titleFontMm = sec.widthMm * 0.106 * scaleMult;
  const subtitleFontMm = sec.widthMm * 0.049 * scaleMult;

  const logoToTitleGapMm = config.showProductText ? logoHMm * 0.34 : 0;
  const titleToSubGapMm = config.showProductText ? titleFontMm * 0.18 : 0;
  const textBlockMm = config.showProductText
    ? logoToTitleGapMm + titleFontMm + titleToSubGapMm + subtitleFontMm * 1.3
    : 0;
  const totalLockupMm = logoHMm + textBlockMm;

  // Use a constant 150mm baseline for vertical bottom offset so growing bottle heightMm
  // keeps the lockup anchored at its exact lower position instead of drifting or squishing.
  const baseBottomMarginMm = 11.5;
  const offsetMm = clamp(
    baseBottomMarginMm +
      (config.bottomOffsetRatio - 0.045) * 145 +
      adjustment.offsetY * 115,
    4,
    Math.max(8, sec.torsoHeightMm - totalLockupMm - 22)
  );
  const lockupBottomFromTorsoBottomMm = offsetMm;
  const lockupTopFromTorsoBottomMm = lockupBottomFromTorsoBottomMm + totalLockupMm;
  const logoCenterFromTorsoBottomMm = lockupTopFromTorsoBottomMm - logoHMm * 0.5;

  const upperZoneBottomMm = lockupTopFromTorsoBottomMm + 9;
  const upperZoneTopMm = sec.torsoHeightMm - 10;
  const availableUpperMm = Math.max(22, upperZoneTopMm - upperZoneBottomMm);
  const reusableCenterFromTorsoBottomMm = upperZoneBottomMm + availableUpperMm * 0.5;
  const reusableFontMm = clamp(sec.widthMm * 0.068, 3.6, 6.2);
  const reusableSpanMm = clamp(availableUpperMm * 0.84, 24, 78);

  const { hex, name } = resolveInkStyle(config.inkMode, tone, config.surfaceMode);

  return {
    widthMm: sec.widthMm,
    heightMm: sec.heightMm,
    heelHeightMm: sec.heelHeightMm,
    shoulderHeightMm: sec.shoulderHeightMm,
    torsoHeightMm: sec.torsoHeightMm,
    circumferenceMm,
    frontArcMm,
    logoWMm,
    logoHMm,
    titleFontMm,
    subtitleFontMm,
    reusableFontMm,
    bottomOffsetMm: offsetMm,
    lockupBottomFromTorsoBottomMm,
    logoCenterFromTorsoBottomMm,
    reusableCenterFromTorsoBottomMm,
    reusableSpanMm,
    resolvedInkHex: hex,
    resolvedInkName: name,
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

export interface CylinderWarpSlice {
  srcNormX: number;
  srcNormW: number;
  destX: number;
  destW: number;
  /** Vertical subtle smile/perspective curve drop (in cylinder radius units) */
  verticalArcY: number;
  /** Specular shading brightness multiplier across cylinder angle */
  lightFactor: number;
  visible: boolean;
}

/**
 * Maps a flat brand texture horizontally across the curved front hemisphere of a cylinder,
 * applying cos(theta) foreshortening, yaw turn offset, and subtle perspective arc.
 */
export function computeCylinderWarpSlices(
  cx: number,
  radiusPx: number,
  arcHalfAngleRad: number,
  yawDeg: number,
  pitchDeg: number,
  sliceCount = 48
): CylinderWarpSlice[] {
  const yawRad = (clamp(yawDeg, -45, 45) * Math.PI) / 180;
  const pitchRad = (clamp(pitchDeg, -25, 25) * Math.PI) / 180;
  const slices: CylinderWarpSlice[] = [];
  const dSrc = 1 / sliceCount;

  for (let i = 0; i < sliceCount; i++) {
    const t0 = -1 + (2 * i) / sliceCount;
    const t1 = -1 + (2 * (i + 1)) / sliceCount;
    const a0 = t0 * arcHalfAngleRad + yawRad;
    const a1 = t1 * arcHalfAngleRad + yawRad;
    const aMid = (a0 + a1) * 0.5;

    const visible = Math.abs(aMid) < Math.PI * 0.48;
    const x0 = cx + Math.sin(clamp(a0, -Math.PI * 0.49, Math.PI * 0.49)) * radiusPx;
    const x1 = cx + Math.sin(clamp(a1, -Math.PI * 0.49, Math.PI * 0.49)) * radiusPx;
    const destW = Math.max(0.5, x1 - x0);
    const cosMid = Math.max(0, Math.cos(aMid));

    // Gentle cylindrical vertical perspective arc when camera is tilted (pitch)
    const verticalArcY = Math.sin(pitchRad) * cosMid * radiusPx * 0.1;
    // Slight edge dimming toward grazing angle + front-left softbox sheen
    const specBoost = Math.exp(-Math.pow((aMid + 0.35) / 0.32, 2)) * 0.16;
    const lightFactor = clamp(0.66 + 0.34 * cosMid + specBoost, 0.45, 1.15);

    slices.push({
      srcNormX: i * dSrc,
      srcNormW: dSrc,
      destX: x0,
      destW,
      verticalArcY,
      lightFactor,
      visible,
    });
  }

  return slices;
}

/**
 * Computes normalized [0..1] placement coordinates for bottle branding (used for guides & telemetry).
 * Millimeter-locked so logo and typography dimensions stay invariant when heightMm changes.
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
  const phys = computePhysicalLabelLayout(tone, config, adjustment);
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

  const mmToH = bodyHeight / phys.torsoHeightMm;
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

  // Anchor bottom of lockup by millimeter offset from base rather than fractional labelHeight
  const lockupBottomOffsetH = Math.min(
    labelHeight * 0.42,
    Math.max(0.008, phys.bottomOffsetMm * mmToH)
  );
  const lockupBottomY = labelBottom - lockupBottomOffsetH;
  const logoY = lockupBottomY - totalLockupHeight;

  const titleTopY = logoY + logoHeight + logoToTitleGap;
  const subtitleTopY = titleTopY + titleHeightH + titleToSubGap;

  const upperZoneTop = labelTop + labelHeight * 0.06;
  const upperZoneBottom = Math.max(upperZoneTop + 0.06, logoY - 0.015);
  const reusableCenterY = (upperZoneTop + upperZoneBottom) / 2;
  const reusableFontSizeW = clamp(bounds.bodyWidth * 0.068, 0.012, 0.025);
  const reusableSpanHeightH = Math.min(upperZoneBottom - upperZoneTop, phys.reusableSpanMm * mmToH);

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
    resolvedInkHex: phys.resolvedInkHex,
    resolvedInkName: phys.resolvedInkName,
  };
}

/**
 * Generates clean staggered multi-bottle choreography for the Group Scene Composer.
 */
export function buildGroupPlacements(
  bottles: BottleVariant[],
  composition: GroupCompositionId
): GroupBottlePlacement[] {
  const count = Math.max(1, bottles.length);
  const maxShow = Math.min(count, 8);

  return bottles.map((bottle, idx) => {
    const visible = idx < maxShow;
    const t = maxShow > 1 ? idx / (maxShow - 1) : 0.5; // 0..1 across group

    if (composition === 'hero-trio') {
      // 3-bottle focal hero + subtle flanking secondary vessels
      if (idx === 0) {
        return { bottleId: bottle.id, visible: true, x: 0.5, y: 0.0, zScale: 1.04, rotateDeg: 0, yawDeg: 6 };
      }
      if (idx === 1) {
        return { bottleId: bottle.id, visible: true, x: 0.30, y: -0.04, zScale: 0.96, rotateDeg: -13, yawDeg: 18 };
      }
      if (idx === 2) {
        return { bottleId: bottle.id, visible: true, x: 0.70, y: -0.02, zScale: 0.98, rotateDeg: 11, yawDeg: -16 };
      }
      const side = idx % 2 === 0 ? 1 : -1;
      const tier = Math.floor((idx - 1) / 2);
      return {
        bottleId: bottle.id,
        visible: idx < 5,
        x: clamp(0.5 + side * (0.28 + tier * 0.11), 0.14, 0.86),
        y: 0.01,
        zScale: 0.84,
        rotateDeg: side * 4,
        yawDeg: -side * 12,
      };
    }

    if (composition === 'elevated-cascade') {
      const x = 0.16 + t * 0.68;
      const y = (t - 0.5) * -0.09;
      const zScale = 0.84 + t * 0.18;
      return {
        bottleId: bottle.id,
        visible,
        x,
        y,
        zScale,
        rotateDeg: 0,
        yawDeg: (0.5 - t) * 24,
      };
    }

    if (composition === 'dynamic-float') {
      const x = 0.18 + t * 0.64;
      const wave = idx % 2 === 0 ? -1 : 1;
      const y = -0.08 + wave * 0.035;
      return {
        bottleId: bottle.id,
        visible: idx < 5,
        x,
        y,
        zScale: idx % 2 === 0 ? 1.0 : 0.90,
        rotateDeg: wave * 14,
        yawDeg: -wave * 18,
      };
    }

    // 'editorial-lineup': natural depth-staggered ensemble standing on shared floor/plinth
    const x = maxShow === 1 ? 0.5 : 0.15 + t * 0.70;
    const depthWave = idx % 2 === 0 ? 0.98 : 0.91;
    const y = idx % 2 === 0 ? 0.01 : -0.012;
    return {
      bottleId: bottle.id,
      visible,
      x,
      y,
      zScale: depthWave,
      rotateDeg: 0,
      yawDeg: (0.5 - t) * 16,
    };
  });
}

export function sortPlacementsByDepth(
  placements: GroupBottlePlacement[]
): GroupBottlePlacement[] {
  return [...placements].sort((a, b) => a.zScale - b.zScale);
}

export function computeLineupScaleFactor(): number {
  return 1;
}

export function computeLineupFloorShiftPct(): number {
  return 0;
}

export type StudioStageMode = 'single' | 'group';

export const STAGE_ZOOM_LIMITS = {
  minScale: 0.6,
  maxScale: 6.0,
  step: 0.05,
  single: {
    baseDist: 6.25,
    minDist: 0.72,
    maxDist: 10.6,
  },
  group: {
    baseDist: 9.2,
    minDist: 1.45,
    maxDist: 15.6,
  },
} as const;

export function zoomScaleToCameraDistance(scale: number, mode: StudioStageMode): number {
  const spec = STAGE_ZOOM_LIMITS[mode];
  const clampedScale = clamp(scale, STAGE_ZOOM_LIMITS.minScale, STAGE_ZOOM_LIMITS.maxScale);
  return clamp(spec.baseDist / clampedScale, spec.minDist, spec.maxDist);
}

export function cameraDistanceToZoomScale(distance: number, mode: StudioStageMode): number {
  const spec = STAGE_ZOOM_LIMITS[mode];
  const clampedDist = clamp(distance, spec.minDist, spec.maxDist);
  const raw = spec.baseDist / clampedDist;
  return clamp(Math.round(raw * 100) / 100, STAGE_ZOOM_LIMITS.minScale, STAGE_ZOOM_LIMITS.maxScale);
}

export function applyWheelDeltaToZoomScale(
  currentScale: number,
  deltaY: number,
  sensitivity = 0.0022
): number {
  const safeCurrent = clamp(currentScale, STAGE_ZOOM_LIMITS.minScale, STAGE_ZOOM_LIMITS.maxScale);
  const factor = Math.exp(-deltaY * sensitivity);
  const next = safeCurrent * factor;
  return clamp(Math.round(next * 100) / 100, STAGE_ZOOM_LIMITS.minScale, STAGE_ZOOM_LIMITS.maxScale);
}

export interface DrawableSourceLike {
  complete?: boolean;
  naturalWidth?: number;
  naturalHeight?: number;
  width?: number;
  height?: number;
}

export function isDrawableImageSource<T extends DrawableSourceLike>(
  src: T | null | undefined
): src is T {
  if (!src || typeof src !== 'object') return false;
  if (typeof src.naturalWidth === 'number' || typeof src.naturalHeight === 'number') {
    const isComplete = src.complete !== false;
    return isComplete && (src.naturalWidth ?? 0) > 0 && (src.naturalHeight ?? 0) > 0;
  }
  return (src.width ?? 0) > 0 && (src.height ?? 0) > 0;
}

export function shouldUseAnonymousCors(src: string, currentOrigin?: string): boolean {
  const trimmed = src.trim();
  if (!trimmed) return false;
  if (/^(data|blob):/i.test(trimmed)) return false;
  if (!/^https?:\/\//i.test(trimmed)) return false;
  if (!currentOrigin) return true;
  try {
    const parsed = new URL(trimmed, currentOrigin);
    return parsed.origin !== currentOrigin;
  } catch {
    return false;
  }
}

export type LogoPlacementMode = 'bottom-small' | 'vertical-large';

export function resolveLogoPlacementMode(config: BrandConfig): LogoPlacementMode {
  if (
    config.labelLayout === 'iconic-vertical' ||
    Math.abs(config.logoRotationDeg ?? 0) >= 45
  ) {
    return 'vertical-large';
  }
  return 'bottom-small';
}

export function applyLogoPlacementToggle(mode: LogoPlacementMode): Partial<BrandConfig> {
  if (mode === 'vertical-large') {
    return {
      labelLayout: 'iconic-vertical',
      logoRotationDeg: -90,
      logoWidthRatio: 0.58,
      logoOffsetXRatio: 0,
      logoPosYRatio: null,
      textOffsetXRatio: 0,
      textPosYRatio: null,
      reusableOffsetXRatio: 0,
      reusablePosYRatio: null,
      reusableRotationDeg: 0,
    };
  }
  return {
    labelLayout: 'minimal-center',
    logoRotationDeg: 0,
    logoWidthRatio: 0.40,
    logoOffsetXRatio: 0,
    logoPosYRatio: null,
    textOffsetXRatio: 0,
    textPosYRatio: null,
    reusableOffsetXRatio: 0,
    reusablePosYRatio: null,
    reusableRotationDeg: 90,
  };
}

export function computeVerticalPanRange(
  vesselHeightUnits: number,
  mode: StudioStageMode
): { minY: number; midY: number; maxY: number } {
  if (mode === 'group') {
    return { minY: 0.26, midY: 1.28, maxY: 2.48 };
  }
  const safeH = clamp(vesselHeightUnits, 1.4, 3.8);
  return {
    minY: 0.14,
    midY: clamp(safeH * 0.5, 0.96, 1.45),
    maxY: clamp(Math.max(1.88, safeH - 0.12), 1.75, 3.45),
  };
}

export function verticalPanNormToTargetY(
  panNorm: number,
  vesselHeightUnits: number,
  mode: StudioStageMode
): number {
  const n = clamp(panNorm, -1, 1);
  const { minY, midY, maxY } = computeVerticalPanRange(vesselHeightUnits, mode);
  if (n < 0) {
    return clamp(minY + (midY - minY) * (1 + n), minY, midY);
  }
  return clamp(midY + (maxY - midY) * n, midY, maxY);
}

export function targetYToVerticalPanNorm(
  targetY: number,
  vesselHeightUnits: number,
  mode: StudioStageMode
): number {
  const { minY, midY, maxY } = computeVerticalPanRange(vesselHeightUnits, mode);
  const clampedY = clamp(targetY, minY, maxY);
  if (clampedY < midY) {
    const span = Math.max(0.01, midY - minY);
    return Math.round(((clampedY - midY) / span) * 100) / 100;
  }
  const span = Math.max(0.01, maxY - midY);
  return Math.round(((clampedY - midY) / span) * 100) / 100;
}

export interface CinematicLightingRig {
  hemiSkyColor: string;
  hemiIntensity: number;
  keyColor: string;
  keyIntensity: number;
  fillColor: string;
  fillIntensity: number;
  rimColor: string;
  rimIntensity: number;
  softboxLeftColor: string;
  softboxLeftIntensity: number;
  softboxRightColor: string;
  softboxRightIntensity: number;
  exposure: number;
}

export function resolveCinematicLightingRig(
  preset: CinematicLightingPreset = 'minimal-neutral'
): CinematicLightingRig {
  switch (preset) {
    case 'nordic-morning':
      return {
        hemiSkyColor: '#F4F8FF',
        hemiIntensity: 0.42,
        keyColor: '#F0F6FF',
        keyIntensity: 1.38,
        fillColor: '#DCE8F6',
        fillIntensity: 0.52,
        rimColor: '#E8F3FF',
        rimIntensity: 0.72,
        softboxLeftColor: '#EEF5FF',
        softboxLeftIntensity: 1.35,
        softboxRightColor: '#D8E7F8',
        softboxRightIntensity: 0.90,
        exposure: 0.97,
      };
    case 'tokyo-moody':
      return {
        hemiSkyColor: '#3E5C54',
        hemiIntensity: 0.24,
        keyColor: '#FFE8D2',
        keyIntensity: 1.44,
        fillColor: '#2E544C',
        fillIntensity: 0.30,
        rimColor: '#7BE0C8',
        rimIntensity: 0.96,
        softboxLeftColor: '#FFDCC0',
        softboxLeftIntensity: 1.08,
        softboxRightColor: '#54AA96',
        softboxRightIntensity: 0.86,
        exposure: 1.02,
      };
    case 'california-golden':
      return {
        hemiSkyColor: '#FFF4E0',
        hemiIntensity: 0.38,
        keyColor: '#FFE2B4',
        keyIntensity: 1.52,
        fillColor: '#F4E4CE',
        fillIntensity: 0.44,
        rimColor: '#FFD694',
        rimIntensity: 0.84,
        softboxLeftColor: '#FFEAD0',
        softboxLeftIntensity: 1.45,
        softboxRightColor: '#F2D8B8',
        softboxRightIntensity: 0.76,
        exposure: 0.98,
      };
    case 'minimal-neutral':
    default:
      return {
        hemiSkyColor: '#FFFCF5',
        hemiIntensity: 0.35,
        keyColor: '#FFFAF0',
        keyIntensity: 1.32,
        fillColor: '#F2F5F8',
        fillIntensity: 0.39,
        rimColor: '#FFFFFF',
        rimIntensity: 0.58,
        softboxLeftColor: '#FFFCF6',
        softboxLeftIntensity: 1.25,
        softboxRightColor: '#F6F8FA',
        softboxRightIntensity: 0.78,
        exposure: 0.95,
      };
  }
}

