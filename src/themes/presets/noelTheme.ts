import type { ParkTheme } from '../parkTheme.types';

/**
 * Thème : Fêtes de fin d'année (Noël)
 * Neige brillante, sapins enneigés, chalets givrés, guirlandes et cadeaux.
 */
export const NOEL_THEME: ParkTheme = {
  id: 'noel',
  name: 'Fêtes de fin d’année (Noël)',
  description: 'Parc enneigé, Grand Sapin illuminé, lampadaires sucres d’orge et flocons de neige.',

  inkOutlineHex: 0x091512,
  inkOutlineCss: '#091512',

  ground: {
    terrainAlbedoBase: '#ebf5ff',
    terrainDriftColor: '#d7eaf8',
    terrainFleckColor: '#ffffff',
    terrainSparkleColor: 'rgba(254, 240, 138, 0.45)',
    terrainTintHex: 0xf4f9ff,
    safePlazaTintHex: 0xeef6ff,
    cobbleBaseColor: '#b39874',
    cobbleStonePalette: ['#e8d8be', '#decab0', '#d6be9c', '#f0e2c6'],
    cobbleInkColor: '#5c4630',
    centralPlazaTintHex: 0xfef3c7,
    centralPlazaCurbHex: 0x091512,
  },

  foliage: {
    trunkHex: 0x7c4a26,
    treeTier1Hex: 0x059669,
    treeTier2Hex: 0x10b981,
    treeTipHex: 0xf8fafc,
    showTreeTips: true,
    centerpieceName: 'Grand Sapin de Noël',
    centerpieceTiers: [
      { y: 2.5, r: 3.15, h: 2.6, color: 0x059669 },
      { y: 4.1, r: 2.48, h: 2.4, color: 0x10b981 },
      { y: 5.5, r: 1.84, h: 2.1, color: 0x10b981 },
      { y: 6.7, r: 1.2, h: 1.7, color: 0x34d399 },
    ],
    centerpieceCollarHex: 0xf8fafc,
    showCenterpieceCollars: true,
    centerpieceOrnamentColors: [0xef4444, 0xfacc15, 0x38bdf8, 0xf472b6],
    centerpieceStarHex: 0xfde047,
    centerpieceStarEmissiveHex: 0xfbbf24,
    giftBoxes: [
      { x: -1.65, z: 1.45, w: 0.92, h: 0.78, boxColor: 0xef4444, ribbonColor: 0xfacc15 },
      { x: 1.55, z: 1.5, w: 0.96, h: 0.82, boxColor: 0x3b82f6, ribbonColor: 0xf8fafc },
      { x: 0.2, z: 2.05, w: 0.82, h: 0.68, boxColor: 0xf59e0b, ribbonColor: 0xef4444 },
      { x: -1.5, z: -1.4, w: 0.86, h: 0.72, boxColor: 0x22c55e, ribbonColor: 0xfacc15 },
    ],
  },

  architecture: {
    woodBaseColor: '#854d27',
    woodPlankPalette: ['#a46334', '#94552a', '#854922', '#ad6a3a'],
    woodSeamColor: '#1f1209',
    fenceWoodHex: 0x8b5229,
    garlandBulbColors: ['#ef4444', '#facc15', '#22c55e', '#38bdf8'],
    showRoofSnowCap: true,
    roofSnowCapHex: 0xf8fafc,
    showGateSnowCap: true,
    gateWoodHex: 0x7c4a26,
    gateWreathHex: 0x16a34a,
    gateBowHex: 0xef4444,
    lampPostHex: 0xef4444,
    lampStripeHex: 0xf8fafc,
    ferrisCabinEvenHex: 0xef4444,
    ferrisCabinOddHex: 0x10b981,
    carouselCanopyHex: '#dc2626',
    carouselPonyEvenHex: 0xfef3c7,
    carouselPonyOddHex: 0xfca5a5,
  },

  weather: {
    particleColorHex: 0xffffff,
    particleOpacity: 0.85,
    particleSize: 0.11,
    fallSpeedMin: 2.2,
    fallSpeedMax: 4.6,
    driftSpeed: 0.8,
    dustTintCss: 'rgba(224, 242, 254, 0.65)',
    nightFireflyHex: 0xfef08a,
  },

  dayNight: {
    cycleDurationSec: 120,
    defaultStartTime: 0.42,
    phaseLabels: {
      night: 'Nuit étoilée',
      dawn: 'Aube dorée',
      day: 'Jour polaire',
      dusk: 'Crépuscule',
    },
    stops: [
      { t: 0.0, sky: 0x0b1630, fog: 0x101f3d, sun: 0x93c5fd, hemiSky: 0x38bdf8, hemiGround: 0x1e293b, rim: 0x60a5fa },
      { t: 0.17, sky: 0x142447, fog: 0x1b2d54, sun: 0xa5b4fc, hemiSky: 0x60a5fa, hemiGround: 0x1e293b, rim: 0x818cf8 },
      { t: 0.25, sky: 0xf4a28c, fog: 0xf6b599, sun: 0xfdba74, hemiSky: 0xfed7aa, hemiGround: 0x4b3f5a, rim: 0xf472b6 },
      { t: 0.34, sky: 0xbfe2fc, fog: 0xc8e7fd, sun: 0xfff7ed, hemiSky: 0xe0f2fe, hemiGround: 0x47685c, rim: 0xfde68a },
      { t: 0.5, sky: 0xcde6fb, fog: 0xcde6fb, sun: 0xfffbeb, hemiSky: 0xe0f2fe, hemiGround: 0x47685c, rim: 0xffd782 },
      { t: 0.66, sky: 0xd8e5fa, fog: 0xdbe6f8, sun: 0xfef3c7, hemiSky: 0xe0f2fe, hemiGround: 0x4b6358, rim: 0xfbbf24 },
      { t: 0.75, sky: 0xea7b68, fog: 0xf08c75, sun: 0xfb923c, hemiSky: 0xfdba74, hemiGround: 0x3b2f4a, rim: 0xf472b6 },
      { t: 0.84, sky: 0x1d2b53, fog: 0x22335e, sun: 0x93c5fd, hemiSky: 0x38bdf8, hemiGround: 0x1e293b, rim: 0x818cf8 },
      { t: 1.0, sky: 0x0b1630, fog: 0x101f3d, sun: 0x93c5fd, hemiSky: 0x38bdf8, hemiGround: 0x1e293b, rim: 0x60a5fa },
    ],
  },

  labels: {
    monumentTitle: 'Grand Sapin de Noël',
    monumentSubtitle: 'Cœur lumineux du parc de code',
    refreshStandTitle: 'Stand Chocolat Chaud',
    refreshStandSubtitle: 'Restaurer tous les PV et PM gratuitement',
  },
};
