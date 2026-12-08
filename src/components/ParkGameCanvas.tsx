import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  applyHeroSkillAnimation,
  buildCarouselMesh,
  buildCartoonHeroMesh,
  buildCartoonMonsterMesh,
  buildChaletMesh,
  buildFerrisWheelMesh,
  buildFestiveLampPost,
  buildForestGateArch,
  buildGrandSapinMesh,
  buildQuestBeaconMesh,
  buildSkillVfxRig,
  type CarouselRig3D,
  type FerrisWheelRig3D,
  type HeroRig3D,
  type MonsterRig3D,
  type QuestBeaconRig3D,
  type SkillVfxRig3D,
} from '../game/graphics/cartoonModels3d';
import { createCartoonTextures } from '../game/graphics/cartoonTextures';
import {
  computeDayNightState,
  DEFAULT_START_TIME_OF_DAY,
  normalizeTimeOfDay,
  type DayNightPhase,
} from '../game/graphics/dayNightCycle';
import { clampScreenProjection, groundHeightAt, to2D, to3D } from '../game/graphics/world3d';
import {
  HERO_CLASSES,
  isInsideSafeZone,
  SAFE_ZONE_BOUNDS,
  type CombatEffectEvent,
  type HeroClass,
  type MonsterEntity,
  type MonsterKind,
  type RemotePlayerState,
} from '../game/mmoEngine';
import { parkAudio } from '../game/parkAudio';
import {
  createInitialPlayerState,
  createParkWorld,
  findClickedInteractable,
  findNearestInteractable,
  PARK_OFFSET_X,
  PARK_OFFSET_Y,
  PLAYER_RADIUS,
  resolveObstacles,
  stepPlayerMovement,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type GameState,
  type MoveInput,
  type ParkInteractable,
  type ParkWorldData,
  type PlayerState,
  type Vec2,
} from '../game/parkWorld';
import { ACTIVE_PARK_THEME } from '../themes/activeTheme';
import type { ProgramItem } from '../types/program';

export interface TouchMoveState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
}

interface ParkGameCanvasProps {
  gameState: GameState;
  hasOpenModal: boolean;
  programs: ProgramItem[];
  visitedProgramIds: string[];
  heroName: string;
  heroClass: HeroClass;
  heroSpeed: number;
  selfId: string | null;
  remotePlayers: RemotePlayerState[];
  monsters: MonsterEntity[];
  combatFx: CombatEffectEvent[];
  teleportRequest: { x: number; y: number; nonce: number } | null;
  skillCastEvent?: { skill: 1 | 2 | 3; nonce: number } | null;
  dayNightOverride?: { timeOfDay: number; nonce: number } | null;
  touchMoveRef: React.RefObject<TouchMoveState>;
  activeStoryTarget?: { x: number; y: number; title: string } | null;
  onPlayerMove: (x: number, y: number, facing: 'left' | 'right') => void;
  onCastSkill: (skill: 1 | 2 | 3, targetX?: number, targetY?: number) => void;
  onNearestChange: (nearest: ParkInteractable | null) => void;
  onInteract: (item: ParkInteractable) => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onOpenForge: () => void;
  onDayNightChange?: (info: {
    phase: DayNightPhase;
    phaseLabel: string;
    formattedClock: string;
    timeOfDay: number;
  }) => void;
}

interface ActiveVfx {
  active: boolean;
  kind: CombatEffectEvent['kind'];
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  value: number;
  color: string;
  life: number;
  maxLife: number;
}

interface SnowParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
}

interface ChaletEntry {
  item: ParkInteractable;
  group: THREE.Group;
  badgeMesh: THREE.Mesh;
}

interface RemoteHeroEntry {
  rig: HeroRig3D;
  heroClass: HeroClass;
  smoothX: number;
  smoothZ: number;
  rotY: number;
  walkPhase: number;
}

interface MonsterEntry {
  rig: MonsterRig3D;
  kind: MonsterKind;
  smoothX: number;
  smoothZ: number;
  rotY: number;
  koTimer: number;
  prevAlive: boolean;
}

const SOFTWARE_GL_RE = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i;
const SNOW_COUNT = 64;
const VFX_POOL_SIZE = 40;
const LABEL_POOL_SIZE = 44;
const POPUP_POOL_SIZE = 18;

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    const lose = gl.getExtension('WEBGL_lose_context');
    lose?.loseContext();
    return SOFTWARE_GL_RE.test(rendererStr);
  } catch {
    return true;
  }
}

