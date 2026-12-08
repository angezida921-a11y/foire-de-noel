import {
  Check,
  Code2,
  Copy,
  GitFork,
  Heart,
  Play,
  RotateCcw,
  Share2,
  Terminal,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ConsoleEntry, ProgramItem } from '../types/program';
import {
  buildConsoleSandboxHtml,
  buildWebSandboxHtml,
  formatCompactCount,
  formatFrenchDate,
} from '../utils/programLogic';

interface ProgramRunnerProps {
  program: ProgramItem;
  isPreview?: boolean;
  liked?: boolean;
  onToggleLike?: () => void;
  onFork?: (program: ProgramItem) => void;
  onProgramRun?: (program: ProgramItem) => void;
  onBackToCatalog?: () => void;
}

export function ProgramRunner({
  program,
  isPreview = false,
  liked = false,
  onToggleLike,
  onFork,
  onProgramRun,
  onBackToCatalog,
}: ProgramRunnerProps) {
  const [tab, setTab] = useState<'run' | 'code'>('run');
  const [runNonce, setRunNonce] = useState(1);
  const [consoleInput, setConsoleInput] = useState(program.defaultInput || '');
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([]);
  const [lastDurationMs, setLastDurationMs] = useState<number | null>(null);
  const [isRunningConsole, setIsRunningConsole] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showWebConsole, setShowWebConsole] = useState(false);

  const runCounterRef = useRef(0);
  const runId = useMemo(() => `${program.id}-${runNonce}`, [program.id, runNonce]);

  useEffect(() => {
    setConsoleInput(program.defaultInput || '');
    setConsoleLogs([]);
    setLastDurationMs(null);
    setRunNonce((n) => n + 1);
    setTab('run');
    if (program.runtime === 'console') {
      setIsRunningConsole(true);
    }
  }, [program.id, program.defaultInput, program.runtime]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.source !== 'codexlibre-sandbox' || data.runId !== runId) {
        return;
      }

      if (program.runtime === 'web') {
        const entry: ConsoleEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          level: data.level === 'error' ? 'error' : data.level === 'warn' ? 'warn' : 'log',
          text: String(data.text ?? ''),
        };
        setConsoleLogs((prev) => [...prev.slice(-99), entry]);
        if (entry.level === 'error') {
          setShowWebConsole(true);
        }
        return;
      }

      if (data.type === 'output') {
        const entry: ConsoleEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          level: data.level === 'error' ? 'error' : data.level === 'warn' ? 'warn' : 'log',
          text: String(data.text ?? ''),
        };
        setConsoleLogs((prev) => [...prev.slice(-199), entry]);
      } else if (data.type === 'done') {
        setIsRunningConsole(false);
        if (typeof data.durationMs === 'number') {
          setLastDurationMs(data.durationMs);
        }
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [runId, program.runtime]);

  const sandboxSrcDoc = useMemo(() => {
    if (program.runtime === 'web') {
      return buildWebSandboxHtml(program.code, runId);
    }
    return buildConsoleSandboxHtml(program.code, consoleInput, runId);
  }, [program.runtime, program.code, consoleInput, runId]);

  const triggerRun = useCallback(() => {
    setConsoleLogs([]);
    setLastDurationMs(null);
    if (program.runtime === 'console') {
      setIsRunningConsole(true);
    }
    setRunNonce((n) => n + 1);
    runCounterRef.current += 1;
    if (!isPreview && onProgramRun) {
      onProgramRun(program);
    }
  }, [program, isPreview, onProgramRun]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(program.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const handleShareLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?program=${encodeURIComponent(program.id)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // Clipboard fallback
    }
  };

  const codeLines = useMemo(() => program.code.split('\n'), [program.code]);

  return (
    <section className="space-y-4" aria-label={`Exécuteur pour ${program.title}`}>
      {!isPreview && (
        <div className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
            <div className="space-y-2 min-w-0">
              {onBackToCatalog && (
                <button
                  type="button"
                  onClick={onBackToCatalog}
                  className="text-xs font-semibold text-red-700 hover:text-red-800 hover:underline cursor-pointer"
                >
                  ← Retour au parc
                </button>
              )}
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight text-balance">
                {program.title}
              </h1>
              <p className="text-sm sm:text-base text-stone-600 max-w-3xl leading-relaxed">
                {program.description}
              </p>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500 pt-1">
                <span className="font-medium text-emerald-900">{program.category}</span>
                <span aria-hidden="true">·</span>
                <span>{program.runtime === 'web' ? 'Application Web' : 'Script Console JS'}</span>
                <span aria-hidden="true">·</span>
                <span>par {program.authorName}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatCompactCount(program.runsCount)} visites</span>
                <span aria-hidden="true">·</span>
                <span>{formatFrenchDate(program.createdAtMs)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onToggleLike && !program.isStarter && (
                <button
                  type="button"
                  onClick={onToggleLike}
                  aria-label={liked ? `Retirer J'aime de ${program.title}` : `Aimer ${program.title}`}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    liked
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : 'bg-white border-stone-200 text-stone-700 hover:bg-stone-50'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${liked ? 'fill-rose-600 text-rose-600' : ''}`} />
                  <span className="tabular-nums">{program.likesCount}</span>
                </button>
              )}

              {onFork && (
                <button
                  type="button"
                  onClick={() => onFork(program)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <GitFork className="w-4 h-4" />
                  Dupliquer dans l’éditeur
                </button>
              )}

              <button
                type="button"
                onClick={handleShareLink}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedLink ? <Check className="w-4 h-4 text-emerald-700" /> : <Share2 className="w-4 h-4" />}
                {copiedLink ? 'Lien copié' : 'Partager'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white border border-stone-200 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-stone-200 bg-[#FBF8F3] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-stone-200/70 rounded-lg" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'run'}
              onClick={() => setTab('run')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === 'run'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Play className="w-3.5 h-3.5" />
              Exécution
            </button>
            {!isPreview && (
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'code'}
                onClick={() => setTab('code')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'code'
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                Code source
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {program.runtime === 'web' && tab === 'run' && (
              <button
                type="button"
                onClick={() => setShowWebConsole((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-700 bg-white border border-stone-200 rounded-lg hover:bg-stone-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5" />
                Console ({consoleLogs.length})
              </button>
            )}
            {tab === 'run' && (
              <button
                type="button"
                onClick={triggerRun}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {program.runtime === 'web' ? 'Relancer' : 'Exécuter le programme'}
              </button>
            )}
          </div>
        </div>

        {tab === 'run' ? (
          program.runtime === 'web' ? (
            <div>
              <div className="bg-white">
                <iframe
                  key={runId}
                  title={`Aperçu interactif de ${program.title}`}
                  sandbox="allow-scripts"
                  srcDoc={sandboxSrcDoc}
                  data-testid="web-sandbox-iframe"
                  className={`w-full border-0 block bg-white ${isPreview ? 'min-h-[340px]' : 'min-h-[480px]'}`}
                />
              </div>
              {showWebConsole && (
                <div className="border-t border-slate-200 bg-slate-950 text-slate-200 p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Sortie console du bac à sable</span>
                    <button
                      type="button"
                      onClick={() => setConsoleLogs([])}
                      className="inline-flex items-center gap-1 text-slate-400 hover:text-white cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Vider
                    </button>
                  </div>
                  {consoleLogs.length === 0 ? (
                    <p className="text-xs font-mono text-slate-500">Aucun message enregistré.</p>
                  ) : (
                    <div className="space-y-1 max-h-40 overflow-y-auto font-mono text-xs">
                      {consoleLogs.map((entry) => (
                        <div
                          key={entry.id}
                          className={
                            entry.level === 'error'
                              ? 'text-rose-400'
                              : entry.level === 'warn'
                                ? 'text-amber-300'
                                : 'text-slate-200'
                          }
                        >
                          {entry.text}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-stone-200">
              <div className="lg:col-span-5 p-4 sm:p-5 space-y-3 bg-[#FBF8F3]">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor={`stdin-${program.id}`}
                    className="text-xs font-semibold text-stone-700"
                  >
                    Entrée utilisateur (stdin)
                  </label>
                  <span className="text-xs text-stone-500">Lu via lireLigne()</span>
                </div>
                <textarea
                  id={`stdin-${program.id}`}
                  value={consoleInput}
                  onChange={(e) => setConsoleInput(e.target.value)}
                  rows={6}
                  placeholder="Saisissez vos données d'entrée..."
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 font-mono text-sm text-stone-900"
                />
                <button
                  type="button"
                  onClick={triggerRun}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  Exécuter avec cette entrée
                </button>
              </div>

              <div className="lg:col-span-7 bg-slate-950 text-slate-100 p-4 sm:p-5 flex flex-col min-h-[320px]">
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800 text-xs text-slate-400">
                  <span>Terminal d’exécution</span>
                  <div className="flex items-center gap-3 tabular-nums">
                    {isRunningConsole && <span className="text-blue-400">Exécution en cours…</span>}
                    {lastDurationMs !== null && (
                      <span className="text-emerald-400">Terminé en {lastDurationMs} ms</span>
                    )}
                    <button
                      type="button"
                      onClick={() => setConsoleLogs([])}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      Effacer
                    </button>
                  </div>
                </div>

                <div
                  data-testid="console-output"
                  className="flex-1 font-mono text-sm space-y-1.5 overflow-y-auto whitespace-pre-wrap break-words"
                >
                  {consoleLogs.length === 0 ? (
                    <p className="text-slate-500 text-xs">
                      {isRunningConsole
                        ? 'Démarrage du programme…'
                        : 'Cliquez sur « Exécuter le programme » pour afficher la sortie.'}
                    </p>
                  ) : (
                    consoleLogs.map((entry) => (
                      <div
                        key={entry.id}
                        className={
                          entry.level === 'error'
                            ? 'text-rose-400'
                            : entry.level === 'warn'
                              ? 'text-amber-300'
                              : 'text-slate-100'
                        }
                      >
                        {entry.text}
                      </div>
                    ))
                  )}
                </div>

                <iframe
                  key={runId}
                  title={`Exécuteur console de ${program.title}`}
                  sandbox="allow-scripts"
                  srcDoc={sandboxSrcDoc}
                  className="hidden"
                />
              </div>
            </div>
          )
        ) : (
          <div className="bg-slate-950 text-slate-200">
            <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span className="tabular-nums">
                {codeLines.length} lignes · {program.code.length} caractères
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedCode ? 'Copié' : 'Copier le code'}
              </button>
            </div>
            <div className="p-4 overflow-x-auto max-h-[520px] overflow-y-auto font-mono text-xs sm:text-sm leading-relaxed">
              {codeLines.map((line, idx) => (
                <div key={idx} className="flex gap-4">
                  <span className="w-9 text-right select-none text-slate-600 tabular-nums shrink-0">
                    {idx + 1}
                  </span>
                  <span className="whitespace-pre text-slate-100">{line || ' '}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
