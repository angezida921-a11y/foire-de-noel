import { Edit3, Play, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { User } from 'firebase/auth';
import type { ProgramItem } from '../types/program';
import { formatCompactCount, formatFrenchDate } from '../utils/programLogic';

interface MyProgramsViewProps {
  user: User | null;
  programs: ProgramItem[];
  loading: boolean;
  onSignIn: () => Promise<void>;
  onOpenProgram: (program: ProgramItem) => void;
  onEditProgram: (program: ProgramItem) => void;
  onDeleteProgram: (programId: string) => Promise<void>;
  onCreateNew: () => void;
}

export function MyProgramsView({
  user,
  programs,
  loading,
  onSignIn,
  onOpenProgram,
  onEditProgram,
  onDeleteProgram,
  onCreateNew,
}: MyProgramsViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  if (!user) {
    return (
      <section className="max-w-xl mx-auto bg-white border border-stone-200 rounded-xl p-8 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-stone-900">
          Gérez vos programmes publiés
        </h1>
        <p className="text-sm text-stone-600 leading-relaxed">
          Connectez-vous avec Google pour publier de nouveaux programmes, modifier leur code source et suivre le nombre de visites.
        </p>
        <button
          type="button"
          onClick={() => void onSignIn()}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 transition-colors cursor-pointer"
        >
          Se connecter avec Google
        </button>
      </section>
    );
  }

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteProgram(id);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="space-y-6" aria-label="Mes programmes publiés">
      <div className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-stone-900">
            Mes programmes
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            Retrouvez vos programmes publics et brouillons privés publiés avec le compte {user.displayName || user.email}.
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateNew}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nouveau programme
        </button>
      </div>

      {loading ? (
        <div className="bg-white border border-stone-200 rounded-xl p-6 space-y-3 animate-pulse">
          <div className="h-5 w-1/3 bg-stone-200 rounded" />
          <div className="h-4 w-2/3 bg-stone-100 rounded" />
        </div>
      ) : programs.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-xl p-10 text-center space-y-3">
          <h2 className="font-display text-lg font-semibold text-stone-900">
            Vous n’avez encore publié aucun programme
          </h2>
          <p className="text-sm text-stone-600">
            Créez votre premier utilitaire, jeu ou script en ligne et partagez-le dans le parc de Noël.
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="px-4 py-2 text-sm font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 cursor-pointer"
          >
            Publier mon premier programme
          </button>
        </div>
      ) : (
        <div className="bg-white border border-stone-200 rounded-xl divide-y divide-stone-200 overflow-hidden">
          {programs.map((program) => (
            <div
              key={program.id}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-amber-50/40 transition-colors"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-stone-500">
                  <span className="font-medium text-emerald-900">{program.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{program.runtime === 'web' ? 'App Web' : 'Console JS'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{program.isPublic ? 'Public' : 'Brouillon privé'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{formatCompactCount(program.runsCount)} visites</span>
                  <span aria-hidden="true">·</span>
                  <span>Mis à jour le {formatFrenchDate(program.updatedAtMs)}</span>
                </div>
                <h2 className="font-display text-lg font-bold text-stone-900 truncate">
                  {program.title}
                </h2>
                <p className="text-sm text-stone-600 line-clamp-1">{program.description}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenProgram(program)}
                  aria-label={`Utiliser ${program.title}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-950 bg-amber-100/80 border border-amber-200 rounded-lg hover:bg-amber-200/80 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  Utiliser
                </button>
                <button
                  type="button"
                  onClick={() => onEditProgram(program)}
                  aria-label={`Modifier ${program.title}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-700 border border-stone-200 bg-white rounded-lg hover:bg-stone-50 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Modifier
                </button>

                {confirmDeleteId === program.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={deletingId === program.id}
                      onClick={() => void handleConfirmDelete(program.id)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700 cursor-pointer"
                    >
                      {deletingId === program.id ? 'Suppression…' : 'Confirmer'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
                    >
                      Annuler
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(program.id)}
                    aria-label={`Supprimer ${program.title}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-rose-700 border border-rose-200 bg-white rounded-lg hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Supprimer
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
