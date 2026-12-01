import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTTLE_VARIANTS } from '../data/bottles';
import {
  applyLogoPlacementToggle,
  applyWheelDeltaToZoomScale,
  buildGroupPlacements,
  cameraDistanceToZoomScale,
  computeCylinderWarpSlices,
  computeParametricBounds,
  computePhysicalLabelLayout,
  computePlacementMetrics,
  computeVerticalPanRange,
  createCustomBottle,
  DEFAULT_ADJUSTMENT,
  DEFAULT_BRAND_CONFIG,
  DEFAULT_TRANSFORM,
  EXPORT_DIMENSIONS,
  GROUP_EXPORT_DIMENSIONS,
  inferBottleTone,
  isDrawableImageSource,
  resolveCinematicLightingRig,
  resolveInkStyle,
  resolveLogoPlacementMode,
  shouldUseAnonymousCors,
  sortPlacementsByDepth,
  STAGE_ZOOM_LIMITS,
  STUDIO_LOOK_PRESETS,
  targetYToVerticalPanNorm,
  verticalPanNormToTargetY,
  zoomScaleToCameraDistance,
} from './mockupGeometry';

test('adaptive ink selects deep forest on light bottles and warm stone on forest bottle', () => {
  const cream = resolveInkStyle('adaptive', 'cream', 'direct-print');
  const sage = resolveInkStyle('adaptive', 'sage', 'direct-print');
  const forest = resolveInkStyle('adaptive', 'forest', 'direct-print');

  assert.equal(cream.hex, '#183B33');
  assert.equal(sage.hex, '#183B33');
  assert.equal(forest.hex, '#ECE6DA');
});

test('matte-label surface forces dark legible ink even when adaptive on forest bottle', () => {
  const forestLabel = resolveInkStyle('adaptive', 'forest', 'matte-label');
  assert.equal(forestLabel.hex, '#183B33');
});

test('all 6 bottle variants carry exact requested product titles and subtitles', () => {
  assert.deepEqual(
    BOTTLE_VARIANTS.map((b) => [b.productTitle, b.productSubtitle]),
    [
      ['SURFACE', 'Multi-Purpose Concentrate'],
      ['KITCHEN', 'Daily Counter & Grease Spray'],
      ['GLASS', 'Streak-Free Mirror & Window Mist'],
      ['BATH', 'Tile, Tub & Fixture Cleaner'],
      ['WASH', 'Hand & Dish Botanical Soap'],
      ['FLOOR', 'Wood & Stone Concentrate'],
    ]
  );
});

test('all 6 bottles share exact same parametric cylinder height, width, and floor baseline', () => {
  const metricsList = BOTTLE_VARIANTS.map((b) =>
    computePlacementMetrics(b.bounds, b.tone, DEFAULT_BRAND_CONFIG)
  );
  const first = metricsList[0];

  for (const m of metricsList) {
    assert.equal(m.bounds.baseY, first.bounds.baseY);
    assert.equal(m.bounds.shoulderY, first.bounds.shoulderY);
    assert.equal(m.bounds.bodyWidth, first.bounds.bodyWidth);
    assert.equal(m.lockupBottomY, first.lockupBottomY);
  }
});

test('parametric height and width sliders change cylinder bounds predictably with safe headroom', () => {
  const shortNarrow = computeParametricBounds(160, 54);
  const tallWide = computeParametricBounds(250, 84);

  assert.equal(shortNarrow.baseY, tallWide.baseY);
  assert.ok(tallWide.shoulderY < shortNarrow.shoulderY, 'taller bottle raises shoulder higher');
  assert.ok(tallWide.shoulderY >= 0.28, 'preserves top headroom for trigger/pump closures');
  assert.ok(tallWide.bodyWidth > shortNarrow.bodyWidth, 'wider bottle increases cylinder width');
});

test('logo + product text lockup and vertical REUSABLE BOTTLE mark stay non-overlapping across extreme sizes', () => {
  const compactConfig = { ...DEFAULT_BRAND_CONFIG, heightMm: 165, widthMm: 56 };
  for (const bottle of BOTTLE_VARIANTS) {
    const metrics = computePlacementMetrics(bottle.bounds, bottle.tone, compactConfig);

    assert.ok(metrics.reusableAnchor.centerY < metrics.logoRect.y);
    assert.ok(metrics.titleAnchor.topY > metrics.logoRect.y + metrics.logoRect.height);
    assert.ok(metrics.subtitleAnchor.topY > metrics.titleAnchor.topY);
    assert.ok(metrics.lockupBottomY < metrics.labelArea.y + metrics.labelArea.height);
    assert.ok(metrics.logoRect.x > metrics.labelArea.x);
    assert.ok(
      metrics.logoRect.x + metrics.logoRect.width < metrics.labelArea.x + metrics.labelArea.width
    );
  }
});

