import type { ParkTheme, SeasonId } from './parkTheme.types.ts';
import { AUTOMNE_THEME } from './presets/automneTheme.ts';
import { NOEL_THEME } from './presets/noelTheme.ts';
import { PRINTEMPS_THEME } from './presets/printempsTheme.ts';

/**
 * =========================================================================
 *  POINT D'ENTRÉE UNIQUE POUR CHANGER LA SAISON OU LES FÊTES DU PARC
 *  Changer simplement ACTIVE_SEASON_ID ci-dessous ('noel' | 'printemps' | 'automne')
 *  pour basculer instantanément tous les graphismes 3D, sols, arbres, météo et ciels !
 * =========================================================================
 */
export const ACTIVE_SEASON_ID: SeasonId = 'noel';

export const PARK_THEMES: Record<SeasonId, ParkTheme> = {
  noel: NOEL_THEME,
  printemps: PRINTEMPS_THEME,
  automne: AUTOMNE_THEME,
};

export function getParkTheme(seasonId: SeasonId): ParkTheme {
  return PARK_THEMES[seasonId] ?? NOEL_THEME;
}

export function resolveActiveParkTheme(): ParkTheme {
  if (typeof window !== 'undefined') {
    try {
      const param = new URLSearchParams(window.location.search).get('theme');
      if (param === 'printemps' || param === 'noel' || param === 'automne') {
        return getParkTheme(param);
      }
    } catch {
      // Ignore invalid URL query parsing
    }
  }
  return getParkTheme(ACTIVE_SEASON_ID);
}

export const ACTIVE_PARK_THEME: ParkTheme = resolveActiveParkTheme();
