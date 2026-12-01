import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import type { BottleVariant } from '../data/bottles';
import {
  applyWheelDeltaToZoomScale,
  cameraDistanceToZoomScale,
  clamp,
  computeVerticalPanRange,
  DEFAULT_ADJUSTMENT,
  DEFAULT_TRANSFORM,
  GROUP_EXPORT_DIMENSIONS,
  EXPORT_DIMENSIONS,
  isDrawableImageSource,
  resolveCinematicLightingRig,
  sortPlacementsByDepth,
  STAGE_ZOOM_LIMITS,
  targetYToVerticalPanNorm,
  verticalPanNormToTargetY,
  zoomScaleToCameraDistance,
  type BottleAdjustment,
  type BottleOverride,
  type BrandConfig,
  type ExportBackground,
  type ExportResolution,
  type GroupBottlePlacement,
} from './mockupGeometry';
import { getHeroExportDimensions, type HeroBottleInstance, type HeroStageConfig } from './heroSocialMath';
import type { ThreeHeroSceneKind } from '../data/heroScenes';
import { buildPodiumTextures, getSoftContactShadowTexture, type PodiumTextureSet } from './uvTextureBuilder';
import { buildThreeBottleVessel, type BuiltVesselResult } from './threeVesselBuilder';
import { drawStudioEffects, resolveBackdropPalette, type BackdropPalette } from './vesselRenderer';

let rectAreaInitialized = false;
function ensureRectAreaInit(): void {
  if (!rectAreaInitialized) {
    RectAreaLightUniformsLib.init();
    rectAreaInitialized = true;
  }
}

let cachedSoftwareGl: boolean | null = null;

/**
 * Probes WebGL renderer string once and immediately loses probe context so slots aren't leaked.
 */
export function detectIsSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = false;
    return false;
  }
  try {
    const c = document.createElement('canvas');
    c.width = 1;
    c.height = 1;
    const gl =
      (c.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (c.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererName = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : '';
    const software = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = software;
    return software;
  } catch {
    cachedSoftwareGl = false;
    return false;
  }
}

export function createStudioEnvironmentMap(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.04);
  roomEnv.dispose();
  pmrem.dispose();
  return envRT;
}

/**
 * Builds a high-res procedural 2D studio cyclorama texture combining backdrop color,
 * horizon cove lighting, stone grain, gobo sunlight slashes, or foliage shadows.
 */
function buildBackdropTexture(
  w: number,
  h: number,
  config: BrandConfig,
  studioBgImg: HTMLImageElement | null,
  palette: BackdropPalette
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const resScale = w / 1024;
  const horizonY = h * 0.72;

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
      dx = (w - drawW) * 0.5;
    } else {
      drawH = w / imgRatio;
      dy = (h - drawH) * 0.5;
    }
    try {
      ctx.drawImage(studioBgImg, dx, dy, drawW, drawH);
      drewCustomBg = true;
    } catch {
      drewCustomBg = false;
    }
  }
  if (!drewCustomBg) {
    const wallGrad = ctx.createLinearGradient(0, 0, 0, h);
    wallGrad.addColorStop(0, palette.wallTop);
    wallGrad.addColorStop(0.55, palette.wallHorizon);
    wallGrad.addColorStop(0.76, palette.floorNear);
    wallGrad.addColorStop(1, palette.floorFront);
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, h);

    if (palette.horizonSharpness > 0.45 && config.studioBackdrop !== 'minimal') {
      const hY = h * 0.72;
      const lineGrad = ctx.createLinearGradient(0, hY - 3 * resScale, 0, hY + 3 * resScale);
      lineGrad.addColorStop(0, 'rgba(0,0,0,0)');
      lineGrad.addColorStop(
        0.5,
        palette.isDark
          ? `rgba(0,0,0,${0.18 * palette.horizonSharpness})`
          : `rgba(60,50,36,${0.06 * palette.horizonSharpness})`
      );
      lineGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lineGrad;
      ctx.fillRect(0, hY - 3 * resScale, w, 6 * resScale);
    }

    if (config.studioBackdrop === 'limestone') {
      let seed = 77;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };
      for (let i = 0; i < 1200; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(60,50,36,0.038)';
        ctx.fillRect(rand() * w, rand() * h, 2 * resScale, 2 * resScale);
      }
    }
  }

  // Apply non-podium architectural gobo / sunlight / softbox wall glow directly onto studio backdrop texture
  if (config.studioEffect !== 'podium') {
    drawStudioEffects(
      ctx,
      w,
      h,
      horizonY,
      w * 0.5,
      horizonY + h * 0.1,
      w * 0.8,
      h * 0.08,
      config,
      palette,
      resScale
    );
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface ShadowDisc {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  geo: THREE.PlaneGeometry;
}

function createShadowDisc(
  cx: number,
  cz: number,
  baseY: number,
  radiusUnits: number,
  heightUnits: number,
  elevationUnits: number,
  config: BrandConfig,
  transparent: boolean
): ShadowDisc[] {
  if (config.studioShadowEnabled === false) return [];
  const intensity = clamp(config.studioShadowIntensity, 0, 1.4);
  if (intensity <= 0.01) return [];

  const discs: ShadowDisc[] = [];
  const tex = getSoftContactShadowTexture();
  const lightRad = (clamp(config.studioLightAngleDeg, -75, 75) * Math.PI) / 180;
  const spread = 1 + elevationUnits * 0.65;
  const fade = 1 / (1 + elevationUnits * 0.85);

  // 1. Tight contact AO beneath vessel base (rendered on both studio & transparent PNG)
  const aoSizeX = radiusUnits * 3.1 * spread;
  const aoSizeZ = radiusUnits * 2.55 * spread;
  const aoGeo = new THREE.PlaneGeometry(aoSizeX, aoSizeZ);
  aoGeo.rotateX(-Math.PI / 2);
  const aoMat = new THREE.MeshBasicMaterial({
    map: tex,
    color: 0x0e100d,
    transparent: true,
    opacity: clamp((transparent ? 0.34 : 0.44) * intensity * fade, 0.02, 0.8),
    depthWrite: false,
  });
  const aoMesh = new THREE.Mesh(aoGeo, aoMat);
  aoMesh.position.set(
    cx + Math.sin(lightRad) * (radiusUnits * 0.18 + elevationUnits * 0.25),
    baseY + 0.003,
    cz + Math.abs(Math.cos(lightRad)) * 0.04
  );
  discs.push({ mesh: aoMesh, mat: aoMat, geo: aoGeo });

  // 2. Directional cast shadow ellipse or long sunlight shaft shadow (non-transparent or editorial drop)
  if (!transparent || config.studioShadowStyle === 'floating-drop') {
    const isLong = config.studioShadowStyle === 'long-sun';
    const stretch = isLong ? clamp(heightUnits * 0.56, 0.8, 1.95) : clamp(heightUnits * 0.28, 0.45, 0.95);
    const castW = radiusUnits * (isLong ? 2.8 : 3.6) * spread;
    const castL = (radiusUnits * 2.6 + stretch) * spread;
    const castGeo = new THREE.PlaneGeometry(castW, castL);
    castGeo.rotateX(-Math.PI / 2);

    const castMat = new THREE.MeshBasicMaterial({
      map: tex,
      color: 0x121511,
      transparent: true,
      opacity: clamp((isLong ? 0.30 : 0.22) * intensity * fade, 0.02, 0.65),
      depthWrite: false,
    });
    const castMesh = new THREE.Mesh(castGeo, castMat);
    const offsetDist = stretch * 0.42 + radiusUnits * 0.45;
    const dirX = Math.sin(lightRad);
    const dirZ = -Math.cos(lightRad) * 0.35;
    castMesh.rotation.y = Math.atan2(dirX, dirZ);
    castMesh.position.set(
      cx + dirX * offsetDist,
      baseY + 0.002,
      cz + dirZ * offsetDist
    );
    discs.push({ mesh: castMesh, mat: castMat, geo: castGeo });
  }

  return discs;
}

interface StageRig {
  group: THREE.Group;
  dispose: () => void;
}

function buildStudioStageRig(
  config: BrandConfig,
  studioBgImg: HTMLImageElement | null,
  transparent: boolean,
  isGroupWide: boolean,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): StageRig {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  let podiumTexSet: PodiumTextureSet | null = null;
  let backdropTex: THREE.CanvasTexture | null = null;

  const palette = resolveBackdropPalette(
    config.studioBackdrop,
    config.studioCustomBgHex,
    config.cinematicPreset
  );
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  if (!transparent) {
    // 1. Wide Curved Studio Cyclorama Arc behind scene (prevents clipping/void when orbiting 3D)
    backdropTex = buildBackdropTexture(
      isGroupWide ? 1440 : 1024,
      isGroupWide ? 900 : 1280,
      config,
      studioBgImg,
      palette
    );
    backdropTex.wrapS = THREE.RepeatWrapping;
    backdropTex.repeat.x = -1;
    backdropTex.offset.x = 1;
    textures.push(backdropTex);

    const cycRadius = 11.5;
    const cycH = 16.5;
    const arcSpan = Math.PI * 1.15;
    const wallGeo = trackGeo(
      new THREE.CylinderGeometry(
        cycRadius,
        cycRadius,
        cycH,
        48,
        1,
        true,
        Math.PI - arcSpan * 0.5,
        arcSpan
      )
    );
    const wallMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: backdropTex,
        side: THREE.BackSide,
        depthWrite: false,
        toneMapped: false,
      })
    );
    const wallMesh = new THREE.Mesh(wallGeo, wallMat);
    wallMesh.position.set(0, 4.1, 2.5);
    wallMesh.renderOrder = -2;
    group.add(wallMesh);

    const floorY = config.studioEffect === 'podium' ? -0.44 : 0;

    // 2. Gloss Reflection Sheet when floor reflectivity > 0 (seamless studio horizon; shadows use soft radial gradients to avoid hard grey cutout edges)
    const floorGeo = trackGeo(new THREE.PlaneGeometry(24, 16));
    floorGeo.rotateX(-Math.PI / 2);

    if (config.floorReflectivity > 0.02) {
      const glossMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(palette.floorNear),
          roughness: clamp(0.45 - config.floorReflectivity * 0.65, 0.06, 0.45),
          metalness: 0.04,
          clearcoat: clamp(config.floorReflectivity * 1.5, 0.1, 0.85),
          clearcoatRoughness: clamp(0.28 - config.floorReflectivity * 0.35, 0.06, 0.3),
          envMapIntensity: 0.85,
          transparent: true,
          opacity: clamp(config.floorReflectivity * 0.88, 0.06, 0.55),
          depthWrite: false,
        })
      );
      const glossMesh = new THREE.Mesh(floorGeo, glossMat);
      glossMesh.position.set(0, floorY + 0.001, 0);
      group.add(glossMesh);
    }

    // 3. Real 3D Architectural Podium Slab (top sits flush at y = 0)
    if (config.studioEffect === 'podium') {
      const podiumW = isGroupWide ? 7.4 : 2.95;
      const podiumH = 0.44;
      const podiumD = isGroupWide ? 2.6 : 2.3;
      podiumTexSet = buildPodiumTextures(config.podiumMaterial ?? 'travertine', maxAnisotropy);

      const podGeo = trackGeo(new THREE.BoxGeometry(podiumW, podiumH, podiumD));
      const podMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          map: podiumTexSet.map,
          roughnessMap: podiumTexSet.roughnessMap,
          bumpMap: podiumTexSet.bumpMap,
          bumpScale: 0.015,
          roughness: 0.85,
          metalness: 0.02,
          clearcoat: clamp(config.floorReflectivity * 0.9, 0.06, 0.45),
          clearcoatRoughness: 0.28,
        })
      );
      const podMesh = new THREE.Mesh(podGeo, podMat);
      podMesh.position.set(0, -podiumH * 0.5, 0);
      podMesh.castShadow = !isSoftwareGl;
      podMesh.receiveShadow = !isSoftwareGl;
      group.add(podMesh);

      // Clean chamfer rim strip along podium top edge
      const rimGeo = trackGeo(new THREE.BoxGeometry(podiumW + 0.012, 0.016, podiumD + 0.012));
      const rimMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(palette.plinthEdge).lerp(new THREE.Color('#ffffff'), 0.25),
          roughness: 0.42,
          metalness: 0.05,
        })
      );
      const rimMesh = new THREE.Mesh(rimGeo, rimMat);
      rimMesh.position.set(0, -0.008, 0);
      rimMesh.receiveShadow = !isSoftwareGl;
      group.add(rimMesh);
    }
  }

  return {
    group,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      podiumTexSet?.dispose();
    },
  };
}