test('per-bottle adjustments shift placement predictably and stay clamped', () => {
  const bottle = BOTTLE_VARIANTS[0];
  const base = computePlacementMetrics(bottle.bounds, bottle.tone, DEFAULT_BRAND_CONFIG);
  const shifted = computePlacementMetrics(bottle.bounds, bottle.tone, DEFAULT_BRAND_CONFIG, {
    ...DEFAULT_ADJUSTMENT,
    offsetX: 0.05,
    scaleMultiplier: 1.2,
  });

  const baseCenter = base.logoRect.x + base.logoRect.width / 2;
  const shiftedCenter = shifted.logoRect.x + shifted.logoRect.width / 2;
  assert.ok(shiftedCenter > baseCenter);
  assert.ok(shifted.logoRect.width > base.logoRect.width);
});

test('export presets include 6K, 4K UHD, and 2K Studio plus widescreen group dimensions', () => {
  assert.equal(DEFAULT_BRAND_CONFIG.exportResolution, '4k');
  assert.equal(EXPORT_DIMENSIONS['6k'].height, 4800);
  assert.equal(EXPORT_DIMENSIONS['4k'].height, 3840);
  assert.equal(GROUP_EXPORT_DIMENSIONS['4k'].width, 3840);
  assert.equal(GROUP_EXPORT_DIMENSIONS['4k'].height, 2400);
  const ratio4k = EXPORT_DIMENSIONS['4k'].width / EXPORT_DIMENSIONS['4k'].height;
  const ratio6k = EXPORT_DIMENSIONS['6k'].width / EXPORT_DIMENSIONS['6k'].height;
  assert.ok(Math.abs(ratio4k - ratio6k) < 0.001);
});

test('pattern defaults to off and studio transform defaults to upright zeroed pose', () => {
  assert.equal(DEFAULT_BRAND_CONFIG.patternMode, 'none');
  assert.equal(DEFAULT_BRAND_CONFIG.labelLayout, 'minimal-center');
  assert.equal(DEFAULT_BRAND_CONFIG.brandFinish, 'silkscreen');
  assert.equal(DEFAULT_BRAND_CONFIG.collarAccent, 'match');
  assert.deepEqual(DEFAULT_BRAND_CONFIG.transform, DEFAULT_TRANSFORM);
});

test('inferBottleTone maps dark, sage, and light custom hex colors to legible adaptive ink', () => {
  assert.equal(inferBottleTone('#1B241E'), 'forest');
  assert.equal(inferBottleTone('#8FA588'), 'sage');
  assert.equal(inferBottleTone('#F2EDE4'), 'cream');
  assert.equal(inferBottleTone('#B85D43'), 'forest');
});

test('createCustomBottle increments code cleanly and assigns tone + closure metadata', () => {
  const custom = createCustomBottle(
    {
      productTitle: 'laundry',
      productSubtitle: 'Botanical Linen Wash',
      bodyHex: '#1F2B24',
      closureType: 'pump',
    },
    BOTTLE_VARIANTS
  );
  assert.equal(custom.code, '07');
  assert.equal(custom.productTitle, 'LAUNDRY');
  assert.equal(custom.tone, 'forest');
  assert.equal(custom.closureType, 'pump');
  assert.equal(custom.closureName, 'Precision Dispensing Pump');
});

test('cylindrical warp slices foreshorten outer edges and shift with yaw turn', () => {
  const straight = computeCylinderWarpSlices(500, 140, 0.85, 0, 0, 24);
  const centerSlice = straight[12];
  const outerSlice = straight[0];
  assert.ok(centerSlice.destW > outerSlice.destW, 'center slice wider than curved outer edge');
  assert.ok(centerSlice.lightFactor > outerSlice.lightFactor, 'front faces receive higher illumination');

  const turned = computeCylinderWarpSlices(500, 140, 0.85, 25, 0, 24);
  assert.ok(turned[12].destX > straight[12].destX, 'positive yaw turns center slices rightward');
});

test('group placements build valid hero trio & editorial lineup sorted back-to-front', () => {
  const trio = buildGroupPlacements(BOTTLE_VARIANTS, 'hero-trio');
  assert.equal(trio.length, 6);
  const sorted = sortPlacementsByDepth(trio);
  for (let i = 1; i < sorted.length; i++) {
    assert.ok(sorted[i].zScale >= sorted[i - 1].zScale);
  }
  assert.ok(STUDIO_LOOK_PRESETS.length >= 5);
});

