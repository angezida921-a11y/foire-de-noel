import test from 'node:test';
import assert from 'node:assert';
import {
  STORY_CHAPTERS,
  STORY_LEVELS,
  loadSavedStoryProgress,
  saveStoryProgress,
  getNextStoryLevel,
  getCurrentActiveLevel,
} from './storyMode';

const store = new Map<string, string>();
globalThis.localStorage = {
  getItem: (key: string) => store.get(key) || null,
  setItem: (key: string, val: string) => store.set(key, val),
  clear: () => store.clear(),
  removeItem: (key: string) => store.delete(key),
  key: () => null,
  length: 0,
} as unknown as Storage;

test('Story mode contains 4 chapters and 40 levels', () => {
  assert.strictEqual(STORY_CHAPTERS.length, 4);
  assert.strictEqual(STORY_LEVELS.length, 40);
});

test('Story progress saves and loads correctly', () => {
  localStorage.clear();
  const initial = loadSavedStoryProgress();
  assert.strictEqual(initial.completedLevelIndex, 0);
  assert.strictEqual(initial.unlockedFreeRoam, false);

  saveStoryProgress({ completedLevelIndex: 40, unlockedFreeRoam: true });
  const updated = loadSavedStoryProgress();
  assert.strictEqual(updated.completedLevelIndex, 40);
  assert.strictEqual(updated.unlockedFreeRoam, true);
  localStorage.clear();
});

test('getNextStoryLevel returns next level and handles end of story', () => {
  const first = STORY_LEVELS[0];
  const next = getNextStoryLevel(first.id);
  assert.ok(next);
  assert.strictEqual(next?.id, STORY_LEVELS[1].id);

  const last = STORY_LEVELS[STORY_LEVELS.length - 1];
  assert.strictEqual(getNextStoryLevel(last.id), null);
});

test('getCurrentActiveLevel returns correct level index', () => {
  assert.strictEqual(getCurrentActiveLevel(0).id, STORY_LEVELS[0].id);
  assert.strictEqual(getCurrentActiveLevel(1).id, STORY_LEVELS[1].id);
  assert.strictEqual(getCurrentActiveLevel(40).id, STORY_LEVELS[39].id);
});
