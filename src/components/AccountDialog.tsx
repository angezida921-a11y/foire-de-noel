import { LogOut, UserCheck, X } from 'lucide-react';
import type { User } from 'firebase/auth';

interface AccountDialogProps {
  open: boolean;
  user: User | null;
  authError: string | null;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function AccountDialog({
  open,
  user,
  authError,
  onClose,
  onSignIn,
  onSignOut,
}: AccountDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#091512]/80 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-dialog-title"
    >
      <div className="bg-white border border-stone-200 rounded-xl max-w-md w-full p-6 space-y-5 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="account-dialog-title" className="font-display text-xl font-bold text-stone-900">
              {user ? 'Votre compte créateur' : 'Connexion à CodexLibre'}
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              {user
                ? 'Publiez et mettez à jour vos programmes dans le parc de Noël.'
                : 'Connectez-vous pour publier vos programmes, les modifier et enregistrer vos mentions J’aime.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer la fenêtre de compte"
            className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {authError && (
          <div role="alert" className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
            {authError}
          </div>
        )}

        {user ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-[#FBF8F3] border border-stone-200 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-700 text-white flex items-center justify-center font-display font-bold shrink-0">
                {(user.displayName || 'U').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-stone-900 truncate">
                  {user.displayName || 'Utilisateur'}
                </div>
                <div className="text-xs text-stone-500 truncate">{user.email}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void onSignOut()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-stone-700 border border-stone-200 rounded-lg hover:bg-stone-50 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Se déconnecter
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => void onSignIn()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 cursor-pointer"
            >
              <UserCheck className="w-4 h-4" />
              Continuer avec Google
            </button>
            <p className="text-xs text-stone-500 text-center">
              L’accès aux attractions publiques reste libre et ouvert sans connexion.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