function disposeObjectTree(root: THREE.Object3D, protectedTextures: Set<THREE.Texture>) {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        if (!mat) continue;
        const std = mat as THREE.MeshStandardMaterial;
        if (std.map && !protectedTextures.has(std.map)) {
          std.map.dispose();
        }
        mat.dispose();
      }
    }
  });
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export function ParkGameCanvas({
  gameState,
  hasOpenModal,
  programs,
  visitedProgramIds,
  heroName,
  heroClass,
  heroSpeed,
  selfId,
  remotePlayers,
  monsters,
  combatFx,
  teleportRequest,
  skillCastEvent,
  dayNightOverride,
  touchMoveRef,
  activeStoryTarget,
  onPlayerMove,
  onCastSkill,
  onNearestChange,
  onInteract,
  onTogglePause,
  onToggleMute,
  onOpenForge,
  onDayNightChange,
}: ParkGameCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const worldRef = useRef<ParkWorldData>(createParkWorld(programs));
  const playerRef = useRef<PlayerState>(createInitialPlayerState());
  const camera2DRef = useRef<Vec2>({
    x: 1100 + PARK_OFFSET_X,
    y: 550 + PARK_OFFSET_Y,
  });
  const pendingInteractIdRef = useRef<string | null>(null);
  const pendingMonsterIdRef = useRef<string | null>(null);
  const lastNearestIdRef = useRef<string | null>(null);
  const wakeLoopRef = useRef<(() => void) | null>(null);
  const rebuildChaletsRef = useRef<(() => void) | null>(null);
  const rebuildLocalHeroRef = useRef<(() => void) | null>(null);
  const dayTimeRef = useRef<number>(DEFAULT_START_TIME_OF_DAY);
  const lastReportedClockRef = useRef<string>('');

  const gameStateRef = useRef(gameState);
  const hasModalRef = useRef(hasOpenModal);
  const visitedSetRef = useRef(new Set(visitedProgramIds));
  const heroMetaRef = useRef({ heroName, heroClass, heroSpeed });
  const selfIdRef = useRef(selfId);
  const remotePlayersRef = useRef<RemotePlayerState[]>(remotePlayers);
  const monstersRef = useRef<MonsterEntity[]>(monsters);
  const activeStoryTargetRef = useRef(activeStoryTarget);
  activeStoryTargetRef.current = activeStoryTarget;
  const pendingIncomingFxRef = useRef<CombatEffectEvent[]>([]);
  const localSkillAnimRef = useRef<{
    skill: 1 | 2 | 3;
    progress: number;
    duration: number;
  } | null>(null);
  const callbacksRef = useRef({
    onPlayerMove,
    onCastSkill,
    onNearestChange,
    onInteract,
    onTogglePause,
    onToggleMute,
    onOpenForge,
    onDayNightChange,
  });

  useEffect(() => {
    gameStateRef.current = gameState;
    wakeLoopRef.current?.();
  }, [gameState]);

  useEffect(() => {
    hasModalRef.current = hasOpenModal;
    wakeLoopRef.current?.();
  }, [hasOpenModal]);

  useEffect(() => {
    visitedSetRef.current = new Set(visitedProgramIds);
    wakeLoopRef.current?.();
  }, [visitedProgramIds]);

  useEffect(() => {
    const classChanged = heroMetaRef.current.heroClass !== heroClass;
    heroMetaRef.current = { heroName, heroClass, heroSpeed };
    if (classChanged) {
      rebuildLocalHeroRef.current?.();
    }
    wakeLoopRef.current?.();
  }, [heroName, heroClass, heroSpeed]);

  useEffect(() => {
    selfIdRef.current = selfId;
  }, [selfId]);

  useEffect(() => {
    remotePlayersRef.current = remotePlayers;
    wakeLoopRef.current?.();
  }, [remotePlayers]);

  useEffect(() => {
    monstersRef.current = monsters;
    wakeLoopRef.current?.();
  }, [monsters]);

  useEffect(() => {
    if (combatFx.length > 0) {
      pendingIncomingFxRef.current.push(...combatFx);
      for (const fx of combatFx) {
        const d = Math.hypot(fx.x - playerRef.current.x, fx.y - playerRef.current.y);
        if (
          d < 50 &&
          (fx.kind === 'slash' ||
            fx.kind === 'frost' ||
            fx.kind === 'star' ||
            fx.kind === 'nova' ||
            fx.kind === 'heal')
        ) {
          const s: 1 | 2 | 3 = fx.kind === 'heal' ? 3 : fx.kind === 'nova' ? 2 : 1;
          localSkillAnimRef.current = {
            skill: s,
            progress: 0,
            duration: s === 1 ? 0.38 : s === 2 ? 0.65 : 0.55,
          };
        }
      }
      wakeLoopRef.current?.();
    }
  }, [combatFx]);

  useEffect(() => {
    if (!skillCastEvent) return;
    const s = skillCastEvent.skill;
    localSkillAnimRef.current = {
      skill: s,
      progress: 0,
      duration: s === 1 ? 0.38 : s === 2 ? 0.65 : 0.55,
    };
    wakeLoopRef.current?.();
  }, [skillCastEvent]);

  useEffect(() => {
    if (!dayNightOverride) return;
    dayTimeRef.current = normalizeTimeOfDay(dayNightOverride.timeOfDay);
    lastReportedClockRef.current = '';
    wakeLoopRef.current?.();
  }, [dayNightOverride]);

  useEffect(() => {
    callbacksRef.current = {
      onPlayerMove,
      onCastSkill,
      onNearestChange,
      onInteract,
      onTogglePause,
      onToggleMute,
      onOpenForge,
      onDayNightChange,
    };
  }, [
    onPlayerMove,
    onCastSkill,
    onNearestChange,
    onInteract,
    onTogglePause,
    onToggleMute,
    onOpenForge,
    onDayNightChange,
  ]);

  useEffect(() => {
    const nextWorld = createParkWorld(programs);
    worldRef.current = nextWorld;
    const resolved = resolveObstacles(
      playerRef.current.x,
      playerRef.current.y,
      PLAYER_RADIUS,
      nextWorld.obstacles,
    );
    playerRef.current = {
      ...playerRef.current,
      x: resolved.x,
      y: resolved.y,
    };
    rebuildChaletsRef.current?.();
    wakeLoopRef.current?.();
  }, [programs]);

  useEffect(() => {
    if (!teleportRequest) return;
    const resolved = resolveObstacles(
      teleportRequest.x,
      teleportRequest.y,
      PLAYER_RADIUS,
      worldRef.current.obstacles,
    );
    playerRef.current = {
      ...playerRef.current,
      x: resolved.x,
      y: resolved.y,
      target: null,
      ridingId: null,
      rideTimer: 0,
    };
    camera2DRef.current = { x: resolved.x, y: resolved.y };
    callbacksRef.current.onPlayerMove(resolved.x, resolved.y, playerRef.current.facing);
    wakeLoopRef.current?.();
  }, [teleportRequest]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let disposed = false;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    if (!isSoftwareGl) {
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.cursor = 'pointer';

    // Lightweight pooled HTML overlay for crisp Brawl-style floating nameplates & damage pops
    const overlayRoot = document.createElement('div');
    overlayRoot.style.position = 'absolute';
    overlayRoot.style.inset = '0';
    overlayRoot.style.pointerEvents = 'none';
    overlayRoot.style.overflow = 'hidden';

    container.innerHTML = '';
    container.appendChild(canvas);
    container.appendChild(overlayRoot);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xcde6fb);
    scene.fog = new THREE.FogExp2(0xcde6fb, 0.0068);

    const camera = new THREE.PerspectiveCamera(44, 1, 0.5, 240);

    // PMREM Environment for lively stylized cartoon shading
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new RoomEnvironment();
    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;

    // Stylized festive sunlight + crisp sky/snow bounce
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x47685c, 0.85);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
    dirLight.position.set(36, 54, 34);
    if (!isSoftwareGl) {
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.set(1024, 1024);
      dirLight.shadow.camera.near = 10;
      dirLight.shadow.camera.far = 150;
      dirLight.shadow.camera.left = -48;
      dirLight.shadow.camera.right = 48;
      dirLight.shadow.camera.top = 48;
      dirLight.shadow.camera.bottom = -48;
      dirLight.shadow.bias = -0.0005;
    }
    scene.add(dirLight);
    scene.add(dirLight.target);

    // Warm festive rim light for chunky stylized cartoon silhouette edges (Brawl Stars / Subway Surfers)
    const rimLight = new THREE.DirectionalLight(0xffd782, 1.35);
    rimLight.position.set(-36, 42, -40);
    scene.add(rimLight);
    scene.add(rimLight.target);

    const theme = ACTIVE_PARK_THEME;
    const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy() || 1);
    const textures = createCartoonTextures(maxAniso, theme);
    const protectedTextures = new Set<THREE.Texture>([
      textures.snowAlbedo,
      textures.snowBump,
      textures.cobbleAlbedo,
      textures.contactShadow,
      textures.toonGradient,
      textures.woodPlank,
      textures.lightGlow,
      textures.smokeParticle,
      textures.festiveGarland,
      textures.cartoonSlash,
      textures.cartoonBurst,
      textures.cartoonShockwave,
    ]);

    // 1. Stylized Seasonal Terrain + Rolling Outer Hills
    const terrainGeo = new THREE.PlaneGeometry(280, 240, 72, 60);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      posAttr.setY(i, groundHeightAt(vx, vz));
    }
    terrainGeo.computeVertexNormals();
    const terrainMat = new THREE.MeshToonMaterial({
      map: textures.snowAlbedo,
      color: theme.ground.terrainTintHex,
      gradientMap: textures.toonGradient,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    // 2. Safe Zone Plaza Highlight
    const safeMin = to3D(SAFE_ZONE_BOUNDS.minX, SAFE_ZONE_BOUNDS.minY);
    const safeMax = to3D(SAFE_ZONE_BOUNDS.maxX, SAFE_ZONE_BOUNDS.maxY);
    const safeW = safeMax.x - safeMin.x;
    const safeD = safeMax.z - safeMin.z;
    const safeCenterX = (safeMin.x + safeMax.x) / 2;
    const safeCenterZ = (safeMin.z + safeMax.z) / 2;

    const safeFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(safeW, safeD),
      new THREE.MeshToonMaterial({
        map: textures.snowAlbedo,
        color: theme.ground.safePlazaTintHex,
        gradientMap: textures.toonGradient,
      }),
    );
    safeFloor.rotation.x = -Math.PI / 2;
    safeFloor.position.set(safeCenterX, 0.015, safeCenterZ);
    safeFloor.receiveShadow = true;
    scene.add(safeFloor);

    // 3. Cobblestone Avenues & Central Plaza
    const ox = PARK_OFFSET_X;
    const oy = PARK_OFFSET_Y;
    const roadGroup = new THREE.Group();
    scene.add(roadGroup);

    const addRoadStrip = (x2d: number, y2d: number, w2d: number, h2d: number) => {
      const p1 = to3D(x2d, y2d);
      const p2 = to3D(x2d + w2d, y2d + h2d);
      const w3 = Math.abs(p2.x - p1.x);
      const d3 = Math.abs(p2.z - p1.z);
      const tex = textures.cobbleAlbedo.clone();
      tex.needsUpdate = true;
      tex.repeat.set(Math.max(1, w3 / 3.5), Math.max(1, d3 / 3.5));
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(w3, d3),
        new THREE.MeshToonMaterial({
          map: tex,
          color: 0xffffff,
          gradientMap: textures.toonGradient,
        }),
      );
      strip.rotation.x = -Math.PI / 2;
      strip.position.set((p1.x + p2.x) / 2, 0.03, (p1.z + p2.z) / 2);
      strip.receiveShadow = true;
      roadGroup.add(strip);
    };

    addRoadStrip(330 + ox, 320 + oy, 1540, 88);
    addRoadStrip(330 + ox, 1080 + oy, 1540, 88);
    addRoadStrip(330 + ox, 320 + oy, 92, 848);
    addRoadStrip(1778 + ox, 320 + oy, 92, 848);
    addRoadStrip(120 + ox, 698 + oy, 1960, 84);
    addRoadStrip(1055 + ox, 60 + oy, 90, 1460);
    addRoadStrip(560 + ox, 1260 + oy, 1080, 74);

    // Central Monument Cobblestone Plaza + Comic Ink Curb Ring
    const plazaPos = to3D(1100 + ox, 740 + oy);
    const plazaTex = textures.cobbleAlbedo.clone();
    plazaTex.needsUpdate = true;
    plazaTex.repeat.set(5, 5);
    const plazaDisc = new THREE.Mesh(
      new THREE.CircleGeometry(9.8, 32),
      new THREE.MeshToonMaterial({
        map: plazaTex,
        color: theme.ground.centralPlazaTintHex,
        gradientMap: textures.toonGradient,
      }),
    );
    plazaDisc.rotation.x = -Math.PI / 2;
    plazaDisc.position.set(plazaPos.x, 0.035, plazaPos.z);
    plazaDisc.receiveShadow = true;
    const plazaCurb = new THREE.Mesh(
      new THREE.RingGeometry(9.72, 9.98, 36),
      new THREE.MeshBasicMaterial({
        color: theme.ground.centralPlazaCurbHex,
        side: THREE.DoubleSide,
      }),
    );
    plazaCurb.rotation.x = -Math.PI / 2;
    plazaCurb.position.set(plazaPos.x, 0.04, plazaPos.z);
    scene.add(plazaDisc, plazaCurb);

    // 4. Safe Zone Wooden Fence (Cel-Shaded + Comic Ink Outlines) + 4 Cardinal Forest Gate Arches
    const fenceGroup = new THREE.Group();
    scene.add(fenceGroup);
    const gateCenter = to3D(1100 + ox, 740 + oy);
    const fenceMat = new THREE.MeshToonMaterial({
      color: theme.architecture.fenceWoodHex,
      gradientMap: textures.toonGradient,
    });
    const fenceOutlineMat = new THREE.MeshBasicMaterial({
      color: theme.inkOutlineHex,
      side: THREE.BackSide,
    });
    const addFenceSpan = (x1: number, z1: number, x2: number, z2: number) => {
      const len = Math.hypot(x2 - x1, z2 - z1);
      if (len < 0.5) return;
      const railGeo = new THREE.BoxGeometry(len, 0.24, 0.16);
      const rail = new THREE.Mesh(railGeo, fenceMat);
      rail.position.set((x1 + x2) / 2, 0.82, (z1 + z2) / 2);
      rail.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
      rail.castShadow = true;
      const railOut = new THREE.Mesh(railGeo, fenceOutlineMat);
      railOut.scale.set(1.01, 1.32, 1.38);
      rail.add(railOut);

      const railLow = new THREE.Mesh(railGeo, fenceMat);
      railLow.position.set((x1 + x2) / 2, 0.42, (z1 + z2) / 2);
      railLow.rotation.y = rail.rotation.y;
      railLow.castShadow = true;
      const railLowOut = new THREE.Mesh(railGeo, fenceOutlineMat);
      railLowOut.scale.set(1.01, 1.32, 1.38);
      railLow.add(railLowOut);

      fenceGroup.add(rail, railLow);

      const postCount = Math.max(2, Math.floor(len / 3.2));
      const postGeo = new THREE.CylinderGeometry(0.14, 0.16, 1.15, 6);
      for (let i = 0; i <= postCount; i++) {
        const f = i / postCount;
        const post = new THREE.Mesh(postGeo, fenceMat);
        post.position.set(x1 + (x2 - x1) * f, 0.57, z1 + (z2 - z1) * f);
        post.castShadow = true;
        const postOut = new THREE.Mesh(postGeo, fenceOutlineMat);
        postOut.scale.set(1.24, 1.05, 1.24);
        post.add(postOut);
        fenceGroup.add(post);
      }
    };

    const gapHalf = 4.6;
    addFenceSpan(safeMin.x, safeMin.z, gateCenter.x - gapHalf, safeMin.z);
    addFenceSpan(gateCenter.x + gapHalf, safeMin.z, safeMax.x, safeMin.z);
    addFenceSpan(safeMin.x, safeMax.z, gateCenter.x - gapHalf, safeMax.z);
    addFenceSpan(gateCenter.x + gapHalf, safeMax.z, safeMax.x, safeMax.z);
    addFenceSpan(safeMin.x, safeMin.z, safeMin.x, gateCenter.z - gapHalf);
    addFenceSpan(safeMin.x, gateCenter.z + gapHalf, safeMin.x, safeMax.z);
    addFenceSpan(safeMax.x, safeMin.z, safeMax.x, gateCenter.z - gapHalf);
    addFenceSpan(safeMax.x, gateCenter.z + gapHalf, safeMax.x, safeMax.z);

    const northGate = buildForestGateArch(0, textures, theme);
    northGate.position.set(gateCenter.x, 0, safeMin.z);
    const southGate = buildForestGateArch(0, textures, theme);
    southGate.position.set(gateCenter.x, 0, safeMax.z);
    const westGate = buildForestGateArch(Math.PI / 2, textures, theme);
    westGate.position.set(safeMin.x, 0, gateCenter.z);
    const eastGate = buildForestGateArch(Math.PI / 2, textures, theme);
    eastGate.position.set(safeMax.x, 0, gateCenter.z);
    scene.add(northGate, southGate, westGate, eastGate);

    // 5. Seasonal Monument Centerpiece
    const grandSapin = buildGrandSapinMesh(textures, theme);
    grandSapin.position.set(plazaPos.x, 0, plazaPos.z);
    scene.add(grandSapin);
    const grandSapinStar = grandSapin.children.find(
      (c) => (c as THREE.Mesh).geometry?.type === 'OctahedronGeometry',
    );

    // 5.1 Orbiting Golden Fairy Sparkles around Grand Sapin
    const sparkleCount = 28;
    const sparkleGeo = new THREE.BufferGeometry();
    const sparklePositions = new Float32Array(sparkleCount * 3);
    const sparklePhases = new Float32Array(sparkleCount);
    const sparkleRadii = new Float32Array(sparkleCount);
    const sparkleHeights = new Float32Array(sparkleCount);
    const sparkleSpeeds = new Float32Array(sparkleCount);

    for (let i = 0; i < sparkleCount; i++) {
      sparklePhases[i] = (i / sparkleCount) * Math.PI * 2;
      sparkleRadii[i] = 2.4 + (i % 5) * 0.75;
      sparkleHeights[i] = 2.2 + (i % 7) * 0.95;
      sparkleSpeeds[i] = 0.65 + (i % 3) * 0.35;
    }
    sparkleGeo.setAttribute('position', new THREE.BufferAttribute(sparklePositions, 3));
    const sparkleMat = new THREE.PointsMaterial({
      color: 0xfef08a,
      size: 0.45,
      map: textures.lightGlow,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sparklePoints = new THREE.Points(sparkleGeo, sparkleMat);
    sparklePoints.position.set(plazaPos.x, 0, plazaPos.z);
    scene.add(sparklePoints);

    // 5.2 Festive Candy-Cane Streetlamps along avenues & Plaza
    const lampGroup = new THREE.Group();
    scene.add(lampGroup);
    const lampCoords2D: Array<[number, number]> = [
      // Central Plaza Perimeter
      [1100 - 150 + ox, 740 - 150 + oy],
      [1100 + 150 + ox, 740 - 150 + oy],
      [1100 - 150 + ox, 740 + 150 + oy],
      [1100 + 150 + ox, 740 + 150 + oy],
      // Main East-West Boulevard
      [750 + ox, 740 - 65 + oy],
      [450 + ox, 740 - 65 + oy],
      [1450 + ox, 740 - 65 + oy],
      [1750 + ox, 740 - 65 + oy],
      // Main North-South Boulevard
      [1100 - 65 + ox, 420 + oy],
      [1100 - 65 + ox, 1060 + oy],
      // Near Market & Attractions
      [820 + ox, 1080 - 65 + oy],
      [1380 + ox, 1080 - 65 + oy],
    ];
    for (const [lx, ly] of lampCoords2D) {
      const lamp = buildFestiveLampPost(textures, theme);
      const lp3 = to3D(lx, ly);
      lamp.position.set(lp3.x, 0, lp3.z);
      lampGroup.add(lamp);
    }

    // 5.2.1 Day/Night Warm Plaza Light, Hero Lantern Glow & Starry Fireflies
    const plazaWarmLight = new THREE.PointLight(0xfbbf24, 0.25, 28, 1.45);
    plazaWarmLight.position.set(plazaPos.x, 4.8, plazaPos.z);
    scene.add(plazaWarmLight);

    const heroLanternLight = new THREE.PointLight(0xfde68a, 0, 14, 1.6);
    heroLanternLight.position.set(0, 2.2, 0);
    scene.add(heroLanternLight);

    const nightStarCount = 72;
    const nightStarPos = new Float32Array(nightStarCount * 3);
    for (let i = 0; i < nightStarCount; i++) {
      const ang = (i / nightStarCount) * Math.PI * 2 + (i % 5) * 0.37;
      const rad = 12 + (i % 7) * 8.5;
      nightStarPos[i * 3] = Math.cos(ang) * rad;
      nightStarPos[i * 3 + 1] = 3.2 + (i % 6) * 2.4;
      nightStarPos[i * 3 + 2] = Math.sin(ang) * rad;
    }
    const nightStarGeo = new THREE.BufferGeometry();
    nightStarGeo.setAttribute('position', new THREE.BufferAttribute(nightStarPos, 3));
    const nightStarsMat = new THREE.PointsMaterial({
      color: theme.weather.nightFireflyHex,
      size: 0.72,
      map: textures.lightGlow,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const nightStarsPoints = new THREE.Points(nightStarGeo, nightStarsMat);
    nightStarsPoints.visible = false;
    scene.add(nightStarsPoints);

    // 5.3 3D Active Mission Beacon (Pulsing Ground Ring + Vertical Light Pillar + Spinning Star)
    const questBeaconRig = buildQuestBeaconMesh(textures);
    scene.add(questBeaconRig.group);
    questBeaconRig.group.visible = false;

    // 5.4 Running Snow Dust Puffs (Subway Surfers feel)
    const DUST_POOL_SIZE = 16;
    interface DustPuff {
      mesh: THREE.Mesh;
      life: number;
      maxLife: number;
      vx: number;
      vy: number;
      vz: number;
    }
    const dustPool: DustPuff[] = [];
    const dustMat = new THREE.MeshBasicMaterial({
      map: textures.smokeParticle,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const dustGeo = new THREE.PlaneGeometry(0.48, 0.48);
    for (let i = 0; i < DUST_POOL_SIZE; i++) {
      const mesh = new THREE.Mesh(dustGeo, dustMat.clone());
      mesh.visible = false;
      mesh.rotation.x = -Math.PI / 4;
      scene.add(mesh);
      dustPool.push({ mesh, life: 0, maxLife: 0.35, vx: 0, vy: 0, vz: 0 });
    }
    let lastDustEmit = 0;
    const emitDust = (x: number, y: number, z: number) => {
      const puff = dustPool.find((p) => p.life <= 0);
      if (!puff) return;
      puff.life = puff.maxLife;
      puff.mesh.visible = true;
      puff.mesh.position.set(x + (Math.random() - 0.5) * 0.3, y + 0.1, z + (Math.random() - 0.5) * 0.3);
      puff.mesh.scale.set(0.35, 0.35, 0.35);
      puff.vx = (Math.random() - 0.5) * 0.6;
      puff.vy = 0.6 + Math.random() * 0.4;
      puff.vz = (Math.random() - 0.5) * 0.6;
    };

    // 6. Instanced Stylized Pine Forest (world.trees + outer wilderness backdrop)
    const world = worldRef.current;
    const allTreeCoords: Array<{ x: number; z: number; yBase: number; s: number }> = [];
    for (const t of world.trees) {
      const p3 = to3D(t.x, t.y);
      allTreeCoords.push({ x: p3.x, z: p3.z, yBase: 0, s: t.scale });
    }
    // Outer ring forest framing the distant snowy hills
    for (let i = 0; i < 84; i++) {
      const ang = (i / 84) * Math.PI * 2;
      const rx = Math.cos(ang) * (72 + (i % 4) * 9);
      const rz = Math.sin(ang) * (54 + (i % 3) * 8);
      allTreeCoords.push({
        x: rx,
        z: rz,
        yBase: groundHeightAt(rx, rz),
        s: 1.05 + (i % 3) * 0.25,
      });
    }

    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.34, 1.3, 8);
    const tier1Geo = new THREE.ConeGeometry(1.55, 2.2, 10);
    const tier2Geo = new THREE.ConeGeometry(1.12, 1.9, 10);
    const snowTipGeo = new THREE.ConeGeometry(0.62, 0.95, 10);
    const treeInkMat = new THREE.MeshBasicMaterial({
      color: theme.inkOutlineHex,
      side: THREE.BackSide,
    });

    const trunkInst = new THREE.InstancedMesh(
      trunkGeo,
      new THREE.MeshToonMaterial({
        color: theme.foliage.trunkHex,
        gradientMap: textures.toonGradient,
      }),
      allTreeCoords.length,
    );
    const trunkOutInst = new THREE.InstancedMesh(trunkGeo, treeInkMat, allTreeCoords.length);

    const tier1Inst = new THREE.InstancedMesh(
      tier1Geo,
      new THREE.MeshToonMaterial({
        color: theme.foliage.treeTier1Hex,
        gradientMap: textures.toonGradient,
      }),
      allTreeCoords.length,
    );
    const tier1OutInst = new THREE.InstancedMesh(tier1Geo, treeInkMat, allTreeCoords.length);

    const tier2Inst = new THREE.InstancedMesh(
      tier2Geo,
      new THREE.MeshToonMaterial({
        color: theme.foliage.treeTier2Hex,
        gradientMap: textures.toonGradient,
      }),
      allTreeCoords.length,
    );
    const tier2OutInst = new THREE.InstancedMesh(tier2Geo, treeInkMat, allTreeCoords.length);

    const snowTipInst = new THREE.InstancedMesh(
      snowTipGeo,
      new THREE.MeshToonMaterial({
        color: theme.foliage.treeTipHex,
        gradientMap: textures.toonGradient,
      }),
      allTreeCoords.length,
    );
    const snowTipOutInst = new THREE.InstancedMesh(snowTipGeo, treeInkMat, allTreeCoords.length);
    snowTipInst.visible = theme.foliage.showTreeTips;
    snowTipOutInst.visible = theme.foliage.showTreeTips;

    trunkInst.castShadow = !isSoftwareGl;
    tier1Inst.castShadow = !isSoftwareGl;
    tier2Inst.castShadow = !isSoftwareGl;

    const dummy = new THREE.Object3D();
    allTreeCoords.forEach((tr, idx) => {
      dummy.scale.setScalar(tr.s);
      dummy.position.set(tr.x, tr.yBase + 0.65 * tr.s, tr.z);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);
      dummy.scale.set(tr.s * 1.18, tr.s * 1.04, tr.s * 1.18);
      dummy.updateMatrix();
      trunkOutInst.setMatrixAt(idx, dummy.matrix);

      dummy.scale.setScalar(tr.s);
      dummy.position.set(tr.x, tr.yBase + 2.05 * tr.s, tr.z);
      dummy.updateMatrix();
      tier1Inst.setMatrixAt(idx, dummy.matrix);
      dummy.scale.set(tr.s * 1.08, tr.s * 1.05, tr.s * 1.08);
      dummy.updateMatrix();
      tier1OutInst.setMatrixAt(idx, dummy.matrix);

      dummy.scale.setScalar(tr.s);
      dummy.position.set(tr.x, tr.yBase + 3.25 * tr.s, tr.z);
      dummy.updateMatrix();
      tier2Inst.setMatrixAt(idx, dummy.matrix);
      dummy.scale.set(tr.s * 1.08, tr.s * 1.05, tr.s * 1.08);
      dummy.updateMatrix();
      tier2OutInst.setMatrixAt(idx, dummy.matrix);

      dummy.scale.setScalar(tr.s);
      dummy.position.set(tr.x, tr.yBase + 3.85 * tr.s, tr.z);
      dummy.updateMatrix();
      snowTipInst.setMatrixAt(idx, dummy.matrix);
      dummy.scale.set(tr.s * 1.1, tr.s * 1.04, tr.s * 1.1);
      dummy.updateMatrix();
      snowTipOutInst.setMatrixAt(idx, dummy.matrix);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    trunkOutInst.instanceMatrix.needsUpdate = true;
    tier1Inst.instanceMatrix.needsUpdate = true;
    tier1OutInst.instanceMatrix.needsUpdate = true;
    tier2Inst.instanceMatrix.needsUpdate = true;
    tier2OutInst.instanceMatrix.needsUpdate = true;
    snowTipInst.instanceMatrix.needsUpdate = true;
    snowTipOutInst.instanceMatrix.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    trunkOutInst.computeBoundingSphere();
    tier1Inst.computeBoundingSphere();
    tier1OutInst.computeBoundingSphere();
    tier2Inst.computeBoundingSphere();
    tier2OutInst.computeBoundingSphere();
    snowTipInst.computeBoundingSphere();
    snowTipOutInst.computeBoundingSphere();
    scene.add(
      trunkInst,
      trunkOutInst,
      tier1Inst,
      tier1OutInst,
      tier2Inst,
      tier2OutInst,
      snowTipInst,
      snowTipOutInst,
    );

    // 7. Dynamic Attractions / Chalets & Rides
    const interactablesGroup = new THREE.Group();
    scene.add(interactablesGroup);

    let ferrisRig: FerrisWheelRig3D | null = null;
    let carouselRig: CarouselRig3D | null = null;
    let chaletEntries: ChaletEntry[] = [];

    const nearRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(1.55, 1.9, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    );
    nearRingMesh.rotation.x = -Math.PI / 2;
    nearRingMesh.position.y = 0.05;
    nearRingMesh.visible = false;
    scene.add(nearRingMesh);

    interface NightGlowEntry {
      kind: string;
      material: THREE.Material;
    }
    let nightGlowEntries: NightGlowEntry[] = [];
    const refreshNightGlowEntries = () => {
      const collected: NightGlowEntry[] = [];
      const roots: THREE.Object3D[] = [
        northGate,
        southGate,
        westGate,
        eastGate,
        grandSapin,
        lampGroup,
        interactablesGroup,
      ];
      for (const root of roots) {
        root.traverse((obj) => {
          const kind = obj.userData?.nightGlow;
          if (typeof kind === 'string' && (obj as THREE.Mesh).material) {
            const mat = (obj as THREE.Mesh).material;
            if (Array.isArray(mat)) {
              for (const m of mat) collected.push({ kind, material: m });
            } else {
              collected.push({ kind, material: mat });
            }
          }
        });
      }
      nightGlowEntries = collected;
    };

    const buildInteractables = () => {
      while (interactablesGroup.children.length > 0) {
        const child = interactablesGroup.children[0];
        interactablesGroup.remove(child);
        disposeObjectTree(child, protectedTextures);
      }
      ferrisRig = null;
      carouselRig = null;
      chaletEntries = [];

      for (const item of worldRef.current.interactables) {
        const pos = to3D(item.x, item.y);
        if (item.kind === 'ferris-wheel') {
          const rig = buildFerrisWheelMesh(textures, theme);
          rig.group.position.set(pos.x, 0, pos.z);
          interactablesGroup.add(rig.group);
          ferrisRig = rig;
        } else if (item.kind === 'carousel') {
          const rig = buildCarouselMesh(textures, theme);
          rig.group.position.set(pos.x, 0, pos.z);
          interactablesGroup.add(rig.group);
          carouselRig = rig;
        } else if (item.kind === 'sapin') {
          // Monumental centerpiece tree is already rendered at the plaza center; no chalet box
        } else {
          const built = buildChaletMesh(item, textures, theme);
          built.group.position.set(pos.x, 0, pos.z);
          interactablesGroup.add(built.group);
          chaletEntries.push({
            item,
            group: built.group,
            badgeMesh: built.badgeMesh,
          });
        }
      }
      refreshNightGlowEntries();
    };
    buildInteractables();
    rebuildChaletsRef.current = buildInteractables;

    // 8. Local Hero Rig
    const actorsGroup = new THREE.Group();
    scene.add(actorsGroup);

    let localHeroRig: HeroRig3D = buildCartoonHeroMesh(
      heroMetaRef.current.heroClass,
      textures,
      true,
    );
    actorsGroup.add(localHeroRig.group);

    rebuildLocalHeroRef.current = () => {
      const oldPos = localHeroRig.group.position.clone();
      const oldRot = localHeroRig.group.rotation.y;
      actorsGroup.remove(localHeroRig.group);
      disposeObjectTree(localHeroRig.group, protectedTextures);
      localHeroRig = buildCartoonHeroMesh(heroMetaRef.current.heroClass, textures, true);
      localHeroRig.group.position.copy(oldPos);
      localHeroRig.group.rotation.y = oldRot;
      actorsGroup.add(localHeroRig.group);
    };

    // Target click-to-move ground pulse ring
    const targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.72, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      }),
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.position.y = 0.05;
    targetRing.visible = false;
    scene.add(targetRing);

    // Remote Players & Monsters Maps
    const remoteHeroMap = new Map<string, RemoteHeroEntry>();
    const monsterMap = new Map<string, MonsterEntry>();

    // 9. Pooled Seasonal Falling Particles (snowflakes, spring petals, or autumn leaves)
    const fallSpan = Math.max(0.2, theme.weather.fallSpeedMax - theme.weather.fallSpeedMin);
    const snowParticles: SnowParticle[] = Array.from({ length: SNOW_COUNT }, () => ({
      x: (Math.random() - 0.5) * 44,
      y: 1 + Math.random() * 14,
      z: (Math.random() - 0.5) * 38,
      vx: (-0.5 + Math.random()) * theme.weather.driftSpeed,
      vy: -(theme.weather.fallSpeedMin + Math.random() * fallSpan),
      vz: (-0.4 + Math.random() * 0.8) * theme.weather.driftSpeed,
      scale: 0.7 + Math.random() * 0.7,
    }));
    const snowInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(theme.weather.particleSize, 6, 6),
      new THREE.MeshBasicMaterial({
        color: theme.weather.particleColorHex,
        transparent: true,
        opacity: theme.weather.particleOpacity,
      }),
      SNOW_COUNT,
    );
    snowInst.frustumCulled = false;
    scene.add(snowInst);

    // 10. Pooled 3D Combat VFX Meshes
    const vfxPool: ActiveVfx[] = Array.from({ length: VFX_POOL_SIZE }, () => ({
      active: false,
      kind: 'hit',
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
      value: 0,
      color: '#fbbf24',
      life: 0,
      maxLife: 0.6,
    }));

    const vfxMeshPool: SkillVfxRig3D[] = Array.from({ length: VFX_POOL_SIZE }, () => {
      const rig = buildSkillVfxRig(textures);
      scene.add(rig.group);
      return rig;
    });

    // Pooled Floating DOM Popups & Nameplates
    const labelPool: HTMLDivElement[] = Array.from({ length: LABEL_POOL_SIZE }, () => {
      const el = document.createElement('div');
      el.style.position = 'absolute';
      el.style.left = '0';
      el.style.top = '0';
      el.style.display = 'none';
      el.style.willChange = 'transform';
      el.style.whiteSpace = 'nowrap';
      el.style.userSelect = 'none';
      overlayRoot.appendChild(el);
      return el;
    });

    const popupPool: HTMLDivElement[] = Array.from({ length: POPUP_POOL_SIZE }, () => {
      const el = document.createElement('div');
      el.style.position = 'absolute';
      el.style.left = '0';
      el.style.top = '0';
      el.style.display = 'none';
      el.style.willChange = 'transform';
      el.style.fontWeight = '900';
      el.style.fontSize = '14px';
      el.style.textShadow = '0 2px 0 #091512, 0 -1px 0 #091512, 1px 0 0 #091512, -1px 0 0 #091512';
      el.style.whiteSpace = 'nowrap';
      el.style.userSelect = 'none';
      overlayRoot.appendChild(el);
      return el;
    });

    let cameraTrauma = 0;

    const spawnVfx = (evt: CombatEffectEvent) => {
      if (evt.kind === 'nova' || evt.kind === 'levelup') {
        cameraTrauma = Math.min(1, cameraTrauma + 0.45);
      } else if (evt.kind === 'slash' || evt.kind === 'frost' || evt.kind === 'star') {
        cameraTrauma = Math.min(1, cameraTrauma + 0.24);
      }
      for (let i = 0; i < VFX_POOL_SIZE; i++) {
        const slot = vfxPool[i];
        if (!slot.active) {
          slot.active = true;
          slot.kind = evt.kind;
          slot.x = evt.x;
          slot.y = evt.y;
          slot.targetX = evt.targetX ?? evt.x;
          slot.targetY = evt.targetY ?? evt.y;
          slot.value = evt.value ?? 0;
          slot.color = evt.color;
          slot.life = 0;
          slot.maxLife =
            evt.kind === 'levelup'
              ? 1.15
              : evt.kind === 'nova'
                ? 0.72
                : evt.kind === 'heal'
                  ? 0.85
                  : evt.kind === 'slash'
                    ? 0.45
                    : evt.kind === 'hit'
                      ? 0.42
                      : 0.52;
          return;
        }
      }
    };

    // Viewport sizing
    let viewW = container.clientWidth || window.innerWidth;
    let viewH = container.clientHeight || window.innerHeight;
    let forceRedrawFrame = true;

    const applySize = () => {
      viewW = Math.max(320, container.clientWidth || window.innerWidth);
      viewH = Math.max(240, container.clientHeight || window.innerHeight);
      camera.aspect = viewW / viewH;
      camera.updateProjectionMatrix();
      const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(dpr);
      renderer.setSize(viewW, viewH, false);
      forceRedrawFrame = true;
      wakeLoopRef.current?.();
    };
    applySize();

    const resizeObserver = new ResizeObserver(applySize);
    resizeObserver.observe(container);

    // Input handling
    const keys: MoveInput = { up: false, down: false, left: false, right: false };
    const clearKeys = () => {
      keys.up = false;
      keys.down = false;
      keys.left = false;
      keys.right = false;
    };

    const triggerInteract = (item: ParkInteractable) => {
      if (item.kind === 'ferris-wheel') {
        playerRef.current = {
          ...playerRef.current,
          ridingId: 'ferris-wheel',
          rideTimer: 3.4,
          target: null,
        };
        parkAudio.playRideJoy();
      } else if (item.kind === 'carousel') {
        playerRef.current = {
          ...playerRef.current,
          ridingId: 'carousel',
          rideTimer: 3.2,
          target: null,
        };
        parkAudio.playRideJoy();
      } else if (item.kind === 'cocoa-stand') {
        parkAudio.playHeal();
      } else {
        parkAudio.playEnterAttraction();
      }
      callbacksRef.current.onInteract(item);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
        return;
      }
      if (hasModalRef.current) {
        if (e.code === 'Escape') clearKeys();
        return;
      }
      if (e.code === 'KeyM') {
        callbacksRef.current.onToggleMute();
        return;
      }
      if (e.code === 'KeyC') {
        if (gameStateRef.current === 'playing') {
          clearKeys();
          callbacksRef.current.onOpenForge();
        }
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (gameStateRef.current === 'playing' || gameStateRef.current === 'paused') {
          clearKeys();
          callbacksRef.current.onTogglePause();
        }
        return;
      }
      if (gameStateRef.current !== 'playing') return;

      const k = e.key.toLowerCase();
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || k === 'z') {
        keys.up = true;
        e.preventDefault();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS' || k === 's') {
        keys.down = true;
        e.preventDefault();
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA' || k === 'q') {
        keys.left = true;
        e.preventDefault();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD' || k === 'd') {
        keys.right = true;
        e.preventDefault();
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        const nearest = findNearestInteractable(
          playerRef.current,
          worldRef.current.interactables,
        );
        if (nearest) triggerInteract(nearest);
      } else if (e.code === 'Digit1' || e.code === 'Space') {
        e.preventDefault();
        localSkillAnimRef.current = { skill: 1, progress: 0, duration: 0.38 };
        callbacksRef.current.onCastSkill(1);
      } else if (e.code === 'Digit2') {
        e.preventDefault();
        localSkillAnimRef.current = { skill: 2, progress: 0, duration: 0.65 };
        callbacksRef.current.onCastSkill(2);
      } else if (e.code === 'Digit3') {
        e.preventDefault();
        localSkillAnimRef.current = { skill: 3, progress: 0, duration: 0.55 };
        callbacksRef.current.onCastSkill(3);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (e.code === 'ArrowUp' || e.code === 'KeyW' || k === 'z') keys.up = false;
      else if (e.code === 'ArrowDown' || e.code === 'KeyS' || k === 's') keys.down = false;
      else if (e.code === 'ArrowLeft' || e.code === 'KeyA' || k === 'q') keys.left = false;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD' || k === 'd') keys.right = false;
    };

    const handleVisibility = () => {
      if (document.hidden) clearKeys();
    };

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const groundHit = new THREE.Vector3();

    const handleCanvasPointerDown = (e: PointerEvent) => {
      if (gameStateRef.current !== 'playing' || hasModalRef.current) return;
      const rect = canvas.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);

      // 1. Check direct ray intersection against alive monsters
      const ray = raycaster.ray;
      for (const m of monstersRef.current) {
        if (!m.alive) continue;
        const m3 = to3D(m.x, m.y);
        const center = new THREE.Vector3(m3.x, 1.35, m3.z);
        const hitRadius = Math.max(1.6, m.radius * 0.08);
        if (ray.distanceSqToPoint(center) <= hitRadius * hitRadius) {
          const dist = Math.hypot(playerRef.current.x - m.x, playerRef.current.y - m.y);
          const range = HERO_CLASSES[heroMetaRef.current.heroClass].range;
          if (dist <= range + m.radius + 12) {
            pendingMonsterIdRef.current = null;
            localSkillAnimRef.current = { skill: 1, progress: 0, duration: 0.38 };
            callbacksRef.current.onCastSkill(1, m.x, m.y);
          } else {
            pendingMonsterIdRef.current = m.id;
            pendingInteractIdRef.current = null;
            playerRef.current = { ...playerRef.current, target: { x: m.x, y: m.y } };
          }
          wakeLoopRef.current?.();
          return;
        }
      }

      // 2. Raycast ground plane -> convert back to 2D park space
      if (!ray.intersectPlane(groundPlane, groundHit)) return;
      const p2d = to2D(groundHit.x, groundHit.z);
      const worldX = p2d.x;
      const worldY = p2d.y;

      // Also check clicked chalet/ride in 3D or ground footprint
      const clickedBooth = findClickedInteractable(
        { x: worldX, y: worldY },
        worldRef.current.interactables,
      );
      if (clickedBooth) {
        pendingMonsterIdRef.current = null;
        const dist = Math.hypot(
          playerRef.current.x - clickedBooth.interactX,
          playerRef.current.y - clickedBooth.interactY,
        );
        if (dist <= 95) {
          triggerInteract(clickedBooth);
          pendingInteractIdRef.current = null;
        } else {
          pendingInteractIdRef.current = clickedBooth.id;
          playerRef.current = {
            ...playerRef.current,
            target: { x: clickedBooth.interactX, y: clickedBooth.interactY },
          };
        }
      } else {
        pendingInteractIdRef.current = null;
        pendingMonsterIdRef.current = null;
        const clampedTarget = resolveObstacles(
          worldX,
          worldY,
          PLAYER_RADIUS,
          worldRef.current.obstacles,
        );
        playerRef.current = { ...playerRef.current, target: clampedTarget };
      }
      wakeLoopRef.current?.();
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    const handleContextRestored = () => {
      forceRedrawFrame = true;
      wakeLoopRef.current?.();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearKeys);
    document.addEventListener('visibilitychange', handleVisibility);
    canvas.addEventListener('pointerdown', handleCanvasPointerDown);
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    // Pre-compile scene once on hardware GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let rafId = 0;
    let timerId = 0;
    let loopRunning = false;
    let lastTime = performance.now();
    let elapsedTime = 0;
    let wasIdle = false;
    let lastNetSyncTime = 0;
    let lastSentX = -1;
    let lastSentY = -1;
    const projVec = new THREE.Vector3();

    const afterDraw = (next: () => void) => {
      if (disposed) return;
      if (!isSoftwareGl) {
        rafId = window.requestAnimationFrame(next);
        return;
      }
      // Software GL GPU completion fence before gentle 80ms pause
      const gl = renderer.getContext();
      if (typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext) {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) {
          gl.flush();
          const pollFence = () => {
            if (disposed) {
              gl.deleteSync(sync);
              return;
            }
            const status = gl.clientWaitSync(sync, 0, 0);
            if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED || status === gl.WAIT_FAILED) {
              gl.deleteSync(sync);
              timerId = window.setTimeout(next, 80);
            } else {
              timerId = window.setTimeout(pollFence, 16);
            }
          };
          timerId = window.setTimeout(pollFence, 16);
          return;
        }
      }
      timerId = window.setTimeout(next, 80);
    };

    const scheduleFrame = () => {
      if (disposed || loopRunning) return;
      loopRunning = true;
      rafId = window.requestAnimationFrame(renderFrame);
    };

    wakeLoopRef.current = () => {
      if (disposed) return;
      forceRedrawFrame = true;
      if (!loopRunning) {
        window.clearTimeout(timerId);
        scheduleFrame();
      }
    };

    const renderFrame = (now: number) => {
      if (disposed) return;
      loopRunning = false;
      const rawDt = wasIdle ? 0.016 : (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      const state = gameStateRef.current;
      const modalOpen = hasModalRef.current;
      const isIdle =
        modalOpen ||
        state === 'paused' ||
        state === 'gameover' ||
        (isSoftwareGl && state === 'title');

      if (modalOpen) clearKeys();

      if (isIdle) {
        if (wasIdle && !forceRedrawFrame) {
          return;
        }
        wasIdle = true;
        forceRedrawFrame = false;
      } else {
        wasIdle = false;
        forceRedrawFrame = false;
        elapsedTime += dt;
      }

      if (pendingIncomingFxRef.current.length > 0) {
        for (const evt of pendingIncomingFxRef.current) {
          spawnVfx(evt);
        }
        pendingIncomingFxRef.current.length = 0;
      }

      // 1. Update local hero movement
      if (state === 'playing' && !modalOpen) {
        const touch = touchMoveRef.current;
        const combinedInput: MoveInput = {
          up: keys.up || Boolean(touch?.up),
          down: keys.down || Boolean(touch?.down),
          left: keys.left || Boolean(touch?.left),
          right: keys.right || Boolean(touch?.right),
        };

        const { player: nextPlayer, stepped } = stepPlayerMovement(
          playerRef.current,
          combinedInput,
          dt,
          worldRef.current.obstacles,
          heroMetaRef.current.heroSpeed,
        );
        playerRef.current = nextPlayer;
        if (stepped) parkAudio.playSnowStep();

        if (
          now - lastNetSyncTime > 50 &&
          (Math.abs(nextPlayer.x - lastSentX) > 1.5 ||
            Math.abs(nextPlayer.y - lastSentY) > 1.5)
        ) {
          lastNetSyncTime = now;
          lastSentX = nextPlayer.x;
          lastSentY = nextPlayer.y;
          callbacksRef.current.onPlayerMove(
            Math.round(nextPlayer.x),
            Math.round(nextPlayer.y),
            nextPlayer.facing,
          );
        }

        const nearest = findNearestInteractable(nextPlayer, worldRef.current.interactables);
        const nearestId = nearest?.id ?? null;
        if (nearestId !== lastNearestIdRef.current) {
          lastNearestIdRef.current = nearestId;
          callbacksRef.current.onNearestChange(nearest);
        }

        if (
          pendingInteractIdRef.current &&
          nearest &&
          nearest.id === pendingInteractIdRef.current
        ) {
          pendingInteractIdRef.current = null;
          playerRef.current = { ...playerRef.current, target: null };
          triggerInteract(nearest);
        }

        if (pendingMonsterIdRef.current) {
          const m = monstersRef.current.find((mon) => mon.id === pendingMonsterIdRef.current);
          if (!m || !m.alive) {
            pendingMonsterIdRef.current = null;
          } else {
            const range = HERO_CLASSES[heroMetaRef.current.heroClass].range;
            if (Math.hypot(nextPlayer.x - m.x, nextPlayer.y - m.y) <= range + m.radius + 10) {
              pendingMonsterIdRef.current = null;
              playerRef.current = { ...playerRef.current, target: null };
              localSkillAnimRef.current = { skill: 1, progress: 0, duration: 0.38 };
              callbacksRef.current.onCastSkill(1, m.x, m.y);
            }
          }
        }
      }

      // 2. Camera framing (Brawl Stars tilted top-down perspective)
      let camTargetX = playerRef.current.x;
      let camTargetY = playerRef.current.y;
      if (state === 'title') {
        camTargetX = 1100 + ox + Math.cos(elapsedTime * 0.25) * 180;
        camTargetY = 670 + oy + Math.sin(elapsedTime * 0.2) * 120;
      } else if (playerRef.current.ridingId === 'ferris-wheel') {
        camTargetX = 910 + ox;
        camTargetY = 255 + oy;
      } else if (playerRef.current.ridingId === 'carousel') {
        camTargetX = 370 + ox;
        camTargetY = 585 + oy;
      }

      const camLerp = 1 - Math.exp(-7 * dt);
      camera2DRef.current.x += (camTargetX - camera2DRef.current.x) * camLerp;
      camera2DRef.current.y += (camTargetY - camera2DRef.current.y) * camLerp;

      const cam3 = to3D(camera2DRef.current.x, camera2DRef.current.y);
      cameraTrauma = Math.max(0, cameraTrauma - dt * 1.9);
      const shakeMag = cameraTrauma * cameraTrauma * 0.55;
      const shakeX = (Math.sin(elapsedTime * 47) + Math.cos(elapsedTime * 29)) * 0.5 * shakeMag;
      const shakeZ = (Math.cos(elapsedTime * 43) - Math.sin(elapsedTime * 31)) * 0.5 * shakeMag;

      camera.position.set(cam3.x + shakeX, state === 'title' ? 17.5 : 21.5, cam3.z + (state === 'title' ? 21 : 19.5) + shakeZ);
      camera.lookAt(cam3.x, 1.0, cam3.z - 0.6);

      // Keep directional sun/moon & rim lights synced with Day/Night Cycle
      if (!isIdle) {
        dayTimeRef.current = normalizeTimeOfDay(
          dayTimeRef.current + dt / theme.dayNight.cycleDurationSec,
          theme.dayNight.defaultStartTime,
        );
      }
      const dn = computeDayNightState(dayTimeRef.current, theme);
      (scene.background as THREE.Color).setHex(dn.skyColorHex);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(dn.fogColorHex);
      }
      scene.environmentIntensity = dn.envIntensity;

      hemiLight.color.setHex(dn.hemiSkyHex);
      hemiLight.groundColor.setHex(dn.hemiGroundHex);
      hemiLight.intensity = dn.hemiIntensity;

      dirLight.color.setHex(dn.sunColorHex);
      dirLight.intensity = dn.sunIntensity;
      dirLight.position.set(
        cam3.x + dn.sunOffset[0],
        dn.sunOffset[1],
        cam3.z + dn.sunOffset[2],
      );
      dirLight.target.position.set(cam3.x, 0, cam3.z);
      dirLight.target.updateMatrixWorld();

      rimLight.color.setHex(dn.rimColorHex);
      rimLight.intensity = dn.rimIntensity;
      rimLight.position.set(cam3.x - 32, 42, cam3.z - 36);
      rimLight.target.position.set(cam3.x, 0, cam3.z);
      rimLight.target.updateMatrixWorld();

      plazaWarmLight.intensity = 0.25 + dn.lanternGlow * 3.8;
      const hero3Now = to3D(playerRef.current.x, playerRef.current.y);
      heroLanternLight.position.set(hero3Now.x, 2.2, hero3Now.z);
      heroLanternLight.intensity = dn.lanternGlow * 1.45;
      sparkleMat.opacity = 0.45 + dn.lanternGlow * 0.55;

      nightStarsPoints.visible = dn.starsOpacity > 0.02;
      if (nightStarsPoints.visible) {
        nightStarsMat.opacity = dn.starsOpacity * (0.72 + Math.sin(elapsedTime * 2.4) * 0.22);
        nightStarsPoints.rotation.y = elapsedTime * 0.03;
      }

      for (const ng of nightGlowEntries) {
        if (ng.kind === 'lanternHalo') {
          (ng.material as THREE.MeshBasicMaterial).opacity = 0.22 + dn.lanternGlow * 0.72;
        } else if (ng.kind === 'lanternCore') {
          (ng.material as THREE.MeshToonMaterial).emissiveIntensity =
            0.3 + dn.lanternGlow * 1.2;
        } else if (ng.kind === 'window') {
          (ng.material as THREE.MeshToonMaterial).emissiveIntensity =
            0.22 + dn.lanternGlow * 1.05;
        } else if (ng.kind === 'ornament') {
          (ng.material as THREE.MeshToonMaterial).emissiveIntensity =
            0.2 + dn.lanternGlow * 0.95;
        } else if (ng.kind === 'star') {
          (ng.material as THREE.MeshToonMaterial).emissiveIntensity =
            0.3 + dn.lanternGlow * 1.1;
        }
      }

      if (dn.formattedClock !== lastReportedClockRef.current) {
        lastReportedClockRef.current = dn.formattedClock;
        callbacksRef.current.onDayNightChange?.({
          phase: dn.phase,
          phaseLabel: dn.phaseLabel,
          formattedClock: dn.formattedClock,
          timeOfDay: dn.timeOfDay,
        });
      }

      // 3. Animate Rides, Star, Chalets & Sparkles
      if (grandSapinStar) {
        grandSapinStar.rotation.y = elapsedTime * 1.4;
      }

      // Animate Grand Sapin Fairy Sparkles
      const spPos = sparkleGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < sparkleCount; i++) {
        const ang = sparklePhases[i] + elapsedTime * sparkleSpeeds[i];
        const r = sparkleRadii[i] + Math.sin(elapsedTime * 2 + i) * 0.25;
        const y = sparkleHeights[i] + Math.sin(elapsedTime * 1.6 + i * 0.5) * 0.35;
        spPos.setXYZ(i, Math.cos(ang) * r, y, Math.sin(ang) * r);
      }
      spPos.needsUpdate = true;

      // Animate 3D Active Story Quest Beacon
      const currentStoryTarget = activeStoryTargetRef.current;
      if (currentStoryTarget && state === 'playing') {
        const bPos3 = to3D(currentStoryTarget.x, currentStoryTarget.y);
        questBeaconRig.group.position.set(bPos3.x, groundHeightAt(bPos3.x, bPos3.z), bPos3.z);
        questBeaconRig.group.visible = true;

        const pulse = 0.95 + Math.sin(elapsedTime * 4.5) * 0.3;
        questBeaconRig.pulseRing.scale.set(pulse, pulse, 1);
        (questBeaconRig.pulseRing.material as THREE.MeshBasicMaterial).opacity =
          0.55 + Math.sin(elapsedTime * 4.5) * 0.35;

        questBeaconRig.starEmblem.rotation.y = elapsedTime * 2.2;
        questBeaconRig.starEmblem.position.y = 4.6 + Math.sin(elapsedTime * 3.2) * 0.32;
        const innerPulse = 1.05 + Math.cos(elapsedTime * 5) * 0.22;
        questBeaconRig.beamMesh.scale.set(innerPulse, innerPulse, 1);
        (questBeaconRig.beamMesh.material as THREE.MeshBasicMaterial).opacity =
          0.65 + Math.sin(elapsedTime * 4.5) * 0.25;
      } else {
        questBeaconRig.group.visible = false;
      }

      if (ferrisRig) {
        const spinSpeed = playerRef.current.ridingId === 'ferris-wheel' ? 1.1 : 0.4;
        const angle = elapsedTime * spinSpeed;
        ferrisRig.wheelSpinner.rotation.z = angle;
        for (const g of ferrisRig.gondolas) {
          g.rotation.z = -angle;
        }
      }
      if (carouselRig) {
        const spin = elapsedTime * (playerRef.current.ridingId === 'carousel' ? 2.1 : 0.85);
        carouselRig.spinner.rotation.y = spin;
        carouselRig.ponies.forEach((pony, idx) => {
          pony.position.y = 1.35 + Math.sin(elapsedTime * 4.5 + idx) * 0.28;
        });
      }

      const nearestItem =
        state === 'playing'
          ? findNearestInteractable(playerRef.current, worldRef.current.interactables)
          : null;
      if (nearestItem) {
        const n3 = to3D(nearestItem.interactX, nearestItem.interactY);
        nearRingMesh.visible = true;
        nearRingMesh.position.set(n3.x, 0.05, n3.z);
        nearRingMesh.scale.setScalar(1 + Math.sin(elapsedTime * 6) * 0.1);
      } else {
        nearRingMesh.visible = false;
      }

      for (const ch of chaletEntries) {
        ch.badgeMesh.rotation.y = elapsedTime * 1.8;
        ch.badgeMesh.position.y = 5.25 + Math.sin(elapsedTime * 3.2 + ch.item.x) * 0.14;
      }

      // Click-to-move target marker
      if (playerRef.current.target && state === 'playing') {
        const t3 = to3D(playerRef.current.target.x, playerRef.current.target.y);
        targetRing.visible = true;
        targetRing.position.set(t3.x, 0.05, t3.z);
        targetRing.scale.setScalar(1 + Math.sin(elapsedTime * 8) * 0.14);
        (targetRing.material as THREE.MeshBasicMaterial).color.setHex(
          isInsideSafeZone(playerRef.current.target.x, playerRef.current.target.y)
            ? 0xfde047
            : 0xf97316,
        );
      } else {
        targetRing.visible = false;
      }

      // 4. Local Hero 3D Animation & Running Dust Puffs
      const p = playerRef.current;
      const p3 = to3D(p.x, p.y);
      const selfRemote = remotePlayersRef.current.find((r) => r.id === selfIdRef.current);
      const localMoving = Math.hypot(p.vx, p.vy) > 12;
      const localAttacking = Boolean(selfRemote && (selfRemote.attackAnim > 0 || selfRemote.skillAnim > 0));

      // Subway Surfers running snow dust puffs
      if (localMoving && elapsedTime - lastDustEmit > 0.12 && p.ridingId === null) {
        lastDustEmit = elapsedTime;
        emitDust(p3.x, 0.04, p3.z);
      }

      for (const puff of dustPool) {
        if (puff.life > 0) {
          puff.life -= dt;
          if (puff.life <= 0) {
            puff.mesh.visible = false;
          } else {
            const f = 1 - puff.life / puff.maxLife;
            puff.mesh.position.x += puff.vx * dt;
            puff.mesh.position.y += puff.vy * dt;
            puff.mesh.position.z += puff.vz * dt;
            const sc = 0.35 + f * 0.55;
            puff.mesh.scale.set(sc, sc, sc);
            (puff.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - f) * 0.65;
          }
        }
      }

      localHeroRig.group.visible = p.ridingId !== 'ferris-wheel' && p.ridingId !== 'carousel';
      localHeroRig.group.position.set(p3.x, 0, p3.z);

      let desiredYaw = p.facing === 'right' ? Math.PI / 2 : -Math.PI / 2;
      if (Math.hypot(p.vx, p.vy) > 12) {
        desiredYaw = Math.atan2(p.vx, p.vy);
      }
      localHeroRig.group.rotation.y = lerpAngle(
        localHeroRig.group.rotation.y,
        desiredYaw,
        1 - Math.exp(-14 * dt),
      );

      const stride = localMoving ? Math.sin(p.walkCycle * 1.4) : 0;
      const hop = localMoving ? Math.abs(Math.sin(p.walkCycle * 1.4)) * 0.24 : Math.sin(elapsedTime * 2.5) * 0.04;
      const squash = localMoving ? Math.sin(p.walkCycle * 2.8) * 0.05 : 0;

      // Advance local skill animation timer
      if (localSkillAnimRef.current) {
        localSkillAnimRef.current.progress += dt / localSkillAnimRef.current.duration;
        if (localSkillAnimRef.current.progress >= 1) {
          localSkillAnimRef.current = null;
        }
      }

      let localSkillType: 0 | 1 | 2 | 3 = 0;
      let localSkillProgress = 1;
      if (localSkillAnimRef.current) {
        localSkillType = localSkillAnimRef.current.skill;
        localSkillProgress = localSkillAnimRef.current.progress;
      } else if (localAttacking) {
        localSkillType = (selfRemote?.skillAnim ?? 0) > 0 ? 2 : 1;
        localSkillProgress =
          (selfRemote?.skillAnim ?? 0) > 0
            ? 1 - (selfRemote?.skillAnim ?? 0) / 0.4
            : 1 - (selfRemote?.attackAnim ?? 0) / 0.25;
      }

      applyHeroSkillAnimation(
        localHeroRig,
        heroMetaRef.current.heroClass,
        stride,
        hop,
        squash,
        localSkillType,
        localSkillProgress,
      );

      // 5. Sync & Animate Remote Players
      const activeRemoteIds = new Set<string>();
      for (const rp of remotePlayersRef.current) {
        if (rp.id === selfIdRef.current) continue;
        activeRemoteIds.add(rp.id);
        const rp3 = to3D(rp.x, rp.y);
        let entry = remoteHeroMap.get(rp.id);
        if (!entry || entry.heroClass !== rp.heroClass) {
          if (entry) {
            actorsGroup.remove(entry.rig.group);
            disposeObjectTree(entry.rig.group, protectedTextures);
          }
          const rig = buildCartoonHeroMesh(rp.heroClass, textures, false);
          actorsGroup.add(rig.group);
          entry = {
            rig,
            heroClass: rp.heroClass,
            smoothX: rp3.x,
            smoothZ: rp3.z,
            rotY: rp.facing === 'right' ? Math.PI / 2 : -Math.PI / 2,
            walkPhase: 0,
          };
          remoteHeroMap.set(rp.id, entry);
        }

        const dx = rp3.x - entry.smoothX;
        const dz = rp3.z - entry.smoothZ;
        const distMove = Math.hypot(dx, dz);
        const smoothT = 1 - Math.exp(-12 * dt);
        entry.smoothX += dx * smoothT;
        entry.smoothZ += dz * smoothT;

        if (distMove > 0.04) {
          entry.walkPhase += dt * 11;
          entry.rotY = lerpAngle(entry.rotY, Math.atan2(dx, dz), 1 - Math.exp(-12 * dt));
        } else {
          const fallbackRot = rp.facing === 'right' ? Math.PI / 2 : -Math.PI / 2;
          entry.rotY = lerpAngle(entry.rotY, fallbackRot, 1 - Math.exp(-8 * dt));
        }

        entry.rig.group.position.set(entry.smoothX, 0, entry.smoothZ);
        entry.rig.group.rotation.y = entry.rotY;
        const rStride = distMove > 0.04 ? Math.sin(entry.walkPhase) : 0;

        let rSkillType: 0 | 1 | 2 | 3 = 0;
        let rSkillProgress = 1;
        if (rp.skillAnim > 0) {
          rSkillType = 2;
          rSkillProgress = 1 - rp.skillAnim / 0.4;
        } else if (rp.attackAnim > 0) {
          rSkillType = 1;
          rSkillProgress = 1 - rp.attackAnim / 0.25;
        }

        applyHeroSkillAnimation(
          entry.rig,
          entry.heroClass,
          rStride,
          distMove > 0.04 ? Math.abs(Math.sin(entry.walkPhase)) * 0.22 : Math.sin(elapsedTime * 2.5) * 0.04,
          0,
          rSkillType,
          rSkillProgress,
        );
      }

      for (const [rid, entry] of remoteHeroMap.entries()) {
        if (!activeRemoteIds.has(rid)) {
          actorsGroup.remove(entry.rig.group);
          disposeObjectTree(entry.rig.group, protectedTextures);
          remoteHeroMap.delete(rid);
        }
      }

      // 6. Sync & Animate Monsters
      const activeMonsterIds = new Set<string>();
      for (const m of monstersRef.current) {
        activeMonsterIds.add(m.id);
        const m3 = to3D(m.x, m.y);
        let entry = monsterMap.get(m.id);
        if (!entry || entry.kind !== m.kind) {
          if (entry) {
            actorsGroup.remove(entry.rig.group);
            disposeObjectTree(entry.rig.group, protectedTextures);
          }
          const rig = buildCartoonMonsterMesh(m.kind, textures);
          actorsGroup.add(rig.group);
          entry = {
            rig,
            kind: m.kind,
            smoothX: m3.x,
            smoothZ: m3.z,
            rotY: 0,
            koTimer: 0,
            prevAlive: m.alive,
          };
          monsterMap.set(m.id, entry);
        }

        if (entry.prevAlive && !m.alive) {
          entry.koTimer = 0.35;
        }
        entry.prevAlive = m.alive;

        if (!m.alive) {
          if (entry.koTimer > 0) {
            entry.koTimer = Math.max(0, entry.koTimer - dt);
            const koFrac = 1 - entry.koTimer / 0.35;
            entry.rig.group.visible = true;
            entry.rig.bodyGroup.rotation.x = koFrac * (Math.PI / 2);
            entry.rig.bodyGroup.position.y = -koFrac * 0.35;
          } else {
            entry.rig.group.visible = false;
          }
          continue;
        }

        entry.rig.group.visible = true;
        entry.rig.bodyGroup.rotation.x = 0;

        const dx = m3.x - entry.smoothX;
        const dz = m3.z - entry.smoothZ;
        const smoothT = 1 - Math.exp(-10 * dt);
        entry.smoothX += dx * smoothT;
        entry.smoothZ += dz * smoothT;
        if (Math.hypot(dx, dz) > 0.03) {
          entry.rotY = lerpAngle(entry.rotY, Math.atan2(dx, dz), 1 - Math.exp(-10 * dt));
        }

        entry.rig.group.position.set(entry.smoothX, 0, entry.smoothZ);
        entry.rig.group.rotation.y = entry.rotY;
        const bob = Math.sin(elapsedTime * 4.5 + m.x * 0.06) * 0.14;
        entry.rig.bodyGroup.position.y = Math.max(0, bob);

        // Hit flash & cartoon squash recoil
        const flashing = m.hitFlash > 0;
        for (let fi = 0; fi < entry.rig.flashMaterials.length; fi++) {
          const mat = entry.rig.flashMaterials[fi];
          if (flashing) {
            mat.color.setHex(0xfef2f2);
            mat.emissive.setHex(0xef4444);
            mat.emissiveIntensity = 0.85;
          } else {
            mat.color.setHex(entry.rig.baseColors[fi]);
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        }
        if (flashing) {
          entry.rig.bodyGroup.scale.set(1.22, 0.78, 1.22);
        } else {
          entry.rig.bodyGroup.scale.set(1, 1, 1);
        }
      }

      for (const [mid, entry] of monsterMap.entries()) {
        if (!activeMonsterIds.has(mid)) {
          actorsGroup.remove(entry.rig.group);
          disposeObjectTree(entry.rig.group, protectedTextures);
          monsterMap.delete(mid);
        }
      }

      // 7. Update Pooled Seasonal Falling Particles around camera
      for (let i = 0; i < SNOW_COUNT; i++) {
        const sp = snowParticles[i];
        sp.x += (sp.vx + Math.sin(elapsedTime * 0.8 + i) * 0.6 * theme.weather.driftSpeed) * dt;
        sp.y += sp.vy * dt;
        sp.z += sp.vz * dt;
        if (sp.y < 0.1) {
          sp.y = 12 + Math.random() * 4;
          sp.x = (Math.random() - 0.5) * 44;
          sp.z = (Math.random() - 0.5) * 38;
        }
        dummy.position.set(cam3.x + sp.x, sp.y, cam3.z + sp.z);
        dummy.scale.setScalar(sp.scale);
        dummy.updateMatrix();
        snowInst.setMatrixAt(i, dummy.matrix);
      }
      snowInst.instanceMatrix.needsUpdate = true;

      // 8. Update 3D VFX Pool + Pooled Floating Popups
      let popupIdx = 0;
      for (let i = 0; i < VFX_POOL_SIZE; i++) {
        const v = vfxPool[i];
        const rig = vfxMeshPool[i];
        if (!v.active) {
          rig.group.visible = false;
          continue;
        }
        v.life += dt;
        if (v.life >= v.maxLife) {
          v.active = false;
          rig.group.visible = false;
          continue;
        }
        rig.group.visible = true;
        const t = v.life / v.maxLife;
        const pStart = to3D(v.x, v.y);
        const pEnd = to3D(v.targetX, v.targetY);

        rig.ring.visible = false;
        rig.slashArc.visible = false;
        rig.frostBolt.visible = false;
        rig.starBolt.visible = false;
        rig.novaRingChunks.visible = false;
        rig.healAura.visible = false;
        rig.impactBurst.visible = false;
        for (const tp of rig.trailPuffs) tp.visible = false;

        if (v.kind === 'slash') {
          // Bold Comic Crescent Slash with #091512 ink outline
          rig.slashArc.visible = true;
          const dirAngle = Math.atan2(pEnd.x - pStart.x, pEnd.z - pStart.z);
          rig.slashArc.position.set(
            pStart.x + Math.sin(dirAngle) * 0.65,
            1.15 + Math.sin(t * Math.PI) * 0.18,
            pStart.z + Math.cos(dirAngle) * 0.65,
          );
          rig.slashArc.rotation.z = dirAngle - Math.PI * 0.5 + (t - 0.5) * 1.45;
          const arcScale = 0.8 + Math.sin(t * Math.PI) * 0.65;
          rig.slashArc.scale.set(arcScale, arcScale, arcScale);
          const mat = rig.slashArc.material as THREE.MeshBasicMaterial;
          mat.color.set(v.color || '#fef08a');
          mat.opacity = Math.max(0, 1 - t * 0.8);
        } else if (v.kind === 'frost') {
          // Chunky Cartoon Ice Crystal / Snowball + Snow Puff Trail
          rig.frostBolt.visible = true;
          const curX = pStart.x + (pEnd.x - pStart.x) * t;
          const curZ = pStart.z + (pEnd.z - pStart.z) * t;
          const curY = 1.25 + Math.sin(t * Math.PI) * 0.65;
          rig.frostBolt.position.set(curX, curY, curZ);
          rig.frostBolt.rotation.y = elapsedTime * 9;
          rig.frostBolt.rotation.x = elapsedTime * 6;
          const sc = 0.88 + Math.sin(t * Math.PI) * 0.35;
          rig.frostBolt.scale.set(sc, sc, sc);

          rig.trailPuffs.forEach((puff, idx) => {
            const pt = Math.max(0, t - (idx + 1) * 0.08);
            if (pt > 0) {
              puff.visible = true;
              puff.position.set(
                pStart.x + (pEnd.x - pStart.x) * pt,
                1.25 + Math.sin(pt * Math.PI) * 0.65,
                pStart.z + (pEnd.z - pStart.z) * pt,
              );
              const ps = (1 - idx * 0.22) * (1 - t * 0.5);
              puff.scale.setScalar(Math.max(0.2, ps));
            }
          });

          if (t > 0.78) {
            rig.impactBurst.visible = true;
            rig.impactBurst.position.set(pEnd.x, 1.35, pEnd.z);
            rig.impactBurst.quaternion.copy(camera.quaternion);
            const impScale = Math.sin(((t - 0.78) / 0.22) * Math.PI) * 1.3;
            rig.impactBurst.scale.set(impScale, impScale, impScale);
            (rig.impactBurst.material as THREE.MeshBasicMaterial).color.set('#bae6fd');
          }
        } else if (v.kind === 'star') {
          // Chunky 3D 5-Pointed Golden Holiday Star + Snow Puff Trail
          rig.starBolt.visible = true;
          const curX = pStart.x + (pEnd.x - pStart.x) * t;
          const curZ = pStart.z + (pEnd.z - pStart.z) * t;
          const curY = 1.2 + Math.sin(t * Math.PI) * 0.55;
          rig.starBolt.position.set(curX, curY, curZ);
          rig.starBolt.rotation.y = elapsedTime * 10;
          rig.starBolt.rotation.z = elapsedTime * 8;
          const sc = 0.9 + Math.sin(t * Math.PI) * 0.3;
          rig.starBolt.scale.set(sc, sc, sc);

          rig.trailPuffs.forEach((puff, idx) => {
            const pt = Math.max(0, t - (idx + 1) * 0.08);
            if (pt > 0) {
              puff.visible = true;
              puff.position.set(
                pStart.x + (pEnd.x - pStart.x) * pt,
                1.2 + Math.sin(pt * Math.PI) * 0.55,
                pStart.z + (pEnd.z - pStart.z) * pt,
              );
              const ps = (1 - idx * 0.22) * (1 - t * 0.5);
              puff.scale.setScalar(Math.max(0.2, ps));
            }
          });

          if (t > 0.78) {
            rig.impactBurst.visible = true;
            rig.impactBurst.position.set(pEnd.x, 1.35, pEnd.z);
            rig.impactBurst.quaternion.copy(camera.quaternion);
            const impScale = Math.sin(((t - 0.78) / 0.22) * Math.PI) * 1.3;
            rig.impactBurst.scale.set(impScale, impScale, impScale);
            (rig.impactBurst.material as THREE.MeshBasicMaterial).color.set('#fef08a');
          }
        } else if (v.kind === 'nova' || v.kind === 'levelup') {
          // Crisp Brawl Stars Ground Shockwave Ring + 8 Bouncing Cartoon Spheres (Zero Sci-Fi Beam)
          rig.ring.visible = true;
          rig.ring.position.set(pStart.x, 0.08, pStart.z);
          const ringScale = 0.7 + t * (v.kind === 'levelup' ? 3.0 : 3.6);
          rig.ring.scale.set(ringScale, ringScale, 1);
          const rMat = rig.ring.material as THREE.MeshBasicMaterial;
          rMat.color.set(v.kind === 'levelup' ? '#34d399' : v.color);
          rMat.opacity = Math.max(0, 1 - t * 0.9);

          rig.novaRingChunks.visible = true;
          rig.novaRingChunks.position.set(pStart.x, 0, pStart.z);
          const chunkCount = rig.novaRingChunks.children.length;
          const radius = 0.6 + t * (v.kind === 'levelup' ? 3.5 : 4.2);
          const bounceY = Math.max(0.28, Math.sin(t * Math.PI) * (v.kind === 'levelup' ? 2.4 : 1.6));
          const chunkScale = Math.max(0.15, (1 - t * 0.8) * 1.2);
          for (let c = 0; c < chunkCount; c++) {
            const chunk = rig.novaRingChunks.children[c];
            const ang = (c / chunkCount) * Math.PI * 2 + t * 2.2;
            chunk.position.set(Math.cos(ang) * radius, bounceY, Math.sin(ang) * radius);
            chunk.scale.setScalar(chunkScale);
          }

          if (t < 0.38) {
            rig.impactBurst.visible = true;
            rig.impactBurst.position.set(pStart.x, 1.4, pStart.z);
            rig.impactBurst.quaternion.copy(camera.quaternion);
            const imp = Math.sin((t / 0.38) * Math.PI) * 1.65;
            rig.impactBurst.scale.set(imp, imp, imp);
            (rig.impactBurst.material as THREE.MeshBasicMaterial).color.set(
              v.kind === 'levelup' ? '#34d399' : v.color || '#fef08a',
            );
          }
        } else if (v.kind === 'heal') {
          // Cartoon Healing Aura with Painted Ground Ring + Chunky Outlined Floating Crosses
          rig.healAura.visible = true;
          rig.healAura.position.set(pStart.x, 0, pStart.z);
          const hScale = 0.85 + Math.sin(t * Math.PI) * 0.45;
          rig.healAura.scale.set(hScale, 1, hScale);
          rig.healCrosses.forEach((cross, idx) => {
            cross.position.y = 0.45 + t * 2.4 + (idx % 2) * 0.25;
            cross.rotation.y = elapsedTime * 3.5 + idx;
            const cs = Math.sin(t * Math.PI) * 1.15;
            cross.scale.setScalar(Math.max(0.1, cs));
          });
        } else if (v.kind === 'hit') {
          // Comic-Book "BAM!" Impact Starburst Billboard
          rig.impactBurst.visible = true;
          rig.impactBurst.position.set(pStart.x, 1.45, pStart.z);
          rig.impactBurst.quaternion.copy(camera.quaternion);
          const bScale = Math.sin(t * Math.PI) * 1.25;
          rig.impactBurst.scale.set(bScale, bScale, bScale);
          (rig.impactBurst.material as THREE.MeshBasicMaterial).color.set('#ffffff');
        }

        if ((v.kind === 'hit' || v.kind === 'heal' || v.kind === 'levelup') && popupIdx < POPUP_POOL_SIZE) {
          projVec.set(pStart.x, 2.5 + t * 1.4, pStart.z).project(camera);
          const scr = clampScreenProjection(projVec.x, projVec.y, projVec.z, viewW, viewH);
          if (scr.visible) {
            const el = popupPool[popupIdx++];
            el.style.display = 'block';
            el.style.opacity = String(Math.max(0, 1 - t));
            el.style.color = v.kind === 'levelup' ? '#fde047' : v.color;
            el.textContent =
              v.kind === 'levelup'
                ? `NIVEAU ${v.value} !`
                : v.kind === 'heal'
                  ? `+${v.value} PV`
                  : `-${v.value}`;
            el.style.transform = `translate3d(${scr.x}px, ${scr.y}px, 0) translate(-50%, -50%)`;
          }
        }
      }
      for (let i = popupIdx; i < POPUP_POOL_SIZE; i++) {
        popupPool[i].style.display = 'none';
      }

      // 9. Render 3D Scene
      renderer.render(scene, camera);

      // 10. Project Pooled Cartoon Nameplates & Interactable Labels (only while actively playing)
      let lblIdx = 0;
      const placeLabel = (
        wx: number,
        wy: number,
        wz: number,
        html: string,
        keepInsideHudSafe = false,
      ) => {
        if (lblIdx >= LABEL_POOL_SIZE) return;
        projVec.set(wx, wy, wz).project(camera);
        const scr = clampScreenProjection(projVec.x, projVec.y, projVec.z, viewW, viewH);
        if (!scr.visible) return;
        if (keepInsideHudSafe && (scr.y < 76 || scr.y > viewH - 86)) return;
        const el = labelPool[lblIdx++];
        el.style.display = 'block';
        if (el.innerHTML !== html) {
          el.innerHTML = html;
        }
        el.style.transform = `translate3d(${scr.x}px, ${scr.y}px, 0) translate(-50%, -100%)`;
      };

      if (state === 'playing' && !modalOpen) {
        // Local hero nameplate
        if (localHeroRig.group.visible) {
          const lvl = selfRemote?.level ?? 1;
          placeLabel(
            p3.x,
            3.1,
            p3.z,
            `<div style="padding:2px 8px;border-radius:8px;background:#091512;border:2px solid #fde047;color:#fde047;font-size:11px;font-weight:800;box-shadow:0 3px 0 #091512;">Niv.${lvl} ${heroMetaRef.current.heroName}</div>`,
          );
        }

        // Remote players nameplates
        for (const rp of remotePlayersRef.current) {
          if (rp.id === selfIdRef.current) continue;
          const entry = remoteHeroMap.get(rp.id);
          if (!entry) continue;
          const pct = Math.max(0, Math.min(100, Math.round((rp.hp / Math.max(1, rp.maxHp)) * 100)));
          placeLabel(
            entry.smoothX,
            3.1,
            entry.smoothZ,
            `<div style="display:flex;flex-direction:column;align-items:center;gap:2px;"><span style="padding:1px 6px;border-radius:6px;background:#091512;border:1.5px solid #38bdf8;color:#e0f2fe;font-size:10px;font-weight:800;">Niv.${rp.level} ${rp.name}</span><div style="width:44px;height:5px;background:#091512;border-radius:4px;overflow:hidden;border:1px solid #091512;"><div style="width:${pct}%;height:100%;background:#22c55e;"></div></div></div>`,
            true,
          );
        }

        // Monster nameplates + HP bars
        for (const m of monstersRef.current) {
          if (!m.alive) continue;
          const entry = monsterMap.get(m.id);
          if (!entry) continue;
          const hpPct = Math.max(0, Math.min(100, Math.round((m.hp / Math.max(1, m.maxHp)) * 100)));
          const isBoss = m.kind === 'yeti-boss';
          const hY = isBoss ? 3.8 : m.kind === 'bonhomme' ? 3.45 : 2.5;
          const barColor = isBoss ? '#f59e0b' : '#ef4444';
          const borderCol = isBoss ? '#fde047' : '#091512';
          placeLabel(
            entry.smoothX,
            hY,
            entry.smoothZ,
            `<div style="display:flex;flex-direction:column;align-items:center;gap:2px;"><span style="padding:1px 6px;border-radius:6px;background:#091512;border:1.5px solid ${borderCol};color:${isBoss ? '#fde047' : '#fef2f2'};font-size:10px;font-weight:800;">Niv.${m.level} ${m.name}</span><div style="width:${isBoss ? 72 : 48}px;height:6px;background:#091512;border-radius:4px;overflow:hidden;border:1px solid #091512;"><div style="width:${hpPct}%;height:100%;background:${barColor};"></div></div></div>`,
            true,
          );
        }

        // Nearby or visible Stand / Ride titles
        for (const item of worldRef.current.interactables) {
          const dist = Math.hypot(item.x - p.x, item.y - p.y);
          if (dist > 460) continue;
          const isNear = nearestItem?.id === item.id;
          const item3 = to3D(item.x, item.y);
          const isVisited =
            item.program !== undefined && visitedSetRef.current.has(item.program.id);
          const shortTitle =
            item.title.length > 22 ? `${item.title.slice(0, 20)}…` : item.title;
          const statusDot =
            item.kind === 'program' ? (isVisited ? '✓ ' : '★ ') : '';
          const hY =
            item.kind === 'ferris-wheel'
              ? 9.8
              : item.kind === 'sapin'
                ? 5.8
                : item.kind === 'carousel'
                  ? 6.6
                  : 5.1;
          const badge = isNear
            ? `<div style="margin-bottom:2px;padding:2px 8px;border-radius:7px;background:#fbbf24;border:2px solid #091512;color:#091512;font-size:10px;font-weight:900;">[E] ENTRER</div>`
            : '';
          placeLabel(
            item3.x,
            hY,
            item3.z,
            `<div style="display:flex;flex-direction:column;align-items:center;">${badge}<span style="padding:2px 8px;border-radius:8px;background:${isNear ? '#dc2626' : '#091512'};border:2px solid ${isNear ? '#fde047' : '#fbbf24'};color:#fffbeb;font-size:11px;font-weight:800;box-shadow:0 3px 0 #091512;">${statusDot}${shortTitle}</span></div>`,
            !isNear,
          );
        }
      }

      for (let i = lblIdx; i < LABEL_POOL_SIZE; i++) {
        labelPool[i].style.display = 'none';
      }

      if (!isIdle) {
        afterDraw(scheduleFrame);
      }
    };

    scheduleFrame();

    return () => {
      disposed = true;
      wakeLoopRef.current = null;
      rebuildChaletsRef.current = null;
      rebuildLocalHeroRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearKeys);
      document.removeEventListener('visibilitychange', handleVisibility);
      canvas.removeEventListener('pointerdown', handleCanvasPointerDown);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      disposeObjectTree(scene, protectedTextures);
      textures.dispose();
      envRT.dispose();
      envScene.dispose();
      pmrem.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [touchMoveRef]);

  return (
    <div
      ref={mountRef}
      data-testid="park-canvas-mount"
      className="w-full h-full relative overflow-hidden bg-[#cde6fb]"
    />
  );
}