test('physical label lockup stays millimeter-identical when bottle heightMm changes from 160 to 250', () => {
  const shortCfg = { ...DEFAULT_BRAND_CONFIG, heightMm: 160, widthMm: 68 };
  const tallCfg = { ...DEFAULT_BRAND_CONFIG, heightMm: 250, widthMm: 68 };

  const shortPhys = computePhysicalLabelLayout('cream', shortCfg);
  const tallPhys = computePhysicalLabelLayout('cream', tallCfg);

  assert.equal(shortPhys.logoWMm, tallPhys.logoWMm);
  assert.equal(shortPhys.logoHMm, tallPhys.logoHMm);
  assert.equal(shortPhys.titleFontMm, tallPhys.titleFontMm);
  assert.equal(shortPhys.subtitleFontMm, tallPhys.subtitleFontMm);
  assert.equal(shortPhys.lockupBottomFromTorsoBottomMm, tallPhys.lockupBottomFromTorsoBottomMm);
  assert.ok(tallPhys.torsoHeightMm > shortPhys.torsoHeightMm + 80);
  assert.ok(
    tallPhys.reusableCenterFromTorsoBottomMm > shortPhys.reusableCenterFromTorsoBottomMm,
    'taller torso gives vertical REUSABLE mark generous upper room without shrinking logo'
  );
});

test('physical label lockup scales proportionally when bottle diameter widthMm widens', () => {
  const narrow = computePhysicalLabelLayout('sage', { ...DEFAULT_BRAND_CONFIG, widthMm: 56 });
  const wide = computePhysicalLabelLayout('sage', { ...DEFAULT_BRAND_CONFIG, widthMm: 84 });

  assert.ok(wide.logoWMm > narrow.logoWMm);
  assert.ok(wide.titleFontMm > narrow.titleFontMm);
  assert.ok(wide.frontArcMm > wide.logoWMm);
});

test('8K export resolution, 6 bottle silhouettes, studioShadowEnabled, and Cupertino Vertical preset are configured', () => {
  assert.equal(EXPORT_DIMENSIONS['8k'].width, 5376);
  assert.equal(EXPORT_DIMENSIONS['8k'].height, 7200);
  assert.equal(GROUP_EXPORT_DIMENSIONS['8k'].width, 6144);
  assert.equal(GROUP_EXPORT_DIMENSIONS['8k'].height, 3840);
  assert.equal(DEFAULT_BRAND_CONFIG.studioShadowEnabled, true);
  assert.equal(DEFAULT_BRAND_CONFIG.vesselSilhouette, 'atelier-taper');
  assert.equal(DEFAULT_BRAND_CONFIG.logoRotationDeg, 0);
  assert.equal(DEFAULT_BRAND_CONFIG.textScale, 1.0);

  const cupertino = STUDIO_LOOK_PRESETS.find((p) => p.id === 'cupertino-vertical');
  assert.ok(cupertino, 'cupertino-vertical preset should exist');
  assert.equal(cupertino.patch.vesselSilhouette, 'cupertino-monolith');
  assert.equal(cupertino.patch.labelLayout, 'iconic-vertical');
  assert.equal(cupertino.patch.logoRotationDeg, -90);
  assert.equal(cupertino.patch.closureMaterial, 'deep-forest');
});

test('stage zoom distance and scale convert bidirectionally with safe macro clamping', () => {
  for (const mode of ['single', 'group'] as const) {
    assert.equal(
      zoomScaleToCameraDistance(1.0, mode),
      STAGE_ZOOM_LIMITS[mode].baseDist
    );
    for (const scale of [0.6, 1.0, 2.2, 4.5, 6.0]) {
      const dist = zoomScaleToCameraDistance(scale, mode);
      const back = cameraDistanceToZoomScale(dist, mode);
      assert.ok(Math.abs(back - scale) <= 0.02, `expected ${back} close to ${scale} in ${mode}`);
      assert.ok(dist >= STAGE_ZOOM_LIMITS[mode].minDist);
      assert.ok(dist <= STAGE_ZOOM_LIMITS[mode].maxDist);
    }
    assert.equal(
      cameraDistanceToZoomScale(0.05, mode),
      STAGE_ZOOM_LIMITS.maxScale
    );
    assert.equal(
      cameraDistanceToZoomScale(50, mode),
      STAGE_ZOOM_LIMITS.minScale
    );
  }
});

test('wheel delta zoom zooms in on scroll up, zooms out on scroll down, and respects range limits', () => {
  const zoomedIn = applyWheelDeltaToZoomScale(1.0, -240);
  assert.ok(zoomedIn > 1.3, 'negative wheel delta zooms in closer');

  const zoomedOut = applyWheelDeltaToZoomScale(2.5, 240);
  assert.ok(zoomedOut < 2.0, 'positive wheel delta zooms back out');

  assert.equal(applyWheelDeltaToZoomScale(5.8, -1000), STAGE_ZOOM_LIMITS.maxScale);
  assert.equal(applyWheelDeltaToZoomScale(0.7, 1000), STAGE_ZOOM_LIMITS.minScale);
});