function setupStudioLights(
  scene: THREE.Scene,
  config: BrandConfig,
  isSoftwareGl: boolean,
  isGroupWide: boolean
): {
  keyLight: THREE.DirectionalLight;
  fillLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rectLights: THREE.RectAreaLight[];
  getTargetExposure: () => number;
  updateLighting: (cfg: BrandConfig) => number;
  dispose: () => void;
} {
  const palette = resolveBackdropPalette(
    config.studioBackdrop,
    config.studioCustomBgHex,
    config.cinematicPreset
  );
  const rig = resolveCinematicLightingRig(config.cinematicPreset);

  const hemiLight = new THREE.HemisphereLight(
    new THREE.Color(rig.hemiSkyColor),
    new THREE.Color(palette.bounceTint),
    rig.hemiIntensity
  );
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(new THREE.Color(rig.keyColor), rig.keyIntensity);
  keyLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.025;
    const bound = isGroupWide ? 5.5 : 2.6;
    keyLight.shadow.camera.left = -bound;
    keyLight.shadow.camera.right = bound;
    keyLight.shadow.camera.top = bound * 1.1;
    keyLight.shadow.camera.bottom = -bound * 0.6;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 16;
  }
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(new THREE.Color(rig.fillColor), rig.fillIntensity);
  fillLight.position.set(-4.5, 2.8, 3.8);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(new THREE.Color(rig.rimColor), rig.rimIntensity);
  rimLight.position.set(2.4, 4.2, -4.6);
  scene.add(rimLight);

  const rectLights: THREE.RectAreaLight[] = [];
  if (!isSoftwareGl) {
    ensureRectAreaInit();
    const softboxL = new THREE.RectAreaLight(
      new THREE.Color(rig.softboxLeftColor),
      rig.softboxLeftIntensity,
      2.4,
      5.2
    );
    softboxL.position.set(-3.4, 2.2, 2.6);
    softboxL.lookAt(0, 1.25, 0);
    scene.add(softboxL);
    rectLights.push(softboxL);

    const softboxR = new THREE.RectAreaLight(
      new THREE.Color(rig.softboxRightColor),
      rig.softboxRightIntensity,
      2.0,
      4.6
    );
    softboxR.position.set(3.6, 2.0, 2.2);
    softboxR.lookAt(0, 1.25, 0);
    scene.add(softboxR);
    rectLights.push(softboxR);
  }

  let targetExposure = rig.exposure;

  const updateLighting = (cfg: BrandConfig): number => {
    const pal = resolveBackdropPalette(
      cfg.studioBackdrop,
      cfg.studioCustomBgHex,
      cfg.cinematicPreset
    );
    const nextRig = resolveCinematicLightingRig(cfg.cinematicPreset);

    hemiLight.color.set(nextRig.hemiSkyColor);
    hemiLight.groundColor.set(pal.bounceTint);
    hemiLight.intensity = nextRig.hemiIntensity;

    keyLight.color.set(nextRig.keyColor);
    keyLight.castShadow = !isSoftwareGl && cfg.studioShadowEnabled !== false;
    const angleRad = (clamp(cfg.studioLightAngleDeg, -75, 75) * Math.PI) / 180;
    const dist = 6.2;
    const lx = Math.sin(angleRad) * dist;
    const lz = Math.cos(angleRad) * dist * 0.75 + 1.8;
    keyLight.position.set(lx, 4.6, lz);
    keyLight.intensity =
      nextRig.keyIntensity * (cfg.studioEffect === 'sunlight-slash' ? 1.18 : 1.0);

    fillLight.color.set(nextRig.fillColor);
    fillLight.intensity = nextRig.fillIntensity;
    fillLight.position.set(-lx * 0.75, 2.4, 3.6);

    rimLight.color.set(nextRig.rimColor);
    rimLight.intensity = nextRig.rimIntensity;

    if (rectLights[0]) {
      rectLights[0].color.set(nextRig.softboxLeftColor);
      rectLights[0].intensity = nextRig.softboxLeftIntensity;
    }
    if (rectLights[1]) {
      rectLights[1].color.set(nextRig.softboxRightColor);
      rectLights[1].intensity = nextRig.softboxRightIntensity;
    }

    targetExposure = nextRig.exposure;
    return targetExposure;
  };

  updateLighting(config);

  return {
    keyLight,
    fillLight,
    rimLight,
    hemiLight,
    rectLights,
    getTargetExposure: () => targetExposure,
    updateLighting,
    dispose: () => {
      keyLight.dispose();
      fillLight.dispose();
      rimLight.dispose();
      hemiLight.dispose();
      rectLights.forEach((r) => r.dispose());
    },
  };
}

export type StageInteractionMode = 'orbit' | 'pan';

export interface StudioSceneOptions {
  mode: 'single' | 'group';
  container: HTMLElement;
  interactive?: boolean;
  onControlsReady?: () => void;
  onZoomChange?: (scale: number) => void;
  onPanChange?: (panNorm: number) => void;
}

export interface SingleScenePayload {
  bottle: BottleVariant;
  logoImg: HTMLImageElement | null;
  patternImg: HTMLImageElement | null;
  studioBgImg: HTMLImageElement | null;
  config: BrandConfig;
  adjustment: BottleAdjustment;
  override?: BottleOverride;
  transparent: boolean;
  inspectLabel?: boolean;
}

export interface GroupScenePayload {
  bottles: BottleVariant[];
  placements: GroupBottlePlacement[];
  logoImg: HTMLImageElement | null;
  patternImg: HTMLImageElement | null;
  studioBgImg: HTMLImageElement | null;
  config: BrandConfig;
  adjustments: Record<string, BottleAdjustment>;
  overrides: Record<string, BottleOverride>;
  transparent: boolean;
}

/**
 * Interactive WebGL Three.js Studio Stage Controller supporting single bottle focus
 * (with damped Inspect Label zoom & OrbitControls) and full 3D Group Scene composition.
 */
export class StudioSceneController {
  private readonly mode: 'single' | 'group';
  private readonly container: HTMLElement;
  private readonly isSoftwareGl: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly envRT: THREE.WebGLRenderTarget;
  private readonly lights: ReturnType<typeof setupStudioLights>;
  private readonly sceneContent = new THREE.Group();
  private readonly onZoomChange?: (scale: number) => void;
  private readonly onPanChange?: (panNorm: number) => void;
  private readonly _scratchDir = new THREE.Vector3();

  private vessels: BuiltVesselResult[] = [];
  private shadowDiscs: ShadowDisc[] = [];
  private stageRig: StageRig | null = null;
  private resizeObserver: ResizeObserver | null = null;

  private rafId: number | null = null;
  private renderQueued = false;
  private fenceWaitId: number | null = null;
  private lastDrawMs = 0;
  private disposed = false;

