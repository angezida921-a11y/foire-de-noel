import * as THREE from 'three';
import { ACTIVE_PARK_THEME } from '../../themes/activeTheme';
import type { AtmosphereStop, ParkTheme } from '../../themes/parkTheme.types';

export type DayNightPhase = 'night' | 'dawn' | 'day' | 'dusk';

export interface DayNightState {
  timeOfDay: number;
  phase: DayNightPhase;
  phaseLabel: string;
  formattedClock: string;
  nightFactor: number;
  twilightFactor: number;
  lanternGlow: number;
  starsOpacity: number;
  skyColorHex: number;
  fogColorHex: number;
  sunColorHex: number;
  sunIntensity: number;
  sunOffset: [number, number, number];
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  rimColorHex: number;
  rimIntensity: number;
  envIntensity: number;
}

export const DAY_NIGHT_CYCLE_DURATION_SEC = ACTIVE_PARK_THEME.dayNight.cycleDurationSec;
export const DEFAULT_START_TIME_OF_DAY = ACTIVE_PARK_THEME.dayNight.defaultStartTime;

export const DAY_NIGHT_PRESETS: ReadonlyArray<{
  label: string;
  timeOfDay: number;
}> = [
  { label: ACTIVE_PARK_THEME.dayNight.phaseLabels.day, timeOfDay: 0.48 },
  { label: ACTIVE_PARK_THEME.dayNight.phaseLabels.dusk, timeOfDay: 0.75 },
  { label: ACTIVE_PARK_THEME.dayNight.phaseLabels.night, timeOfDay: 0.96 },
  { label: ACTIVE_PARK_THEME.dayNight.phaseLabels.dawn, timeOfDay: 0.25 },
];

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function normalizeTimeOfDay(
  timeOfDay: number,
  fallback = DEFAULT_START_TIME_OF_DAY,
): number {
  if (!Number.isFinite(timeOfDay)) return fallback;
  return ((timeOfDay % 1) + 1) % 1;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * clamp01(t);
}

const tmpColorA = new THREE.Color();
const tmpColorB = new THREE.Color();

function lerpColorHex(hexA: number, hexB: number, t: number): number {
  tmpColorA.setHex(hexA);
  tmpColorB.setHex(hexB);
  tmpColorA.lerp(tmpColorB, clamp01(t));
  return tmpColorA.getHex();
}

function sampleAtmosphere(
  t: number,
  stops: readonly AtmosphereStop[],
): {
  sky: number;
  fog: number;
  sun: number;
  hemiSky: number;
  hemiGround: number;
  rim: number;
} {
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (t >= a.t && t <= b.t) {
      const f = (t - a.t) / Math.max(0.0001, b.t - a.t);
      return {
        sky: lerpColorHex(a.sky, b.sky, f),
        fog: lerpColorHex(a.fog, b.fog, f),
        sun: lerpColorHex(a.sun, b.sun, f),
        hemiSky: lerpColorHex(a.hemiSky, b.hemiSky, f),
        hemiGround: lerpColorHex(a.hemiGround, b.hemiGround, f),
        rim: lerpColorHex(a.rim, b.rim, f),
      };
    }
  }
  const first = stops[0];
  return {
    sky: first.sky,
    fog: first.fog,
    sun: first.sun,
    hemiSky: first.hemiSky,
    hemiGround: first.hemiGround,
    rim: first.rim,
  };
}

export function formatTimeOfDayClock(timeOfDay: number): string {
  const t = normalizeTimeOfDay(timeOfDay);
  const totalMinutes = Math.floor(t * 24 * 60) % (24 * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function getDayNightPhase(
  timeOfDay: number,
  theme: ParkTheme = ACTIVE_PARK_THEME,
): {
  phase: DayNightPhase;
  phaseLabel: string;
} {
  const t = normalizeTimeOfDay(timeOfDay, theme.dayNight.defaultStartTime);
  const labels = theme.dayNight.phaseLabels;
  if (t >= 0.2 && t < 0.31) {
    return { phase: 'dawn', phaseLabel: labels.dawn };
  }
  if (t >= 0.31 && t < 0.69) {
    return { phase: 'day', phaseLabel: labels.day };
  }
  if (t >= 0.69 && t < 0.81) {
    return { phase: 'dusk', phaseLabel: labels.dusk };
  }
  return { phase: 'night', phaseLabel: labels.night };
}

export function getNextDayNightPresetTime(currentTimeOfDay: number): number {
  const t = normalizeTimeOfDay(currentTimeOfDay);
  const currentPhase = getDayNightPhase(t).phase;
  const sorted = [...DAY_NIGHT_PRESETS].sort((a, b) => a.timeOfDay - b.timeOfDay);
  const next = sorted.find(
    (p) => p.timeOfDay > t + 0.02 && getDayNightPhase(p.timeOfDay).phase !== currentPhase,
  );
  if (next) return next.timeOfDay;
  const wrapped = sorted.find((p) => getDayNightPhase(p.timeOfDay).phase !== currentPhase);
  return wrapped ? wrapped.timeOfDay : sorted[0].timeOfDay;
}

export function computeDayNightState(
  timeOfDay: number,
  theme: ParkTheme = ACTIVE_PARK_THEME,
): DayNightState {
  const t = normalizeTimeOfDay(timeOfDay, theme.dayNight.defaultStartTime);
  const { phase, phaseLabel } = getDayNightPhase(t, theme);
  const formattedClock = formatTimeOfDayClock(t);

  const elevation = -Math.cos(t * Math.PI * 2);
  const nightFactor = clamp01((-elevation + 0.25) / 1.15);
  const dawnPeak = Math.exp(-Math.pow((t - 0.25) / 0.065, 2));
  const duskPeak = Math.exp(-Math.pow((t - 0.75) / 0.065, 2));
  const twilightFactor = clamp01(Math.max(dawnPeak, duskPeak));

  const lanternGlow = clamp01(nightFactor * 0.95 + twilightFactor * 0.65);
  const starsOpacity = clamp01((nightFactor - 0.25) / 0.65);
  const atmo = sampleAtmosphere(t, theme.dayNight.stops);

  const azimuth = (t - 0.25) * Math.PI * 2;
  const sunX = Math.cos(azimuth) * 34;
  const sunY = lerpNum(44, 56, clamp01((elevation + 1) * 0.5));
  const sunZ = 24 + Math.sin(azimuth) * 14;

  const daySunIntensity = 1.85;
  const nightSunIntensity = 0.72;
  const sunIntensity =
    lerpNum(daySunIntensity, nightSunIntensity, nightFactor) + twilightFactor * 0.15;

  const hemiIntensity = lerpNum(0.85, 0.48, nightFactor);
  const rimIntensity = lerpNum(1.35, 1.08, nightFactor) + twilightFactor * 0.2;
  const envIntensity = lerpNum(0.65, 0.28, nightFactor);

  return {
    timeOfDay: t,
    phase,
    phaseLabel,
    formattedClock,
    nightFactor,
    twilightFactor,
    lanternGlow,
    starsOpacity,
    skyColorHex: atmo.sky,
    fogColorHex: atmo.fog,
    sunColorHex: atmo.sun,
    sunIntensity,
    sunOffset: [sunX, sunY, sunZ],
    hemiSkyHex: atmo.hemiSky,
    hemiGroundHex: atmo.hemiGround,
    hemiIntensity,
    rimColorHex: atmo.rim,
    rimIntensity,
    envIntensity,
  };
}
