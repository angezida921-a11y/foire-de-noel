import { MapPin, Play, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  ProgramCategory,
  ProgramDraft,
  ProgramItem,
  ProgramRuntime,
  ProgramSort,
} from '../types/program';
import { getProgramSlotPosition } from '../game/parkWorld';
import { MyProgramsView } from './MyProgramsView';
import { ProgramRunner } from './ProgramRunner';
import { PublishStudio } from './PublishStudio';
import { PROGRAM_CATEGORIES } from '../utils/programLogic';

export type ActiveModal =
  | { type: 'none' }
  | { type: 'program'; program: ProgramItem }
  | { type: 'publish' }
  | { type: 'mine' }
  | { type: 'directory' };

interface PauseModalProps {
  open: boolean;
  onResume: () => void;
  onOpenForge: () => void;
  onOpenDirectory: () => void;
  onOpenMine: () => void;
  onOpenAccount: () => void;
  onBackToTitle: () => void;
}

export function PauseModal({
  open,
  onResume,
  onOpenForge,
  onOpenDirectory,
  onOpenMine,
  onOpenAccount,
  onBackToTitle,
}: PauseModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 bg-[#091512]/80 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="max-w-sm w-full rounded-3xl bg-[#0e2d24] border-4 border-[#091512] p-6 text-center space-y-5 shadow-[0_8px_0_#091512]">
        <div>
          <p className="inline-block px-2.5 py-0.5 rounded-lg bg-[#dc2626] border-2 border-[#091512] text-[11px] font-black uppercase tracking-widest text-amber-100">
            Menu du Royaume
          </p>
          <h2 id="pause-title" className="font-display text-2xl font-black text-amber-300 mt-2 drop-shadow-[0_2px_0_#091512]">
            Jeu en pause
          </h2>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 border-3 border-[#091512] text-[#091512] font-black text-sm shadow-[0_4px_0_#091512] cursor-pointer"
          >
            Reprendre
          </button>
          <button
            type="button"
            onClick={onOpenForge}
            className="w-full py-2.5 rounded-xl bg-[#133d31] hover:bg-[#184c3d] border-2 border-[#091512] text-amber-50 font-extrabold text-sm shadow-[0_3px_0_#091512] cursor-pointer"
          >
            Héros & Forge d’Équipement
          </button>
          <button
            type="button"
            onClick={onOpenDirectory}
            className="w-full py-2.5 rounded-xl bg-[#133d31] hover:bg-[#184c3d] border-2 border-[#091512] text-amber-50 font-extrabold text-sm shadow-[0_3px_0_#091512] cursor-pointer"
          >
            Plan du parc & Catalogue
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenMine}
              className="py-2 rounded-xl bg-[#133d31] hover:bg-[#184c3d] border-2 border-[#091512] text-amber-100 font-extrabold text-xs shadow-[0_3px_0_#091512] cursor-pointer"
            >
              Mes attractions
            </button>
            <button
              type="button"
              onClick={onOpenAccount}
              className="py-2 rounded-xl bg-[#133d31] hover:bg-[#184c3d] border-2 border-[#091512] text-amber-100 font-extrabold text-xs shadow-[0_3px_0_#091512] cursor-pointer"
            >
              Mon compte
            </button>
          </div>
          <button
            type="button"
            onClick={onBackToTitle}
            className="w-full py-2 rounded-xl text-emerald-200 hover:text-amber-50 text-xs font-bold cursor-pointer"
          >
            Changer de personnage / Classe
          </button>
        </div>
      </div>
    </div>
  );
}

interface ParkDirectoryModalProps {
  open: boolean;
  allPrograms: ProgramItem[];
  filteredPrograms: ProgramItem[];
  visitedIds: Set<string>;
  search: string;
  category: ProgramCategory | 'Toutes';
  runtime: ProgramRuntime | 'Tous';
  sortBy: ProgramSort;
  onSearchChange: (v: string) => void;
  onCategoryChange: (v: ProgramCategory | 'Toutes') => void;
  onRuntimeChange: (v: ProgramRuntime | 'Tous') => void;
  onSortChange: (v: ProgramSort) => void;
  onTeleportToProgram: (program: ProgramItem, indexInPark: number) => void;
  onLaunchProgram: (program: ProgramItem) => void;
  onOpenPublish: () => void;
  onClose: () => void;
}

