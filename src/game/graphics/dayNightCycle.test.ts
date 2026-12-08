import assert from 'node:assert/strict';
import test from 'node:test';
import { getParkTheme } from '../../themes/activeTheme';
import {
  computeDayNightState,
  formatTimeOfDayClock,
  getDayNightPhase,
  getNextDayNightPresetTime,
  normalizeTimeOfDay,
} from './dayNightCycle';

test('normalizeTimeOfDay wraps negative and overflow values into [0, 1)', () => {
  assert.ok(Math.abs(normalizeTimeOfDay(1.25) - 0.25) < 1e-6);
  assert.ok(Math.abs(normalizeTimeOfDay(-0.25) - 0.75) < 1e-6);
  assert.equal(normalizeTimeOfDay(Number.NaN), 0.42);
});

test('formatTimeOfDayClock formats midnight, noon, and dusk accurately', () => {
  assert.equal(formatTimeOfDayClock(0), '00:00');
  assert.equal(formatTimeOfDayClock(0.5), '12:00');
  assert.equal(formatTimeOfDayClock(0.75), '18:00');
  assert.equal(formatTimeOfDayClock(0.25), '06:00');
});

test('computeDayNightState differentiates bright day, twilight, and starry night and adapts to theme', () => {
  const noon = computeDayNightState(0.5);
  const dusk = computeDayNightState(0.75);
  const midnight = computeDayNightState(0.0);

  assert.equal(noon.phase, 'day');
  assert.equal(noon.nightFactor, 0);
  assert.equal(noon.starsOpacity, 0);
  assert.ok(noon.sunIntensity > 1.7);

  assert.equal(dusk.phase, 'dusk');
  assert.ok(dusk.twilightFactor > 0.85);
  assert.ok(dusk.lanternGlow > 0.5);

  assert.equal(midnight.phase, 'night');
  assert.equal(midnight.nightFactor, 1);
  assert.equal(midnight.starsOpacity, 1);
  assert.ok(midnight.lanternGlow > 0.9);
  assert.ok(midnight.sunIntensity < noon.sunIntensity);
  assert.ok(midnight.sunIntensity >= 0.55);

  const springNoon = computeDayNightState(0.5, getParkTheme('printemps'));
  assert.equal(springNoon.phaseLabel, 'Jour fleuri');
  assert.notEqual(springNoon.skyColorHex, noon.skyColorHex);
});

test('getNextDayNightPresetTime cycles cleanly through all 4 phases', () => {
  assert.equal(getDayNightPhase(getNextDayNightPresetTime(0.42)).phase, 'dusk');
  const t1 = getNextDayNightPresetTime(0.48); // from day -> dusk
  assert.equal(getDayNightPhase(t1).phase, 'dusk');
  const t2 = getNextDayNightPresetTime(t1); // dusk -> night
  assert.equal(getDayNightPhase(t2).phase, 'night');
  const t3 = getNextDayNightPresetTime(t2); // night -> dawn
  assert.equal(getDayNightPhase(t3).phase, 'dawn');
  const t4 = getNextDayNightPresetTime(t3); // dawn -> day
  assert.equal(getDayNightPhase(t4).phase, 'day');
});
