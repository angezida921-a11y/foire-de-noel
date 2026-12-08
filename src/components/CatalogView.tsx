import { ArrowRight, Play, Search, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type {
  ProgramCategory,
  ProgramItem,
  ProgramRuntime,
  ProgramSort,
} from '../types/program';
import {
  PROGRAM_CATEGORIES,
  formatCompactCount,
  formatFrenchDate,
} from '../utils/programLogic';

interface CatalogViewProps {
  programs: ProgramItem[];
  totalProgramsCount: number;
  loading: boolean;
  search: string;
  onSearchChange: (val: string) => void;
  category: ProgramCategory | 'Toutes';
  onCategoryChange: (cat: ProgramCategory | 'Toutes') => void;
  runtime: ProgramRuntime | 'Tous';
  onRuntimeChange: (rt: ProgramRuntime | 'Tous') => void;
  sortBy: ProgramSort;
  onSortChange: (sort: ProgramSort) => void;
  onSelectProgram: (program: ProgramItem) => void;
  onOpenPublish: () => void;
  onResetFilters: () => void;
}

export function CatalogView({
  programs,
  totalProgramsCount,
  loading,
  search,
  onSearchChange,
  category,
  onCategoryChange,
  runtime,
  onRuntimeChange,
  sortBy,
  onSortChange,
  onSelectProgram,
  onOpenPublish,
  onResetFilters,
}: CatalogViewProps) {
  const [heroImgError, setHeroImgError] = useState(false);

  return (
    <div className="space-y-10">
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between bg-white border border-stone-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="space-y-4">
            <div className="text-xs font-semibold text-red-700 tracking-wide">
              Parc d’hiver ouvert pour Noël · Entrée libre pour tous
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-stone-900 leading-[1.12] text-balance">
              Le Parc d’Attractions de Noël, ouvert à tous les créateurs.
            </h1>
            <p className="text-base text-stone-600 leading-relaxed max-w-2xl">
              Montez à bord des attractions numériques publiées par la communauté ou installez votre propre programme — mini-jeux d’arcade, outils pratiques et manèges algorithmiques exécutables sans attente.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onOpenPublish}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Publier un programme
                <ArrowRight className="w-4 h-4" />
              </button>
              {programs.length > 0 && (
                <button
                  type="button"
                  onClick={() => onSelectProgram(programs[0])}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-emerald-950 bg-amber-100/80 border border-amber-200 rounded-lg hover:bg-amber-200/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  Essayer un programme
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-5 border-t border-stone-200">
            <div>
              <div className="font-display text-lg sm:text-2xl font-bold text-stone-900 tabular-nums whitespace-nowrap">
                {totalProgramsCount}
              </div>
              <div className="text-xs text-stone-500">Attractions ouvertes</div>
            </div>
            <div>
              <div className="font-display text-lg sm:text-2xl font-bold text-emerald-900 tabular-nums whitespace-nowrap">
                2 pavillons
              </div>
              <div className="text-xs text-stone-500">App Web & Console JS</div>
            </div>
            <div>
              <div className="font-display text-lg sm:text-2xl font-bold text-red-700 tabular-nums whitespace-nowrap">
                Ouvert
              </div>
              <div className="text-xs text-stone-500">Saison de Noël</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 relative border border-stone-200 rounded-xl overflow-hidden bg-emerald-950 min-h-[260px]">
          {!heroImgError ? (
            <img
              src="/src/assets/images/christmas_amusement_park_hero_1796678963089.jpg"
              alt="Parc d’attractions de Noël enneigé avec grande roue illuminée, carrousel en bois et chalets de fête"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgError(true)}
              className="w-full h-full object-cover block"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-emerald-950 to-red-900 text-amber-50">
              <Sparkles className="w-10 h-10 text-amber-300 mb-3" />
              <p className="font-display font-semibold">
                Grand Parc d’Attractions de Noël
              </p>
            </div>
          )}
        </div>
      </section>

      <section aria-label="Catalogue des programmes" className="space-y-5">
        <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1">
              <label htmlFor="catalog-search" className="sr-only">
                Rechercher un programme ou un auteur
              </label>
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="catalog-search"
                type="search"
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Rechercher une attraction, un programme ou un créateur..."
                className="w-full pl-10 pr-4 py-2 text-sm border border-stone-200 rounded-lg bg-[#FBF8F3] focus:bg-white text-stone-900"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <label htmlFor="runtime-filter" className="sr-only">
                Filtrer par environnement
              </label>
              <select
                id="runtime-filter"
                value={runtime}
                onChange={(e) => onRuntimeChange(e.target.value as ProgramRuntime | 'Tous')}
                className="px-3 py-2 text-sm border border-stone-200 rounded-lg bg-white text-stone-700"
              >
                <option value="Tous">Tous les pavillons</option>
                <option value="web">Application Web</option>
                <option value="console">Script Console JS</option>
              </select>

              <label htmlFor="sort-filter" className="sr-only">
                Trier les programmes
              </label>
              <select
                id="sort-filter"
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value as ProgramSort)}
                className="px-3 py-2 text-sm border border-stone-200 rounded-lg bg-white text-stone-700"
              >
                <option value="recent">Plus récents</option>
                <option value="popular">Plus appréciés</option>
                <option value="runs">Plus fréquentés</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Filtrer par catégorie">
            {(['Toutes', ...PROGRAM_CATEGORIES] as const).map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onCategoryChange(cat)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-emerald-900 text-white'
                      : 'bg-stone-100 text-stone-700 hover:bg-amber-100/70 hover:text-stone-900'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="bg-white border border-stone-200 rounded-xl p-5 space-y-3 animate-pulse"
              >
                <div className="h-3 w-1/2 bg-stone-200 rounded" />
                <div className="h-5 w-3/4 bg-stone-200 rounded" />
                <div className="h-10 w-full bg-stone-100 rounded" />
                <div className="h-8 w-24 bg-stone-200 rounded" />
              </div>
            ))}
          </div>
        ) : programs.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-xl p-10 text-center space-y-3">
            <h2 className="font-display text-lg font-semibold text-stone-900">
              Aucune attraction ne correspond à votre recherche
            </h2>
            <p className="text-sm text-stone-600">
              Modifiez vos filtres ou installez le premier programme dans cette allée du parc.
            </p>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={onResetFilters}
                className="px-4 py-2 text-sm font-medium border border-stone-200 rounded-lg text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                Réinitialiser les filtres
              </button>
              <button
                type="button"
                onClick={onOpenPublish}
                className="px-4 py-2 text-sm font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 cursor-pointer"
              >
                Publier un programme
              </button>
            </div>
          </div>
        ) : (
          <div
            data-testid="program-grid"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {programs.map((program) => (
              <article
                key={program.id}
                className="bg-white border border-stone-200 rounded-xl p-5 flex flex-col justify-between gap-5 hover:border-amber-300 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="text-xs text-stone-500 flex flex-wrap items-center gap-x-1.5">
                    <span className="font-medium text-emerald-900">{program.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{program.runtime === 'web' ? 'App Web' : 'Console JS'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatFrenchDate(program.createdAtMs)}</span>
                  </div>

                  <h2 className="font-display text-lg font-bold text-stone-900 leading-snug">
                    {program.title}
                  </h2>

                  <p className="text-sm text-stone-600 line-clamp-2 leading-relaxed">
                    {program.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-stone-100 flex items-center justify-between gap-3">
                  <div className="text-xs text-stone-500 truncate">
                    <span>par {program.authorName}</span>
                    <span className="mx-1.5" aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatCompactCount(program.runsCount)} visites</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProgram(program)}
                    aria-label={`Utiliser ${program.title}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-900 rounded-lg hover:bg-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Utiliser
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