  private inspectLabel = false;
  private animatingToCamera = false;
  private suppressZoomNotify = false;
  private lastReportedZoom = 1;
  private lastReportedPan = 0;
  private hasUserPanned = false;
  private activeLabelFocusY = 0.68;
  private currentVesselTopY = 2.65;
  private interactionMode: StageInteractionMode = 'orbit';
  private desiredCamPos = new THREE.Vector3(0, 1.52, 6.25);
  private desiredTarget = new THREE.Vector3(0, 1.32, 0);
  private readonly _prevTarget = new THREE.Vector3(0, 1.32, 0);
  private currentBasePitchDeg = 0;
  private readonly boundOnWheel: (e: WheelEvent) => void;

  constructor(opts: StudioSceneOptions) {
    this.mode = opts.mode;
    this.container = opts.container;
    this.onZoomChange = opts.onZoomChange;
    this.onPanChange = opts.onPanChange;
    this.isSoftwareGl = detectIsSoftwareGl();

    const width = Math.max(240, opts.container.clientWidth || 600);
    const height = Math.max(240, opts.container.clientHeight || (opts.mode === 'group' ? 420 : 760));

    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const dpr = this.isSoftwareGl
      ? 1
      : Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.envRT = createStudioEnvironmentMap(this.renderer);
    this.scene.environment = this.envRT.texture;
    this.scene.add(this.sceneContent);

    const aspect = width / height;
    this.camera = new THREE.PerspectiveCamera(this.mode === 'group' ? 32 : 30, aspect, 0.1, 60);
    if (this.mode === 'group') {
      this.desiredTarget.set(0, 1.28, 0);
      this.desiredCamPos.set(0, 1.65, STAGE_ZOOM_LIMITS.group.baseDist);
    } else {
      this.desiredTarget.set(0, 1.32, 0);
      this.desiredCamPos.set(0, 1.48, STAGE_ZOOM_LIMITS.single.baseDist);
    }
    this.camera.position.copy(this.desiredCamPos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(this.desiredTarget);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = true;
    this.controls.panSpeed = 0.95;
    this.controls.zoomSpeed = 1.35;
    this.controls.minDistance = STAGE_ZOOM_LIMITS[this.mode].minDist;
    this.controls.maxDistance = STAGE_ZOOM_LIMITS[this.mode].maxDist;
    this.controls.minPolarAngle = 0.15;
    this.controls.maxPolarAngle = Math.PI * 0.53;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.animatingToCamera = false;
      this._prevTarget.copy(this.controls.target);
    });
    this.controls.addEventListener('change', () => {
      // Keep pan target cleanly inside inspectable vessel vertical + horizontal corridor
      const panRange = computeVerticalPanRange(this.currentVesselTopY, this.mode);
      const maxX = this.mode === 'group' ? 2.4 : 0.75;
      const clampedX = clamp(this.controls.target.x, -maxX, maxX);
      const clampedY = clamp(this.controls.target.y, panRange.minY, panRange.maxY);
      const clampedZ = clamp(this.controls.target.z, -0.75, 0.75);
      if (
        clampedX !== this.controls.target.x ||
        clampedY !== this.controls.target.y ||
        clampedZ !== this.controls.target.z
      ) {
        const dx = clampedX - this.controls.target.x;
        const dy = clampedY - this.controls.target.y;
        const dz = clampedZ - this.controls.target.z;
        this.controls.target.set(clampedX, clampedY, clampedZ);
        this.camera.position.add(new THREE.Vector3(dx, dy, dz));
      }

      if (!this.suppressZoomNotify && !this.animatingToCamera) {
        if (this.controls.target.distanceToSquared(this._prevTarget) > 0.00001) {
          this.hasUserPanned = true;
          this._prevTarget.copy(this.controls.target);
        }
        const panNorm = targetYToVerticalPanNorm(
          this.controls.target.y,
          this.currentVesselTopY,
          this.mode
        );
        if (Math.abs(panNorm - this.lastReportedPan) >= 0.02) {
          this.lastReportedPan = panNorm;
          this.onPanChange?.(panNorm);
        }
        const dist = this.camera.position.distanceTo(this.controls.target);
        const scale = cameraDistanceToZoomScale(dist, this.mode);
        if (Math.abs(scale - this.lastReportedZoom) >= 0.02) {
          this.lastReportedZoom = scale;
          this.onZoomChange?.(scale);
        }
      }
      this.requestRender();
    });

    this.boundOnWheel = (e: WheelEvent) => {
      if (this.disposed) return;
      e.preventDefault();
      e.stopPropagation();
      const deltaPx =
        e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * 400 : e.deltaY;
      if (Math.abs(deltaPx) < 0.01) return;
      this.animatingToCamera = false;

      // Shift+Wheel OR Pan Mode wheel scrolls vertically up/down to inspect trigger top or bottle base!
      const wantsVerticalScroll =
        e.shiftKey || (this.interactionMode === 'pan' && !e.ctrlKey && !e.metaKey);

      if (wantsVerticalScroll) {
        const curPan = targetYToVerticalPanNorm(
          this.controls.target.y,
          this.currentVesselTopY,
          this.mode
        );
        const step = -deltaPx * 0.0024;
        const nextPan = clamp(Math.round((curPan + step) * 100) / 100, -1, 1);
        this.setVerticalPan(nextPan, true);
        if (Math.abs(nextPan - this.lastReportedPan) >= 0.01) {
          this.lastReportedPan = nextPan;
          this.onPanChange?.(nextPan);
        }
        return;
      }

      const dist = this.camera.position.distanceTo(this.controls.target);
      const curScale = cameraDistanceToZoomScale(dist, this.mode);
      const sensitivity = e.ctrlKey ? 0.0045 : 0.0022;
      const nextScale = applyWheelDeltaToZoomScale(curScale, deltaPx, sensitivity);
      const prevReported = this.lastReportedZoom;
      this.setZoomScale(nextScale, true);
      if (Math.abs(nextScale - prevReported) >= 0.01) {
        this.onZoomChange?.(nextScale);
      }
    };
    this.renderer.domElement.addEventListener('wheel', this.boundOnWheel, {
      passive: false,
      capture: true,
    });

