import assert from 'node:assert/strict';
import test from 'node:test';
import { WORLD_HEIGHT, WORLD_WIDTH } from '../parkWorld';
import { clampScreenProjection, groundHeightAt, to2D, to3D } from './world3d';

test('to3D and to2D roundtrip accurately around world center and corners', () => {
  const center3d = to3D(WORLD_WIDTH / 2, WORLD_HEIGHT / 2);
  assert.equal(center3d.x, 0);
  assert.equal(center3d.z, 0);

  const sample2d = { x: 1365, y: 540 };
  const p3 = to3D(sample2d.x, sample2d.y);
  const back = to2D(p3.x, p3.z);
  assert.ok(Math.abs(back.x - sample2d.x) < 1e-6);
  assert.ok(Math.abs(back.y - sample2d.y) < 1e-6);
});

test('groundHeightAt stays flat inside playable arena and rises smoothly outside', () => {
  assert.equal(groundHeightAt(0, 0), 0);
  assert.equal(groundHeightAt(-40, 25), 0);
  assert.ok(groundHeightAt(95, 0) > 1.5);
  assert.ok(groundHeightAt(0, -80) > 1.5);
});

test('clampScreenProjection rejects behind-camera NDC coordinates', () => {
  const behind = clampScreenProjection(0, 0, 1.2, 1440, 900);
  assert.equal(behind.visible, false);

  const center = clampScreenProjection(0, 0, 0.4, 1440, 900);
  assert.equal(center.visible, true);
  assert.equal(center.x, 720);
  assert.equal(center.y, 450);
});
