import { useState, useEffect } from 'react';
import { Award, CheckCircle, ChevronRight, Compass, MapPin, Play, Sparkles, Swords, Trophy, X, Zap } from 'lucide-react';
import { getNextStoryLevel, type StoryLevel } from '../game/storyMode';
import { parkAudio } from '../game/parkAudio';

interface StoryChallengeModalProps {
  level: StoryLevel | null;
  open: boolean;
  heroPos?: { x: number; y: number };
  onStartMission: (level: StoryLevel, teleport: boolean) => void;
  onSuccess: (level: StoryLevel) => void;
  onGoNextLevel: (nextLevel: StoryLevel) => void;
  onOpenChapters: () => void;
  onClose: () => void;
}

export function StoryChallengeModal({
  level,
  open,
  heroPos,
  onStartMission,
  onSuccess,
  onGoNextLevel,
  onOpenChapters,
  onClose,
}: StoryChallengeModalProps) {
  const [isVictory, setIsVictory] = useState(false);

  useEffect(() => {
    if (level) {
      setIsVictory(false);
    }
  }, [level]);

  if (!open || !level) return null;

  const nextLevel = getNextStoryLevel(level.id);

  // Compute distance in pixels / meters to target
  const dx = heroPos ? heroPos.x - level.targetPos.x : 0;
  const dy = heroPos ? heroPos.y - level.targetPos.y : 0;
  const distPx = Math.round(Math.sqrt(dx * dx + dy * dy));
  const distMeters = Math.max(0, Math.round(distPx / 15));
  const isNearby = distPx < 160;

  const handleValidateNow = () => {
    parkAudio.playRideJoy();
    setIsVictory(true);
    onSuccess(level);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#091512]/90 backdrop-blur-none flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mission-title"
    >
      <div className="bg-[#FBF8F3] border-4 border-[#091512] rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-[0_12px_0_#091512]">
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b-2 border-[#091512] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400 border-2 border-[#091512] flex items-center justify-center font-display font-black text-sm shadow-[0_2px_0_#091512]">
              {level.chapter}.{level.levelInChapter}
            </div>
            <div>
              <span className="text-[11px] font-black px-2 py-0.5 rounded-lg bg-emerald-100 border border-emerald-500 text-emerald-900">
                Chapitre {level.chapter} · Niveau {level.levelInChapter} / 10
              </span>
              <h2 id="mission-title" className="font-display text-xl font-black text-stone-900 mt-0.5">
                {level.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fiche de mission"
            className="p-2 rounded-xl border-2 border-[#091512] bg-stone-100 text-stone-900 hover:bg-stone-200 cursor-pointer shadow-[0_2px_0_#091512]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Victory View */}
          {isVictory ? (
            <div className="p-6 rounded-3xl bg-white border-3 border-[#091512] text-center space-y-4 shadow-[0_6px_0_#091512]">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-400 border-3 border-[#091512] flex items-center justify-center text-3xl shadow-[0_4px_0_#091512] animate-bounce">
                🏆
              </div>

              <div>
                <h3 className="font-display text-2xl font-black text-emerald-800">
                  NIVEAU {level.chapter}.{level.levelInChapter} ACCOMPLI !
                </h3>
                <p className="text-xs font-bold text-stone-600 mt-1">
                  Bravo, l'objectif dans le parc a été validé avec brio !
                </p>
              </div>

              {/* Reward Pills */}
              <div className="flex items-center justify-center gap-3">
                <span className="px-3.5 py-1.5 rounded-xl bg-amber-300 border-2 border-[#091512] text-[#091512] font-display font-black text-xs shadow-[0_2px_0_#091512]">
                  💰 +{level.rewardGold} Or
                </span>
                <span className="px-3.5 py-1.5 rounded-xl bg-emerald-300 border-2 border-[#091512] text-[#091512] font-display font-black text-xs shadow-[0_2px_0_#091512]">
                  ⭐ +{level.rewardXp} XP
                </span>
              </div>

              {/* Action Buttons for Next Level */}
              <div className="space-y-2.5 pt-3">
                {nextLevel ? (
                  <button
                    type="button"
                    onClick={() => onGoNextLevel(nextLevel)}
                    className="w-full py-3.5 px-4 rounded-2xl bg-[#dc2626] hover:bg-[#ef4444] text-white border-3 border-[#091512] font-display font-black text-sm shadow-[0_4px_0_#091512] cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>Passer à la Mission Suivante : {nextLevel.title}</span>
                    <ChevronRight className="w-5 h-5 stroke-[3]" />
                  </button>
                ) : (
                  <div className="p-3 rounded-2xl bg-amber-100 border-2 border-amber-400 text-amber-900 font-display font-black text-sm">
                    🎉 Tous les 40 niveaux sont complétés ! Le Mode Libre est débloqué !
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onOpenChapters}
                    className="py-2.5 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#091512] border-2 border-[#091512] font-display font-black text-xs shadow-[0_2px_0_#091512] cursor-pointer"
                  >
                    📖 Carte des 40 Niveaux
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="py-2.5 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 border-2 border-[#091512] font-display font-black text-xs shadow-[0_2px_0_#091512] cursor-pointer"
                  >
                    🌲 Continuer dans le Parc
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Mission Objective Card */}
              <div className="bg-white border-3 border-[#091512] rounded-2xl p-5 space-y-4 shadow-[0_4px_0_#091512]">
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-300 border-2 border-[#091512] flex items-center justify-center text-xl shrink-0">
                    🎯
                  </div>
                  <div>
                    <h3 className="font-display font-black text-stone-900 text-base">
                      Objectif en jeu dans le parc
                    </h3>
                    <p className="text-sm font-bold text-emerald-950 mt-1 bg-emerald-50 p-3 rounded-xl border border-emerald-300">
                      {level.description}
                    </p>
                  </div>
                </div>

                {/* Lore note */}
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs italic text-amber-900">
                  ✨ <strong>Légende de Noël :</strong> {level.lore}
                </div>

                {/* Distance info */}
                <div className="flex items-center justify-between text-xs font-bold text-stone-600 bg-stone-100 p-3 rounded-xl border border-stone-200">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-red-600" />
                    Cible dans le parc : ({level.targetPos.x}, {level.targetPos.y})
                  </span>
                  <span className="font-mono text-stone-900">
                    Distance : {distMeters > 0 ? `~${distMeters} m` : 'Sur place'}
                  </span>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => onStartMission(level, false)}
                    className="w-full py-3.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-display font-black text-xs sm:text-sm border-2 border-[#091512] shadow-[0_3px_0_#091512] cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Compass className="w-4 h-4" />
                    Lancer & Guider dans le Parc
                  </button>

                  <button
                    type="button"
                    onClick={() => onStartMission(level, true)}
                    className="w-full py-3.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#091512] font-display font-black text-xs sm:text-sm border-2 border-[#091512] shadow-[0_3px_0_#091512] cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Zap className="w-4 h-4 text-[#091512]" />
                    Téléporter directement sur place
                  </button>
                </div>

                {/* Direct completion button if nearby or already achieved */}
                <div className="pt-2 border-t border-stone-200 flex items-center justify-between">
                  <div className="text-xs font-bold text-stone-600">
                    Récompense : <span className="text-amber-700 font-black">+{level.rewardGold} Or</span>,{' '}
                    <span className="text-emerald-800 font-black">+{level.rewardXp} XP</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleValidateNow}
                    className="px-4 py-2 rounded-xl border-2 border-[#091512] bg-[#dc2626] hover:bg-[#ef4444] text-white font-display font-black text-xs shadow-[0_2px_0_#091512] cursor-pointer flex items-center gap-1.5"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Valider la Mission
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
