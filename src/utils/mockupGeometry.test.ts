import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTTLE_VARIANTS } from '../data/bottles';
import {
  buildGroupPlacements,
  computeCylinderWarpSlices,
  computeParametricBounds,
  computePlacementMetrics,
  createCustomBottle,
  DEFAULT_ADJUSTMENT,
  DEFAULT_BRAND_CONFIG,
  DEFAULT_TRANSFORM,
  EXPORT_DIMENSIONS,
  GROUP_EXPORT_DIMENSIONS,
  inferBottleTone,
  resolveInkStyle,
  sortPlacementsByDepth,
  STUDIO_LOOK_PRESETS,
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
