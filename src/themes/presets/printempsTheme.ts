import type { ParkTheme } from '../parkTheme.types';

/**
 * Thème : Printemps en Fleurs
 * Pelouses vertes fleuries, cerisiers roses en fleurs, pétales de sakura et ciel printanier.
 */
export const PRINTEMPS_THEME: ParkTheme = {
  id: 'printemps',
  name: 'Printemps en Fleurs',
  description: 'Prairie verdoyante fleurie, cerisiers roses, pétales de sakura et douce lumière printanière.',

  inkOutlineHex: 0x091512,
  inkOutlineCss: '#091512',

  ground: {
    terrainAlbedoBase: '#bbf7d0',
    terrainDriftColor: '#86efac',
    terrainFleckColor: '#fef08a',
    terrainSparkleColor: 'rgba(244, 114, 182, 0.55)',
    terrainTintHex: 0xdcfce7,
    safePlazaTintHex: 0xecfdf5,
    cobbleBaseColor: '#a89078',
    cobbleStonePalette: ['#f3e8d2', '#e7d8be', '#ebd9c2', '#f7efe0'],
    cobbleInkColor: '#5c4630',
    centralPlazaTintHex: 0xfef9c3,
    centralPlazaCurbHex: 0x091512,
  },

  foliage: {
    trunkHex: 0x7c4a26,
    treeTier1Hex: 0x22c55e,
    treeTier2Hex: 0x4ade80,
    treeTipHex: 0xf9a8d4, // Cimes fleuries roses façon cerisier
    showTreeTips: true,
    centerpieceName: 'Grand Cerisier du Printemps',
    centerpieceTiers: [
      { y: 2.5, r: 3.15, h: 2.6, color: 0xf472b6 },
      { y: 4.1, r: 2.48, h: 2.4, color: 0xf9a8d4 },
      { y: 5.5, r: 1.84, h: 2.1, color: 0xfbcfe8 },
      { y: 6.7, r: 1.2, h: 1.7, color: 0xfdf2f8 },
    ],
    centerpieceCollarHex: 0xfef08a,
    showCenterpieceCollars: false,
    centerpieceOrnamentColors: [0xfacc15, 0x38bdf8, 0xfb7185, 0xa3e635],
    centerpieceStarHex: 0xfde047,
    centerpieceStarEmissiveHex: 0xfbbf24,
    giftBoxes: [
      { x: -1.65, z: 1.45, w: 0.92, h: 0.78, boxColor: 0xf472b6, ribbonColor: 0xfef08a },
      { x: 1.55, z: 1.5, w: 0.96, h: 0.82, boxColor: 0x38bdf8, ribbonColor: 0xffffff },
      { x: 0.2, z: 2.05, w: 0.82, h: 0.68, boxColor: 0x4ade80, ribbonColor: 0xf472b6 },
      { x: -1.5, z: -1.4, w: 0.86, h: 0.72, boxColor: 0xfacc15, ribbonColor: 0x38bdf8 },
    ],
  },

  architecture: {
    woodBaseColor: '#9a5b2e',
    woodPlankPalette: ['#b8733d', '#a46334', '#94552a', '#c47d45'],
    woodSeamColor: '#1f1209',
    fenceWoodHex: 0xa16207,
    garlandBulbColors: ['#f472b6', '#facc15', '#4ade80', '#38bdf8'],
    showRoofSnowCap: false,
    roofSnowCapHex: 0xfef9c3,
    showGateSnowCap: false,
    gateWoodHex: 0x854d27,
    gateWreathHex: 0x22c55e,
    gateBowHex: 0xf472b6,
    lampPostHex: 0x10b981,
    lampStripeHex: 0xfef08a,
    ferrisCabinEvenHex: 0xf472b6,
    ferrisCabinOddHex: 0x38bdf8,
    carouselCanopyHex: '#ec4899',
    carouselPonyEvenHex: 0xfef9c3,
    carouselPonyOddHex: 0xfbcfe8,
  },

  weather: {
    particleColorHex: 0xfbcfe8,
    particleOpacity: 0.9,
    particleSize: 0.13,
    fallSpeedMin: 1.1,
    fallSpeedMax: 2.4,
    driftSpeed: 1.35,
    dustTintCss: 'rgba(220, 252, 231, 0.75)',
    nightFireflyHex: 0xbef264,
  },

  dayNight: {
    cycleDurationSec: 120,
    defaultStartTime: 0.44,
    phaseLabels: {
      night: 'Nuit de printemps',
      dawn: 'Aube rosée',
      day: 'Jour fleuri',
      dusk: 'Soirée douce',
    },
    stops: [
      { t: 0.0, sky: 0x111a3a, fog: 0x162247, sun: 0xa5b4fc, hemiSky: 0x38bdf8, hemiGround: 0x1e3a2f, rim: 0x818cf8 },
      { t: 0.17, sky: 0x1a2750, fog: 0x20305e, sun: 0xc4b5fd, hemiSky: 0x60a5fa, hemiGround: 0x1e3a2f, rim: 0xa78bfa },
      { t: 0.25, sky: 0xfbcfe8, fog: 0xfde2f0, sun: 0xfdba74, hemiSky: 0xfef08a, hemiGround: 0x3f6212, rim: 0xf472b6 },
      { t: 0.34, sky: 0xbae6fd, fog: 0xd0eeff, sun: 0xfffbeb, hemiSky: 0xe0f2fe, hemiGround: 0x3f6212, rim: 0xfef08a },
      { t: 0.5, sky: 0x93d5fd, fog: 0xbae6fd, sun: 0xfffbeb, hemiSky: 0xe0f2fe, hemiGround: 0x4d7c0f, rim: 0xfde047 },
      { t: 0.66, sky: 0xbae6fd, fog: 0xd4ecff, sun: 0xfef08a, hemiSky: 0xe0f2fe, hemiGround: 0x4d7c0f, rim: 0xfbbf24 },
      { t: 0.75, sky: 0xfb923c, fog: 0xfdba74, sun: 0xfb7185, hemiSky: 0xfde68a, hemiGround: 0x3b2f4a, rim: 0xf472b6 },
      { t: 0.84, sky: 0x1e2952, fog: 0x243260, sun: 0xa5b4fc, hemiSky: 0x38bdf8, hemiGround: 0x1e3a2f, rim: 0x818cf8 },
      { t: 1.0, sky: 0x111a3a, fog: 0x162247, sun: 0xa5b4fc, hemiSky: 0x38bdf8, hemiGround: 0x1e3a2f, rim: 0x818cf8 },
    ],
  },

  labels: {
    monumentTitle: 'Grand Cerisier du Printemps',
    monumentSubtitle: 'Cœur fleuri du parc de code',
    refreshStandTitle: 'Kiosque Limonade Fraîche',
    refreshStandSubtitle: 'Restaurer tous les PV et PM gratuitement',
  },
};
