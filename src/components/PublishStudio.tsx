import { Eye, Play, Save } from 'lucide-react';
import { useState } from 'react';
import type { User } from 'firebase/auth';
import { CODE_TEMPLATES } from '../data/starterPrograms';
import type {
  ProgramCategory,
  ProgramDraft,
  ProgramItem,
  ProgramRuntime,
  ValidationErrors,
} from '../types/program';
import {
  PROGRAM_CATEGORIES,
  PROGRAM_CONSTRAINTS,
  validateProgramDraft,
} from '../utils/programLogic';
import { ProgramRunner } from './ProgramRunner';

interface PublishStudioProps {
  user: User | null;
  initialDraft: ProgramDraft;
  editingProgramId: string | null;
  onSaveProgram: (draft: ProgramDraft, editingId: string | null) => Promise<void>;
  onSignIn: () => Promise<void>;
  onCancel: () => void;
}

export function PublishStudio({
  user,
  initialDraft,
  editingProgramId,
  onSaveProgram,
  onSignIn,
  onCancel,
}: PublishStudioProps) {
  const [draft, setDraft] = useState<ProgramDraft>(initialDraft);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [previewNonce, setPreviewNonce] = useState(1);
  const [previewDraft, setPreviewDraft] = useState<ProgramDraft>(initialDraft);

  const emptyPreviewCode =
    previewDraft.runtime === 'web'
      ? '<p style="margin:0;color:#64748b;font-family:system-ui,sans-serif;font-size:14px;">Saisissez du code HTML/JS ou chargez un modèle pour voir l’aperçu en direct.</p>'
      : 'afficher("Saisissez du code JavaScript ou chargez un modèle pour l’exécuter.");';

  const previewProgram: ProgramItem = {
    id: `preview-${previewNonce}`,
    title: previewDraft.title || 'Aperçu du programme',
    description: previewDraft.description || 'Aperçu en direct',
    category: previewDraft.category,
    runtime: previewDraft.runtime,
    code: previewDraft.code.trim() ? previewDraft.code : emptyPreviewCode,
    defaultInput: previewDraft.defaultInput,
    authorId: user?.uid || 'auteur',
    authorName: user?.displayName || 'Vous',
    isPublic: previewDraft.isPublic,
    likesCount: 0,
    runsCount: 0,
    createdAtMs: Date.now(),
    updatedAtMs: Date.now(),
    isStarter: true,
  };

  const applyTemplate = (templateId: string) => {
    const tpl = CODE_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    const next: ProgramDraft = {
      ...draft,
      runtime: tpl.runtime,
      category: tpl.category,
      defaultInput: tpl.defaultInput,
      code: tpl.code,
    };
    setDraft(next);
    setPreviewDraft(next);
    setPreviewNonce((n) => n + 1);
    setErrors((prev) => ({ ...prev, code: undefined }));
  };

  const handleRefreshPreview = () => {
    setPreviewDraft(draft);
    setPreviewNonce((n) => n + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    const validation = validateProgramDraft(draft);
    setErrors(validation.errors);
    if (!validation.valid) {
      return;
    }

    if (!user) {
      setSubmitError('Connectez-vous avec votre compte Google pour publier ce programme dans le catalogue public.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSaveProgram(validation.sanitized, editingProgramId);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Erreur lors de l’enregistrement du programme.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="space-y-6" aria-label="Studio de publication">
      <div className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-stone-900">
            {editingProgramId ? 'Modifier le programme' : 'Publier un nouveau programme'}
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Installez votre attraction dans le parc de Noël : rédigez votre code, testez-le en direct à droite, puis publiez-le pour tous.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label htmlFor="template-select" className="sr-only">
            Charger un modèle de code
          </label>
          <select
            id="template-select"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) applyTemplate(e.target.value);
              e.target.value = '';
            }}
            className="px-3 py-2 text-xs font-medium border border-stone-200 rounded-lg bg-white text-stone-700"
          >
            <option value="" disabled>
              Charger un modèle…
            </option>
            {CODE_TEMPLATES.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleRefreshPreview}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-950 bg-amber-100/80 border border-amber-200 rounded-lg hover:bg-amber-200/80 transition-colors cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            Aperçu en direct
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-6 bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div className="space-y-1.5">
            <label htmlFor="prog-title" className="block text-sm font-semibold text-slate-800">
              Titre du programme
            </label>
            <input
              id="prog-title"
              type="text"
              value={draft.title}
              maxLength={PROGRAM_CONSTRAINTS.TITLE_MAX}
              onChange={(e) => {
                setDraft((d) => ({ ...d, title: e.target.value }));
                setErrors((prev) => ({ ...prev, title: undefined }));
              }}
              placeholder="Ex. Calculateur d’intérêts composés"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
            />
            {errors.title && (
              <p role="alert" className="text-xs font-medium text-rose-600">
                {errors.title}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="prog-category" className="block text-sm font-semibold text-slate-800">
                Catégorie
              </label>
              <select
                id="prog-category"
                value={draft.category}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, category: e.target.value as ProgramCategory }))
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
              >
                {PROGRAM_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prog-runtime" className="block text-sm font-semibold text-slate-800">
                Environnement
              </label>
              <select
                id="prog-runtime"
                value={draft.runtime}
                onChange={(e) => {
                  const runtime = e.target.value as ProgramRuntime;
                  setDraft((d) => ({ ...d, runtime }));
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
              >
                <option value="web">App Web (HTML / CSS / JS)</option>
                <option value="console">Script Console (JavaScript)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="prog-desc" className="block text-sm font-semibold text-slate-800">
              Description
            </label>
            <textarea
              id="prog-desc"
              rows={2}
              value={draft.description}
              maxLength={PROGRAM_CONSTRAINTS.DESC_MAX}
              onChange={(e) => {
                setDraft((d) => ({ ...d, description: e.target.value }));
                setErrors((prev) => ({ ...prev, description: undefined }));
              }}
              placeholder="Expliquez en une ou deux phrases à quoi sert votre programme."
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
            />
            {errors.description && (
              <p role="alert" className="text-xs font-medium text-rose-600">
                {errors.description}
              </p>
            )}
          </div>

          {draft.runtime === 'console' && (
            <div className="space-y-1.5">
              <label htmlFor="prog-input" className="block text-sm font-semibold text-slate-800">
                Entrée par défaut (stdin)
              </label>
              <input
                id="prog-input"
                type="text"
                value={draft.defaultInput}
                maxLength={PROGRAM_CONSTRAINTS.INPUT_MAX}
                onChange={(e) => setDraft((d) => ({ ...d, defaultInput: e.target.value }))}
                placeholder="Ex. 42"
                className="w-full px-3.5 py-2 font-mono text-sm border border-slate-300 rounded-lg bg-white text-slate-900"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="prog-code" className="block text-sm font-semibold text-slate-800">
                Code source
              </label>
              <span className="text-xs text-slate-500 tabular-nums">
                {draft.code.length} / {PROGRAM_CONSTRAINTS.CODE_MAX}
              </span>
            </div>
            <textarea
              id="prog-code"
              rows={12}
              value={draft.code}
              onChange={(e) => {
                setDraft((d) => ({ ...d, code: e.target.value }));
                setErrors((prev) => ({ ...prev, code: undefined }));
              }}
              placeholder={
                draft.runtime === 'web'
                  ? '<div>Mon application interactive</div>\n<script>\n  // Votre code JS\n</script>'
                  : '// Utilisez lireLigne() pour lire les entrées et afficher(...) pour écrire\nafficher("Bonjour !");'
              }
              className="w-full px-3.5 py-3 font-mono text-xs sm:text-sm border border-slate-300 rounded-lg bg-slate-950 text-slate-100 leading-relaxed"
            />
            {errors.code && (
              <p role="alert" className="text-xs font-medium text-rose-600">
                {errors.code}
              </p>
            )}
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.isPublic}
              onChange={(e) => setDraft((d) => ({ ...d, isPublic: e.target.checked }))}
              className="w-4 h-4 rounded border-slate-300 text-blue-600"
            />
            Rendre ce programme public pour que tous les utilisateurs puissent l’utiliser
          </label>

          {submitError && (
            <div
              role="alert"
              className="p-3.5 rounded-lg border border-rose-200 bg-rose-50 text-sm text-rose-800 space-y-2"
            >
              <p>{submitError}</p>
              {!user && (
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  className="px-3.5 py-1.5 text-xs font-semibold text-white bg-red-700 rounded-md hover:bg-red-800 cursor-pointer"
                >
                  Se connecter avec Google
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-sm font-medium text-stone-700 border border-stone-200 rounded-lg hover:bg-stone-50 cursor-pointer"
            >
              Annuler
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRefreshPreview}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-stone-700 bg-stone-100 rounded-lg hover:bg-stone-200 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Tester
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 disabled:opacity-60 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {isSubmitting
                  ? 'Publication…'
                  : editingProgramId
                    ? 'Enregistrer'
                    : 'Publier pour tous'}
              </button>
            </div>
          </div>
        </form>

        <div className="lg:col-span-6 space-y-2">
          <div className="text-xs font-semibold text-slate-600 px-1">
            Aperçu du bac à sable en direct
          </div>
          <ProgramRunner program={previewProgram} isPreview />
        </div>
      </div>
    </section>
  );
}