    this.lights = setupStudioLights(
      this.scene,
      {
        studioBackdrop: 'minimal',
        studioCustomBgHex: '#E5DDD0',
        studioEffect: 'soft',
        studioLightAngleDeg: 32,
      } as BrandConfig,
      this.isSoftwareGl,
      this.mode === 'group'
    );

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.handleResize();
      });
      this.resizeObserver.observe(this.container);
    }

    opts.onControlsReady?.();
    this.requestRender();
  }

  public handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(120, this.container.clientWidth || 600);
    const height = Math.max(120, this.container.clientHeight || 600);
    const dpr = this.isSoftwareGl
      ? 1
      : Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1.5);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.requestRender();
  }

  public setInspectLabel(enabled: boolean): void {
    if (this.mode !== 'single') return;
    this.inspectLabel = enabled;
    this.syncCameraGoals(this.currentBasePitchDeg);
    if (this.isSoftwareGl) {
      this.camera.position.copy(this.desiredCamPos);
      this.controls.target.copy(this.desiredTarget);
      this.controls.update();
      this.animatingToCamera = false;
      this.requestRender();
    } else {
      this.animatingToCamera = true;
      this.requestRender();
    }
  }

  public setInteractionMode(mode: StageInteractionMode): void {
    this.interactionMode = mode;
    if (mode === 'pan') {
      this.controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
      this.controls.mouseButtons.RIGHT = THREE.MOUSE.ROTATE;
      this.controls.touches.ONE = THREE.TOUCH.PAN;
    } else {
      this.controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
      this.controls.mouseButtons.RIGHT = THREE.MOUSE.PAN;
      this.controls.touches.ONE = THREE.TOUCH.ROTATE;
    }
    this.controls.update();
  }

  public setVerticalPan(panNorm: number, immediate = false): void {
    const nextPan = clamp(panNorm, -1, 1);
    const nextTargetY = verticalPanNormToTargetY(nextPan, this.currentVesselTopY, this.mode);
    const deltaY = nextTargetY - this.controls.target.y;

    this.hasUserPanned = Math.abs(nextPan) > 0.02;
    this.desiredTarget.set(this.controls.target.x, nextTargetY, this.controls.target.z);
    this.desiredCamPos.copy(this.camera.position).setY(this.camera.position.y + deltaY);
    this.lastReportedPan = Math.round(nextPan * 100) / 100;

    if (immediate || this.isSoftwareGl) {
      this.suppressZoomNotify = true;
      this.controls.target.copy(this.desiredTarget);
      this._prevTarget.copy(this.controls.target);
      this.camera.position.copy(this.desiredCamPos);
      this.controls.update();
      this.suppressZoomNotify = false;
      this.animatingToCamera = false;
    } else {
      this.animatingToCamera = true;
    }
    this.requestRender();
  }

  public setZoomScale(scaleFactor: number, immediate = false): void {
    const clampedScale = clamp(scaleFactor, STAGE_ZOOM_LIMITS.minScale, STAGE_ZOOM_LIMITS.maxScale);
    const targetDist = zoomScaleToCameraDistance(clampedScale, this.mode);
    this._scratchDir.subVectors(this.camera.position, this.controls.target);
    if (this._scratchDir.lengthSq() < 0.0001) this._scratchDir.set(0, 0.12, 1);
    this._scratchDir.normalize().multiplyScalar(targetDist);

    if (this.mode === 'single' && !this.hasUserPanned) {
      const focusBlend = clamp((clampedScale - 1.0) / 1.6, 0, 1);
      const nextTargetY = THREE.MathUtils.lerp(1.32, this.activeLabelFocusY, focusBlend);
      this.desiredTarget.set(0, nextTargetY, 0);
      const panNorm = targetYToVerticalPanNorm(
        nextTargetY,
        this.currentVesselTopY,
        this.mode
      );
      if (Math.abs(panNorm - this.lastReportedPan) >= 0.02) {
        this.lastReportedPan = panNorm;
        this.onPanChange?.(panNorm);
      }
    } else {
      this.desiredTarget.copy(this.controls.target);
    }

    this.desiredCamPos.copy(this.desiredTarget).add(this._scratchDir);
    this.lastReportedZoom = Math.round(clampedScale * 100) / 100;
    if (immediate || this.isSoftwareGl) {
      this.suppressZoomNotify = true;
      this.controls.target.copy(this.desiredTarget);
      this._prevTarget.copy(this.controls.target);
      this.camera.position.copy(this.desiredCamPos);
      this.controls.update();
      this.suppressZoomNotify = false;
      this.animatingToCamera = false;
    } else {
      this.animatingToCamera = true;
    }
    this.requestRender();
  }

  public zoomByStep(factor: number): void {
    const curDist = this.camera.position.distanceTo(this.controls.target);
    const curScale = cameraDistanceToZoomScale(curDist, this.mode);
    const nextScale = clamp(
      Math.round((curScale / Math.max(0.2, factor)) * 100) / 100,
      STAGE_ZOOM_LIMITS.minScale,
      STAGE_ZOOM_LIMITS.maxScale
    );
    this.setZoomScale(nextScale, false);
    this.onZoomChange?.(nextScale);
  }

  public resetCamera(immediate = false): void {
    this.inspectLabel = false;
    this.hasUserPanned = false;
    this.lastReportedZoom = 1;
    this.lastReportedPan = 0;
    this.onPanChange?.(0);
    this.syncCameraGoals(this.currentBasePitchDeg);
    if (immediate || this.isSoftwareGl) {
      this.suppressZoomNotify = true;
      this.camera.position.copy(this.desiredCamPos);
      this.controls.target.copy(this.desiredTarget);
      this._prevTarget.copy(this.controls.target);
      this.controls.update();
      this.suppressZoomNotify = false;
      this.animatingToCamera = false;
      this.requestRender();
    } else {
      this.animatingToCamera = true;
      this.requestRender();
    }
  }

  private syncCameraGoals(pitchDeg: number): void {
    const pitchRad = (clamp(pitchDeg, -25, 25) * Math.PI) / 180;
    if (this.mode === 'group') {
      this.desiredTarget.set(0, 1.28, 0);
      const dist = 9.2;
      this.desiredCamPos.set(0, 1.55 + Math.sin(pitchRad) * dist * 0.55, Math.cos(pitchRad) * dist);
      return;
    }

    if (this.inspectLabel) {
      this.desiredTarget.set(0, 0.96, 0);
      this.desiredCamPos.set(0, 1.02 + Math.sin(pitchRad) * 0.85, 2.75);
    } else {
      this.desiredTarget.set(0, 1.32, 0);
      const dist = 6.25;
      this.desiredCamPos.set(0, 1.48 + Math.sin(pitchRad) * dist * 0.55, Math.cos(pitchRad) * dist);
    }
  }

  private clearSceneContent(): void {
    this.vessels.forEach((v) => v.dispose());
    this.vessels = [];
    this.shadowDiscs.forEach((d) => {
      d.geo.dispose();
      d.mat.dispose();
    });
    this.shadowDiscs = [];
    if (this.stageRig) {
      this.stageRig.dispose();
      this.stageRig = null;
    }
    this.sceneContent.clear();
  }

  public updateSingleScene(payload: SingleScenePayload): void {
    if (this.disposed) return;
    this.clearSceneContent();

    const { bottle, logoImg, patternImg, studioBgImg, config, adjustment, override, transparent } = payload;
    this.inspectLabel = Boolean(payload.inspectLabel);
    this.activeLabelFocusY =
      config.labelLayout === 'iconic-vertical'
        ? 0.9
        : config.labelLayout === 'monogram-top'
          ? 1.05
          : 0.36;

    const maxAniso = this.isSoftwareGl ? 1 : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    const pal = resolveBackdropPalette(
      config.studioBackdrop,
      config.studioCustomBgHex,
      config.cinematicPreset
    );
    this.scene.background = transparent ? null : new THREE.Color(pal.wallHorizon);
    this.renderer.setClearColor(0x000000, transparent ? 0 : 1);

    const rig = buildStudioStageRig(
      config,
      studioBgImg,
      transparent,
      false,
      maxAniso,
      this.isSoftwareGl
    );
    this.stageRig = rig;
    this.sceneContent.add(rig.group);

    const activeTransform =
      override?.useCustomPose && override.transform
        ? override.transform
        : config.transform ?? DEFAULT_TRANSFORM;

    const vessel = buildThreeBottleVessel(bottle, logoImg, config, adjustment, {
      isSoftwareGl: this.isSoftwareGl,
      maxAnisotropy: maxAniso,
      pxPerMm: 15.0,
      patternImg,
      override,
    });
    this.vessels.push(vessel);

    const liftY = clamp(-activeTransform.posY * 2.1, -0.25, 0.85);
    const shiftX = clamp(activeTransform.posX * 2.6, -1.5, 1.5);
    const scaleZ = clamp(activeTransform.posZ, 0.72, 1.25);
    this.currentVesselTopY = Math.max(1.85, Math.max(0, liftY) + vessel.totalHeightUnits * scaleZ);

    vessel.group.position.set(shiftX, Math.max(0, liftY), 0);
    vessel.group.scale.setScalar(scaleZ);
    vessel.group.rotation.y = (clamp(activeTransform.yawDeg, -45, 45) * Math.PI) / 180;
    vessel.group.rotation.z = (-clamp(activeTransform.rotateDeg, -35, 35) * Math.PI) / 180;
    this.sceneContent.add(vessel.group);

    const discs = createShadowDisc(
      shiftX,
      0,
      0,
      vessel.bodyRadiusUnits * scaleZ,
      vessel.totalHeightUnits * scaleZ,
      Math.max(0, liftY),
      config,
      transparent
    );
    discs.forEach((d) => {
      this.shadowDiscs.push(d);
      this.sceneContent.add(d.mesh);
    });

    this.renderer.toneMappingExposure = this.lights.updateLighting(config);

    if (Math.abs(this.currentBasePitchDeg - activeTransform.pitchDeg) > 0.05) {
      this.currentBasePitchDeg = activeTransform.pitchDeg;
      this.syncCameraGoals(activeTransform.pitchDeg);
      if (this.isSoftwareGl) {
        this.camera.position.copy(this.desiredCamPos);
        this.controls.target.copy(this.desiredTarget);
        this.controls.update();
      } else {
        this.animatingToCamera = true;
      }
    }

    this.requestRender();
  }

  public updateGroupScene(payload: GroupScenePayload): void {
    if (this.disposed) return;
    this.clearSceneContent();

    const { bottles, placements, logoImg, patternImg, studioBgImg, config, adjustments, overrides, transparent } =
      payload;
    const maxAniso = this.isSoftwareGl ? 1 : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    const pal = resolveBackdropPalette(
      config.studioBackdrop,
      config.studioCustomBgHex,
      config.cinematicPreset
    );
    this.scene.background = transparent ? null : new THREE.Color(pal.wallHorizon);
    this.renderer.setClearColor(0x000000, transparent ? 0 : 1);

    const rig = buildStudioStageRig(
      config,
      studioBgImg,
      transparent,
      true,
      maxAniso,
      this.isSoftwareGl
    );
    this.stageRig = rig;
    this.sceneContent.add(rig.group);

    const ordered = sortPlacementsByDepth(placements.filter((p) => p.visible));
    const bottleById = new Map(bottles.map((b) => [b.id, b]));

    for (const p of ordered) {
      const bottle = bottleById.get(p.bottleId);
      if (!bottle) continue;
      const adj = adjustments[bottle.id] ?? DEFAULT_ADJUSTMENT;
      const ov = overrides[bottle.id];

      const vessel = buildThreeBottleVessel(bottle, logoImg, config, adj, {
        isSoftwareGl: this.isSoftwareGl,
        maxAnisotropy: maxAniso,
        pxPerMm: 12.0,
        patternImg,
        override: ov,
      });
      this.vessels.push(vessel);

      const worldX = (p.x - 0.5) * 6.4;
      const worldZ = (p.zScale - 0.94) * 3.8;
      const liftY = Math.max(0, -p.y * 2.2);
      const scale = clamp(p.zScale, 0.72, 1.15);

      vessel.group.position.set(worldX, liftY, worldZ);
      vessel.group.scale.setScalar(scale);
      vessel.group.rotation.y = (clamp(p.yawDeg, -45, 45) * Math.PI) / 180;
      vessel.group.rotation.z = (-clamp(p.rotateDeg, -35, 35) * Math.PI) / 180;
      this.sceneContent.add(vessel.group);

      const discs = createShadowDisc(
        worldX,
        worldZ,
        0,
        vessel.bodyRadiusUnits * scale,
        vessel.totalHeightUnits * scale,
        liftY,
        config,
        transparent
      );
      discs.forEach((d) => {
        this.shadowDiscs.push(d);
        this.sceneContent.add(d.mesh);
      });
    }

    this.renderer.toneMappingExposure = this.lights.updateLighting(config);
    const pitch = config.transform?.pitchDeg ?? 0;
    if (Math.abs(this.currentBasePitchDeg - pitch) > 0.05) {
      this.currentBasePitchDeg = pitch;
      this.syncCameraGoals(pitch);
      this.animatingToCamera = !this.isSoftwareGl;
    }

    this.requestRender();
  }

  public requestRender(): void {
    if (this.disposed || this.renderQueued) return;
    this.renderQueued = true;
    this.rafId = requestAnimationFrame(() => this.tick());
  }

  private tick(): void {
    this.renderQueued = false;
    this.rafId = null;
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.004, (now - (this.lastDrawMs || now)) / 1000));
    this.lastDrawMs = now;

    let didAnimateCamera = false;
    if (this.animatingToCamera) {
      didAnimateCamera = true;
      const alpha = this.isSoftwareGl ? 1 : 1 - Math.exp(-8 * dt);
      this.camera.position.lerp(this.desiredCamPos, alpha);
      this.controls.target.lerp(this.desiredTarget, alpha);
      if (
        this.camera.position.distanceToSquared(this.desiredCamPos) < 0.0004 &&
        this.controls.target.distanceToSquared(this.desiredTarget) < 0.0004
      ) {
        this.camera.position.copy(this.desiredCamPos);
        this.controls.target.copy(this.desiredTarget);
        this._prevTarget.copy(this.controls.target);
        this.animatingToCamera = false;
      }
    }

    if (didAnimateCamera) this.suppressZoomNotify = true;
    const dampingChanged = this.controls.enableDamping || didAnimateCamera ? this.controls.update() : false;
    if (didAnimateCamera) this.suppressZoomNotify = false;
    this.renderer.render(this.scene, this.camera);

    this.afterDraw(() => {
      if (!this.disposed && (this.animatingToCamera || dampingChanged)) {
        this.requestRender();
      }
    });
  }

  private afterDraw(onDone: () => void): void {
    if (!this.isSoftwareGl) {
      onDone();
      return;
    }
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (sync) {
        const poll = () => {
          if (this.disposed) {
            gl.deleteSync(sync);
            return;
          }
          const status = gl.clientWaitSync(sync, 0, 0);
          if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED || status === gl.WAIT_FAILED) {
            gl.deleteSync(sync);
            this.fenceWaitId = window.setTimeout(onDone, 75);
          } else {
            this.fenceWaitId = window.setTimeout(poll, 16);
          }
        };
        this.fenceWaitId = window.setTimeout(poll, 16);
        return;
      }
    }
    this.fenceWaitId = window.setTimeout(onDone, 80);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    if (this.fenceWaitId !== null) clearTimeout(this.fenceWaitId);
    this.renderer.domElement.removeEventListener('wheel', this.boundOnWheel, true);
    this.resizeObserver?.disconnect();
    this.clearSceneContent();
    this.lights.dispose();
    this.envRT.dispose();
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

