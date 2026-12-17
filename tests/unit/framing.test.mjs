import test from 'node:test';
import assert from 'node:assert/strict';
import { computeFraming, projectPoint, TREE_BASE_Y, TREE_TOP_Y } from '../../web/js/framing.js';

test('portrait 20:9 framing keeps tree+star at ~85% of the screen height', () => {
  const f = computeFraming(9 / 20);
  assert.ok(f.heightFraction > 0.83 && f.heightFraction < 0.85, `height=${f.heightFraction}`);
  assert.ok(f.topFraction > 0.075 && f.topFraction < 0.095, `top=${f.topFraction}`);
  assert.ok(f.bottomFraction > 0.915 && f.bottomFraction < 0.935, `bottom=${f.bottomFraction}`);
  assert.ok(f.distance > 20 && f.distance < 27, `distance=${f.distance}`);
  assert.ok(f.lookAtY > 2.45 && f.lookAtY < 3.4, `lookAtY=${f.lookAtY}`);
});

test('tall phone aspect 9:19.5 and 20:9 produce the same vertical framing', () => {
  const a = computeFraming(20 / 9);
  const b = computeFraming(1080 / 2400);
  assert.ok(Math.abs(a.heightFraction - b.heightFraction) < 0.005);
  assert.ok(Math.abs(a.distance - b.distance) < 0.05);
});

test('tree base width fits inside a desktop viewport; portrait base edge may crop slightly', () => {
  const desktop = computeFraming(16 / 9);
  assert.ok(desktop.baseEdgeNdcX < 1, `desktop base edge=${desktop.baseEdgeNdcX}`);
  const portrait = computeFraming(9 / 20);
  assert.ok(portrait.baseEdgeNdcX < 1.3, `portrait base edge=${portrait.baseEdgeNdcX}`);
});

test('projectPoint is consistent with computeFraming fractions', () => {
  const f = computeFraming(9 / 20);
  const top = projectPoint({ x: 0, y: TREE_TOP_Y, z: 0 }, f.distance, f.lookAtY, f.aspect);
  const base = projectPoint({ x: 0, y: TREE_BASE_Y, z: 0 }, f.distance, f.lookAtY, f.aspect);
  assert.ok(Math.abs(top.screenY - f.topFraction) < 1e-9);
  assert.ok(Math.abs(base.screenY - f.bottomFraction) < 1e-9);
  assert.ok(Math.abs(top.screenX - 0.5) < 1e-9);
  assert.ok(Math.abs(base.screenX - 0.5) < 1e-9);
});

test('invalid aspect falls back safely to 20:9', () => {
  const fallback = computeFraming(0);
  const valid = computeFraming(9 / 20);
  assert.ok(Math.abs(fallback.distance - valid.distance) < 1e-6);
});
