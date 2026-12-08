import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateProgramDraft,
  filterAndSortPrograms,
  buildWebSandboxHtml,
  buildConsoleSandboxHtml,
  formatCompactCount,
} from './programLogic';
import type { ProgramItem } from '../types/program';

test('validateProgramDraft rejects empty or too-short fields', () => {
  const result = validateProgramDraft({
    title: 'ab',
    description: 'court',
    category: 'Utilitaire',
    runtime: 'web',
    code: 'abc',
    defaultInput: '',
    isPublic: true,
  });

  assert.equal(result.valid, false);
  assert.ok(result.errors.title);
  assert.ok(result.errors.description);
  assert.ok(result.errors.code);
});

test('validateProgramDraft accepts valid draft and trims title/description', () => {
  const result = validateProgramDraft({
    title: '  Calculateur IMC  ',
    description: '  Calcule rapidement l indice de masse corporelle.  ',
    category: 'Éducation',
    runtime: 'console',
    code: 'const poids = Number(entree);\nafficher(poids);',
    defaultInput: '70',
    isPublic: true,
  });

  assert.equal(result.valid, true);
  assert.deepEqual(result.errors, {});
  assert.equal(result.sanitized.title, 'Calculateur IMC');
  assert.equal(result.sanitized.description, 'Calcule rapidement l indice de masse corporelle.');
});

test('filterAndSortPrograms filters by category, runtime, search query and sorts accurately', () => {
  const sample: ProgramItem[] = [
    {
      id: '1',
      title: 'Tri Rapide',
      description: 'Visualisation du tri rapide',
      category: 'Algorithme',
      runtime: 'console',
      code: 'afficher("ok");',
      defaultInput: '',
      authorId: 'u1',
      authorName: 'Alice',
      isPublic: true,
      likesCount: 10,
      runsCount: 50,
      createdAtMs: 1000,
      updatedAtMs: 1000,
    },
    {
      id: '2',
      title: 'Serpent Arcade',
      description: 'Jeu du serpent jouable au clavier',
      category: 'Jeu',
      runtime: 'web',
      code: '<canvas></canvas>',
      defaultInput: '',
      authorId: 'u2',
      authorName: 'Bastien',
      isPublic: true,
      likesCount: 42,
      runsCount: 200,
      createdAtMs: 2000,
      updatedAtMs: 2000,
    },
    {
      id: '3',
      title: 'Convertisseur Euro',
      description: 'Convertit des montants rapidement',
      category: 'Utilitaire',
      runtime: 'web',
      code: '<div>app</div>',
      defaultInput: '',
      authorId: 'u1',
      authorName: 'Alice',
      isPublic: true,
      likesCount: 5,
      runsCount: 300,
      createdAtMs: 3000,
      updatedAtMs: 3000,
    },
  ];

  const byAlice = filterAndSortPrograms(sample, {
    search: 'alice',
    category: 'Toutes',
    runtime: 'Tous',
    sortBy: 'runs',
  });
  assert.deepEqual(byAlice.map((p) => p.id), ['3', '1']);

  const games = filterAndSortPrograms(sample, {
    search: '',
    category: 'Jeu',
    runtime: 'web',
    sortBy: 'popular',
  });
  assert.deepEqual(games.map((p) => p.id), ['2']);
});

test('buildWebSandboxHtml injects bridge script into full HTML or fragment safely', () => {
  const fragmentHtml = buildWebSandboxHtml('<h1>Bonjour</h1>', 'run-123');
  assert.ok(fragmentHtml.includes('codexlibre-sandbox'));
  assert.ok(fragmentHtml.includes('<h1>Bonjour</h1>'));

  const fullDoc = buildWebSandboxHtml('<!doctype html><html><head><title>Test</title></head><body>OK</body></html>', 'run-456');
  assert.ok(fullDoc.includes('run-456'));
  assert.ok(fullDoc.includes('<body>OK</body>'));
});

test('buildConsoleSandboxHtml escapes closing script tags safely in user input and code', () => {
  const html = buildConsoleSandboxHtml('afficher("</script><script>alert(1)</script>")', '</script>', 'run-789');
  assert.equal(html.includes('</script><script>alert(1)'), false);
  assert.ok(html.includes('\\u003c/script\\u003e'));
});

test('formatCompactCount formats French thousands cleanly', () => {
  assert.equal(formatCompactCount(450), '450');
  assert.equal(formatCompactCount(1460), '1,5 k');
  assert.equal(formatCompactCount(12400), '12 k');
});
