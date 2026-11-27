import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTTLE_VARIANTS } from '../data/bottles';
import {
  computeParametricBounds,
  computePlacementMetrics,
  createCustomBottle,
  DEFAULT_ADJUSTMENT,
  DEFAULT_BRAND_CONFIG,
  DEFAULT_TRANSFORM,
  EXPORT_DIMENSIONS,
  inferBottleTone,
  resolveInkStyle,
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

test('default export preset targets 4K UHD resolution preserving studio aspect ratio', () => {
  assert.equal(DEFAULT_BRAND_CONFIG.exportResolution, '4k');
  assert.equal(DEFAULT_BRAND_CONFIG.exportBackground, 'studio');
  const dims4k = EXPORT_DIMENSIONS['4k'];
  assert.equal(dims4k.height, 3840);
  assert.ok(dims4k.width >= 2868);
  const ratio4k = dims4k.width / dims4k.height;
  const ratioBase = 896 / 1200;
  assert.ok(Math.abs(ratio4k - ratioBase) < 0.001);
});

test('pattern defaults to off and studio transform defaults to upright zeroed pose', () => {
  assert.equal(DEFAULT_BRAND_CONFIG.patternMode, 'none');
  assert.equal(DEFAULT_BRAND_CONFIG.studioBackdrop, 'minimal');
  assert.equal(DEFAULT_BRAND_CONFIG.studioEffect, 'soft');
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

test('3D yaw foreshortens and shifts branding lockup across curved cylinder', () => {
  const bottle = BOTTLE_VARIANTS[0];
  const center = computePlacementMetrics(bottle.bounds, bottle.tone, DEFAULT_BRAND_CONFIG);
  const turnedRight = computePlacementMetrics(
    bottle.bounds,
    bottle.tone,
    DEFAULT_BRAND_CONFIG,
    DEFAULT_ADJUSTMENT,
    896 / 1200,
    28
  );

  assert.ok(turnedRight.titleAnchor.centerX > center.titleAnchor.centerX);
  assert.ok(turnedRight.logoRect.width < center.logoRect.width);
});
