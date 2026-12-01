import * as THREE from 'three';
import type { BottleVariant, ClosureType } from '../data/bottles';
import {
  clamp,
  DEFAULT_ADJUSTMENT,
  getVesselSectionMm,
  type BottleAdjustment,
  type BottleOverride,
  type BrandConfig,
  type ClosureMaterialMode,
  type CollarAccent,
  type ShoulderStyle,
  type VesselMaterial,
  type VesselSilhouette,
} from './mockupGeometry';
import { buildBottlePbrTextures, type VesselTextureSet } from './uvTextureBuilder';

/** 1 Three.js world unit = 100 mm */
export const MM_TO_UNIT = 0.01;

export interface BuiltVesselResult {
  group: THREE.Group;
  totalHeightUnits: number;
  bodyRadiusUnits: number;
  bodyHeightUnits: number;
  dispose: () => void;
}

function resolveClosurePbr(
  bottle: BottleVariant,
  vesselMaterial: VesselMaterial,
  closureMode: ClosureMaterialMode
): { color: string; roughness: number; metalness: number; clearcoat: number; anisotropy: number } {
  if (closureMode === 'satin-obsidian') {
    return { color: '#1E201E', roughness: 0.36, metalness: 0.04, clearcoat: 0.32, anisotropy: 0 };
  }
  if (closureMode === 'deep-forest') {
    return { color: '#223D31', roughness: 0.42, metalness: 0.03, clearcoat: 0.24, anisotropy: 0 };
  }
  if (closureMode === 'brushed-metal') {
    return { color: '#9DA2A6', roughness: 0.27, metalness: 0.88, clearcoat: 0.14, anisotropy: 0.78 };
  }
  if (vesselMaterial === 'brushed-aluminum') {
    return {
      color: bottle.bodyHex,
      roughness: 0.24,
      metalness: 0.90,
      clearcoat: 0.12,
      anisotropy: 0.75,
    };
  }
  if (vesselMaterial === 'satin-ceramic') {
    return { color: bottle.bodyHex, roughness: 0.32, metalness: 0.04, clearcoat: 0.55, anisotropy: 0 };
  }
  // Matte fiber or glass -> satin polymer closure matching vessel tone
  return {
    color: vesselMaterial === 'architectural-glass' ? '#202321' : bottle.bodyHex,
    roughness: 0.44,
    metalness: 0.03,
    clearcoat: 0.22,
    anisotropy: 0,
  };
}

function resolveCollarRingPbr(
  collarAccent: CollarAccent,
  closurePbr: ReturnType<typeof resolveClosurePbr>
): { color: string; roughness: number; metalness: number; clearcoat: number; anisotropy: number } {
  switch (collarAccent) {
    case 'brass':
      return { color: '#C5A25D', roughness: 0.20, metalness: 0.94, clearcoat: 0.2, anisotropy: 0.8 };
    case 'chrome':
      return { color: '#D8DCE0', roughness: 0.14, metalness: 0.96, clearcoat: 0.25, anisotropy: 0.85 };
    case 'obsidian':
      return { color: '#181A18', roughness: 0.28, metalness: 0.08, clearcoat: 0.45, anisotropy: 0 };
    case 'match':
    default:
      return closurePbr;
  }
}

function buildBodyLathePoints(
  radius: number,
  heelH: number,
  torsoTop: number,
  neckBottom: number,
  neckTop: number,
  neckR: number,
  shoulderStyle: ShoulderStyle,
  silhouette: VesselSilhouette
): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  const isCupertino = silhouette === 'cupertino-monolith';
  const isKyoto = silhouette === 'kyoto-column';
  const isDome = silhouette === 'apothecary-dome';
  const effectiveShoulder: ShoulderStyle = isDome
    ? 'rounded'
    : isKyoto
      ? 'chamfered'
      : shoulderStyle;

  const chamferIn = isCupertino
    ? Math.min(radius * 0.06, heelH * 0.45)
    : Math.min(radius * 0.12, heelH * 0.72);
  const puntDepth = isCupertino ? Math.min(heelH * 0.28, 0.014) : Math.min(heelH * 0.52, 0.028);

  // Recessed base punt -> crisp foot ring on y=0 -> chamfered heel (or stepped Kyoto plinth)
  pts.push(new THREE.Vector2(0.0001, puntDepth));
  pts.push(new THREE.Vector2(radius * 0.44, puntDepth * 0.78));
  pts.push(new THREE.Vector2(radius * 0.68, 0.001));
  pts.push(new THREE.Vector2(radius - chamferIn, 0));
  if (isKyoto) {
    pts.push(new THREE.Vector2(radius * 0.96, heelH * 0.22));
    pts.push(new THREE.Vector2(radius * 0.96, heelH * 0.62));
    pts.push(new THREE.Vector2(radius * 0.935, heelH * 0.68));
    pts.push(new THREE.Vector2(radius, heelH * 0.98));
  } else {
    pts.push(new THREE.Vector2(radius - chamferIn * 0.28, heelH * 0.35));
    pts.push(new THREE.Vector2(radius, heelH));
  }

  // Cylindrical waist segments for crisp curvature & oval/squircle vertex shaping
  const waistSteps = silhouette === 'oval-flask' || silhouette === 'stockholm-prism' ? 14 : 8;
  for (let i = 1; i <= waistSteps; i++) {
    const y = heelH + ((torsoTop - heelH) * i) / waistSteps;
    pts.push(new THREE.Vector2(radius, y));
  }

  // Parametric Shoulder Profile based on Industrial Silhouette
  if (isCupertino) {
    // Crisp Apple/Braun drum radius + horizontal top deck + recessed reveal groove before collar
    const rimDropY = torsoTop + (neckBottom - torsoTop) * 0.48;
    const cornerSteps = 7;
    for (let i = 1; i <= cornerSteps; i++) {
      const t = i / cornerSteps;
      const ang = t * Math.PI * 0.5;
      const bevelW = radius * 0.11;
      const r = radius - bevelW + Math.cos(ang) * bevelW;
      const y = torsoTop + Math.sin(ang) * (rimDropY - torsoTop);
      pts.push(new THREE.Vector2(r, y));
    }
    // Slight crowned flat deck sloping smoothly toward neck seat
    pts.push(new THREE.Vector2(THREE.MathUtils.lerp(radius * 0.89, neckR * 1.18, 0.5), rimDropY + (neckBottom - rimDropY) * 0.45));
    pts.push(new THREE.Vector2(neckR * 1.06, neckBottom - (neckBottom - torsoTop) * 0.06));
    pts.push(new THREE.Vector2(neckR * 0.94, neckBottom));
  } else {
    const shoulderSteps = 12;
    for (let i = 1; i <= shoulderSteps; i++) {
      const t = i / shoulderSteps;
      let r = radius;
      let y = torsoTop;
      if (effectiveShoulder === 'chamfered') {
        const bevelT = Math.min(1, t * 1.14);
        r = THREE.MathUtils.lerp(radius, neckR * 1.04, bevelT);
        y = THREE.MathUtils.lerp(torsoTop, neckBottom, Math.pow(t, 0.92));
      } else if (effectiveShoulder === 'rounded') {
        const ang = t * Math.PI * 0.5;
        r = neckR + (radius - neckR) * Math.cos(ang);
        y = torsoTop + (neckBottom - torsoTop) * Math.sin(ang);
      } else {
        // 'tapered': smooth compound S-curve typical of premium cleaner vessels
        const s = t * t * (3 - 2 * t);
        r = THREE.MathUtils.lerp(radius, neckR, s);
        y = THREE.MathUtils.lerp(torsoTop, neckBottom, Math.pow(t, 0.88));
      }
      pts.push(new THREE.Vector2(Math.max(neckR * 0.98, r), y));
    }
  }

  // Cylindrical neck up to closure seat
  pts.push(new THREE.Vector2(neckR, neckBottom));
  pts.push(new THREE.Vector2(neckR, neckTop));
  pts.push(new THREE.Vector2(neckR * 0.82, neckTop));

  return pts;
}

