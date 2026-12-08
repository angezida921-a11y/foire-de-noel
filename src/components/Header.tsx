import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { User } from 'firebase/auth';

export type AppView = 'catalog' | 'runner' | 'publish' | 'mine';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  user: User | null;
  onOpenAccount: () => void;
}

export function Header({ activeView, onNavigate, user, onOpenAccount }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'catalog', label: 'Catalogue' },
    { id: 'runner', label: 'Exécuteur' },
    { id: 'mine', label: 'Mes programmes' },
  ];

  const handleNav = (view: AppView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FFFDF9]/95 backdrop-blur-sm border-b border-stone-200">
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-red-700 via-amber-500 to-emerald-800"
      />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#catalogue"
          onClick={(e) => {
            e.preventDefault();
            handleNav('catalog');
          }}
          className="font-display text-xl font-bold tracking-tight text-emerald-950 whitespace-nowrap shrink-0"
        >
          CodexLibre
        </a>

        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'border-red-700 text-stone-900 font-semibold'
                    : 'border-transparent text-stone-600 hover:text-stone-900 hover:border-amber-400'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={onOpenAccount}
            className="py-1.5 border-b-2 border-transparent text-stone-600 hover:text-stone-900 hover:border-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[160px] truncate"
          >
            {user ? user.displayName || 'Mon compte' : 'Connexion'}
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('publish')}
            className="hidden sm:inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Publier un programme
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-100 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-stone-200 bg-[#FFFDF9] px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                activeView === item.id
                  ? 'bg-amber-50 text-stone-900 font-semibold'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenAccount();
            }}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
          >
            {user ? `Compte (${user.displayName || 'Connecté'})` : 'Connexion'}
          </button>
          <button
            type="button"
            onClick={() => handleNav('publish')}
            className="mt-2 w-full px-4 py-2.5 text-sm font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 cursor-pointer"
          >
            Publier un programme
          </button>
        </div>
      )}
    </header>
  );
}
