import { BookOpen, Sparkles, X } from 'lucide-react';

interface ChristmasLegendModalProps {
  open: boolean;
  onClose: () => void;
}

export function ChristmasLegendModal({ open, onClose }: ChristmasLegendModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#091512]/85 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legend-title"
    >
      <div className="bg-[#FBF8F3] border-4 border-[#091512] rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-[0_10px_0_#091512]">
        <div className="px-6 py-4 bg-emerald-950 border-b-2 border-[#091512] flex items-center justify-between gap-4 text-amber-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400 border-2 border-[#091512] text-[#091512] flex items-center justify-center font-black">
              ★
            </div>
            <div>
              <h2 id="legend-title" className="font-display text-lg font-black text-amber-300">
                La Légende de CodexLibre & de l’Étoile Polaire
              </h2>
              <p className="text-xs text-emerald-200">
                Conte magique du Royaume de Noël et du Grand Sapin
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la légende"
            className="p-2 rounded-xl border-2 border-[#091512] bg-stone-100 text-stone-900 hover:bg-stone-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto text-sm text-stone-800 leading-relaxed">
          <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 flex items-start gap-3">
            <Sparkles className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm font-semibold">
              Il y a des siècles, au cœur des terres glacées de Borée, le Grand Sapin du Millénaire fut planté par les esprits ancestraux pour illuminer les nuits les plus sombres de l’hiver.
            </p>
          </div>

          <p>
            Chaque année, la magie de Noël s’écoule à travers les branches dorées du Grand Sapin sous forme d’inspiration pure et de code vivant. C’est ainsi que fut érigé <strong className="text-emerald-900">CodexLibre</strong> : un parc d’attractions enchanté où chaque chalet abrite la création magique d’un développeur du royaume.
          </p>

          <p>
            Mais cette année, un grand péril menace la fête ! Le terrible <strong className="text-rose-700">Yéti Roi de Noël</strong>, jaloux de la joie et de la chaleur des chalets, s’est échappé de la Crête du Sud avec ses hordes de lutins farceurs et de loups de givre. Il cherche à éteindre l’Étoile Polaire et à geler les lignes de code de toutes les attractions.
          </p>

          <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-emerald-950 space-y-2">
            <h3 className="font-display font-black text-xs uppercase tracking-wider text-emerald-900">
              Votre Mission d’Aventurier :
            </h3>
            <ul className="list-disc pl-4 space-y-1 text-xs sm:text-sm">
              <li>
                <strong>Explorer le Parc & Découvrir les Stands :</strong> Visitez les 6 attractions magiques disséminées le long des avenues pavées (mini-jeux, utilitaires, outils créatifs).
              </li>
              <li>
                <strong>Combattre dans les Clairières :</strong> Franchissez les arches du Nord et du Sud pour affronter les lutins, les loups et le Yéti Roi de Noël.
              </li>
              <li>
                <strong>Forger votre Légende :</strong> Améliorez vos armes, armures et talismans à la Forge Boréale grâce à l’or gagné en quête !
              </li>
              <li>
                <strong>Partager & Publier :</strong> Utilisez l’Atelier des Créateurs pour installer votre propre programme informatique dans le parc et le partager avec le monde entier.
              </li>
            </ul>
          </div>

          <p className="text-center font-display font-bold text-xs text-stone-600 italic">
            « Que la flamme du code et la magie de Noël guident vos pas vers la victoire ! »
          </p>
        </div>
      </div>
    </div>
  );
}