/**
 * Applies smooth cross-section sculpting (Oval Flask or Stockholm Squircle Prism) across the torso
 * while tapering back to a circular neck at `neckBottom` so closures seat flush with zero overhang.
 */
function deformSilhouetteCrossSection(
  geometry: THREE.BufferGeometry,
  silhouette: VesselSilhouette,
  torsoTop: number,
  neckBottom: number
): void {
  if (silhouette !== 'oval-flask' && silhouette !== 'stockholm-prism') {
    return;
  }
  const pos = geometry.attributes.position;
  const blendSpan = Math.max(0.08, neckBottom - torsoTop);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 0.0005 || y >= neckBottom) continue;

    // 1.0 inside cylindrical torso, smoothly fading to 0.0 at neckBottom
    const rawT = y <= torsoTop ? 1 : clamp(1 - (y - torsoTop) / blendSpan, 0, 1);
    const blend = rawT * rawT * (3 - 2 * rawT);

    if (silhouette === 'oval-flask') {
      const sx = THREE.MathUtils.lerp(1, 1.16, blend);
      const sz = THREE.MathUtils.lerp(1, 0.70, blend);
      pos.setXYZ(i, x * sx, y, z * sz);
    } else if (silhouette === 'stockholm-prism') {
      const theta = Math.atan2(z, x);
      const c = Math.abs(Math.cos(theta));
      const s = Math.abs(Math.sin(theta));
      const p = 3.8;
      // Superellipse factor: pulls diagonals outward slightly while keeping front/sides flat
      const superR = Math.pow(Math.pow(c, p) + Math.pow(s, p), -1 / p) * 0.92;
      const scale = THREE.MathUtils.lerp(1, superR, blend);
      pos.setXYZ(i, x * scale, y, z * scale);
    }
  }

  pos.needsUpdate = true;
  geometry.computeVertexNormals();
}

/**
 * Remaps LatheGeometry uv.y so the cylindrical waist (heelH..torsoTop) maps linearly [0..1],
 * while heel clamps to 0 and shoulder/neck clamp to 1. Guarantees 0 label distortion on any height.
 */
function applyTorsoLinearUvs(
  geometry: THREE.BufferGeometry,
  heelH: number,
  torsoTop: number
): void {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  const torsoH = Math.max(0.05, torsoTop - heelH);

  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const v = clamp((y - heelH) / torsoH, 0.002, 0.998);
    uv.setY(i, v);
  }
  uv.needsUpdate = true;
}

