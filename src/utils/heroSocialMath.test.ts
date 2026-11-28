import test from 'node:test';
import assert from 'node:assert/strict';
import { BOTTLE_VARIANTS } from '../data/bottles';
import {
  computeCoverCropRect,
  computeHeroBottleInstances,
  DEFAULT_HERO_STAGE_CONFIG,
  getHeroExportDimensions,
  inpaintRgbaWithMask,
} from './heroSocialMath';

test('hero & social aspect dimensions scale accurately for 2K, 4K, and 6K', () => {
  const hero4k = getHeroExportDimensions('16:9', '4k');
  assert.equal(hero4k.width, 3840);
  assert.equal(hero4k.height, 2160);

  const portrait4k = getHeroExportDimensions('4:5', '4k');
  assert.equal(portrait4k.width, 2400);
  assert.equal(portrait4k.height, 3000);

  const story6k = getHeroExportDimensions('9:16', '6k');
  assert.equal(story6k.width, 2880);
  assert.equal(story6k.height, 5120);

  const hero8k = getHeroExportDimensions('16:9', '8k');
  assert.equal(hero8k.width, 7680);
  assert.equal(hero8k.height, 4320);

  assert.equal(DEFAULT_HERO_STAGE_CONFIG.sceneId, '3d-plaster-oak');
});

test('computeHeroBottleInstances orders trio with selected bottle centered forward', () => {
  const trio = computeHeroBottleInstances(BOTTLE_VARIANTS, BOTTLE_VARIANTS[2].id, {
    ...DEFAULT_HERO_STAGE_CONFIG,
    bottleMode: 'trio',
    anchorX: 0.65,
  });

  assert.equal(trio.length, 3);
  const centerHero = trio.find((i) => Math.abs(i.x - 0.65) < 0.001);
  assert.ok(centerHero);
  assert.equal(centerHero.bottle.id, BOTTLE_VARIANTS[2].id);
  assert.ok(centerHero.zScale >= 1.0);
});

test('computeHeroBottleInstances compresses horizontal spread on 9:16 portrait vs 16:9', () => {
  const wide = computeHeroBottleInstances(BOTTLE_VARIANTS, BOTTLE_VARIANTS[0].id, {
    ...DEFAULT_HERO_STAGE_CONFIG,
    aspectRatio: '16:9',
    bottleMode: 'trio',
    anchorX: 0.5,
  });
  const portrait = computeHeroBottleInstances(BOTTLE_VARIANTS, BOTTLE_VARIANTS[0].id, {
    ...DEFAULT_HERO_STAGE_CONFIG,
    aspectRatio: '9:16',
    bottleMode: 'trio',
    anchorX: 0.5,
  });

  const wideSpan = Math.max(...wide.map((i) => i.x)) - Math.min(...wide.map((i) => i.x));
  const portraitSpan = Math.max(...portrait.map((i) => i.x)) - Math.min(...portrait.map((i) => i.x));
  assert.ok(portraitSpan < wideSpan);
});

test('computeCoverCropRect keeps source crop inside image bounds with zoom and pan', () => {
  const crop = computeCoverCropRect(1920, 1080, 1080, 1350, 1.4, 0.5, -0.5);
  assert.ok(crop.sx >= 0 && crop.sx + crop.sw <= 1920 + 0.01);
  assert.ok(crop.sy >= 0 && crop.sy + crop.sh <= 1080 + 0.01);
  assert.ok(Math.abs(crop.sw / crop.sh - 1080 / 1350) < 0.01);
});

test('inpaintRgbaWithMask cleanly replaces dark center blotch with surrounding stone color', () => {
  const w = 16;
  const h = 16;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const mask = new Uint8ClampedArray(w * h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const p = idx * 4;
      const inObject = x >= 6 && x <= 9 && y >= 6 && y <= 9;
      rgba[p] = inObject ? 10 : 210;
      rgba[p + 1] = inObject ? 12 : 202;
      rgba[p + 2] = inObject ? 10 : 190;
      rgba[p + 3] = 255;
      mask[idx] = inObject ? 255 : 0;
    }
  }

  const cleaned = inpaintRgbaWithMask(rgba, mask, w, h, 10);
  const centerIdx = (7 * w + 7) * 4;
  assert.ok(cleaned[centerIdx] > 190, `expected cleaned red > 190, got ${cleaned[centerIdx]}`);
  assert.ok(cleaned[centerIdx + 1] > 185);
  assert.ok(cleaned[centerIdx + 2] > 175);
  // Corner unmasked pixel must remain untouched
  assert.equal(cleaned[0], 210);
});
