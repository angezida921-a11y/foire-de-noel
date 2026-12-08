import { BookOpen, Plus, Swords } from 'lucide-react';
import { useEffect } from 'react';
import { HERO_CLASSES, type HeroClass } from '../game/mmoEngine';

interface ParkTitleScreenProps {
  totalAttractions: number;
  heroName: string;
  heroClass: HeroClass;
  onHeroNameChange: (name: string) => void;
  onHeroClassChange: (cls: HeroClass) => void;
  onStart: () => void;
  onOpenStory: () => void;
  onOpenPublish: () => void;
}

const CLASS_ORDER: HeroClass[] = ['paladin', 'mage', 'rodeur'];

export function ParkTitleScreen({
  totalAttractions,
  heroName,
  heroClass,
  onHeroNameChange,
  onHeroClassChange,
  onStart,
  onOpenStory,
  onOpenPublish,
}: ParkTitleScreenProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.code === 'Enter') {
          e.preventDefault();
          onStart();
        }
        return;
      }
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStart]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 pointer-events-none">
      <div className="pointer-events-auto max-w-lg w-full rounded-3xl bg-[#0e2d24] border-4 border-[#091512] px-5 py-6 sm:px-7 sm:py-7 shadow-[0_10px_0_#091512] space-y-5">
        <div className="flex flex-col items-center text-center gap-2.5">
          {/* Custom inline SVG Stylized Cartoon Christmas MMORPG Crest */}
          <svg
            width="74"
            height="64"
            viewBox="0 0 76 64"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <circle cx="38" cy="34" r="27" fill="#14532d" stroke="#091512" strokeWidth="4" />
            <circle cx="38" cy="34" r="23" stroke="#fbbf24" strokeWidth="2.5" />
            <path
              d="M38 11L53 33H44L56 47H20L32 33H23L38 11Z"
              fill="#10b981"
              stroke="#091512"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path d="M38 12L46 25H30L38 12Z" fill="#6ee7b7" />
            <rect x="35" y="47" width="6" height="6" rx="1" fill="#78350f" stroke="#091512" strokeWidth="1.5" />
            <circle cx="38" cy="9" r="4.5" fill="#fde047" stroke="#091512" strokeWidth="2" />
          </svg>

          <div>
            <p className="inline-block px-2.5 py-0.5 rounded-lg bg-[#dc2626] border-2 border-[#091512] text-[11px] font-extrabold uppercase tracking-[0.14em] text-amber-100 shadow-[0_2px_0_#091512]">
              MMORPG 3D · Parc de Noël
            </p>
            <h1 className="font-display text-4xl font-black text-amber-300 tracking-tight mt-1.5 drop-shadow-[0_3px_0_#091512]">
              CodexLibre
            </h1>
            <p className="text-xs sm:text-sm font-medium text-emerald-100 mt-1">
              Mode Histoire (40 Niveaux), combats multijoueurs, forge et {totalAttractions} programmes exécutables.
            </p>
          </div>
        </div>

        {/* Hero Name + Class Picker */}
        <div className="space-y-3">
          <div>
            <label
              htmlFor="hero-name-input"
              className="block text-xs font-extrabold uppercase tracking-wide text-amber-200 mb-1"
            >
              Nom de votre personnage
            </label>
            <input
              id="hero-name-input"
              type="text"
              value={heroName}
              maxLength={22}
              onChange={(e) => onHeroNameChange(e.target.value)}
              placeholder="Ex. Kael Boréal"
              className="w-full px-3.5 py-2.5 text-sm font-bold rounded-xl bg-[#071913] border-2 border-[#091512] text-amber-50 placeholder:text-emerald-200/40 shadow-inner"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            {CLASS_ORDER.map((cid) => {
              const meta = HERO_CLASSES[cid];
              const selected = heroClass === cid;
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => onHeroClassChange(cid)}
                  className={`p-2.5 rounded-2xl border-2 border-[#091512] text-left transition-transform cursor-pointer ${
                    selected
                      ? 'bg-amber-400 text-[#091512] shadow-[0_4px_0_#091512] -translate-y-0.5'
                      : 'bg-[#123d30] text-emerald-100 hover:bg-[#174d3d] shadow-[0_3px_0_#091512]'
                  }`}
                >
                  <div className="font-display font-black text-xs">
                    {meta.name.split(' ')[0]}
                  </div>
                  <div
                    className={`text-[10px] font-bold mt-0.5 ${
                      selected ? 'text-stone-900' : 'text-amber-300'
                    }`}
                  >
                    {meta.role}
                  </div>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] font-semibold text-amber-100/90 text-center">
            {HERO_CLASSES[heroClass].name} — {HERO_CLASSES[heroClass].description}
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onOpenStory}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-black text-[#091512] bg-amber-400 hover:bg-amber-300 active:translate-y-0.5 border-3 border-[#091512] rounded-2xl transition-all shadow-[0_4px_0_#091512] cursor-pointer"
          >
            📖 Mode Histoire (4 Chapitres / 40 Niveaux)
          </button>

          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-black text-white bg-emerald-700 hover:bg-emerald-600 active:translate-y-0.5 border-3 border-[#091512] rounded-2xl transition-all shadow-[0_4px_0_#091512] cursor-pointer"
          >
            <Swords className="w-4 h-4" />
            Mode Libre (Exploration & MMORPG)
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                const event = new CustomEvent('open-legend');
                window.dispatchEvent(event);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-extrabold text-amber-100 bg-[#133d31] hover:bg-[#184c3d] active:translate-y-0.5 border-2 border-[#091512] rounded-xl transition-all shadow-[0_3px_0_#091512] cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-amber-300" />
              Légende de Noël
            </button>
            <button
              type="button"
              onClick={onOpenPublish}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-extrabold text-amber-50 bg-[#dc2626] hover:bg-[#ef4444] active:translate-y-0.5 border-2 border-[#091512] rounded-xl transition-all shadow-[0_3px_0_#091512] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Publier un stand
            </button>
          </div>
        </div>

        <p className="text-[11px] font-bold text-emerald-200/85 text-center tracking-wide">
          ZQSD / Flèches Déplacer · 1/2/3/Espace Compétences · E Stand · T Chat
        </p>
      </div>
    </div>
  );
}