function buildExtrudedShapeGeometry(
  shape: THREE.Shape,
  depth: number,
  bevelSize: number,
  bevelThickness: number,
  bevelSegments = 5,
  curveSegments = 28
): THREE.ExtrudeGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments,
    steps: 1,
    bevelSize,
    bevelThickness,
    curveSegments,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function applyCeramicSssMaterialTuning(
  mat: THREE.MeshPhysicalMaterial,
  bodyHex: string,
  sssIntensity: number,
  lightAngleDeg: number,
  isCeramic: boolean
): void {
  const sss = clamp(sssIntensity, 0, 1);
  if (sss <= 0.01) return;

  const baseCol = new THREE.Color(bodyHex);
  const warmScatter = baseCol.clone().lerp(new THREE.Color('#FFF3DF'), isCeramic ? 0.56 : 0.42);

  mat.sheen = isCeramic ? 0.24 + sss * 0.46 : 0.08 + sss * 0.20;
  mat.sheenRoughness = isCeramic ? 0.44 : 0.68;
  mat.sheenColor = warmScatter.clone();

  const angleRad = (clamp(lightAngleDeg, -75, 75) * Math.PI) / 180;
  const keyDir = new THREE.Vector3(Math.sin(angleRad), 0.72, Math.cos(angleRad) * 0.75).normalize();
  const scatterScale = (isCeramic ? 0.24 : 0.13) * sss;

  mat.customProgramCacheKey = () => 'rill-vessel-sss-v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSssStrength = { value: scatterScale };
    shader.uniforms.uSssColor = { value: warmScatter };
    shader.uniforms.uSssLightDir = { value: keyDir };

    shader.fragmentShader =
      `
      uniform float uSssStrength;
      uniform vec3 uSssColor;
      uniform vec3 uSssLightDir;
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float rillWrapNdL = clamp((dot(normal, normalize(uSssLightDir)) + 0.42) / 1.42, 0.0, 1.0);
      float rillFresnel = pow(1.0 - clamp(dot(normal, geometryViewDir), 0.0, 1.0), 2.15);
      float rillBackScatter = clamp(dot(-geometryViewDir, normalize(uSssLightDir)) * 0.5 + 0.5, 0.0, 1.0);
      outgoingLight += uSssColor * diffuseColor.rgb * (rillWrapNdL * 0.26 + rillFresnel * rillBackScatter * 0.48) * uSssStrength;
      #include <opaque_fragment>
      `
    );
  };
}