/**
 * Shared singleton offscreen WebGL snapshot & 6K/4K/2K export engine.
 * Reuses a single WebGL context across Grid (6), Lineup (6), Hero overlays, and PNG downloads.
 */
class ThreeSnapshotEngine {
  private renderer: THREE.WebGLRenderer | null = null;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private isSoftwareGl = false;

  private ensureRenderer(): {
    renderer: THREE.WebGLRenderer;
    envRT: THREE.WebGLRenderTarget;
    isSoftwareGl: boolean;
  } {
    if (this.renderer && this.envRT) {
      return { renderer: this.renderer, envRT: this.envRT, isSoftwareGl: this.isSoftwareGl };
    }
    this.isSoftwareGl = detectIsSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: !this.isSoftwareGl,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.shadowMap.enabled = !this.isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(1);

    const envRT = createStudioEnvironmentMap(renderer);
    this.renderer = renderer;
    this.envRT = envRT;
    return { renderer, envRT, isSoftwareGl: this.isSoftwareGl };
  }

  private renderSceneToTargetCanvas(
    targetCanvas: HTMLCanvasElement,
    setupFn: (
      scene: THREE.Scene,
      camera: THREE.PerspectiveCamera,
      isSoftwareGl: boolean,
      maxAniso: number
    ) => () => void,
    clearAlpha: number
  ): void {
    const { renderer, envRT, isSoftwareGl } = this.ensureRenderer();
    const maxDim = Math.min(8192, renderer.capabilities.maxTextureSize || 8192);
    const scale = Math.min(1, maxDim / Math.max(targetCanvas.width, targetCanvas.height));
    const renderW = Math.max(2, Math.round(targetCanvas.width * scale));
    const renderH = Math.max(2, Math.round(targetCanvas.height * scale));

    renderer.setSize(renderW, renderH, false);
    renderer.setClearColor(0x000000, clearAlpha);

    const scene = new THREE.Scene();
    scene.environment = envRT.texture;
    const camera = new THREE.PerspectiveCamera(30, renderW / renderH, 0.1, 60);
    const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const cleanup = setupFn(scene, camera, isSoftwareGl, maxAniso);
    renderer.toneMappingExposure =
      typeof scene.userData.exposure === 'number' ? scene.userData.exposure : 0.95;
    renderer.render(scene, camera);

    const ctx = targetCanvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(renderer.domElement, 0, 0, targetCanvas.width, targetCanvas.height);
    }

