import { useState } from 'react';
import { Award, BookOpen, CheckCircle, Lock, Play, Sparkles, Trophy, X } from 'lucide-react';
import { STORY_CHAPTERS, STORY_LEVELS, type StoryLevel } from '../game/storyMode';

interface StoryModeModalProps {
  open: boolean;
  completedLevelIndex: number; // 0 to 40
  unlockedFreeRoam: boolean;
  onSelectLevel: (level: StoryLevel) => void;
  onUnlockFreeRoamManual: () => void;
  onClose: () => void;
}

export function StoryModeModal({
  open,
  completedLevelIndex,
  unlockedFreeRoam,
  onSelectLevel,
  onUnlockFreeRoamManual,
  onClose,
}: StoryModeModalProps) {
  const [activeChapterId, setActiveChapterId] = useState<1 | 2 | 3 | 4>(1);

  if (!open) return null;

  const currentChapter = STORY_CHAPTERS.find((c) => c.id === activeChapterId) || STORY_CHAPTERS[0];
  const chapterLevels = STORY_LEVELS.filter((l) => l.chapter === activeChapterId);

  const totalLevels = STORY_LEVELS.length;
  const progressPct = Math.round((completedLevelIndex / totalLevels) * 100);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#091512]/85 backdrop-blur-none flex items-center justify-center p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="story-modal-title"
    >
      <div className="bg-[#FBF8F3] border-4 border-[#091512] rounded-3xl max-w-4xl w-full max-h-[94vh] flex flex-col overflow-hidden shadow-[0_12px_0_#091512]">
        {/* Header */}
        <div className="px-6 py-4 bg-white border-b-2 border-[#091512] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-400 border-2 border-[#091512] flex items-center justify-center shadow-[0_3px_0_#091512]">
              <Trophy className="w-6 h-6 text-[#091512]" />
            </div>
            <div>
              <h2 id="story-modal-title" className="font-display text-xl sm:text-2xl font-black text-stone-900">
                Mode Histoire : Les Légendes du Parc de Noël
              </h2>
              <p className="text-xs font-semibold text-stone-600">
                Progression : {completedLevelIndex}/{totalLevels} Niveaux terminés ({progressPct}%) ·{' '}
                {unlockedFreeRoam ? (
                  <span className="text-emerald-700 font-black">Mode Libre Débloqué ✓</span>
                ) : (
                  <span className="text-amber-700 font-bold">Terminez les 40 niveaux pour débloquer le Mode Libre</span>
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le mode histoire"
            className="p-2.5 rounded-xl border-2 border-[#091512] bg-stone-100 text-stone-900 hover:bg-stone-200 cursor-pointer shadow-[0_2px_0_#091512]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Chapter Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-4 bg-stone-100 border-b-2 border-[#091512]">
          {STORY_CHAPTERS.map((ch) => {
            const isActive = ch.id === activeChapterId;
            const startIdx = (ch.id - 1) * 10;
            const completedInCh = Math.max(0, Math.min(10, completedLevelIndex - startIdx));
            const isChCompleted = completedInCh === 10;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setActiveChapterId(ch.id as 1 | 2 | 3 | 4)}
                className={`p-3 rounded-2xl border-2 border-[#091512] text-left transition-all cursor-pointer flex flex-col justify-between ${
                  isActive
                    ? 'bg-amber-300 text-[#091512] shadow-[0_3px_0_#091512] translate-y-[-1px]'
                    : 'bg-white text-stone-800 hover:bg-stone-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black px-2 py-0.5 rounded-lg bg-[#091512] text-white">
                    Ch. {ch.id}
                  </span>
                  {isChCompleted && <CheckCircle className="w-4 h-4 text-emerald-700" />}
                </div>
                <div className="mt-2 font-display font-black text-xs sm:text-sm line-clamp-1">
                  {ch.title.split(':')[1] || ch.title}
                </div>
                <div className="text-[11px] font-semibold opacity-75 mt-1">
                  {completedInCh}/10 Niveaux
                </div>
              </button>
            );
          })}
        </div>

        {/* Chapter Banner & Level List */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          <div className={`p-4 rounded-2xl border-2 border-[#091512] bg-gradient-to-r ${currentChapter.bgGradient} text-white shadow-[0_4px_0_#091512]`}>
            <h3 className="font-display text-lg font-black">{currentChapter.title}</h3>
            <p className="text-xs font-bold text-amber-200 mt-0.5">{currentChapter.subtitle}</p>
            <p className="text-xs text-stone-100 mt-2">{currentChapter.description}</p>
          </div>

          <div className="space-y-3">
            {chapterLevels.map((lvl) => {
              const globalIndex = (lvl.chapter - 1) * 10 + lvl.levelInChapter; // 1 to 40
              const isCompleted = completedLevelIndex >= globalIndex;
              const isNextToPlay = globalIndex === completedLevelIndex + 1;
              const isUnlocked = completedLevelIndex >= globalIndex - 1; // can play next or completed

              return (
                <div
                  key={lvl.id}
                  className={`p-4 rounded-2xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                    isCompleted
                      ? 'bg-emerald-50 border-emerald-900/30 shadow-[0_3px_0_#065f46]'
                      : isNextToPlay
                      ? 'bg-amber-50/80 border-amber-500 shadow-[0_4px_0_#d97706] ring-2 ring-amber-300'
                      : isUnlocked
                      ? 'bg-white border-[#091512] shadow-[0_3px_0_#091512]'
                      : 'bg-stone-100 border-[#091512]/30 opacity-60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl border-2 border-[#091512] flex items-center justify-center font-display font-black text-sm shrink-0 ${
                        isCompleted
                          ? 'bg-emerald-400 text-[#091512]'
                          : isNextToPlay
                          ? 'bg-amber-400 text-[#091512] animate-pulse'
                          : isUnlocked
                          ? 'bg-amber-300 text-[#091512]'
                          : 'bg-stone-300 text-stone-600'
                      }`}
                    >
                      {isCompleted ? <CheckCircle className="w-5 h-5" /> : isUnlocked ? lvl.levelInChapter : <Lock className="w-5 h-5" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-black text-stone-900 text-sm sm:text-base">
                          {lvl.title}
                        </span>
                        {isCompleted && (
                          <span className="text-[11px] font-black text-emerald-800 bg-emerald-200 border border-emerald-500 px-2 py-0.5 rounded-md">
                            Terminé ✓
                          </span>
                        )}
                        {isNextToPlay && (
                          <span className="text-[11px] font-black text-amber-900 bg-amber-300 border border-amber-500 px-2 py-0.5 rounded-md shadow-sm">
                            Prochain Défi ▶
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-stone-600 mt-0.5">{lvl.description}</p>
                      <p className="text-[11px] italic text-stone-500 mt-1 bg-stone-50 p-2 rounded-lg border border-stone-200">
                        ✨ {lvl.lore}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <div className="text-right text-xs font-bold text-stone-700">
                      <div>💰 +{lvl.rewardGold} Or</div>
                      <div>⭐ +{lvl.rewardXp} XP</div>
                    </div>
                    {isUnlocked ? (
                      <button
                        type="button"
                        onClick={() => onSelectLevel(lvl)}
                        className={`px-4 py-2.5 rounded-xl border-2 border-[#091512] font-display font-black text-xs shadow-[0_3px_0_#091512] cursor-pointer flex items-center gap-1.5 ${
                          isNextToPlay
                            ? 'bg-[#dc2626] hover:bg-[#ef4444] text-white ring-2 ring-red-400'
                            : isCompleted
                            ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            : 'bg-amber-400 hover:bg-amber-300 text-[#091512]'
                        }`}
                      >
                        <Play className="w-4 h-4 fill-white" />
                        {isNextToPlay ? 'Relever le Défi' : isCompleted ? 'Rejouer' : 'Jouer'}
                      </button>
                    ) : (
                      <span className="px-4 py-2.5 rounded-xl border-2 border-stone-300 bg-stone-200 text-stone-500 font-display font-black text-xs">
                        Bloqué
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Dev bypass or unlock free roam banner */}
          <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div>
              <div className="font-display font-black text-amber-900 text-sm">
                Débloquer le Mode Libre instantanément
              </div>
              <p className="text-xs text-amber-700">
                Vous pouvez terminer tous les chapitres d'un coup ou tester directement le Mode Libre.
              </p>
            </div>
            <button
              type="button"
              onClick={onUnlockFreeRoamManual}
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#091512] border-2 border-[#091512] font-display font-black text-xs shadow-[0_3px_0_#091512] cursor-pointer shrink-0"
            >
              {unlockedFreeRoam ? 'Mode Libre Débloqué ✓' : 'Tout Débloquer (Mode Libre)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
