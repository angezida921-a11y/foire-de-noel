import { ACTIVE_PARK_THEME } from '../themes/activeTheme.ts';
import type { ProgramCategory, ProgramItem } from '../types/program.ts';

export const WORLD_WIDTH = 2600;
export const WORLD_HEIGHT = 1860;
export const PARK_OFFSET_X = 200;
export const PARK_OFFSET_Y = 170;
export const PLAYER_RADIUS = 18;
export const PLAYER_SPEED = 265;
export const INTERACT_DISTANCE = 104;

export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type InteractableKind =
  | 'program'
  | 'workshop'
  | 'my-programs'
  | 'directory'
  | 'account'
  | 'merchant'
  | 'ferris-wheel'
  | 'carousel'
  | 'cocoa-stand'
  | 'sapin';

export interface Vec2 {
  x: number;
  y: number;
}

export interface RectObstacle {
  id: string;
  kind: 'rect';
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CircleObstacle {
  id: string;
  kind: 'circle';
  x: number;
  y: number;
  r: number;
}

export type WorldObstacle = RectObstacle | CircleObstacle;

export interface ParkInteractable {
  id: string;
  kind: InteractableKind;
  title: string;
  subtitle: string;
  x: number;
  y: number;
  width: number;
  height: number;
  interactX: number;
  interactY: number;
  accentColor: string;
  program?: ProgramItem;
}

export interface TreeDecoration {
  x: number;
  y: number;
  scale: number;
  hasLights: boolean;
}

export interface ParkWorldData {
  width: number;
  height: number;
  spawn: Vec2;
  obstacles: WorldObstacle[];
  interactables: ParkInteractable[];
  trees: TreeDecoration[];
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 'left' | 'right';
  walkCycle: number;
  stepDistance: number;
  target: Vec2 | null;
  ridingId: 'ferris-wheel' | 'carousel' | null;
  rideTimer: number;
}

export interface MoveInput {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

const CATEGORY_COLORS: Record<ProgramCategory, string> = {
  Utilitaire: '#b91c1c',
  Jeu: '#047857',
  Algorithme: '#1d4ed8',
  Visualisation: '#7e22ce',
  Éducation: '#b45309',
};

const PROGRAM_SLOT_COORDS: Vec2[] = [
  // Avenue Nord (Zone Sûre)
  { x: 640 + PARK_OFFSET_X, y: 360 + PARK_OFFSET_Y },
  { x: 860 + PARK_OFFSET_X, y: 360 + PARK_OFFSET_Y },
  { x: 1340 + PARK_OFFSET_X, y: 360 + PARK_OFFSET_Y },
  { x: 1560 + PARK_OFFSET_X, y: 360 + PARK_OFFSET_Y },
  // Avenue Sud (Zone Sûre)
  { x: 520 + PARK_OFFSET_X, y: 1140 + PARK_OFFSET_Y },
  { x: 800 + PARK_OFFSET_X, y: 1140 + PARK_OFFSET_Y },
  { x: 1400 + PARK_OFFSET_X, y: 1140 + PARK_OFFSET_Y },
  { x: 1680 + PARK_OFFSET_X, y: 1140 + PARK_OFFSET_Y },
  // Avenue Ouest
  { x: 380 + PARK_OFFSET_X, y: 470 + PARK_OFFSET_Y },
  { x: 380 + PARK_OFFSET_X, y: 1000 + PARK_OFFSET_Y },
  // Avenue Est
  { x: 1820 + PARK_OFFSET_X, y: 470 + PARK_OFFSET_Y },
  { x: 1820 + PARK_OFFSET_X, y: 1000 + PARK_OFFSET_Y },
  // Deuxième rangée
  { x: 640 + PARK_OFFSET_X, y: 1310 + PARK_OFFSET_Y },
  { x: 920 + PARK_OFFSET_X, y: 1310 + PARK_OFFSET_Y },
  { x: 1280 + PARK_OFFSET_X, y: 1310 + PARK_OFFSET_Y },
  { x: 1560 + PARK_OFFSET_X, y: 1310 + PARK_OFFSET_Y },
];

export function getProgramSlotPosition(index: number): Vec2 {
  if (index < PROGRAM_SLOT_COORDS.length) {
    return PROGRAM_SLOT_COORDS[index];
  }
  const extra = index - PROGRAM_SLOT_COORDS.length;
  const col = extra % 5;
  const row = Math.floor(extra / 5);
  return {
    x: 620 + col * 340,
    y: 1480 + row * 120,
  };
}

export function createInitialPlayerState(): PlayerState {
  return {
    x: 1100 + PARK_OFFSET_X,
    y: 910 + PARK_OFFSET_Y,
    vx: 0,
    vy: 0,
    facing: 'right',
    walkCycle: 0,
    stepDistance: 0,
    target: null,
    ridingId: null,
    rideTimer: 0,
  };
}

export function buildStaticTrees(): TreeDecoration[] {
  return [
    // Plaza festive corner pines
    { x: 965 + PARK_OFFSET_X, y: 635 + PARK_OFFSET_Y, scale: 0.75, hasLights: true },
    { x: 1235 + PARK_OFFSET_X, y: 635 + PARK_OFFSET_Y, scale: 0.75, hasLights: true },
    { x: 965 + PARK_OFFSET_X, y: 845 + PARK_OFFSET_Y, scale: 0.75, hasLights: true },
    { x: 1235 + PARK_OFFSET_X, y: 845 + PARK_OFFSET_Y, scale: 0.75, hasLights: true },

    // Outer snowy forest wilderness pines
    { x: 130, y: 150, scale: 1.2, hasLights: false },
    { x: 430, y: 120, scale: 1.0, hasLights: false },
    { x: 910, y: 115, scale: 1.15, hasLights: true },
    { x: 1490, y: 110, scale: 1.05, hasLights: false },
    { x: 1940, y: 125, scale: 1.2, hasLights: true },
    { x: 2450, y: 170, scale: 1.25, hasLights: false },
    { x: 120, y: 420, scale: 1.1, hasLights: false },
    { x: 115, y: 740, scale: 1.05, hasLights: true },
    { x: 125, y: 1140, scale: 1.15, hasLights: false },
    { x: 140, y: 1560, scale: 1.2, hasLights: true },
    { x: 2470, y: 450, scale: 1.1, hasLights: false },
    { x: 2480, y: 780, scale: 1.0, hasLights: true },
    { x: 2465, y: 1160, scale: 1.15, hasLights: false },
    { x: 2445, y: 1580, scale: 1.2, hasLights: true },
    { x: 520, y: 1740, scale: 1.1, hasLights: false },
    { x: 1060, y: 1750, scale: 1.05, hasLights: true },
    { x: 1580, y: 1745, scale: 1.15, hasLights: false },
    { x: 2060, y: 1735, scale: 1.1, hasLights: true },
  ];
}

export function createParkWorld(programs: ProgramItem[]): ParkWorldData {
  const trees = buildStaticTrees();

  const serviceInteractables: ParkInteractable[] = [
    {
      id: 'chalet-workshop',
      kind: 'workshop',
      title: 'Atelier des Créateurs',
      subtitle: 'Créer et publier votre programme dans le parc',
      x: 780 + PARK_OFFSET_X,
      y: 660 + PARK_OFFSET_Y,
      width: 126,
      height: 82,
      interactX: 780 + PARK_OFFSET_X,
      interactY: 724 + PARK_OFFSET_Y,
      accentColor: '#b91c1c',
    },
    {
      id: 'chalet-mine',
      kind: 'my-programs',
      title: 'Guichet Mes Attractions',
      subtitle: 'Gérer vos programmes publiés',
      x: 1420 + PARK_OFFSET_X,
      y: 660 + PARK_OFFSET_Y,
      width: 126,
      height: 82,
      interactX: 1420 + PARK_OFFSET_X,
      interactY: 724 + PARK_OFFSET_Y,
      accentColor: '#065f46',
    },
    {
      id: 'chalet-directory',
      kind: 'directory',
      title: 'Plan du Parc & Catalogue',
      subtitle: 'Rechercher et rejoindre une attraction',
      x: 780 + PARK_OFFSET_X,
      y: 930 + PARK_OFFSET_Y,
      width: 126,
      height: 82,
      interactX: 780 + PARK_OFFSET_X,
      interactY: 994 + PARK_OFFSET_Y,
      accentColor: '#b45309',
    },
    {
      id: 'chalet-merchant',
      kind: 'merchant',
      title: 'Forge & Marchand RPG',
      subtitle: 'Améliorer arme, armure et talisman',
      x: 1420 + PARK_OFFSET_X,
      y: 930 + PARK_OFFSET_Y,
      width: 126,
      height: 82,
      interactX: 1420 + PARK_OFFSET_X,
      interactY: 994 + PARK_OFFSET_Y,
      accentColor: '#7c2d12',
    },
    {
      id: 'chalet-account',
      kind: 'account',
      title: 'Chalet Compte Google',
      subtitle: 'Connexion Google & profil créateur',
      x: 1100 + PARK_OFFSET_X,
      y: 1030 + PARK_OFFSET_Y,
      width: 124,
      height: 78,
      interactX: 1100 + PARK_OFFSET_X,
      interactY: 1090 + PARK_OFFSET_Y,
      accentColor: '#334155',
    },
    {
      id: 'ride-ferris-wheel',
      kind: 'ferris-wheel',
      title: 'Grande Roue Polaire',
      subtitle: 'Monter à bord pour un tour panoramique',
      x: 910 + PARK_OFFSET_X,
      y: 255 + PARK_OFFSET_Y,
      width: 190,
      height: 120,
      interactX: 910 + PARK_OFFSET_X,
      interactY: 330 + PARK_OFFSET_Y,
      accentColor: '#d97706',
    },
    {
      id: 'ride-carousel',
      kind: 'carousel',
      title: 'Carrousel Enchanté',
      subtitle: 'Faire un tour de manège de Noël',
      x: 370 + PARK_OFFSET_X,
      y: 585 + PARK_OFFSET_Y,
      width: 150,
      height: 150,
      interactX: 465 + PARK_OFFSET_X,
      interactY: 585 + PARK_OFFSET_Y,
      accentColor: '#be123c',
    },
    {
      id: 'ride-cocoa',
      kind: 'cocoa-stand',
      title: ACTIVE_PARK_THEME.labels.refreshStandTitle,
      subtitle: ACTIVE_PARK_THEME.labels.refreshStandSubtitle,
      x: 1830 + PARK_OFFSET_X,
      y: 585 + PARK_OFFSET_Y,
      width: 124,
      height: 86,
      interactX: 1745 + PARK_OFFSET_X,
      interactY: 585 + PARK_OFFSET_Y,
      accentColor: '#92400e',
    },
    {
      id: 'monument-sapin',
      kind: 'sapin',
      title: ACTIVE_PARK_THEME.labels.monumentTitle,
      subtitle: ACTIVE_PARK_THEME.labels.monumentSubtitle,
      x: 1100 + PARK_OFFSET_X,
      y: 740 + PARK_OFFSET_Y,
      width: 140,
      height: 140,
      interactX: 1100 + PARK_OFFSET_X,
      interactY: 825 + PARK_OFFSET_Y,
      accentColor: '#10b981',
    },
  ];

  const programInteractables: ParkInteractable[] = programs.map((program, idx) => {
    const pos = getProgramSlotPosition(idx);
    return {
      id: `program-${program.id}`,
      kind: 'program',
      title: program.title,
      subtitle: `${program.category} · ${program.runtime === 'web' ? 'App Web' : 'Console JS'}`,
      x: pos.x,
      y: pos.y,
      width: 124,
      height: 82,
      interactX: pos.x,
      interactY: pos.y + 56,
      accentColor: CATEGORY_COLORS[program.category] || '#b91c1c',
      program,
    };
  });

  const interactables = [...serviceInteractables, ...programInteractables];

  const obstacles: WorldObstacle[] = [
    // Central Grand Sapin plaza tree trunk + gift base
    {
      id: 'grand-sapin',
      kind: 'circle',
      x: 1100 + PARK_OFFSET_X,
      y: 740 + PARK_OFFSET_Y,
      r: 52,
    },
    // Decorative trees
    ...trees.map((t, idx) => ({
      id: `tree-${idx}`,
      kind: 'circle' as const,
      x: t.x,
      y: t.y,
      r: 22 * t.scale,
    })),
    // Buildings & rides solid footprints
    ...interactables
      .filter((item) => item.kind !== 'sapin')
      .map((item) => {
        if (item.kind === 'carousel') {
        return {
          id: `obs-${item.id}`,
          kind: 'circle' as const,
          x: item.x,
          y: item.y,
          r: 68,
        };
      }
      return {
        id: `obs-${item.id}`,
        kind: 'rect' as const,
        x: item.x - item.width / 2,
        y: item.y - item.height / 2,
        w: item.width,
        h: item.height,
      };
    }),
  ];

  return {
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    spawn: { x: 1100 + PARK_OFFSET_X, y: 910 + PARK_OFFSET_Y },
    obstacles,
    interactables,
    trees,
  };
}

export function resolveObstacles(
  x: number,
  y: number,
  radius: number,
  obstacles: WorldObstacle[],
  worldWidth = WORLD_WIDTH,
  worldHeight = WORLD_HEIGHT,
): Vec2 {
  let px = Math.max(radius + 36, Math.min(worldWidth - radius - 36, x));
  let py = Math.max(radius + 36, Math.min(worldHeight - radius - 36, y));

  for (let pass = 0; pass < 2; pass++) {
    for (const obs of obstacles) {
      if (obs.kind === 'circle') {
        const dx = px - obs.x;
        const dy = py - obs.y;
        const minDist = radius + obs.r;
        const distSq = dx * dx + dy * dy;
        if (distSq < minDist * minDist) {
          if (distSq < 1e-6) {
            py += minDist;
          } else {
            const dist = Math.sqrt(distSq);
            const overlap = minDist - dist;
            px += (dx / dist) * overlap;
            py += (dy / dist) * overlap;
          }
        }
      } else {
        const closestX = Math.max(obs.x, Math.min(obs.x + obs.w, px));
        const closestY = Math.max(obs.y, Math.min(obs.y + obs.h, py));
        const dx = px - closestX;
        const dy = py - closestY;
        const distSq = dx * dx + dy * dy;

        if (distSq === 0) {
          const leftPen = px - obs.x;
          const rightPen = obs.x + obs.w - px;
          const topPen = py - obs.y;
          const bottomPen = obs.y + obs.h - py;
          const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
          if (minPen === leftPen) px = obs.x - radius;
          else if (minPen === rightPen) px = obs.x + obs.w + radius;
          else if (minPen === topPen) py = obs.y - radius;
          else py = obs.y + obs.h + radius;
        } else if (distSq < radius * radius) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          px += (dx / dist) * overlap;
          py += (dy / dist) * overlap;
        }
      }
    }
  }

