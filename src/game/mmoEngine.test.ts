import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampOutsideSafeZone,
  computeHeroStats,
  createInitialMonsters,
  getGearUpgradeCost,
  grantHeroExperience,
  isInsideSafeZone,
  sanitizeHeroName,
  xpForNextLevel,
} from './mmoEngine';

test('computeHeroStats scales HP, MP, Attack, and Defense with level and gear tiers', () => {
  const lvl1 = computeHeroStats('paladin', 1, { weaponTier: 1, armorTier: 1, talismanTier: 1 });
  const lvl4Upgraded = computeHeroStats('paladin', 4, { weaponTier: 3, armorTier: 2, talismanTier: 2 });

  assert.ok(lvl4Upgraded.maxHp > lvl1.maxHp);
  assert.ok(lvl4Upgraded.attack > lvl1.attack);
  assert.ok(lvl4Upgraded.defense > lvl1.defense);
  assert.ok(lvl4Upgraded.maxMp > lvl1.maxMp);
});

test('grantHeroExperience handles multi-level ups and carries remainder XP', () => {
  const firstThreshold = xpForNextLevel(1);
  const res = grantHeroExperience(1, 10, firstThreshold + 20);
  assert.equal(res.leveledUp, true);
  assert.equal(res.level, 2);
  assert.equal(res.xp, 30);
});

test('getGearUpgradeCost returns gold cost up to tier 4 and null at max tier 5', () => {
  assert.equal(getGearUpgradeCost(1), 60);
  assert.equal(getGearUpgradeCost(4), 420);
  assert.equal(getGearUpgradeCost(5), null);
});

test('Safe zone protects central park and clampOutsideSafeZone keeps monsters out', () => {
  assert.equal(isInsideSafeZone(1300, 900), true);
  assert.equal(isInsideSafeZone(220, 220), false);

  const clamped = clampOutsideSafeZone(500, 900, 24);
  assert.ok(!isInsideSafeZone(clamped.x, clamped.y));

  const monsters = createInitialMonsters();
  for (const m of monsters) {
    assert.equal(isInsideSafeZone(m.x, m.y), false, `${m.id} spawned inside safe zone`);
  }
});

test('sanitizeHeroName cleans whitespace and enforces fallback', () => {
  assert.equal(sanitizeHeroName('   '), 'Aventurier');
  assert.equal(sanitizeHeroName('  Léo   Boréal  '), 'Léo Boréal');
});
