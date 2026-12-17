import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DRAG_ROT_Y_PER_PX,
  DRAG_ROT_X_PER_PX,
  ROT_X_MIN,
  ROT_X_MAX,
  dragToRotation,
} from '../../web/js/rotation.js';

const visualPitch = (flip, rotX) => (flip ? -rotX : rotX);

test('drag maps screen right/down to tree yaw/pitch when not flipped', () => {
  const r = dragToRotation({ dx: 100, dy: 50, flip: false, rotX: 0.02 });
  assert.equal(r.dRotY, 100 * DRAG_ROT_Y_PER_PX);
  assert.equal(r.rotX, 0.02 + 50 * DRAG_ROT_X_PER_PX);
});

test('flip reverses drag yaw and pitch so visual direction still follows the finger', () => {
  const normal = dragToRotation({ dx: 100, dy: 50, flip: false, rotX: 0.02 });
  const flipped = dragToRotation({ dx: 100, dy: 50, flip: true, rotX: 0.02 });
  assert.equal(flipped.dRotY, -normal.dRotY);
  assert.equal(flipped.rotX, 0.02 - 50 * DRAG_ROT_X_PER_PX);
  const normalVisualDelta = visualPitch(false, normal.rotX) - visualPitch(false, 0.02);
  const flippedVisualDelta = visualPitch(true, flipped.rotX) - visualPitch(true, 0.02);
  assert.ok(Math.abs(normalVisualDelta - flippedVisualDelta) < 1e-12);
});

test('drag clamps world pitch so the visual pitch range is identical in both orientations', () => {
  for (const flip of [false, true]) {
    const down = dragToRotation({ dx: 0, dy: 5000, flip, rotX: 0.02 });
    const up = dragToRotation({ dx: 0, dy: -5000, flip, rotX: 0.02 });
    assert.equal(visualPitch(flip, down.rotX), ROT_X_MAX, `visual max for flip=${flip}`);
    assert.equal(visualPitch(flip, up.rotX), ROT_X_MIN, `visual min for flip=${flip}`);
  }
  assert.equal(dragToRotation({ dx: 0, dy: 5000, flip: true, rotX: 0.02 }).rotX, -ROT_X_MAX);
});
