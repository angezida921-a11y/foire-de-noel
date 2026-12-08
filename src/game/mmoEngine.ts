export type HeroClass = 'paladin' | 'mage' | 'rodeur';

export interface HeroGear {
  weaponTier: number;
  armorTier: number;
  talismanTier: number;
}

export interface HeroStats {
  maxHp: number;
  maxMp: number;
  attack: number;
  defense: number;
  range: number;
  speed: number;
}

export interface ClassMeta {
  id: HeroClass;
  name: string;
  role: string;
  description: string;
  accentColor: string;
  skill1Name: string;
  skill2Name: string;
  skill3Name: string;
  baseHp: number;
  baseMp: number;
  baseAttack: number;
  baseDefense: number;
  range: number;
  speed: number;
}

export const HERO_CLASSES: Record<HeroClass, ClassMeta> = {
  paladin: {
    id: 'paladin',
    name: 'Paladin du Sapin',
    role: 'Mêlée & Soutien',
    description: 'Armure robuste, lame boréale et aura sacrée de zone.',
    accentColor: '#b91c1c',
    skill1Name: 'Frappe Boréale',
    skill2Name: 'Aura de Noël',
    skill3Name: 'Grâce Hivernale',
    baseHp: 145,
    baseMp: 65,
    baseAttack: 19,
    baseDefense: 8,
    range: 84,
    speed: 265,
  },
  mage: {
    id: 'mage',
    name: 'Mage Boréal',
    role: 'Distance & Magie',
    description: 'Éclairs de givre à distance et explosions polaires.',
    accentColor: '#1d4ed8',
    skill1Name: 'Éclair de Givre',
    skill2Name: 'Nova Polaire',
    skill3Name: 'Cœur de Flamme',
    baseHp: 100,
    baseMp: 120,
    baseAttack: 23,
    baseDefense: 4,
    range: 245,
    speed: 258,
  },
  rodeur: {
    id: 'rodeur',
    name: 'Rôdeur Étoile',
    role: 'Agilité & Précision',
    description: 'Tirs rapides d’étoiles filantes et esquive vive.',
    accentColor: '#047857',
    skill1Name: 'Tir d’Étoile',
    skill2Name: 'Pluie d’Étoiles',
    skill3Name: 'Élan du Renne',
    baseHp: 118,
    baseMp: 90,
    baseAttack: 21,
    baseDefense: 6,
    range: 215,
    speed: 285,
  },
};

export const UPGRADE_COSTS = [0, 60, 140, 260, 420];
export const MAX_GEAR_TIER = 5;

export function getGearUpgradeCost(currentTier: number): number | null {
  if (currentTier < 1 || currentTier >= MAX_GEAR_TIER) return null;
  return UPGRADE_COSTS[currentTier] ?? null;
}

export function xpForNextLevel(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.floor(85 * Math.pow(1.34, safeLevel - 1));
}

export function computeHeroStats(
  heroClass: HeroClass,
  level: number,
  gear: HeroGear,
): HeroStats {
  const meta = HERO_CLASSES[heroClass] ?? HERO_CLASSES.paladin;
  const lvl = Math.max(1, Math.floor(level));
  const wBonus = Math.max(0, gear.weaponTier - 1);
  const aBonus = Math.max(0, gear.armorTier - 1);
  const tBonus = Math.max(0, gear.talismanTier - 1);

  return {
    maxHp: meta.baseHp + (lvl - 1) * 18 + aBonus * 26,
    maxMp: meta.baseMp + (lvl - 1) * 10 + tBonus * 22,
    attack: meta.baseAttack + (lvl - 1) * 4 + wBonus * 7 + tBonus * 3,
    defense: meta.baseDefense + Math.floor((lvl - 1) * 1.5) + aBonus * 4,
    range: meta.range,
    speed: meta.speed + tBonus * 6,
  };
}

export function grantHeroExperience(
  currentLevel: number,
  currentXp: number,
  gainedXp: number,
): { level: number; xp: number; leveledUp: boolean } {
  let level = Math.max(1, Math.floor(currentLevel));
  let xp = Math.max(0, Math.floor(currentXp + Math.max(0, gainedXp)));
  let leveledUp = false;

  while (xp >= xpForNextLevel(level) && level < 50) {
    xp -= xpForNextLevel(level);
    level += 1;
    leveledUp = true;
  }

  return { level, xp, leveledUp };
}

export const SAFE_ZONE_BOUNDS = {
  minX: 460,
  maxX: 2140,
  minY: 340,
  maxY: 1520,
};

export function isInsideSafeZone(x: number, y: number): boolean {
  return (
    x >= SAFE_ZONE_BOUNDS.minX &&
    x <= SAFE_ZONE_BOUNDS.maxX &&
    y >= SAFE_ZONE_BOUNDS.minY &&
    y <= SAFE_ZONE_BOUNDS.maxY
  );
}

export function clampOutsideSafeZone(x: number, y: number, margin = 24): { x: number; y: number } {
  const minX = SAFE_ZONE_BOUNDS.minX - margin;
  const maxX = SAFE_ZONE_BOUNDS.maxX + margin;
  const minY = SAFE_ZONE_BOUNDS.minY - margin;
  const maxY = SAFE_ZONE_BOUNDS.maxY + margin;

  if (x > minX && x < maxX && y > minY && y < maxY) {
    const dLeft = x - minX;
    const dRight = maxX - x;
    const dTop = y - minY;
    const dBottom = maxY - y;
    const minDist = Math.min(dLeft, dRight, dTop, dBottom);
    if (minDist === dLeft) return { x: minX, y };
    if (minDist === dRight) return { x: maxX, y };
    if (minDist === dTop) return { x, y: minY };
    return { x, y: maxY };
  }
  return { x, y };
}