  return { x: px, y: py };
}

export function stepPlayerMovement(
  player: PlayerState,
  input: MoveInput,
  rawDt: number,
  obstacles: WorldObstacle[],
  speed = PLAYER_SPEED,
): { player: PlayerState; stepped: boolean } {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);

  if (player.ridingId) {
    const nextTimer = Math.max(0, player.rideTimer - dt);
    return {
      player: {
        ...player,
        vx: 0,
        vy: 0,
        rideTimer: nextTimer,
        ridingId: nextTimer > 0 ? player.ridingId : null,
      },
      stepped: false,
    };
  }

  let dirX = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let dirY = (input.down ? 1 : 0) - (input.up ? 1 : 0);

  let nextTarget = player.target;

  if (dirX !== 0 || dirY !== 0) {
    nextTarget = null;
    const len = Math.hypot(dirX, dirY);
    dirX /= len;
    dirY /= len;
  } else if (nextTarget) {
    const dx = nextTarget.x - player.x;
    const dy = nextTarget.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 8) {
      nextTarget = null;
    } else {
      dirX = dx / dist;
      dirY = dy / dist;
    }
  }

  const vx = dirX * speed;
  const vy = dirY * speed;

  if (vx === 0 && vy === 0) {
    return {
      player: {
        ...player,
        vx: 0,
        vy: 0,
        target: nextTarget,
      },
      stepped: false,
    };
  }

  const resolved = resolveObstacles(
    player.x + vx * dt,
    player.y + vy * dt,
    PLAYER_RADIUS,
    obstacles,
  );

  const movedDist = Math.hypot(resolved.x - player.x, resolved.y - player.y);

  if (nextTarget && movedDist < 0.35 && dirX !== 0 && dirY !== 0) {
    nextTarget = null;
  }

  const prevStepBucket = Math.floor(player.stepDistance / 52);
  const nextStepDistance = player.stepDistance + movedDist;
  const nextStepBucket = Math.floor(nextStepDistance / 52);

  return {
    player: {
      ...player,
      x: resolved.x,
      y: resolved.y,
      vx,
      vy,
      facing: vx < -5 ? 'left' : vx > 5 ? 'right' : player.facing,
      walkCycle: player.walkCycle + dt * 11,
      stepDistance: nextStepDistance,
      target: nextTarget,
    },
    stepped: movedDist > 0.5 && nextStepBucket > prevStepBucket,
  };
}

export function findNearestInteractable(
  playerPos: Vec2,
  interactables: ParkInteractable[],
  maxDist = INTERACT_DISTANCE,
): ParkInteractable | null {
  let best: ParkInteractable | null = null;
  let bestDist = maxDist;

  for (const item of interactables) {
    const dist = Math.hypot(playerPos.x - item.interactX, playerPos.y - item.interactY);
    if (dist <= bestDist) {
      bestDist = dist;
      best = item;
    }
  }
  return best;
}

export function findClickedInteractable(
  worldPos: Vec2,
  interactables: ParkInteractable[],
): ParkInteractable | null {
  for (const item of interactables) {
    const halfW = item.width / 2 + 12;
    const halfH = item.height / 2 + 16;
    if (
      worldPos.x >= item.x - halfW &&
      worldPos.x <= item.x + halfW &&
      worldPos.y >= item.y - halfH &&
      worldPos.y <= item.y + halfH
    ) {
      return item;
    }
  }
  return null;
}
