import { Gift, Shield, Sparkles, Sword, Trophy, X } from 'lucide-react';
import {
  computeHeroStats,
  getGearUpgradeCost,
  HERO_CLASSES,
  MAX_GEAR_TIER,
  xpForNextLevel,
  type HeroClass,
} from '../game/mmoEngine';

interface HeroForgeModalProps {
  open: boolean;
  heroName: string;
  heroClass: HeroClass;
  level: number;
  xp: number;
  gold: number;
  kills: number;
  weaponTier: number;
  armorTier: number;
  talismanTier: number;
  visitedCount: number;
  unlockedPerks: Record<string, boolean>;
  onUpgrade: (slot: 'weapon' | 'armor' | 'talisman') => void;
  onBuyPerk: (perkId: string, cost: number) => void;
  onClose: () => void;
}

export function HeroForgeModal({
  open,
  heroName,
  heroClass,
  level,
  xp,
  gold,
  kills,
  weaponTier,
  armorTier,
  talismanTier,
  visitedCount,
  unlockedPerks,
  onUpgrade,
  onBuyPerk,
  onClose,
}: HeroForgeModalProps) {
  if (!open) return null;

  const meta = HERO_CLASSES[heroClass];
  const stats = computeHeroStats(heroClass, level, {
    weaponTier,
    armorTier,
    talismanTier,
  });
  const neededXp = xpForNextLevel(level);
  const xpPct = Math.min(100, Math.round((xp / Math.max(1, neededXp)) * 100));

  const gearSlots: Array<{
    key: 'weapon' | 'armor' | 'talisman';
    title: string;
    bonus: string;
    tier: number;
    icon: typeof Sword;
  }> = [
    {
      key: 'weapon',
      title: 'Arme Boréale',
      bonus: '+7 Attaque par palier',
      tier: weaponTier,
      icon: Sword,
    },
    {
      key: 'armor',
      title: 'Armure d’Hiver',
      bonus: '+4 Défense · +26 PV Max',
      tier: armorTier,
      icon: Shield,
    },
    {
      key: 'talisman',
      title: 'Talisman Étoile',
      bonus: '+22 PM · +3 Attaque · +6 Vitesse',
      tier: talismanTier,
      icon: Sparkles,
    },
  ];

  const shopItems = [
    {
      id: 'perk-speed',
      title: 'Bottes de Lutin Rapide',
      desc: '+18 Vitesse permanente de déplacement dans le parc',
      cost: 150,
      icon: '⚡',
    },
    {
      id: 'perk-aura',
      title: 'Aura du Grand Sapin',
      desc: 'Régénération passive de +5 PV toutes les 5 secondes',
      cost: 240,
      icon: '✨',
    },
    {
      id: 'perk-crit',
      title: 'Lame des Fêtes Magique',
      desc: '+25% de dégâts critiques sur toutes vos compétences',
      cost: 380,
      icon: '🎁',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-40 bg-[#091512]/80 flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="forge-title"
    >
      <div className="bg-[#FBF8F3] border-4 border-[#091512] rounded-3xl max-w-3xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-[0_8px_0_#091512]">
        <div className="px-5 py-4 bg-white border-b-2 border-[#091512] flex items-center justify-between gap-4">
          <div>
            <h2 id="forge-title" className="font-display text-xl font-black text-stone-900">
              Héros, Forge & Boutique du Père Noël
            </h2>
            <p className="text-xs font-semibold text-stone-500">
              {heroName} · {meta.name} · Niveau {level} · {visitedCount} Stands Découverts
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3.5 py-1.5 rounded-xl bg-amber-300 border-2 border-[#091512] text-[#091512] font-display font-black text-sm tabular-nums shadow-[0_2px_0_#091512]">
              {gold} Or
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer la boutique"
              className="p-2 rounded-xl border-2 border-[#091512] bg-stone-100 text-stone-900 hover:bg-stone-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-6 overflow-y-auto">
          {/* Stats Grid */}
          <div className="bg-white border-2 border-[#091512] rounded-2xl p-4 space-y-3 shadow-[0_3px_0_#e7e5e4]">
            <div className="flex items-center justify-between text-xs font-bold text-stone-700">
              <span>Expérience (Niveau {level})</span>
              <span className="tabular-nums">
                {xp} / {neededXp} XP ({xpPct}%)
              </span>
            </div>
            <div className="h-3 rounded-full bg-stone-200 border border-[#091512] overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all"
                style={{ width: `${xpPct}%` }}
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
              <div className="p-2.5 rounded-xl bg-[#FBF8F3] border-2 border-stone-200">
                <div className="text-[11px] font-semibold text-stone-500">Points de Vie</div>
                <div className="font-display font-black text-stone-900 tabular-nums">
                  {stats.maxHp} PV
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FBF8F3] border-2 border-stone-200">
                <div className="text-[11px] font-semibold text-stone-500">Attaque</div>
                <div className="font-display font-black text-red-700 tabular-nums">
                  {stats.attack} ATK
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FBF8F3] border-2 border-stone-200">
                <div className="text-[11px] font-semibold text-stone-500">Défense</div>
                <div className="font-display font-black text-emerald-800 tabular-nums">
                  {stats.defense} DEF
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#FBF8F3] border-2 border-stone-200">
                <div className="text-[11px] font-semibold text-stone-500">Vitesse</div>
                <div className="font-display font-black text-stone-900 tabular-nums">
                  {stats.speed}
                </div>
              </div>
            </div>
          </div>

          {/* Gear Upgrades */}
          <div className="space-y-2.5">
            <h3 className="font-display text-sm font-black text-stone-800">
              1. Forge d’Équipement Boréal
            </h3>
            {gearSlots.map((slot) => {
              const Icon = slot.icon;
              const cost = getGearUpgradeCost(slot.tier);
              const canAfford = cost !== null && gold >= cost;
              return (
                <div
                  key={slot.key}
                  className="bg-white border-2 border-[#091512] rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-300 border-2 border-[#091512] text-[#091512] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-black text-sm text-stone-900">
                          {slot.title}
                        </span>
                        <span className="text-xs font-bold text-emerald-900 bg-emerald-100 border border-emerald-400 px-2 py-0.5 rounded-md">
                          Palier {slot.tier}/{MAX_GEAR_TIER}
                        </span>
                      </div>
                      <p className="text-xs text-stone-500">{slot.bonus}</p>
                    </div>
                  </div>

                  {cost === null ? (
                    <span className="text-xs font-black text-emerald-700 px-3 py-2">
                      Niveau Max
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onUpgrade(slot.key)}
                      className={`px-4 py-2 rounded-xl border-2 text-xs font-black transition-all shrink-0 ${
                        canAfford
                          ? 'bg-[#dc2626] hover:bg-[#ef4444] border-[#091512] text-white shadow-[0_3px_0_#091512] cursor-pointer'
                          : 'bg-stone-100 border-stone-300 text-stone-400 cursor-not-allowed'
                      }`}
                    >
                      Améliorer ({cost} Or)
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Boutique de Noël & Objets Uniques */}
          <div className="space-y-2.5">
            <h3 className="font-display text-sm font-black text-stone-800">
              2. Boutique Magique du Père Noël (Objets uniques & Passifs)
            </h3>
            {shopItems.map((item) => {
              const unlocked = Boolean(unlockedPerks[item.id]);
              const canAfford = !unlocked && gold >= item.cost;
              return (
                <div
                  key={item.id}
                  className="bg-white border-2 border-[#091512] rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-100 border-2 border-[#091512] text-xl flex items-center justify-center shrink-0">
                      {item.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-black text-sm text-stone-900">
                          {item.title}
                        </span>
                        {unlocked && (
                          <span className="text-xs font-black text-amber-900 bg-amber-300 border border-[#091512] px-2 py-0.5 rounded-md">
                            Débloqué ✓
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-stone-500">{item.desc}</p>
                    </div>
                  </div>

                  {unlocked ? (
                    <span className="text-xs font-black text-emerald-700 px-3 py-2">
                      Acquis
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onBuyPerk(item.id, item.cost)}
                      className={`px-4 py-2 rounded-xl border-2 text-xs font-black transition-all shrink-0 ${
                        canAfford
                          ? 'bg-amber-400 hover:bg-amber-300 border-[#091512] text-[#091512] shadow-[0_3px_0_#091512] cursor-pointer'
                          : 'bg-stone-100 border-stone-300 text-stone-400 cursor-not-allowed'
                      }`}
                    >
                      Acheter ({item.cost} Or)
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
