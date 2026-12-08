import type { DayNightPhase } from '../game/graphics/dayNightCycle';

export type SeasonId = 'noel' | 'printemps' | 'automne';

export interface AtmosphereStop {
  t: number;
  sky: number;
  fog: number;
  sun: number;
  hemiSky: number;
  hemiGround: number;
  rim: number;
}

export interface ParkTheme {
  id: SeasonId;
  name: string;
  description: string;

  /** Couleur de contour BD / comic appliqué à tous les décors et personnages */
  inkOutlineHex: number;
  inkOutlineCss: string;

  /** Sol, allées pavées et place centrale */
  ground: {
    terrainAlbedoBase: string;
    terrainDriftColor: string;
    terrainFleckColor: string;
    terrainSparkleColor: string;
    terrainTintHex: number;
    safePlazaTintHex: number;
    cobbleBaseColor: string;
    cobbleStonePalette: [string, string, string, string];
    cobbleInkColor: string;
    centralPlazaTintHex: number;
    centralPlazaCurbHex: number;
  };

  /** Forêt, sapins et monument central (Grand Sapin ou Arbre Saisonnier) */
  foliage: {
    trunkHex: number;
    treeTier1Hex: number;
    treeTier2Hex: number;
    treeTipHex: number;
    showTreeTips: boolean;
    centerpieceName: string;
    centerpieceTiers: Array<{ y: number; r: number; h: number; color: number }>;
    centerpieceCollarHex: number;
    showCenterpieceCollars: boolean;
    centerpieceOrnamentColors: number[];
    centerpieceStarHex: number;
    centerpieceStarEmissiveHex: number;
    giftBoxes: Array<{
      x: number;
      z: number;
      w: number;
      h: number;
      boxColor: number;
      ribbonColor: number;
    }>;
  };

  /** Chalets, clôtures, portails, lampadaires et manèges */
  architecture: {
    woodBaseColor: string;
    woodPlankPalette: [string, string, string, string];
    woodSeamColor: string;
    fenceWoodHex: number;
    garlandBulbColors: [string, string, string, string];
    showRoofSnowCap: boolean;
    roofSnowCapHex: number;
    showGateSnowCap: boolean;
    gateWoodHex: number;
    gateWreathHex: number;
    gateBowHex: number;
    lampPostHex: number;
    lampStripeHex: number;
    ferrisCabinEvenHex: number;
    ferrisCabinOddHex: number;
    carouselCanopyHex: string;
    carouselPonyEvenHex: number;
    carouselPonyOddHex: number;
  };

  /** Météo (neige, pétales de fleurs, feuilles) et particules nocturnes */
  weather: {
    particleColorHex: number;
    particleOpacity: number;
    particleSize: number;
    fallSpeedMin: number;
    fallSpeedMax: number;
    driftSpeed: number;
    dustTintCss: string;
    nightFireflyHex: number;
  };

  /** Cycle jour / nuit et ambiances lumineuses */
  dayNight: {
    cycleDurationSec: number;
    defaultStartTime: number;
    phaseLabels: Record<DayNightPhase, string>;
    stops: readonly AtmosphereStop[];
  };

  /** Textes saisonniers clés (monument central, stand boisson, etc.) */
  labels: {
    monumentTitle: string;
    monumentSubtitle: string;
    refreshStandTitle: string;
    refreshStandSubtitle: string;
  };
}