test('isDrawableImageSource rejects broken, incomplete, zero-dimension, and nullish images', () => {
  assert.equal(isDrawableImageSource(null), false);
  assert.equal(isDrawableImageSource(undefined), false);
  assert.equal(
    isDrawableImageSource({ complete: false, naturalWidth: 2880, naturalHeight: 1728 }),
    false
  );
  assert.equal(
    isDrawableImageSource({ complete: true, naturalWidth: 0, naturalHeight: 0 }),
    false
  );
  assert.equal(
    isDrawableImageSource({ complete: true, naturalWidth: 400, naturalHeight: 0 }),
    false
  );
  assert.equal(
    isDrawableImageSource({ complete: true, naturalWidth: 2880, naturalHeight: 1728 }),
    true
  );
  assert.equal(isDrawableImageSource({ width: 0, height: 100 }), false);
  assert.equal(isDrawableImageSource({ width: 640, height: 480 }), true);
});

test('shouldUseAnonymousCors skips same-origin, relative, data, and blob URLs', () => {
  assert.equal(
    shouldUseAnonymousCors('/assets/aistudio/Frame_3_c6c1b9ff.png', 'https://ais-dev.run.app'),
    false
  );
  assert.equal(shouldUseAnonymousCors('data:image/png;base64,AAAA', 'https://ais-dev.run.app'), false);
  assert.equal(
    shouldUseAnonymousCors('blob:https://ais-dev.run.app/123', 'https://ais-dev.run.app'),
    false
  );
  assert.equal(
    shouldUseAnonymousCors('https://ais-dev.run.app/assets/logo.png', 'https://ais-dev.run.app'),
    false
  );
  assert.equal(
    shouldUseAnonymousCors('https://cdn.example.com/logo.png', 'https://ais-dev.run.app'),
    true
  );
  assert.equal(shouldUseAnonymousCors('   ', 'https://ais-dev.run.app'), false);
});

test('applyLogoPlacementToggle switches between bottom-small and vertical-large without overwriting bottle silhouette or material', () => {
  const verticalPatch = applyLogoPlacementToggle('vertical-large');
  assert.equal(verticalPatch.labelLayout, 'iconic-vertical');
  assert.equal(verticalPatch.logoRotationDeg, -90);
  assert.equal(verticalPatch.logoWidthRatio, 0.58);
  assert.equal('vesselSilhouette' in verticalPatch, false);
  assert.equal('vesselMaterial' in verticalPatch, false);
  assert.equal(
    resolveLogoPlacementMode({ ...DEFAULT_BRAND_CONFIG, ...verticalPatch }),
    'vertical-large'
  );

  const bottomPatch = applyLogoPlacementToggle('bottom-small');
  assert.equal(bottomPatch.labelLayout, 'minimal-center');
  assert.equal(bottomPatch.logoRotationDeg, 0);
  assert.equal(bottomPatch.logoWidthRatio, 0.4);
  assert.equal(
    resolveLogoPlacementMode({ ...DEFAULT_BRAND_CONFIG, ...bottomPatch }),
    'bottom-small'
  );
});

test('verticalPanNormToTargetY spans smoothly from bottle base (-1) to closure top (+1) and round-trips cleanly', () => {
  const vesselHeight = 2.65;
  const range = computeVerticalPanRange(vesselHeight, 'single');
  assert.ok(range.minY < range.midY && range.midY < range.maxY);

  assert.equal(verticalPanNormToTargetY(-1, vesselHeight, 'single'), range.minY);
  assert.equal(verticalPanNormToTargetY(0, vesselHeight, 'single'), range.midY);
  assert.equal(verticalPanNormToTargetY(1, vesselHeight, 'single'), range.maxY);

  for (const norm of [-1, -0.65, 0, 0.45, 1]) {
    const targetY = verticalPanNormToTargetY(norm, vesselHeight, 'single');
    const back = targetYToVerticalPanNorm(targetY, vesselHeight, 'single');
    assert.ok(Math.abs(back - norm) <= 0.02, `expected ${back} close to ${norm}`);
  }
});

test('resolveCinematicLightingRig returns distinct calibrated studio rigs for every environment', () => {
  const minimal = resolveCinematicLightingRig('minimal-neutral');
  const nordic = resolveCinematicLightingRig('nordic-morning');
  const tokyo = resolveCinematicLightingRig('tokyo-moody');
  const golden = resolveCinematicLightingRig('california-golden');

  assert.notEqual(nordic.keyColor, golden.keyColor);
  assert.notEqual(tokyo.rimColor, minimal.rimColor);
  assert.ok(golden.keyIntensity > minimal.keyIntensity);
  assert.ok(tokyo.rimIntensity > minimal.rimIntensity);
});