export type MonsterKind = 'lutin' | 'loup' | 'bonhomme' | 'yeti-boss';

export interface MonsterEntity {
  id: string;
  kind: MonsterKind;
  name: string;
  level: number;
  x: number;
  y: number;
  spawnX: number;
  spawnY: number;
  hp: number;
  maxHp: number;
  attack: number;
  xpReward: number;
  goldReward: number;
  radius: number;
  alive: boolean;
  respawnTimer: number;
  attackCooldown: number;
  hitFlash: number;
  contributors: Record<string, boolean>;
}

export interface RemotePlayerState {
  id: string;
  name: string;
  heroClass: HeroClass;
  level: number;
  x: number;
  y: number;
  facing: 'left' | 'right';
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  weaponTier: number;
  armorTier: number;
  talismanTier: number;
  attackAnim: number;
  skillAnim: number;
  inSafeZone: boolean;
}

export interface ChatMessageItem {
  id: string;
  senderId: string;
  senderName: string;
  heroClass?: HeroClass;
  text: string;
  system?: boolean;
  timestamp: number;
}

export interface CombatEffectEvent {
  id: string;
  kind: 'slash' | 'frost' | 'nova' | 'heal' | 'hit' | 'levelup' | 'star';
  x: number;
  y: number;
  targetX?: number;
  targetY?: number;
  value?: number;
  color: string;
}

export interface SavedMmoHero {
  name: string;
  heroClass: HeroClass;
  level: number;
  xp: number;
  gold: number;
  weaponTier: number;
  armorTier: number;
  talismanTier: number;
  kills: number;
}

export function createInitialMonsters(): MonsterEntity[] {
  const defs: Array<{
    id: string;
    kind: MonsterKind;
    name: string;
    level: number;
    x: number;
    y: number;
    maxHp: number;
    attack: number;
    xpReward: number;
    goldReward: number;
    radius: number;
  }> = [
    // Clairière Nord (Lv 1-2 & Boss Yéti)
    { id: 'm-n1', kind: 'lutin', name: 'Lutin Farceur', level: 1, x: 760, y: 185, maxHp: 70, attack: 9, xpReward: 30, goldReward: 16, radius: 18 },
    { id: 'm-n2', kind: 'loup', name: 'Loup des Glaces', level: 2, x: 1080, y: 175, maxHp: 115, attack: 13, xpReward: 48, goldReward: 24, radius: 20 },
    { id: 'm-n3', kind: 'loup', name: 'Loup des Glaces', level: 2, x: 1620, y: 180, maxHp: 115, attack: 13, xpReward: 48, goldReward: 24, radius: 20 },
    { id: 'm-boss', kind: 'yeti-boss', name: 'Yéti Roi de Noël', level: 5, x: 2280, y: 210, maxHp: 460, attack: 24, xpReward: 220, goldReward: 120, radius: 32 },

    // Bois de l'Ouest (Lv 1-3)
    { id: 'm-w1', kind: 'lutin', name: 'Lutin Farceur', level: 1, x: 240, y: 520, maxHp: 70, attack: 9, xpReward: 30, goldReward: 16, radius: 18 },
    { id: 'm-w2', kind: 'loup', name: 'Loup des Glaces', level: 2, x: 220, y: 920, maxHp: 115, attack: 13, xpReward: 48, goldReward: 24, radius: 20 },
    { id: 'm-w3', kind: 'bonhomme', name: 'Bonhomme Géant', level: 3, x: 250, y: 1320, maxHp: 185, attack: 17, xpReward: 78, goldReward: 40, radius: 24 },

    // Forêt de l'Est (Lv 2-3)
    { id: 'm-e1', kind: 'lutin', name: 'Lutin Farceur', level: 1, x: 2360, y: 560, maxHp: 70, attack: 9, xpReward: 30, goldReward: 16, radius: 18 },
    { id: 'm-e2', kind: 'loup', name: 'Loup des Glaces', level: 2, x: 2380, y: 950, maxHp: 115, attack: 13, xpReward: 48, goldReward: 24, radius: 20 },
    { id: 'm-e3', kind: 'bonhomme', name: 'Bonhomme Géant', level: 3, x: 2350, y: 1360, maxHp: 185, attack: 17, xpReward: 78, goldReward: 40, radius: 24 },

    // Crête du Sud (Lv 2-3)
    { id: 'm-s1', kind: 'lutin', name: 'Lutin Farceur', level: 1, x: 820, y: 1680, maxHp: 70, attack: 9, xpReward: 30, goldReward: 16, radius: 18 },
    { id: 'm-s2', kind: 'bonhomme', name: 'Bonhomme Géant', level: 3, x: 1300, y: 1700, maxHp: 185, attack: 17, xpReward: 78, goldReward: 40, radius: 24 },
    { id: 'm-s3', kind: 'loup', name: 'Loup des Glaces', level: 2, x: 1820, y: 1680, maxHp: 115, attack: 13, xpReward: 48, goldReward: 24, radius: 20 },
  ];

  return defs.map((d) => ({
    ...d,
    spawnX: d.x,
    spawnY: d.y,
    hp: d.maxHp,
    alive: true,
    respawnTimer: 0,
    attackCooldown: 0,
    hitFlash: 0,
    contributors: {},
  }));
}

export function sanitizeHeroName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 22);
  return cleaned.length >= 2 ? cleaned : 'Aventurier';
}