function buildClosureAssembly(
  closureType: ClosureType,
  radius: number,
  neckR: number,
  neckTopY: number,
  silhouette: VesselSilhouette,
  closureMat: THREE.MeshPhysicalMaterial,
  accentMat: THREE.MeshPhysicalMaterial,
  darkRecessMat: THREE.MeshStandardMaterial,
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] }
): { group: THREE.Group; topY: number } {
  const group = new THREE.Group();
  group.name = `closure-${closureType}`;
  const addGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };

  // 1. Split Metallic / Accent Neck Collar Ring (compact seamless reveal on Cupertino Monolith)
  const isCupertino = silhouette === 'cupertino-monolith';
  const collarH = radius * (isCupertino ? 0.07 : 0.14);
  const collarR = neckR * (isCupertino ? 1.03 : 1.09);
  const ringPts = [
    new THREE.Vector2(neckR * 0.92, neckTopY - collarH * 0.45),
    new THREE.Vector2(collarR, neckTopY - collarH * 0.35),
    new THREE.Vector2(collarR, neckTopY + collarH * 0.52),
    new THREE.Vector2(neckR * 0.94, neckTopY + collarH * 0.58),
  ];
  const ringGeo = addGeo(new THREE.LatheGeometry(ringPts, 48, -Math.PI, Math.PI * 2));
  const ringMesh = new THREE.Mesh(ringGeo, accentMat);
  ringMesh.castShadow = true;
  ringMesh.receiveShadow = true;
  group.add(ringMesh);

  const seatY = neckTopY + collarH * 0.52;

  if (closureType === 'disc-top' || closureType === 'tall-disc-top') {
    const baseCapH = radius * (closureType === 'tall-disc-top' ? 0.86 : isCupertino ? 0.72 : 0.64);
    const capR = neckR * (isCupertino ? 1.15 : 1.12);
    const capPts = [
      new THREE.Vector2(0.001, seatY),
      new THREE.Vector2(capR * 0.98, seatY),
      new THREE.Vector2(capR, seatY + baseCapH * 0.06),
      new THREE.Vector2(capR, seatY + baseCapH * 0.93),
      new THREE.Vector2(capR * 0.94, seatY + baseCapH),
      new THREE.Vector2(capR * 0.80, seatY + baseCapH * 0.95),
      new THREE.Vector2(0.001, seatY + baseCapH * 0.95),
    ];
    const capGeo = addGeo(new THREE.LatheGeometry(capPts, 48, -Math.PI, Math.PI * 2));
    const capMesh = new THREE.Mesh(capGeo, closureMat);
    capMesh.castShadow = true;
    capMesh.receiveShadow = true;
    group.add(capMesh);

    // Subtle flip-seam ring groove around upper cap crown (clean Cupertino industrial detail)
    const seamGeo = addGeo(
      new THREE.CylinderGeometry(capR * 1.002, capR * 1.002, baseCapH * 0.03, 48, 1, true)
    );
    const seamMesh = new THREE.Mesh(seamGeo, darkRecessMat);
    seamMesh.position.y = seatY + baseCapH * 0.80;
    group.add(seamMesh);

    // Subtle press-down thumb indent facing front-right as seen in Cupertino studio reference
    const indentGeo = addGeo(new THREE.BoxGeometry(capR * 0.55, baseCapH * 0.28, capR * 0.22));
    const indentMesh = new THREE.Mesh(indentGeo, darkRecessMat);
    indentMesh.position.set(capR * 0.22, seatY + baseCapH * 0.65, capR * 0.84);
    group.add(indentMesh);

    // Subtle press-down rocker disc inside top rim
    const discGeo = addGeo(new THREE.CylinderGeometry(capR * 0.76, capR * 0.76, baseCapH * 0.07, 36));
    const discMesh = new THREE.Mesh(discGeo, closureMat);
    discMesh.position.y = seatY + baseCapH * 0.94;
    discMesh.rotation.z = 0.055;
    discMesh.castShadow = true;
    group.add(discMesh);

    return { group, topY: seatY + baseCapH };
  }

  if (closureType === 'pump') {
    const screwH = radius * 0.48;
    const screwR = neckR * 1.10;
    const screwPts = [
      new THREE.Vector2(screwR * 0.96, seatY),
      new THREE.Vector2(screwR, seatY + screwH * 0.08),
      new THREE.Vector2(screwR, seatY + screwH * 0.88),
      new THREE.Vector2(screwR * 0.84, seatY + screwH),
      new THREE.Vector2(screwR * 0.48, seatY + screwH),
    ];
    const screwGeo = addGeo(new THREE.LatheGeometry(screwPts, 48, -Math.PI, Math.PI * 2));
    const screwMesh = new THREE.Mesh(screwGeo, closureMat);
    screwMesh.castShadow = true;
    screwMesh.receiveShadow = true;
    group.add(screwMesh);

    // Telescoping pump stem
    const stemH = radius * 0.34;
    const stemR = screwR * 0.42;
    const stemGeo = addGeo(new THREE.CylinderGeometry(stemR, stemR, stemH, 32));
    const stemMesh = new THREE.Mesh(stemGeo, accentMat);
    stemMesh.position.y = seatY + screwH + stemH * 0.5;
    stemMesh.castShadow = true;
    group.add(stemMesh);

    // Sculpted sweeping pump dispenser head pointing left (-X)
    const headBaseY = seatY + screwH + stemH * 0.86;
    const headShape = new THREE.Shape();
    const sR = screwR * 0.68;
    const spoutLen = radius * 0.86;
    const headH = radius * 0.24;
    headShape.moveTo(-spoutLen, headBaseY + headH * 0.35);
    headShape.quadraticCurveTo(-spoutLen * 0.45, headBaseY + headH * 0.95, sR * 0.65, headBaseY + headH * 0.95);
    headShape.quadraticCurveTo(sR, headBaseY + headH * 0.92, sR, headBaseY + headH * 0.45);
    headShape.lineTo(sR, headBaseY);
    headShape.lineTo(-stemR * 0.8, headBaseY);
    headShape.quadraticCurveTo(-spoutLen * 0.45, headBaseY + headH * 0.22, -spoutLen, headBaseY + headH * 0.14);
    headShape.closePath();

    const headGeo = addGeo(
      buildExtrudedShapeGeometry(headShape, sR * 1.15, radius * 0.035, radius * 0.035)
    );
    const headMesh = new THREE.Mesh(headGeo, closureMat);
    headMesh.castShadow = true;
    headMesh.receiveShadow = true;
    group.add(headMesh);

    // Spout tip aperture
    const tipGeo = addGeo(new THREE.CylinderGeometry(radius * 0.035, radius * 0.035, radius * 0.04, 16));
    tipGeo.rotateZ(Math.PI / 2);
    const tipMesh = new THREE.Mesh(tipGeo, darkRecessMat);
    tipMesh.position.set(-spoutLen - radius * 0.01, headBaseY + headH * 0.24, 0);
    group.add(tipMesh);

    return { group, topY: headBaseY + headH };
  }

  // Sculpted Architectural Trigger Sprayer Family ('ergonomic-trigger', 'fine-mist', 'heavy-trigger')
  const isFineMist = closureType === 'fine-mist';
  const isHeavy = closureType === 'heavy-trigger';

  // 1. Chamfered Screw Collar Skirt + Fine Tactile Grip Flutes
  const screwH = radius * (isFineMist ? 0.44 : 0.40);
  const screwR = neckR * 1.11;
  const screwPts = [
    new THREE.Vector2(neckR * 0.90, seatY),
    new THREE.Vector2(screwR * 0.96, seatY),
    new THREE.Vector2(screwR, seatY + screwH * 0.08),
    new THREE.Vector2(screwR, seatY + screwH * 0.78),
    new THREE.Vector2(screwR * 0.95, seatY + screwH * 0.86),
    new THREE.Vector2(screwR * 0.78, seatY + screwH),
    new THREE.Vector2(screwR * 0.56, seatY + screwH),
  ];
  const screwGeo = addGeo(new THREE.LatheGeometry(screwPts, 56, -Math.PI, Math.PI * 2));
  const screwMesh = new THREE.Mesh(screwGeo, closureMat);
  screwMesh.castShadow = true;
  screwMesh.receiveShadow = true;
  group.add(screwMesh);

  // Subtle vertical grip flutes around lower screw skirt (knurled industrial precision)
  const fluteCount = 24;
  const fluteGeo = addGeo(
    new THREE.CapsuleGeometry(screwR * 0.022, screwH * 0.44, 4, 8)
  );
  const fluteBaseY = seatY + screwH * 0.40;
  for (let fi = 0; fi < fluteCount; fi++) {
    const ang = (fi / fluteCount) * Math.PI * 2;
    const flute = new THREE.Mesh(fluteGeo, closureMat);
    flute.position.set(
      Math.cos(ang) * (screwR * 0.995),
      fluteBaseY,
      Math.sin(ang) * (screwR * 0.995)
    );
    group.add(flute);
  }

  // Accent lock-collar bezel between screw skirt and curved throat
  const collarBezelGeo = addGeo(
    new THREE.CylinderGeometry(screwR * 0.67, screwR * 0.76, screwH * 0.10, 48)
  );
  const collarBezel = new THREE.Mesh(collarBezelGeo, accentMat);
  collarBezel.position.y = seatY + screwH + screwH * 0.04;
  collarBezel.castShadow = true;
  group.add(collarBezel);

  // 2. Smooth Swept Neck Throat (Lathe curve rising into upper shroud fairing)
  const riserBaseY = seatY + screwH + screwH * 0.08;
  const riserH = radius * (isFineMist ? 0.34 : isHeavy ? 0.25 : 0.27);
  const riserR = screwR * (isFineMist ? 0.50 : isHeavy ? 0.66 : 0.58);
  const riserPts = [
    new THREE.Vector2(riserR * 1.05, riserBaseY),
    new THREE.Vector2(riserR * 0.96, riserBaseY + riserH * 0.28),
    new THREE.Vector2(riserR * 0.92, riserBaseY + riserH * 0.65),
    new THREE.Vector2(riserR * 1.12, riserBaseY + riserH),
    new THREE.Vector2(0.001, riserBaseY + riserH),
  ];
  const riserGeo = addGeo(new THREE.LatheGeometry(riserPts, 48, -Math.PI, Math.PI * 2));
  const riserMesh = new THREE.Mesh(riserGeo, closureMat);
  riserMesh.castShadow = true;
  riserMesh.receiveShadow = true;
  group.add(riserMesh);

  // 3. Sculpted Sweeping Fairing Shroud (pure cubic Beziers, high curveSegments & 5-segment chamfers)
  const shroudBaseY = riserBaseY + riserH * 0.76;
  const nozzleX = -radius * (isHeavy ? 0.94 : isFineMist ? 0.84 : 0.88);
  const tailX = radius * (isHeavy ? 0.72 : isFineMist ? 0.58 : 0.66);
  const hoodPeakY = shroudBaseY + radius * (isHeavy ? 0.54 : isFineMist ? 0.38 : 0.46);
  const turretCenterY = shroudBaseY + radius * (isFineMist ? 0.20 : 0.22);
  const turretRadius = radius * (isHeavy ? 0.115 : isFineMist ? 0.082 : 0.098);

  const hoodShape = new THREE.Shape();
  if (isFineMist) {
    // Sleek laboratory/Aesop micro-trigger: tapered streamlined capsule head
    hoodShape.moveTo(nozzleX + radius * 0.06, turretCenterY - turretRadius * 0.78);
    hoodShape.bezierCurveTo(
      nozzleX + radius * 0.02,
      turretCenterY + turretRadius * 1.05,
      -radius * 0.28,
      hoodPeakY + radius * 0.03,
      radius * 0.14,
      hoodPeakY
    );
    hoodShape.bezierCurveTo(
      tailX * 0.72,
      hoodPeakY - radius * 0.02,
      tailX + radius * 0.04,
      shroudBaseY + radius * 0.22,
      tailX - radius * 0.02,
      shroudBaseY + radius * 0.04
    );
    hoodShape.bezierCurveTo(
      tailX * 0.55,
      shroudBaseY - radius * 0.04,
      riserR * 1.1,
      shroudBaseY - radius * 0.02,
      riserR * 0.65,
      shroudBaseY
    );
    hoodShape.lineTo(-riserR * 0.78, shroudBaseY);
    hoodShape.bezierCurveTo(
      -radius * 0.42,
      shroudBaseY + radius * 0.12,
      nozzleX + radius * 0.22,
      turretCenterY - turretRadius * 0.88,
      nozzleX + radius * 0.06,
      turretCenterY - turretRadius * 0.78
    );
  } else {
    // Contoured architectural dome fairing with smooth brow & ergonomic palm tail
    hoodShape.moveTo(nozzleX + radius * 0.06, turretCenterY - turretRadius * 0.78);
    hoodShape.bezierCurveTo(
      nozzleX + radius * 0.01,
      turretCenterY + turretRadius * 1.12,
      -radius * 0.46,
      hoodPeakY - radius * 0.04,
      -radius * 0.06,
      hoodPeakY
    );
    hoodShape.bezierCurveTo(
      radius * 0.34,
      hoodPeakY + radius * 0.02,
      tailX + radius * 0.05,
      shroudBaseY + radius * 0.28,
      tailX,
      shroudBaseY + radius * 0.05
    );
    hoodShape.bezierCurveTo(
      tailX - radius * 0.06,
      shroudBaseY - radius * 0.045,
      riserR * 1.15,
      shroudBaseY - radius * 0.03,
      riserR * 0.75,
      shroudBaseY
    );
    hoodShape.lineTo(-riserR * 0.75, shroudBaseY);
    hoodShape.bezierCurveTo(
      -radius * 0.40,
      shroudBaseY + radius * 0.11,
      nozzleX + radius * 0.26,
      turretCenterY - turretRadius * 0.85,
      nozzleX + radius * 0.06,
      turretCenterY - turretRadius * 0.78
    );
  }
  hoodShape.closePath();

  const hoodDepth = riserR * (isHeavy ? 1.48 : isFineMist ? 1.05 : 1.28);
  const bevelR = radius * (isFineMist ? 0.042 : 0.052);
  const hoodGeo = addGeo(
    buildExtrudedShapeGeometry(hoodShape, hoodDepth, bevelR, bevelR, 5, 28)
  );
  const hoodMesh = new THREE.Mesh(hoodGeo, closureMat);
  hoodMesh.castShadow = true;
  hoodMesh.receiveShadow = true;
  group.add(hoodMesh);

  // Subtle metallic/accent side pivot hinge pins where the trigger mounts inside cheek cheeks
  const pinGeo = addGeo(
    new THREE.CylinderGeometry(radius * 0.036, radius * 0.036, hoodDepth + bevelR * 2.06, 20)
  );
  pinGeo.rotateX(Math.PI / 2);
  const pinMesh = new THREE.Mesh(pinGeo, accentMat);
  pinMesh.position.set(-riserR * 0.42, shroudBaseY + radius * 0.095, 0);
  group.add(pinMesh);

  // 4. Sculpted Ergonomic 2-Finger Curved Trigger Blade (rounded tip hook, concave saddle)
  const trigShape = new THREE.Shape();
  const trigTopY = shroudBaseY + radius * 0.11;
  const trigBotY = seatY + screwH * (isFineMist ? 0.24 : 0.14);
  const trigTipX = -radius * (isHeavy ? 0.82 : isFineMist ? 0.68 : 0.74);
  const trigWidth = radius * (isHeavy ? 0.115 : isFineMist ? 0.078 : 0.095);

  trigShape.moveTo(-riserR * 0.62, trigTopY);
  trigShape.bezierCurveTo(
    -radius * 0.44,
    trigTopY - (trigTopY - trigBotY) * 0.30,
    -radius * 0.56,
    trigBotY + radius * 0.18,
    trigTipX,
    trigBotY + radius * 0.03
  );
  // Smooth rounded finger-hook tip (eliminates jagged wedge ends)
  trigShape.quadraticCurveTo(
    trigTipX + trigWidth * 0.38,
    trigBotY - radius * 0.055,
    trigTipX + trigWidth * 0.92,
    trigBotY + radius * 0.01
  );
  trigShape.bezierCurveTo(
    -radius * 0.42,
    trigBotY + radius * 0.15,
    -radius * 0.31,
    trigTopY - (trigTopY - trigBotY) * 0.42,
    -riserR * 0.32,
    trigTopY - radius * 0.08
  );
  trigShape.closePath();

  const trigDepth = hoodDepth * (isFineMist ? 0.46 : 0.52);
  const trigGeo = addGeo(
    buildExtrudedShapeGeometry(trigShape, trigDepth, radius * 0.022, radius * 0.022, 4, 24)
  );
  const trigMesh = new THREE.Mesh(trigGeo, closureMat);
  trigMesh.castShadow = true;
  trigMesh.receiveShadow = true;
  group.add(trigMesh);

  // 5. Tapered Cylindrical / Faceted Spray Turret + Accent Collar + Recessed Atomizer Insert (Zero BoxGeometry!)
  const sleeveLen = radius * 0.09;
  const turretLen = radius * (isHeavy ? 0.15 : isFineMist ? 0.13 : 0.14);
  const turretPts = [
    new THREE.Vector2(turretRadius * 1.12, 0),
    new THREE.Vector2(turretRadius * 1.12, sleeveLen * 0.75),
    new THREE.Vector2(turretRadius * 1.02, sleeveLen),
    new THREE.Vector2(turretRadius * 0.94, sleeveLen + turretLen * 0.86),
    new THREE.Vector2(turretRadius * 0.78, sleeveLen + turretLen),
    new THREE.Vector2(turretRadius * 0.50, sleeveLen + turretLen),
    new THREE.Vector2(turretRadius * 0.48, sleeveLen + turretLen * 0.92),
    new THREE.Vector2(0.001, sleeveLen + turretLen * 0.92),
  ];

  // Accent collar sleeve transitioning cleanly out of shroud
  const collarSleeveGeo = addGeo(
    new THREE.CylinderGeometry(turretRadius * 1.06, turretRadius * 1.14, sleeveLen, 24)
  );
  collarSleeveGeo.rotateZ(Math.PI / 2);
  const collarSleeve = new THREE.Mesh(collarSleeveGeo, accentMat);
  collarSleeve.position.set(nozzleX + sleeveLen * 0.45, turretCenterY, 0);
  collarSleeve.castShadow = true;
  group.add(collarSleeve);

  // Faceted octagonal spray turret tip (oriented along -X)
  const turretGeo = addGeo(new THREE.LatheGeometry(turretPts, 8, -Math.PI, Math.PI * 2));
  turretGeo.rotateZ(Math.PI / 2);
  const turretMesh = new THREE.Mesh(turretGeo, closureMat);
  turretMesh.position.set(nozzleX + sleeveLen * 0.55, turretCenterY, 0);
  turretMesh.castShadow = true;
  turretMesh.receiveShadow = true;
  group.add(turretMesh);

  // Subtle top lock indicator ridge on turret dial
  const lugGeo = addGeo(
    new THREE.CapsuleGeometry(turretRadius * 0.14, turretLen * 0.48, 4, 8)
  );
  lugGeo.rotateZ(Math.PI / 2);
  const lugMesh = new THREE.Mesh(lugGeo, closureMat);
  lugMesh.position.set(nozzleX - turretLen * 0.36, turretCenterY + turretRadius * 0.92, 0);
  group.add(lugMesh);

  // Recessed dark atomizer cup & centered mist orifice pinhole
  const frontTipX = nozzleX + sleeveLen * 0.55 - (sleeveLen + turretLen);
  const cupGeo = addGeo(
    new THREE.CylinderGeometry(turretRadius * 0.44, turretRadius * 0.44, radius * 0.018, 20)
  );
  cupGeo.rotateZ(Math.PI / 2);
  const cupMesh = new THREE.Mesh(cupGeo, darkRecessMat);
  cupMesh.position.set(frontTipX + radius * 0.004, turretCenterY, 0);
  group.add(cupMesh);

  const pinHoleGeo = addGeo(
    new THREE.CylinderGeometry(turretRadius * 0.14, turretRadius * 0.14, radius * 0.022, 16)
  );
  pinHoleGeo.rotateZ(Math.PI / 2);
  const pinHoleMesh = new THREE.Mesh(pinHoleGeo, accentMat);
  pinHoleMesh.position.set(frontTipX + radius * 0.002, turretCenterY, 0);
  group.add(pinHoleMesh);

  return { group, topY: hoodPeakY + bevelR };
}

