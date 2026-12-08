import type { ParkTheme } from '../parkTheme.types';

/**
 * Thème : Automne & Fêtes d'Automne
 * Prairies dorées, arbres ambre et écarlates, feuilles tourbillonnantes et lanternes chaudes.
 */
export const AUTOMNE_THEME: ParkTheme = {
  id: 'automne',
  name: 'Automne Doré',
  description: 'Feuillages roux et dorés, feuilles tourbillonnantes et lanternes d’automne.',

  inkOutlineHex: 0x091512,
  inkOutlineCss: '#091512',

  ground: {
    terrainAlbedoBase: '#fde68a',
    terrainDriftColor: '#fcd34d',
    terrainFleckColor: '#fb923c',
    terrainSparkleColor: 'rgba(239, 68, 68, 0.45)',
    terrainTintHex: 0xfef3c7,
    safePlazaTintHex: 0xfef9c3,
    cobbleBaseColor: '#9c7f63',
    cobbleStonePalette: ['#e7d3b8', '#d9c09f', '#cfa984', '#eddcc4'],
    cobbleInkColor: '#452b16',
    centralPlazaTintHex: 0xfde68a,
    centralPlazaCurbHex: 0x091512,
  },

  foliage: {
    trunkHex: 0x5c3419,
    treeTier1Hex: 0xd97706,
    treeTier2Hex: 0xea580c,
    treeTipHex: 0xfacc15,
    showTreeTips: true,
    centerpieceName: 'Grand Chêne d’Automne',
    centerpieceTiers: [
      { y: 2.5, r: 3.15, h: 2.6, color: 0xb45309 },
      { y: 4.1, r: 2.48, h: 2.4, color: 0xd97706 },
      { y: 5.5, r: 1.84, h: 2.1, color: 0xea580c },
      { y: 6.7, r: 1.2, h: 1.7, color: 0xf59e0b },
    ],
    centerpieceCollarHex: 0xfef08a,
    showCenterpieceCollars: false,
    centerpieceOrnamentColors: [0xfacc15, 0xa855f7, 0xef4444, 0xfb923c],
    centerpieceStarHex: 0xfacc15,
    centerpieceStarEmissiveHex: 0xea580c,
    giftBoxes: [
      { x: -1.65, z: 1.45, w: 0.92, h: 0.78, boxColor: 0xea580c, ribbonColor: 0xfacc15 },
      { x: 1.55, z: 1.5, w: 0.96, h: 0.82, boxColor: 0x9333ea, ribbonColor: 0xfef08a },
      { x: 0.2, z: 2.05, w: 0.82, h: 0.68, boxColor: 0xf59e0b, ribbonColor: 0x991b1b },
      { x: -1.5, z: -1.4, w: 0.86, h: 0.72, boxColor: 0x991b1b, ribbonColor: 0xfacc15 },
    ],
  },

  architecture: {
    woodBaseColor: '#783f1c',
    woodPlankPalette: ['#965228', '#854520', '#753c1a', '#a15b2d'],
    woodSeamColor: '#1f1209',
    fenceWoodHex: 0x78350f,
    garlandBulbColors: ['#f97316', '#facc15', '#a855f7', '#ef4444'],
    showRoofSnowCap: false,
    roofSnowCapHex: 0xfef3c7,
    showGateSnowCap: false,
    gateWoodHex: 0x6b3a1b,
    gateWreathHex: 0xd97706,
    gateBowHex: 0x9333ea,
    lampPostHex: 0xea580c,
    lampStripeHex: 0xfacc15,
    ferrisCabinEvenHex: 0xea580c,
    ferrisCabinOddHex: 0x9333ea,
    carouselCanopyHex: '#d97706',
    carouselPonyEvenHex: 0xfde68a,
    carouselPonyOddHex: 0xfdba74,
  },

  weather: {
    particleColorHex: 0xfb923c,
    particleOpacity: 0.88,
    particleSize: 0.13,
    fallSpeedMin: 1.4,
    fallSpeedMax: 2.9,
    driftSpeed: 1.5,
    dustTintCss: 'rgba(254, 243, 199, 0.7)',
    nightFireflyHex: 0xfb923c,
  },

  dayNight: {
    cycleDurationSec: 120,
    defaultStartTime: 0.44,
    phaseLabels: {
      night: 'Nuit d’automne',
      dawn: 'Matin brumeux',
      day: 'Jour doré',
      dusk: 'Crépuscule ambré',
    },
    stops: [
      { t: 0.0, sky: 0x16112e, fog: 0x1e163d, sun: 0xc4b5fd, hemiSky: 0x818cf8, hemiGround: 0x2d1f14, rim: 0xa855f7 },
      { t: 0.17, sky: 0x221942, fog: 0x2a2052, sun: 0xfdba74, hemiSky: 0xa78bfa, hemiGround: 0x2d1f14, rim: 0xf472b6 },
      { t: 0.25, sky: 0xfdba74, fog: 0xfed7aa, sun: 0xfb923c, hemiSky: 0xfde68a, hemiGround: 0x5c3419, rim: 0xf59e0b },
      { t: 0.34, sky: 0xfde68a, fog: 0xfef3c7, sun: 0xfffbeb, hemiSky: 0xfef3c7, hemiGround: 0x78350f, rim: 0xfbbf24 },
      { t: 0.5, sky: 0xfef08a, fog: 0xfef9c3, sun: 0xfffbeb, hemiSky: 0xfef9c3, hemiGround: 0x78350f, rim: 0xfde047 },
      { t: 0.66, sky: 0xfcd34d, fog: 0xfde68a, sun: 0xfdba74, hemiSky: 0xfef3c7, hemiGround: 0x78350f, rim: 0xf97316 },
      { t: 0.75, sky: 0xea580c, fog: 0xf97316, sun: 0xfb7185, hemiSky: 0xfdba74, hemiGround: 0x431407, rim: 0xc084fc },
      { t: 0.84, sky: 0x27193f, fog: 0x31204f, sun: 0xc4b5fd, hemiSky: 0x818cf8, hemiGround: 0x2d1f14, rim: 0xa855f7 },
      { t: 1.0, sky: 0x16112e, fog: 0x1e163d, sun: 0xc4b5fd, hemiSky: 0x818cf8, hemiGround: 0x2d1f14, rim: 0xa855f7 },
    ],
  },

  labels: {
    monumentTitle: 'Grand Chêne d’Automne',
    monumentSubtitle: 'Cœur chaleureux du parc de code',
    refreshStandTitle: 'Stand Jus de Pomme Chaud',
    refreshStandSubtitle: 'Restaurer tous les PV et PM gratuitement',
  },
};
