import type {
  ProgramCategory,
  ProgramDraft,
  ProgramItem,
  ProgramRuntime,
  ProgramSort,
  ValidationErrors,
} from '../types/program';

export const PROGRAM_CONSTRAINTS = {
  TITLE_MIN: 3,
  TITLE_MAX: 80,
  DESC_MIN: 10,
  DESC_MAX: 400,
  CODE_MIN: 10,
  CODE_MAX: 50000,
  INPUT_MAX: 1000,
  AUTHOR_NAME_MAX: 80,
} as const;

export const PROGRAM_CATEGORIES: readonly ProgramCategory[] = [
  'Utilitaire',
  'Jeu',
  'Algorithme',
  'Visualisation',
  'Éducation',
];

export const PROGRAM_RUNTIMES: readonly ProgramRuntime[] = ['web', 'console'];

export interface ValidationResult {
  valid: boolean;
  errors: ValidationErrors;
  sanitized: ProgramDraft;
}

export function validateProgramDraft(draft: ProgramDraft): ValidationResult {
  const title = draft.title.trim();
  const description = draft.description.trim();
  const code = draft.code;
  const defaultInput = draft.defaultInput ?? '';

  const errors: ValidationErrors = {};

  if (title.length < PROGRAM_CONSTRAINTS.TITLE_MIN) {
    errors.title = `Le titre doit contenir au moins ${PROGRAM_CONSTRAINTS.TITLE_MIN} caractères.`;
  } else if (title.length > PROGRAM_CONSTRAINTS.TITLE_MAX) {
    errors.title = `Le titre ne doit pas dépasser ${PROGRAM_CONSTRAINTS.TITLE_MAX} caractères.`;
  }

  if (description.length < PROGRAM_CONSTRAINTS.DESC_MIN) {
    errors.description = `La description doit contenir au moins ${PROGRAM_CONSTRAINTS.DESC_MIN} caractères.`;
  } else if (description.length > PROGRAM_CONSTRAINTS.DESC_MAX) {
    errors.description = `La description ne doit pas dépasser ${PROGRAM_CONSTRAINTS.DESC_MAX} caractères.`;
  }

  if (!PROGRAM_CATEGORIES.includes(draft.category)) {
    errors.category = 'Catégorie invalide.';
  }

  if (!PROGRAM_RUNTIMES.includes(draft.runtime)) {
    errors.runtime = 'Environnement invalide.';
  }

  if (code.trim().length < PROGRAM_CONSTRAINTS.CODE_MIN) {
    errors.code = `Le code source doit contenir au moins ${PROGRAM_CONSTRAINTS.CODE_MIN} caractères.`;
  } else if (code.length > PROGRAM_CONSTRAINTS.CODE_MAX) {
    errors.code = `Le code source ne doit pas dépasser ${PROGRAM_CONSTRAINTS.CODE_MAX} caractères.`;
  }

  if (defaultInput.length > PROGRAM_CONSTRAINTS.INPUT_MAX) {
    errors.defaultInput = `L'entrée exemple ne doit pas dépasser ${PROGRAM_CONSTRAINTS.INPUT_MAX} caractères.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      title: title.slice(0, PROGRAM_CONSTRAINTS.TITLE_MAX),
      description: description.slice(0, PROGRAM_CONSTRAINTS.DESC_MAX),
      category: PROGRAM_CATEGORIES.includes(draft.category) ? draft.category : 'Utilitaire',
      runtime: PROGRAM_RUNTIMES.includes(draft.runtime) ? draft.runtime : 'web',
      code: code.slice(0, PROGRAM_CONSTRAINTS.CODE_MAX),
      defaultInput: defaultInput.slice(0, PROGRAM_CONSTRAINTS.INPUT_MAX),
      isPublic: Boolean(draft.isPublic),
    },
  };
}

export interface ProgramFilterOptions {
  search: string;
  category: ProgramCategory | 'Toutes';
  runtime: ProgramRuntime | 'Tous';
  sortBy: ProgramSort;
}

export function filterAndSortPrograms(
  programs: readonly ProgramItem[],
  options: ProgramFilterOptions,
): ProgramItem[] {
  const query = options.search.trim().toLowerCase();

  const filtered = programs.filter((program) => {
    if (options.category !== 'Toutes' && program.category !== options.category) {
      return false;
    }
    if (options.runtime !== 'Tous' && program.runtime !== options.runtime) {
      return false;
    }
    if (!query) {
      return true;
    }
    const haystack = `${program.title} ${program.description} ${program.authorName} ${program.category}`.toLowerCase();
    return haystack.includes(query);
  });

  return [...filtered].sort((a, b) => {
    if (options.sortBy === 'popular') {
      if (b.likesCount !== a.likesCount) return b.likesCount - a.likesCount;
      return b.runsCount - a.runsCount;
    }
    if (options.sortBy === 'runs') {
      if (b.runsCount !== a.runsCount) return b.runsCount - a.runsCount;
      return b.likesCount - a.likesCount;
    }
    return b.createdAtMs - a.createdAtMs;
  });
}

function escapeJsonForScript(value: string): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function buildWebSandboxHtml(userCode: string, runId: string): string {
  const safeRunId = escapeJsonForScript(runId);
  const bridgeScript = `<script>
(function() {
  var RUN_ID = ${safeRunId};
  function send(level, args) {
    try {
      var parts = [];
      for (var i = 0; i < args.length; i++) {
        var val = args[i];
        if (typeof val === 'object' && val !== null) {
          try { parts.push(JSON.stringify(val)); } catch (e) { parts.push(String(val)); }
        } else {
          parts.push(String(val));
        }
      }
      window.parent.postMessage({ source: 'codexlibre-sandbox', runId: RUN_ID, level: level, text: parts.join(' ') }, '*');
    } catch (e) {}
  }
  var origLog = console.log;
  var origWarn = console.warn;
  var origError = console.error;
  console.log = function() { send('log', arguments); if (origLog) origLog.apply(console, arguments); };
  console.warn = function() { send('warn', arguments); if (origWarn) origWarn.apply(console, arguments); };
  console.error = function() { send('error', arguments); if (origError) origError.apply(console, arguments); };
  window.addEventListener('error', function(ev) {
    send('error', [ev.message + (ev.lineno ? ' (ligne ' + ev.lineno + ')' : '')]);
  });
  window.addEventListener('unhandledrejection', function(ev) {
    send('error', ['Promesse rejetée : ' + (ev.reason && ev.reason.message ? ev.reason.message : String(ev.reason))]);
  });
})();
</script>`;

  const trimmed = userCode.trim();
  const hasHtmlTag = /<html[\s>]/i.test(trimmed);
  if (hasHtmlTag) {
    if (/<head[\s>]/i.test(trimmed)) {
      return trimmed.replace(/<head([^>]*)>/i, `<head$1>\n${bridgeScript}`);
    }
    return trimmed.replace(/<html([^>]*)>/i, `<html$1>\n<head>${bridgeScript}</head>`);
  }

  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  ${bridgeScript}
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 20px;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      color: #0f172a;
      background: #ffffff;
      line-height: 1.5;
    }
  </style>
</head>
<body>
${userCode}
</body>
</html>`;
}

export function buildConsoleSandboxHtml(userCode: string, inputText: string, runId: string): string {
  const safeRunId = escapeJsonForScript(runId);
  const safeInput = escapeJsonForScript(inputText);
  const safeCode = escapeJsonForScript(userCode);

  return `<!doctype html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
</head>
<body>
<script>
(function() {
  var RUN_ID = ${safeRunId};
  var RAW_INPUT = ${safeInput};
  var USER_CODE = ${safeCode};

  function post(type, payload) {
    window.parent.postMessage(Object.assign({ source: 'codexlibre-sandbox', runId: RUN_ID, type: type }, payload), '*');
  }

  function formatArg(val) {
    if (typeof val === 'object' && val !== null) {
      try { return JSON.stringify(val, null, 2); } catch (e) { return String(val); }
    }
    return String(val);
  }

  function emit(level, args) {
    var parts = [];
    for (var i = 0; i < args.length; i++) {
      parts.push(formatArg(args[i]));
    }
    post('output', { level: level, text: parts.join(' ') });
  }

  console.log = function() { emit('log', arguments); };
  console.info = function() { emit('log', arguments); };
  console.warn = function() { emit('warn', arguments); };
  console.error = function() { emit('error', arguments); };

  var lines = RAW_INPUT.split(/\\r?\\n/);
  var lineIdx = 0;
  function lireLigne() {
    if (lineIdx >= lines.length) return '';
    return lines[lineIdx++];
  }
  function afficher() {
    emit('log', arguments);
  }

  var t0 = performance.now();
  try {
    var fn = new Function('entree', 'input', 'lireLigne', 'afficher', USER_CODE);
    var result = fn(RAW_INPUT, RAW_INPUT, lireLigne, afficher);
    if (result && typeof result.then === 'function') {
      result.then(function(resolved) {
        if (resolved !== undefined) {
          emit('log', ['Résultat :', resolved]);
        }
        post('done', { durationMs: Math.round((performance.now() - t0) * 100) / 100 });
      }).catch(function(err) {
        emit('error', [err && err.message ? err.message : String(err)]);
        post('done', { durationMs: Math.round((performance.now() - t0) * 100) / 100, failed: true });
      });
    } else {
      if (result !== undefined) {
        emit('log', ['Résultat :', result]);
      }
      post('done', { durationMs: Math.round((performance.now() - t0) * 100) / 100 });
    }
  } catch (err) {
    emit('error', [err && err.message ? err.message : String(err)]);
    post('done', { durationMs: Math.round((performance.now() - t0) * 100) / 100, failed: true });
  }
})();
</script>
</body>
</html>`;
}

export function formatCompactCount(count: number): string {
  if (count < 1000) return String(count);
  if (count < 10000) return `${(count / 1000).toFixed(1).replace('.', ',')} k`;
  return `${Math.round(count / 1000)} k`;
}

export function formatFrenchDate(timestampMs: number): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(timestampMs));
}
