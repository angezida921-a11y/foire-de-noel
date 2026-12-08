import assert from 'node:assert/strict';
import test from 'node:test';
import { ACTIVE_PARK_THEME, ACTIVE_SEASON_ID, getParkTheme, PARK_THEMES } from './activeTheme';

test('all seasonal presets define valid dayNight stops covering [0, 1]', () => {
  for (const theme of Object.values(PARK_THEMES)) {
    assert.ok(theme.dayNight.stops.length >= 4, `${theme.id} needs >= 4 stops`);
    assert.equal(theme.dayNight.stops[0].t, 0);
    assert.equal(theme.dayNight.stops[theme.dayNight.stops.length - 1].t, 1);
    assert.ok(theme.foliage.centerpieceTiers.length >= 3);
    assert.ok(theme.foliage.giftBoxes.length >= 1);
  }
});

test('getParkTheme switches cleanly between Noel, Printemps, and Automne', () => {
  const noel = getParkTheme('noel');
  const printemps = getParkTheme('printemps');
  const automne = getParkTheme('automne');

  assert.equal(noel.architecture.showRoofSnowCap, true);
  assert.equal(printemps.architecture.showRoofSnowCap, false);
  assert.equal(automne.architecture.showRoofSnowCap, false);
  assert.notEqual(noel.ground.terrainAlbedoBase, printemps.ground.terrainAlbedoBase);
  assert.equal(ACTIVE_PARK_THEME.id, ACTIVE_SEASON_ID);
});