export interface BuildVesselOptions {
  isSoftwareGl?: boolean;
  maxAnisotropy?: number;
  pxPerMm?: number;
  patternImg?: HTMLImageElement | null;
  override?: BottleOverride;
}

/**
 * Constructs a composite 3–12 part PBR 3D bottle assembly grounded at bottom-center (0, 0, 0).
 */
export function buildThreeBottleVessel(
  bottle: BottleVariant,
  logoImg: HTMLImageElement | null,
  config: BrandConfig,
  adjustment: BottleAdjustment = DEFAULT_ADJUSTMENT,
  options?: BuildVesselOptions
): BuiltVesselResult {
  const isSoftwareGl = options?.isSoftwareGl ?? false;
  const maxAnisotropy = options?.maxAnisotropy ?? 4;
  const pxPerMm = options?.pxPerMm ?? 15.0;
  const override = options?.override;
  const silhouette = config.vesselSilhouette ?? 'atelier-taper';

  const sec = getVesselSectionMm(config.heightMm, config.widthMm, config.shoulderStyle);
  const radius = sec.radiusMm * MM_TO_UNIT;
  const heelH = sec.heelHeightMm * MM_TO_UNIT;
  const torsoTop =
    silhouette === 'cupertino-monolith'
      ? (sec.heelHeightMm + sec.torsoHeightMm + sec.shoulderHeightMm * 0.36) * MM_TO_UNIT
      : (sec.heelHeightMm + sec.torsoHeightMm) * MM_TO_UNIT;
  const neckBottom = sec.heightMm * MM_TO_UNIT;
  const neckH = clamp(radius * (silhouette === 'cupertino-monolith' ? 0.14 : 0.26), 0.04, 0.11);
  const neckTop = neckBottom + neckH;
  const neckR = clamp(radius * (silhouette === 'cupertino-monolith' ? 0.36 : 0.44), 0.105, 0.18);

  const disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: VesselTextureSet[];
  } = {
    geometries: [],
    materials: [],
    textures: [],
  };

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.materials.push(m);
    return m;
  };

  const root = new THREE.Group();
  root.name = `bottle-${bottle.id}`;

  const texSet = buildBottlePbrTextures(
    bottle,
    logoImg,
    options?.patternImg ?? null,
    config,
    adjustment,
    maxAnisotropy,
    pxPerMm,
    override?.patternMode
  );
  disposables.textures.push(texSet);

  const isGlass = config.vesselMaterial === 'architectural-glass';
  const bodyPts = buildBodyLathePoints(
    radius,
    heelH,
    torsoTop,
    neckBottom,
    neckTop,
    neckR,
    config.shoulderStyle,
    silhouette
  );

  const radialSegs = silhouette === 'oval-flask' || silhouette === 'stockholm-prism' ? 96 : 84;
  const sssIntensity = clamp(config.sssIntensity ?? 0.52, 0, 1);
  const dispersionStrength = clamp(config.dispersionStrength ?? 0.40, 0, 1);

  if (isGlass) {
    const isForest = bottle.tone === 'forest';
    const isSage = bottle.tone === 'sage';
    // 1. Inner Botanical Liquid Core (deep tinted core for legible typography & true dip-tube refraction look)
    const liquidTopY = heelH + (torsoTop - heelH) * 0.85;
    const liquidR = radius * 0.86;
    const liquidPts = [
      new THREE.Vector2(0.001, heelH * 1.15),
      new THREE.Vector2(liquidR * 0.90, heelH * 1.15),
      new THREE.Vector2(liquidR, heelH * 1.45),
      new THREE.Vector2(liquidR, liquidTopY),
      new THREE.Vector2(liquidR * 0.84, liquidTopY + radius * 0.05),
      new THREE.Vector2(0.001, liquidTopY + radius * 0.04),
    ];
    const liquidGeo = trackGeo(new THREE.LatheGeometry(liquidPts, 64, -Math.PI, Math.PI * 2));
    deformSilhouetteCrossSection(liquidGeo, silhouette, torsoTop, neckBottom);
    const liquidColor = isForest
      ? new THREE.Color(bottle.bodyHex).lerp(new THREE.Color('#0E1A12'), 0.25)
      : new THREE.Color(bottle.bodyHex).lerp(new THREE.Color('#8E826C'), 0.14);
    const liquidMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: liquidColor,
        roughness: 0.08 + sssIntensity * 0.10,
        metalness: 0.0,
        transparent: true,
        opacity: (isForest ? 0.64 : isSage ? 0.46 : 0.36) + sssIntensity * 0.06,
        ior: 1.33,
        clearcoat: 0.80,
        envMapIntensity: 0.85,
        depthWrite: false,
      })
    );
    const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
    liquidMesh.renderOrder = 2;
    root.add(liquidMesh);

    // 2. Curved Internal Dip Tube
    const tubeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, neckTop + 0.04, 0),
      new THREE.Vector3(radius * 0.05, neckBottom * 0.86, radius * 0.02),
      new THREE.Vector3(radius * 0.22, torsoTop * 0.45, radius * 0.04),
      new THREE.Vector3(radius * 0.36, heelH * 1.25, radius * 0.06),
    ]);
    const tubeGeo = trackGeo(new THREE.TubeGeometry(tubeCurve, 28, clamp(radius * 0.040, 0.011, 0.019), 14, false));
    const tubeMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#E0E6E2',
        roughness: 0.22,
        metalness: 0.0,
        transparent: true,
        opacity: 0.74,
        depthWrite: false,
      })
    );
    const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
    tubeMesh.renderOrder = 3;
    root.add(tubeMesh);

    // 3. Optical Glass Vessel Wall (native chromatic dispersion + subtle grazing spectral edge shimmer)
    const glassGeo = trackGeo(new THREE.LatheGeometry(bodyPts, radialSegs, -Math.PI, Math.PI * 2));
    deformSilhouetteCrossSection(glassGeo, silhouette, torsoTop, neckBottom);
    glassGeo.computeTangents();
    const glassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: isSoftwareGl ? new THREE.Color(bottle.bodyHex) : 0xffffff,
        roughness: 0.06 + sssIntensity * 0.08,
        metalness: 0.0,
        transmission: isSoftwareGl ? 0 : 0.89,
        transparent: true,
        opacity: isSoftwareGl ? (isForest ? 0.34 : 0.22) : 1,
        ior: 1.52,
        dispersion: dispersionStrength * 4.5,
        iridescence: dispersionStrength * 0.24,
        iridescenceIOR: 1.36,
        iridescenceThicknessMinimum: 190,
        iridescenceThicknessMaximum: 410,
        thickness: 0.42 + sssIntensity * 0.34,
        attenuationDistance: 1.45 - sssIntensity * 0.50,
        attenuationColor: new THREE.Color(bottle.bodyHex),
        sheen: sssIntensity * 0.28,
        sheenRoughness: 0.45,
        sheenColor: new THREE.Color(bottle.bodyHex).lerp(new THREE.Color('#FFFFFF'), 0.55),
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        specularIntensity: 1.0,
        envMapIntensity: 1.55,
        bumpMap: config.patternMode !== 'none' ? texSet.bumpMap : null,
        bumpScale: 0.008,
        depthWrite: false,
      })
    );
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    glassMesh.castShadow = true;
    glassMesh.receiveShadow = true;
    glassMesh.renderOrder = 4;
    root.add(glassMesh);

    // 4. Outer Cylindrical Silkscreen / Label Wrap
    const torsoH = torsoTop - heelH;
    const decalGeo = trackGeo(
      new THREE.CylinderGeometry(
        radius * 1.003,
        radius * 1.003,
        torsoH,
        radialSegs,
        8,
        true,
        -Math.PI,
        Math.PI * 2
      )
    );
    decalGeo.translate(0, heelH + torsoH * 0.5, 0);
    deformSilhouetteCrossSection(decalGeo, silhouette, torsoTop, neckBottom);
    decalGeo.computeTangents();
    const decalMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: texSet.albedoMap,
        roughnessMap: texSet.roughnessMap,
        metalnessMap: texSet.metalnessMap,
        bumpMap: texSet.bumpMap,
        bumpScale: 0.008,
        roughness: 1.0,
        metalness: 1.0,
        transparent: true,
        alphaTest: 0.02,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    const decalMesh = new THREE.Mesh(decalGeo, decalMat);
    decalMesh.renderOrder = 5;
    root.add(decalMesh);
  } else {
    // Opaque Seamless PBR Vessel Body (Matte Fiber, Brushed Aluminum, Satin Ceramic with SSS)
    const bodyGeo = trackGeo(new THREE.LatheGeometry(bodyPts, radialSegs, -Math.PI, Math.PI * 2));
    applyTorsoLinearUvs(bodyGeo, heelH, torsoTop);
    deformSilhouetteCrossSection(bodyGeo, silhouette, torsoTop, neckBottom);

    const isMetal = config.vesselMaterial === 'brushed-aluminum';
    const isCeramic = config.vesselMaterial === 'satin-ceramic';
    const bodyMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: texSet.albedoMap,
        roughnessMap: texSet.roughnessMap,
        metalnessMap: texSet.metalnessMap,
        bumpMap: texSet.bumpMap,
        bumpScale: config.patternMode === 'fluted' ? 0.016 : isMetal ? 0.012 : 0.009,
        roughness: 1.0,
        metalness: 1.0,
        clearcoat: isCeramic ? 0.58 : isMetal ? 0.18 : 0.05,
        clearcoatRoughness: isCeramic ? 0.19 : 0.32,
        specularIntensity: isCeramic ? 0.92 : isMetal ? 1.0 : 0.65,
        envMapIntensity: isMetal ? 1.18 : isCeramic ? 0.86 : 0.48,
      })
    );
    if (!isMetal) {
      applyCeramicSssMaterialTuning(
        bodyMat,
        bottle.bodyHex,
        sssIntensity,
        config.studioLightAngleDeg ?? 32,
        isCeramic
      );
    }
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    root.add(bodyMesh);
  }

  // 5. Closure & Split Collar Accent Assembly
  const closurePbr = resolveClosurePbr(bottle, config.vesselMaterial, config.closureMaterial);
  const collarPbr = resolveCollarRingPbr(config.collarAccent ?? 'match', closurePbr);

  const closureMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: closurePbr.color,
      roughness: closurePbr.roughness,
      metalness: closurePbr.metalness,
      clearcoat: closurePbr.clearcoat,
      envMapIntensity: closurePbr.metalness > 0.5 ? 0.92 : 0.58,
    })
  );
  const accentMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: collarPbr.color,
      roughness: collarPbr.roughness,
      metalness: collarPbr.metalness,
      clearcoat: collarPbr.clearcoat,
      envMapIntensity: collarPbr.metalness > 0.5 ? 1.15 : 0.65,
    })
  );
  const darkRecessMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#111311',
      roughness: 0.72,
      metalness: 0.05,
    })
  );

  const closureRes = buildClosureAssembly(
    bottle.closureType,
    radius,
    neckR,
    neckTop,
    silhouette,
    closureMat,
    accentMat,
    darkRecessMat,
    disposables
  );
  root.add(closureRes.group);

  return {
    group: root,
    totalHeightUnits: closureRes.topY,
    bodyRadiusUnits: radius,
    bodyHeightUnits: neckBottom,
    dispose: () => {
      disposables.geometries.forEach((g) => g.dispose());
      disposables.materials.forEach((m) => m.dispose());
      disposables.textures.forEach((t) => t.dispose());
    },
  };
}