export function ParkDirectoryModal({
  open,
  allPrograms,
  filteredPrograms,
  visitedIds,
  search,
  category,
  runtime,
  sortBy,
  onSearchChange,
  onCategoryChange,
  onRuntimeChange,
  onSortChange,
  onTeleportToProgram,
  onLaunchProgram,
  onOpenPublish,
  onClose,
}: ParkDirectoryModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-40 bg-[#091512]/80 flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="directory-title"
    >
      <div className="bg-[#FBF8F3] border-4 border-[#091512] rounded-3xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-[0_8px_0_#091512]">
        <div className="px-5 py-4 border-b-2 border-[#091512] bg-white flex items-center justify-between gap-4">
          <div>
            <h2 id="directory-title" className="font-display text-xl font-black text-stone-900">
              Plan du Parc & Attractions ({allPrograms.length})
            </h2>
            <p className="text-xs font-semibold text-stone-500">
              Rejoignez n’importe quel stand dans le parc ou lancez directement le programme.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenPublish}
              className="px-3.5 py-2 text-xs font-black text-white bg-[#dc2626] hover:bg-[#ef4444] border-2 border-[#091512] rounded-xl shadow-[0_3px_0_#091512] cursor-pointer"
            >
              + Installer un stand
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer le plan du parc"
              className="p-2 rounded-xl border-2 border-[#091512] bg-stone-100 text-stone-900 hover:bg-stone-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="px-5 py-3 bg-[#FBF8F3] border-b border-stone-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Rechercher une attraction, un auteur…"
            className="sm:col-span-5 px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg"
          />
          <select
            value={category}
            onChange={(e) => onCategoryChange(e.target.value as ProgramCategory | 'Toutes')}
            className="sm:col-span-3 px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg"
          >
            <option value="Toutes">Toutes catégories</option>
            {PROGRAM_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={runtime}
            onChange={(e) => onRuntimeChange(e.target.value as ProgramRuntime | 'Tous')}
            className="sm:col-span-2 px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg"
          >
            <option value="Tous">Tous formats</option>
            <option value="web">App Web</option>
            <option value="console">Console JS</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as ProgramSort)}
            className="sm:col-span-2 px-3 py-2 text-sm bg-white border border-stone-200 rounded-lg"
          >
            <option value="recent">Récents</option>
            <option value="popular">Populaires</option>
            <option value="runs">Plus visités</option>
          </select>
        </div>

        {/* Attraction List */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredPrograms.map((prog) => {
            const parkIndex = allPrograms.findIndex((p) => p.id === prog.id);
            const visited = visitedIds.has(prog.id);
            const slot = getProgramSlotPosition(Math.max(0, parkIndex));
            return (
              <div
                key={prog.id}
                className="bg-white border border-stone-200 rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-emerald-900">
                      {prog.category} · {prog.runtime === 'web' ? 'App Web' : 'Console JS'}
                    </span>
                    <span
                      className={`font-semibold ${
                        visited ? 'text-emerald-700' : 'text-amber-600'
                      }`}
                    >
                      {visited ? '✓ Visitée' : '★ À découvrir'}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-stone-900">{prog.title}</h3>
                  <p className="text-xs text-stone-600 line-clamp-2">{prog.description}</p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100">
                  <span className="text-xs text-stone-500">par {prog.authorName}</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onTeleportToProgram(prog, Math.max(0, parkIndex))}
                      title={`Aller aux coordonnées (${slot.x}, ${slot.y})`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-lg cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Y aller
                    </button>
                    <button
                      type="button"
                      onClick={() => onLaunchProgram(prog)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Lancer
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface ParkContentModalProps {
  modal: ActiveModal;
  selectedProgram: ProgramItem;
  liked: boolean;
  user: User | null;
  userPrograms: ProgramItem[];
  loadingMine: boolean;
  studioDraft: ProgramDraft;
  editingProgramId: string | null;
  onClose: () => void;
  onToggleLike: () => void;
  onFork: (program: ProgramItem) => void;
  onProgramRun: (program: ProgramItem) => void;
  onSaveProgram: (draft: ProgramDraft, editingId: string | null) => Promise<void>;
  onSignIn: () => Promise<void>;
  onOpenProgram: (program: ProgramItem) => void;
  onEditProgram: (program: ProgramItem) => void;
  onDeleteProgram: (programId: string) => Promise<void>;
  onCreateNew: () => void;
}

export function ParkContentModal({
  modal,
  selectedProgram,
  liked,
  user,
  userPrograms,
  loadingMine,
  studioDraft,
  editingProgramId,
  onClose,
  onToggleLike,
  onFork,
  onProgramRun,
  onSaveProgram,
  onSignIn,
  onOpenProgram,
  onEditProgram,
  onDeleteProgram,
  onCreateNew,
}: ParkContentModalProps) {
  if (modal.type === 'none' || modal.type === 'directory') return null;

  const modalLabel =
    modal.type === 'program'
      ? `Attraction · ${selectedProgram.title}`
      : modal.type === 'publish'
        ? editingProgramId
          ? 'Atelier des Créateurs · Modification'
          : 'Atelier des Créateurs · Nouvelle attraction'
        : 'Guichet Mes Attractions';

  return (
    <div
      className="fixed inset-0 z-40 bg-[#091512]/80 flex items-center justify-center p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-[#FBF8F3] border-4 border-[#091512] rounded-3xl max-w-6xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-[0_8px_0_#091512]">
        <div className="px-4 sm:px-6 py-3 bg-white border-b-2 border-[#091512] flex items-center justify-between gap-3 shrink-0">
          <span className="font-display text-sm font-black text-emerald-950 truncate">
            {modalLabel}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer et revenir dans le parc"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-[#091512] bg-stone-100 hover:bg-stone-200 text-stone-900 text-xs font-black cursor-pointer shrink-0"
          >
            <span>Revenir au parc</span>
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto flex-1">
          {modal.type === 'program' && (
            <ProgramRunner
              program={selectedProgram}
              liked={liked}
              onToggleLike={onToggleLike}
              onFork={onFork}
              onProgramRun={onProgramRun}
              onBackToCatalog={onClose}
            />
          )}

          {modal.type === 'publish' && (
            <PublishStudio
              key={`${editingProgramId || 'new'}-${studioDraft.title}`}
              user={user}
              initialDraft={studioDraft}
              editingProgramId={editingProgramId}
              onSaveProgram={onSaveProgram}
              onSignIn={onSignIn}
              onCancel={onClose}
            />
          )}

          {modal.type === 'mine' && (
            <MyProgramsView
              user={user}
              programs={userPrograms}
              loading={loadingMine}
              onSignIn={onSignIn}
              onOpenProgram={onOpenProgram}
              onEditProgram={onEditProgram}
              onDeleteProgram={onDeleteProgram}
              onCreateNew={onCreateNew}
            />
          )}
        </div>
      </div>
    </div>
  );
}