    cleanup();
    scene.clear();
  }

  public renderVesselSnapshotToCanvas(
    targetCanvas: HTMLCanvasElement,
    bottle: BottleVariant,
    logoImg: HTMLImageElement | null,
    patternImg: HTMLImageElement | null,
    studioBgImg: HTMLImageElement | null,
    config: BrandConfig,
    adjustment: BottleAdjustment = DEFAULT_ADJUSTMENT,
    override?: BottleOverride,
    transparent = false,
    pxPerMm = 9.0
  ): void {
    this.renderSceneToTargetCanvas(
      targetCanvas,
      (scene, camera, isSoftwareGl, maxAniso) => {
        const pal = resolveBackdropPalette(
          config.studioBackdrop,
          config.studioCustomBgHex,
          config.cinematicPreset
        );
        scene.background = transparent ? null : new THREE.Color(pal.wallHorizon);
        const rig = buildStudioStageRig(
          config,
          studioBgImg,
          transparent,
          false,
          maxAniso,
          isSoftwareGl
        );
        scene.add(rig.group);

        const activeTransform =
          override?.useCustomPose && override.transform
            ? override.transform
            : config.transform ?? DEFAULT_TRANSFORM;

        const vessel = buildThreeBottleVessel(bottle, logoImg, config, adjustment, {
          isSoftwareGl,
          maxAnisotropy: maxAniso,
          pxPerMm,
          patternImg,
          override,
        });

        const liftY = clamp(-activeTransform.posY * 2.1, -0.25, 0.85);
        const shiftX = clamp(activeTransform.posX * 2.6, -1.5, 1.5);
        const scaleZ = clamp(activeTransform.posZ, 0.72, 1.25);

        vessel.group.position.set(shiftX, Math.max(0, liftY), 0);
        vessel.group.scale.setScalar(scaleZ);
        vessel.group.rotation.y = (clamp(activeTransform.yawDeg, -45, 45) * Math.PI) / 180;
        vessel.group.rotation.z = (-clamp(activeTransform.rotateDeg, -35, 35) * Math.PI) / 180;
        scene.add(vessel.group);

        const discs = createShadowDisc(
          shiftX,
          0,
          0,
          vessel.bodyRadiusUnits * scaleZ,
          vessel.totalHeightUnits * scaleZ,
          Math.max(0, liftY),
          config,
          transparent
        );
        discs.forEach((d) => scene.add(d.mesh));

        const lights = setupStudioLights(scene, config, isSoftwareGl, false);
        scene.userData.exposure = lights.getTargetExposure();
        const pitchRad = (clamp(activeTransform.pitchDeg, -25, 25) * Math.PI) / 180;
        const dist = 6.25;
        camera.position.set(0, 1.48 + Math.sin(pitchRad) * dist * 0.55, Math.cos(pitchRad) * dist);
        camera.lookAt(0, 1.32, 0);

        return () => {
          vessel.dispose();
          rig.dispose();
          lights.dispose();
          discs.forEach((d) => {
            d.geo.dispose();
            d.mat.dispose();
          });
        };
      },
      transparent ? 0 : 1
    );
  }

  public async renderVesselExportBlob(
    bottle: BottleVariant,
    logoImg: HTMLImageElement | null,
    patternImg: HTMLImageElement | null,
    studioBgImg: HTMLImageElement | null,
    config: BrandConfig,
    adjustment: BottleAdjustment,
    resolution: ExportResolution,
    background: ExportBackground,
    override?: BottleOverride
  ): Promise<Blob> {
    const { width, height } = EXPORT_DIMENSIONS[resolution];
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    this.renderVesselSnapshotToCanvas(
      canvas,
      bottle,
      logoImg,
      patternImg,
      studioBgImg,
      config,
      adjustment,
      override,
      background === 'transparent',
      resolution === '8k' ? 18 : resolution === '6k' ? 15.5 : resolution === '4k' ? 13 : 10
    );

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to encode 3D PNG export'))),
        'image/png',
        1.0
      );
    });
  }

  public async renderGroupExportBlob(
    bottles: BottleVariant[],
    placements: GroupBottlePlacement[],
    logoImg: HTMLImageElement | null,
    patternImg: HTMLImageElement | null,
    studioBgImg: HTMLImageElement | null,
    config: BrandConfig,
    adjustments: Record<string, BottleAdjustment>,
    overrides: Record<string, BottleOverride>,
    resolution: ExportResolution,
    background: ExportBackground
  ): Promise<Blob> {
    const { width, height } = GROUP_EXPORT_DIMENSIONS[resolution];
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const transparent = background === 'transparent';

    this.renderSceneToTargetCanvas(
      canvas,
      (scene, camera, isSoftwareGl, maxAniso) => {
        const pal = resolveBackdropPalette(
          config.studioBackdrop,
          config.studioCustomBgHex,
          config.cinematicPreset
        );
        scene.background = transparent ? null : new THREE.Color(pal.wallHorizon);
        const rig = buildStudioStageRig(
          config,
          studioBgImg,
          transparent,
          true,
          maxAniso,
          isSoftwareGl
        );
        scene.add(rig.group);

        const ordered = sortPlacementsByDepth(placements.filter((p) => p.visible));
        const bottleById = new Map(bottles.map((b) => [b.id, b]));
        const built: BuiltVesselResult[] = [];
        const discsAll: ShadowDisc[] = [];

        for (const p of ordered) {
          const bottle = bottleById.get(p.bottleId);
          if (!bottle) continue;
          const adj = adjustments[bottle.id] ?? DEFAULT_ADJUSTMENT;
          const ov = overrides[bottle.id];

          const vessel = buildThreeBottleVessel(bottle, logoImg, config, adj, {
            isSoftwareGl,
            maxAnisotropy: maxAniso,
            pxPerMm: resolution === '8k' ? 15 : resolution === '6k' ? 13 : 10.5,
            patternImg,
            override: ov,
          });
          built.push(vessel);

          const worldX = (p.x - 0.5) * 6.4;
          const worldZ = (p.zScale - 0.94) * 3.8;
          const liftY = Math.max(0, -p.y * 2.2);
          const scale = clamp(p.zScale, 0.72, 1.15);

          vessel.group.position.set(worldX, liftY, worldZ);
          vessel.group.scale.setScalar(scale);
          vessel.group.rotation.y = (clamp(p.yawDeg, -45, 45) * Math.PI) / 180;
          vessel.group.rotation.z = (-clamp(p.rotateDeg, -35, 35) * Math.PI) / 180;
          scene.add(vessel.group);

          const discs = createShadowDisc(
            worldX,
            worldZ,
            0,
            vessel.bodyRadiusUnits * scale,
            vessel.totalHeightUnits * scale,
            liftY,
            config,
            transparent
          );
          discs.forEach((d) => {
            discsAll.push(d);
            scene.add(d.mesh);
          });
        }

        const lights = setupStudioLights(scene, config, isSoftwareGl, true);
        scene.userData.exposure = lights.getTargetExposure();
        camera.fov = 32;
        camera.updateProjectionMatrix();
        const pitchRad = (clamp(config.transform?.pitchDeg ?? 0, -25, 25) * Math.PI) / 180;
        const dist = 9.2;
        camera.position.set(0, 1.55 + Math.sin(pitchRad) * dist * 0.55, Math.cos(pitchRad) * dist);
        camera.lookAt(0, 1.28, 0);

        return () => {
          built.forEach((v) => v.dispose());
          rig.dispose();
          lights.dispose();
          discsAll.forEach((d) => {
            d.geo.dispose();
            d.mat.dispose();
          });
        };
      },
      transparent ? 0 : 1
    );

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to encode 3D Group PNG export'))),
        'image/png',
        1.0
      );
    });
  }

  /**
   * Renders true 3D Hero/Social bottle ensemble onto a transparent offscreen canvas aligned
   * to the target interior countertop horizon (floorY, anchorX, bottleScale, pitchDeg, lightAngleDeg).
   */
  public renderHeroBottlesToCanvas(
    width: number,
    height: number,
    instances: HeroBottleInstance[],
    logoImg: HTMLImageElement | null,
    patternImg: HTMLImageElement | null,
    brandConfig: BrandConfig,
    heroConfig: HeroStageConfig,
    adjustments: Record<string, BottleAdjustment>,
    overrides: Record<string, BottleOverride>,
    pxPerMm = 9.5
  ): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(2, width);
    canvas.height = Math.max(2, height);
    if (instances.length === 0) return canvas;

    const syncedBrand: BrandConfig = {
      ...brandConfig,
      studioShadowIntensity: heroConfig.shadowIntensity,
      studioLightAngleDeg: heroConfig.lightAngleDeg,
      floorReflectivity: heroConfig.floorReflectivity,
      studioShadowStyle: Math.abs(heroConfig.lightAngleDeg) >= 32 ? 'long-sun' : 'editorial-cast',
    };

    this.renderSceneToTargetCanvas(
      canvas,
      (scene, camera, isSoftwareGl, maxAniso) => {
        const aspect = width / Math.max(1, height);
        const fovDeg = 30;
        camera.fov = fovDeg;
        camera.aspect = aspect;
        camera.updateProjectionMatrix();

        // Compute world vertical frustum height at focus plane (z = 0)
        const baseScale = clamp(heroConfig.bottleScale, 0.4, 1.45);
        // Nominal bottle is ~2.6 units tall; scale camera distance inversely with bottleScale & aspect
        const isPortrait = aspect < 1;
        const dist = (isPortrait ? 8.2 / Math.max(0.55, aspect * 0.9) : 6.45) / baseScale;
        const pitchRad = (clamp(heroConfig.pitchDeg, -25, 25) * Math.PI) / 180;

        // Visible world height at distance `dist`
        const frustumH = 2 * Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5)) * dist;
        const frustumW = frustumH * aspect;

        // Shift camera target so world y = 0 sits precisely on screen `heroConfig.floorY`!
        const targetY = frustumH * (heroConfig.floorY - 0.5);
        camera.position.set(
          0,
          targetY + Math.sin(pitchRad) * dist * 0.55,
          Math.cos(pitchRad) * dist
        );
        camera.lookAt(0, targetY, 0);

        const built: BuiltVesselResult[] = [];
        const discsAll: ShadowDisc[] = [];

        for (const inst of instances) {
          const adj = adjustments[inst.bottle.id] ?? DEFAULT_ADJUSTMENT;
          const ov = overrides[inst.bottle.id];

          const vessel = buildThreeBottleVessel(inst.bottle, logoImg, syncedBrand, adj, {
            isSoftwareGl,
            maxAnisotropy: maxAniso,
            pxPerMm,
            patternImg,
            override: ov,
          });
          built.push(vessel);

          const worldX = (inst.x - 0.5) * frustumW;
          const worldZ = (inst.zScale - 0.98) * 2.4;
          const liftY = Math.max(0, -inst.y * frustumH * 0.72);
          const s = clamp(inst.zScale, 0.65, 1.2);

          vessel.group.position.set(worldX, liftY, worldZ);
          vessel.group.scale.setScalar(s);
          vessel.group.rotation.y = (clamp(inst.yawDeg, -45, 45) * Math.PI) / 180;
          vessel.group.rotation.z = (-clamp(inst.rotateDeg, -35, 35) * Math.PI) / 180;
          scene.add(vessel.group);

          const discs = createShadowDisc(
            worldX,
            worldZ,
            0,
            vessel.bodyRadiusUnits * s,
            vessel.totalHeightUnits * s,
            liftY,
            syncedBrand,
            false
          );
          discs.forEach((d) => {
            discsAll.push(d);
            scene.add(d.mesh);
          });
        }

        const lights = setupStudioLights(scene, syncedBrand, isSoftwareGl, true);
        scene.userData.exposure = lights.getTargetExposure();

        return () => {
          built.forEach((v) => v.dispose());
          lights.dispose();
          discsAll.forEach((d) => {
            d.geo.dispose();
            d.mat.dispose();
          });
        };
      },
      0
    );

    return canvas;
  }

  /**
   * Builds and renders a native 3D WebGL architectural kitchen / travertine atelier hero scene
   * up to 8K resolution with real stone countertops, limewash plaster walls, fluted millwork,
   * sculptural minimalist ceramic/brass props, sunlit window shadows, and grounded 3D bottles.
   */
  public renderHero3DSceneToCanvas(
    targetCanvas: HTMLCanvasElement,
    kind: ThreeHeroSceneKind,
    instances: HeroBottleInstance[],
    logoImg: HTMLImageElement | null,
    patternImg: HTMLImageElement | null,
    brandConfig: BrandConfig,
    heroConfig: HeroStageConfig,
    adjustments: Record<string, BottleAdjustment>,
    overrides: Record<string, BottleOverride>,
    pxPerMm = 14
  ): void {
    const syncedBrand: BrandConfig = {
      ...brandConfig,
      studioShadowIntensity: heroConfig.shadowIntensity,
      studioLightAngleDeg: heroConfig.lightAngleDeg,
      floorReflectivity: heroConfig.floorReflectivity,
      studioShadowStyle: Math.abs(heroConfig.lightAngleDeg) >= 32 ? 'long-sun' : 'editorial-cast',
    };

    this.renderSceneToTargetCanvas(
      targetCanvas,
      (scene, camera, isSoftwareGl, maxAniso) => {
        const aspect = targetCanvas.width / Math.max(1, targetCanvas.height);
        const zoomFov = 30 / Math.sqrt(clamp(heroConfig.bgZoom, 1, 1.8));
        camera.fov = zoomFov;
        camera.aspect = aspect;
        camera.updateProjectionMatrix();

        const baseScale = clamp(heroConfig.bottleScale, 0.4, 1.45);
        const isPortrait = aspect < 1;
        const dist = (isPortrait ? 8.2 / Math.max(0.55, aspect * 0.9) : 6.45) / baseScale;
        const pitchRad = (clamp(heroConfig.pitchDeg, -25, 25) * Math.PI) / 180;
        const frustumH = 2 * Math.tan(THREE.MathUtils.degToRad(zoomFov * 0.5)) * dist;
        const frustumW = frustumH * aspect;

        const targetY = frustumH * (heroConfig.floorY - 0.5);
        const panShiftX = -heroConfig.bgPanX * frustumW * 0.15;
        camera.position.set(
          panShiftX,
          targetY + Math.sin(pitchRad) * dist * 0.55,
          Math.cos(pitchRad) * dist
        );
        camera.lookAt(panShiftX, targetY, 0);

        const geos: THREE.BufferGeometry[] = [];
        const mats: THREE.Material[] = [];
        const texs: THREE.Texture[] = [];
        const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
          geos.push(g);
          return g;
        };
        const tMat = <T extends THREE.Material>(m: T): T => {
          mats.push(m);
          return m;
        };
        const tTex = <T extends THREE.Texture>(t: T): T => {
          texs.push(t);
          return t;
        };

        // Procedural architectural texture generator (plaster/marble/oak wall & slab relief)
        const makeArchTexture = (
          baseHex: string,
          veinHex: string,
          mode: 'plaster' | 'marble' | 'wood'
        ): THREE.CanvasTexture => {
          const c = document.createElement('canvas');
          c.width = 512;
          c.height = 512;
          const x = c.getContext('2d')!;
          x.fillStyle = baseHex;
          x.fillRect(0, 0, 512, 512);
          let seed = mode === 'marble' ? 109 : mode === 'wood' ? 311 : 57;
          const rand = () => {
            seed = (seed * 1664525 + 1013904223) % 4294967296;
            return seed / 4294967296;
          };
          if (mode === 'plaster') {
            for (let i = 0; i < 650; i++) {
              const px = rand() * 512;
              const py = rand() * 512;
              const r = 6 + rand() * 28;
              const g = x.createRadialGradient(px, py, 0, px, py, r);
              g.addColorStop(0, rand() > 0.5 ? 'rgba(255,255,255,0.045)' : 'rgba(60,50,38,0.04)');
              g.addColorStop(1, 'rgba(0,0,0,0)');
              x.fillStyle = g;
              x.fillRect(px - r, py - r, r * 2, r * 2);
            }
          } else if (mode === 'marble') {
            x.strokeStyle = veinHex;
            for (let v = 0; v < 18; v++) {
              x.lineWidth = 0.6 + rand() * 2.4;
              x.globalAlpha = 0.08 + rand() * 0.14;
              x.beginPath();
              let mx = rand() * 512;
              let my = rand() * 512;
              x.moveTo(mx, my);
              for (let s = 0; s < 10; s++) {
                mx += (rand() - 0.35) * 90;
                my += (rand() - 0.5) * 60;
                x.lineTo(mx, my);
              }
              x.stroke();
            }
            x.globalAlpha = 1;
          } else {
            for (let f = 0; f < 140; f++) {
              const fx = rand() * 512;
              x.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(42,26,14,0.09)';
              x.fillRect(fx, 0, 1 + rand() * 3, 512);
            }
          }
          const tex = tTex(new THREE.CanvasTexture(c));
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.wrapS = THREE.RepeatWrapping;
          tex.wrapT = THREE.RepeatWrapping;
          tex.anisotropy = maxAniso;
          return tex;
        };

        const paletteMap: Record<
          ThreeHeroSceneKind,
          {
            bg: string;
            wallHex: string;
            wallVein: string;
            counterHex: string;
            counterVein: string;
            counterMode: 'plaster' | 'marble';
            cabinetHex: string;
            cabinetMode: 'wood' | 'plaster';
            hardwareHex: string;
            isDark: boolean;
          }
        > = {
          '3d-plaster-oak': {
            bg: '#C8C2B7',
            wallHex: '#CFC9BE',
            wallVein: '#A9A195',
            counterHex: '#E8E4DC',
            counterVein: '#CFC8BC',
            counterMode: 'plaster',
            cabinetHex: '#AE895E',
            cabinetMode: 'wood',
            hardwareHex: '#252624',
            isDark: false,
          },
          '3d-sage-brass': {
            bg: '#ECECE8',
            wallHex: '#EAEAE4',
            wallVein: '#D2D3CC',
            counterHex: '#DFDFDC',
            counterVein: '#9EA29F',
            counterMode: 'marble',
            cabinetHex: '#93A290',
            cabinetMode: 'plaster',
            hardwareHex: '#CFA85D',
            isDark: false,
          },
          '3d-walnut-marble': {
            bg: '#2D231C',
            wallHex: '#3B2C22',
            wallVein: '#261B14',
            counterHex: '#1D1E20',
            counterVein: '#66635E',
            counterMode: 'marble',
            cabinetHex: '#2E2119',
            cabinetMode: 'wood',
            hardwareHex: '#C5A25D',
            isDark: true,
          },
          '3d-travertine-gallery': {
            bg: '#EFECE5',
            wallHex: '#EFECE5',
            wallVein: '#DCD6CA',
            counterHex: '#DFD6C5',
            counterVein: '#B9AC96',
            counterMode: 'plaster',
            cabinetHex: '#CFC4B0',
            cabinetMode: 'plaster',
            hardwareHex: '#1D1F1D',
            isDark: false,
          },
        };

        const p = paletteMap[kind];
        scene.background = new THREE.Color(p.bg);
        scene.fog = new THREE.Fog(p.bg, 12, 34);

        const wallTex = makeArchTexture(p.wallHex, p.wallVein, kind === '3d-walnut-marble' ? 'wood' : 'plaster');
        wallTex.repeat.set(3.2, 2.2);
        const counterTex = makeArchTexture(p.counterHex, p.counterVein, p.counterMode);
        counterTex.repeat.set(2.8, 1.4);
        const cabTex = makeArchTexture(p.cabinetHex, '#2E231A', p.cabinetMode);
        cabTex.repeat.set(4, 2);

        const makeWallTextureWithSun = (): THREE.CanvasTexture => {
          const c = document.createElement('canvas');
          c.width = 1024;
          c.height = 512;
          const x = c.getContext('2d')!;
          x.fillStyle = p.wallHex;
          x.fillRect(0, 0, 1024, 512);
          // Warm/cool architectural light gradient
          const baseGrad = x.createLinearGradient(0, 0, 1024, 512);
          baseGrad.addColorStop(0, 'rgba(0,0,0,0.06)');
          baseGrad.addColorStop(0.55, 'rgba(255,255,255,0.04)');
          baseGrad.addColorStop(1, 'rgba(0,0,0,0.09)');
          x.fillStyle = baseGrad;
          x.fillRect(0, 0, 1024, 512);

          if (!p.isDark) {
            // Diagonal sunlit architectural window slash across limewash plaster wall
            x.save();
            const beamGrad = x.createLinearGradient(220, 40, 820, 490);
            beamGrad.addColorStop(0, 'rgba(255, 248, 232, 0.28)');
            beamGrad.addColorStop(0.6, 'rgba(255, 246, 226, 0.14)');
            beamGrad.addColorStop(1, 'rgba(255, 246, 226, 0.0)');
            x.fillStyle = beamGrad;
            x.beginPath();
            x.moveTo(260, 0);
            x.lineTo(820, 0);
            x.lineTo(940, 512);
            x.lineTo(420, 512);
            x.closePath();
            x.fill();

            // Subtle window mullion cross bar inside beam
            x.strokeStyle = 'rgba(130, 118, 102, 0.12)';
            x.lineWidth = 18;
            x.beginPath();
            x.moveTo(540, 0);
            x.lineTo(670, 512);
            x.moveTo(300, 240);
            x.lineTo(900, 290);
            x.stroke();
            x.restore();
          }

          const tex = tTex(new THREE.CanvasTexture(c));
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = maxAniso;
          return tex;
        };

        const sunlitWallTex = makeWallTextureWithSun();

        // 1. Back Wall Backsplash (window sunlight gobo pattern cast naturally)
        const wallMesh = new THREE.Mesh(
          tGeo(new THREE.PlaneGeometry(34, 18)),
          tMat(
            new THREE.MeshStandardMaterial({
              color: 0xffffff,
              map: kind === '3d-walnut-marble' ? wallTex : sunlitWallTex,
              roughness: kind === '3d-walnut-marble' ? 0.58 : 0.88,
              metalness: 0.02,
            })
          )
        );
        wallMesh.position.set(0, 6.2, -1.65);
        wallMesh.receiveShadow = !isSoftwareGl;
        scene.add(wallMesh);

        // Window Sunlight Slash / Architectural Gobo Overlay on Wall (subtle natural morning sunbeam)
        const goboCanvas = document.createElement('canvas');
        goboCanvas.width = 512;
        goboCanvas.height = 512;
        const gCtx = goboCanvas.getContext('2d')!;
        const sunGrad = gCtx.createLinearGradient(0, 0, 512, 512);
        sunGrad.addColorStop(0, 'rgba(255, 248, 232, 0.34)');
        sunGrad.addColorStop(0.55, 'rgba(255, 244, 220, 0.14)');
        sunGrad.addColorStop(1, 'rgba(255, 244, 220, 0)');
        gCtx.fillStyle = sunGrad;
        gCtx.beginPath();
        gCtx.moveTo(0, 40);
        gCtx.lineTo(512, 220);
        gCtx.lineTo(512, 512);
        gCtx.lineTo(0, 440);
        gCtx.closePath();
        gCtx.fill();
        // Window mullion divider bar
        gCtx.fillStyle = 'rgba(40, 36, 30, 0.28)';
        gCtx.save();
        gCtx.translate(256, 260);
        gCtx.rotate(0.28);
        gCtx.fillRect(-14, -260, 28, 520);
        gCtx.fillRect(-260, -10, 520, 20);
        gCtx.restore();
        const goboTex = tTex(new THREE.CanvasTexture(goboCanvas));
        goboTex.colorSpace = THREE.SRGBColorSpace;
        const goboPlane = new THREE.Mesh(
          tGeo(new THREE.PlaneGeometry(16, 10)),
          tMat(
            new THREE.MeshBasicMaterial({
              map: goboTex,
              transparent: true,
              opacity: kind === '3d-travertine-gallery' ? 0.35 : 0.72,
              depthWrite: false,
            })
          )
        );
        goboPlane.position.set(1.2, 3.6, -1.62);
        scene.add(goboPlane);

        // 2. Countertop Slab (top surface sits strictly at world y = 0!)
        const slabThick = 0.14;
        const counterMat = tMat(
          new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            map: counterTex,
            roughness: clamp(0.68 - heroConfig.floorReflectivity * 1.1, 0.18, 0.72),
            metalness: 0.02,
            clearcoat: clamp(heroConfig.floorReflectivity * 1.6, 0.08, 0.65),
            clearcoatRoughness: clamp(0.32 - heroConfig.floorReflectivity * 0.4, 0.08, 0.34),
          })
        );
        const counterMesh = new THREE.Mesh(
          tGeo(new THREE.BoxGeometry(28, slabThick, 2.85)),
          counterMat
        );
        counterMesh.position.set(0, -slabThick * 0.5, -0.25);
        counterMesh.receiveShadow = !isSoftwareGl;
        counterMesh.castShadow = !isSoftwareGl;
        scene.add(counterMesh);

        // Optional Gloss Counter Reflection Film (y = 0.001)
        if (heroConfig.floorReflectivity > 0.02) {
          const reflMesh = new THREE.Mesh(
            tGeo(new THREE.PlaneGeometry(26, 2.8)),
            tMat(
              new THREE.MeshPhysicalMaterial({
                color: new THREE.Color(p.counterHex),
                roughness: clamp(0.34 - heroConfig.floorReflectivity * 0.55, 0.06, 0.34),
                metalness: 0.04,
                clearcoat: clamp(heroConfig.floorReflectivity * 1.6, 0.12, 0.85),
                clearcoatRoughness: 0.12,
                transparent: true,
                opacity: clamp(heroConfig.floorReflectivity * 0.65, 0.05, 0.42),
                depthWrite: false,
              })
            )
          );
          reflMesh.rotation.x = -Math.PI / 2;
          reflMesh.position.set(0, 0.001, -0.25);
          scene.add(reflMesh);
        }

        // 3. Lower Kitchen Cabinetry Fascia + Door Reveals + Metallic Pulls (y < -0.14)
        const cabMat = tMat(
          new THREE.MeshStandardMaterial({
            color: 0xffffff,
            map: cabTex,
            roughness: 0.62,
            metalness: 0.03,
          })
        );
        const cabBody = new THREE.Mesh(tGeo(new THREE.BoxGeometry(28, 5.2, 2.68)), cabMat);
        cabBody.position.set(0, -slabThick - 2.6, -0.34);
        cabBody.receiveShadow = !isSoftwareGl;
        scene.add(cabBody);

        const seamMat = tMat(new THREE.MeshStandardMaterial({ color: '#181816', roughness: 0.85 }));
        const brassMat = tMat(
          new THREE.MeshPhysicalMaterial({
            color: p.hardwareHex,
            roughness: 0.22,
            metalness: 0.92,
            clearcoat: 0.25,
          })
        );

        // Door Panel Dividers + Drawer Seams + Brushed Brass Cup Pulls (for kitchen sets)
        if (kind !== '3d-travertine-gallery') {
          const panelWidth = 3.2;
          for (let px = -9.6; px <= 9.6; px += panelWidth) {
            const vGap = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.024, 5.1, 0.04)), seamMat);
            vGap.position.set(px, -slabThick - 2.55, 1.0);
            scene.add(vGap);

            if (kind === '3d-sage-brass' && Math.abs(px) < 8) {
              // Top drawer horizontal reveal + half-moon brass cup pull
              const hGap = new THREE.Mesh(tGeo(new THREE.BoxGeometry(panelWidth - 0.12, 0.022, 0.04)), seamMat);
              hGap.position.set(px + panelWidth * 0.5, -slabThick - 0.86, 1.0);
              scene.add(hGap);

              const cupPull = new THREE.Mesh(
                tGeo(new THREE.SphereGeometry(0.14, 24, 16, 0, Math.PI)),
                brassMat
              );
              cupPull.rotation.x = Math.PI * 0.5;
              cupPull.position.set(px + panelWidth * 0.5, -slabThick - 0.44, 1.0);
              scene.add(cupPull);
            }
          }
        }

        // 5. Render True 3D Bottles Grounded at y = 0 + Soft Contact Shadows
        const built: BuiltVesselResult[] = [];
        const discsAll: ShadowDisc[] = [];

        if (kind === '3d-plaster-oak') {
          const bowlPts = [
            new THREE.Vector2(0.001, 0),
            new THREE.Vector2(0.32, 0),
            new THREE.Vector2(0.46, 0.22),
            new THREE.Vector2(0.50, 0.52),
            new THREE.Vector2(0.46, 0.54),
            new THREE.Vector2(0.42, 0.24),
            new THREE.Vector2(0.001, 0.08),
          ];
          const bowl = new THREE.Mesh(
            tGeo(new THREE.LatheGeometry(bowlPts, 36)),
            tMat(new THREE.MeshPhysicalMaterial({ color: '#EDE7DC', roughness: 0.72, clearcoat: 0.18 }))
          );
          bowl.position.set(-frustumW * 0.34, 0, -0.45);
          bowl.castShadow = !isSoftwareGl;
          scene.add(bowl);
          createShadowDisc(-frustumW * 0.34, -0.45, 0, 0.36, 0.55, 0, syncedBrand, false).forEach((d) => {
            discsAll.push(d);
            scene.add(d.mesh);
          });

          const potPts = [
            new THREE.Vector2(0.001, 0),
            new THREE.Vector2(0.24, 0),
            new THREE.Vector2(0.34, 0.28),
            new THREE.Vector2(0.22, 0.56),
            new THREE.Vector2(0.16, 0.64),
            new THREE.Vector2(0.18, 0.66),
            new THREE.Vector2(0.001, 0.60),
          ];
          const pot = new THREE.Mesh(
            tGeo(new THREE.LatheGeometry(potPts, 36)),
            tMat(new THREE.MeshStandardMaterial({ color: '#B46A46', roughness: 0.76 }))
          );
          pot.position.set(frustumW * 0.36, 0, -0.52);
          pot.castShadow = !isSoftwareGl;
          scene.add(pot);
          createShadowDisc(frustumW * 0.36, -0.52, 0, 0.28, 0.66, 0, syncedBrand, false).forEach((d) => {
            discsAll.push(d);
            scene.add(d.mesh);
          });
        } else if (kind === '3d-sage-brass') {
          const faucetCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-frustumW * 0.36, 0, -0.78),
            new THREE.Vector3(-frustumW * 0.36, 0.95, -0.78),
            new THREE.Vector3(-frustumW * 0.36, 1.48, -0.52),
            new THREE.Vector3(-frustumW * 0.36, 1.38, -0.22),
            new THREE.Vector3(-frustumW * 0.36, 1.15, -0.18),
          ]);
          const faucet = new THREE.Mesh(
            tGeo(new THREE.TubeGeometry(faucetCurve, 28, 0.048, 16, false)),
            brassMat
          );
          faucet.castShadow = !isSoftwareGl;
          scene.add(faucet);

          const oakBoardMat = tMat(
            new THREE.MeshStandardMaterial({
              color: 0xffffff,
              map: makeArchTexture('#B89166', '#8B6842', 'wood'),
              roughness: 0.75,
            })
          );
          const board = new THREE.Mesh(tGeo(new THREE.BoxGeometry(0.95, 1.32, 0.06)), oakBoardMat);
          board.position.set(frustumW * 0.35, 0.65, -1.25);
          board.rotation.x = -0.14;
          board.rotation.y = -0.18;
          board.castShadow = !isSoftwareGl;
          scene.add(board);
        }

        for (const inst of instances) {
          const adj = adjustments[inst.bottle.id] ?? DEFAULT_ADJUSTMENT;
          const ov = overrides[inst.bottle.id];

          const vessel = buildThreeBottleVessel(inst.bottle, logoImg, syncedBrand, adj, {
            isSoftwareGl,
            maxAnisotropy: maxAniso,
            pxPerMm,
            patternImg,
            override: ov,
          });
          built.push(vessel);

          const worldX = (inst.x - 0.5) * frustumW;
          const worldZ = (inst.zScale - 0.98) * 1.35;
          const liftY = Math.max(0, -inst.y * frustumH * 0.72);
          const s = clamp(inst.zScale, 0.65, 1.2);

          vessel.group.position.set(worldX, liftY, worldZ);
          vessel.group.scale.setScalar(s);
          vessel.group.rotation.y = (clamp(inst.yawDeg, -45, 45) * Math.PI) / 180;
          vessel.group.rotation.z = (-clamp(inst.rotateDeg, -35, 35) * Math.PI) / 180;
          scene.add(vessel.group);

          const discs = createShadowDisc(
            worldX,
            worldZ,
            0,
            vessel.bodyRadiusUnits * s,
            vessel.totalHeightUnits * s,
            liftY,
            syncedBrand,
            false
          );
          discs.forEach((d) => {
            discsAll.push(d);
            scene.add(d.mesh);
          });
        }

        const lights = setupStudioLights(scene, syncedBrand, isSoftwareGl, true);
        scene.userData.exposure = lights.getTargetExposure();
        if (p.isDark) {
          lights.hemiLight.intensity = 0.24;
          lights.fillLight.intensity = 0.25;
        }

        return () => {
          built.forEach((v) => v.dispose());
          lights.dispose();
          discsAll.forEach((d) => {
            d.geo.dispose();
            d.mat.dispose();
          });
          geos.forEach((g) => g.dispose());
          mats.forEach((m) => m.dispose());
          texs.forEach((t) => t.dispose());
        };
      },
      1
    );
  }

  public dispose(): void {
    this.envRT?.dispose();
    this.renderer?.dispose();
    this.envRT = null;
    this.renderer = null;
  }
}

export const threeSnapshotEngine = new ThreeSnapshotEngine();

export async function safeExportHeroDimensions(
  aspectRatio: HeroStageConfig['aspectRatio'],
  resolution: ExportResolution
): Promise<{ width: number; height: number }> {
  return getHeroExportDimensions(aspectRatio, resolution);
}
