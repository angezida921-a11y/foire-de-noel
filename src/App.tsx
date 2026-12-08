import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccountDialog } from './components/AccountDialog';
import { ChristmasLegendModal } from './components/ChristmasLegendModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeroForgeModal } from './components/HeroForgeModal';
import { StoryChallengeModal } from './components/StoryChallengeModal';
import { StoryModeModal } from './components/StoryModeModal';
import { ParkGameCanvas, type TouchMoveState } from './components/ParkGameCanvas';
import { ParkHud } from './components/ParkHud';
import {
  type ActiveModal,
  ParkContentModal,
  ParkDirectoryModal,
  PauseModal,
} from './components/ParkOverlays';
import { ParkTitleScreen } from './components/ParkTitleScreen';
import { CODE_TEMPLATES, STARTER_PROGRAMS } from './data/starterPrograms';
import { auth } from './firebase';
import {
  DEFAULT_START_TIME_OF_DAY,
  formatTimeOfDayClock,
  getDayNightPhase,
  getNextDayNightPresetTime,
  type DayNightPhase,
} from './game/graphics/dayNightCycle';
import {
  computeHeroStats,
  createInitialMonsters,
  isInsideSafeZone,
  sanitizeHeroName,
  type ChatMessageItem,
  type CombatEffectEvent,
  type HeroClass,
  type MonsterEntity,
  type RemotePlayerState,
  type SavedMmoHero,
} from './game/mmoEngine';
import { parkAudio } from './game/parkAudio';
import {
  getProgramSlotPosition,
  PARK_OFFSET_X,
  PARK_OFFSET_Y,
  type GameState,
  type ParkInteractable,
} from './game/parkWorld';
import {
  loadSavedStoryProgress,
  saveStoryProgress,
  getCurrentActiveLevel,
  type StoryLevel,
  type StoryObjectiveKind,
} from './game/storyMode';
import {
  checkUserLike,
  createProgram,
  deleteProgram,
  fetchProgramById,
  fetchPublicPrograms,
  fetchUserPrograms,
  incrementProgramRun,
  signInWithGoogle,
  signOutUser,
  toggleProgramLike,
  updateProgram,
} from './services/programService';
import type {
  ProgramCategory,
  ProgramDraft,
  ProgramItem,
  ProgramRuntime,
  ProgramSort,
} from './types/program';
import { filterAndSortPrograms } from './utils/programLogic';

const VISITED_STORAGE_KEY = 'codexlibre_park_visited_v1';
const HERO_STORAGE_KEY = 'codexlibre_mmo_hero_v1';

const EMPTY_DRAFT: ProgramDraft = {
  title: '',
  description: '',
  category: 'Utilitaire',
  runtime: 'web',
  code: CODE_TEMPLATES[0].code,
  defaultInput: '',
  isPublic: true,
};

const DEFAULT_HERO: SavedMmoHero = {
  name: 'Aventurier',
  heroClass: 'paladin',
  level: 1,
  xp: 0,
  gold: 40,
  weaponTier: 1,
  armorTier: 1,
  talismanTier: 1,
  kills: 0,
};

function loadSavedVisited(): string[] {
  try {
    const raw = window.localStorage.getItem(VISITED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function loadSavedHero(): SavedMmoHero {
  try {
    const raw = window.localStorage.getItem(HERO_STORAGE_KEY);
    if (!raw) return DEFAULT_HERO;
    const p = JSON.parse(raw) as Partial<SavedMmoHero>;
    const heroClass: HeroClass =
      p.heroClass === 'mage' || p.heroClass === 'rodeur' ? p.heroClass : 'paladin';
    return {
      name: typeof p.name === 'string' && p.name.trim() ? p.name.slice(0, 22) : DEFAULT_HERO.name,
      heroClass,
      level: Math.max(1, Number(p.level) || 1),
      xp: Math.max(0, Number(p.xp) || 0),
      gold: Math.max(0, Number(p.gold) ?? DEFAULT_HERO.gold),
      weaponTier: Math.max(1, Math.min(5, Number(p.weaponTier) || 1)),
      armorTier: Math.max(1, Math.min(5, Number(p.armorTier) || 1)),
      talismanTier: Math.max(1, Math.min(5, Number(p.talismanTier) || 1)),
      kills: Math.max(0, Number(p.kills) || 0),
    };
  } catch {
    return DEFAULT_HERO;
  }
}

function MainApp() {
  const [gameState, setGameState] = useState<GameState>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' || params.get('program') ? 'playing' : 'title';
  });

  const [hero, setHero] = useState<SavedMmoHero>(() => loadSavedHero());
  const [heroPos, setHeroPos] = useState<{ x: number; y: number }>({
    x: 1100 + PARK_OFFSET_X,
    y: 910 + PARK_OFFSET_Y,
  });

  // Authoritative MMORPG state synced over WebSocket (/ws-mmo)
  const [selfId, setSelfId] = useState<string | null>(null);
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayerState[]>([]);
  const [monsters, setMonsters] = useState<MonsterEntity[]>(() => createInitialMonsters());
  const [combatFx, setCombatFx] = useState<CombatEffectEvent[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessageItem[]>([]);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [forgeOpen, setForgeOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [remotePrograms, setRemotePrograms] = useState<ProgramItem[]>([]);
  const [userPrograms, setUserPrograms] = useState<ProgramItem[]>([]);
  const [loadingMine, setLoadingMine] = useState(false);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ProgramCategory | 'Toutes'>('Toutes');
  const [runtime, setRuntime] = useState<ProgramRuntime | 'Tous'>('Tous');
  const [sortBy, setSortBy] = useState<ProgramSort>('recent');

  const [selectedProgram, setSelectedProgram] = useState<ProgramItem>(STARTER_PROGRAMS[0]);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [studioDraft, setStudioDraft] = useState<ProgramDraft>(EMPTY_DRAFT);
  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);

  const [activeModal, setActiveModal] = useState<ActiveModal>({ type: 'none' });
  const [legendOpen, setLegendOpen] = useState(false);

  const checkStoryTriggerRef = useRef<(kind: StoryObjectiveKind) => void>(() => {});

  useEffect(() => {
    const handleOpenLegend = () => {
      setLegendOpen(true);
      checkStoryTriggerRef.current('legend');
    };
    window.addEventListener('open-legend', handleOpenLegend as EventListener);
    return () => window.removeEventListener('open-legend', handleOpenLegend as EventListener);
  }, []);
  const [nearestInteractable, setNearestInteractable] = useState<ParkInteractable | null>(null);
  const [visitedProgramIds, setVisitedProgramIds] = useState<string[]>(() => loadSavedVisited());
  const [unlockedPerks, setUnlockedPerks] = useState<Record<string, boolean>>({});
  const [storyProgress, setStoryProgress] = useState(() => loadSavedStoryProgress());
  const [activeStoryLevel, setActiveStoryLevel] = useState<StoryLevel | null>(() =>
    getCurrentActiveLevel(loadSavedStoryProgress().completedLevelIndex),
  );
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [activeChallengeLevel, setActiveChallengeLevel] = useState<StoryLevel | null>(null);
  const [challengeModalOpen, setChallengeModalOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [teleportRequest, setTeleportRequest] = useState<{
    x: number;
    y: number;
    nonce: number;
  } | null>(null);
  const [skillCastEvent, setSkillCastEvent] = useState<{
    skill: 1 | 2 | 3;
    nonce: number;
  } | null>(null);
  const [dayNightInfo, setDayNightInfo] = useState<{
    phase: DayNightPhase;
    phaseLabel: string;
    formattedClock: string;
    timeOfDay: number;
  }>(() => ({
    ...getDayNightPhase(DEFAULT_START_TIME_OF_DAY),
    formattedClock: formatTimeOfDayClock(DEFAULT_START_TIME_OF_DAY),
    timeOfDay: DEFAULT_START_TIME_OF_DAY,
  }));
  const [dayNightOverride, setDayNightOverride] = useState<{
    timeOfDay: number;
    nonce: number;
  } | null>(null);

  const touchMoveRef = useRef<TouchMoveState>({
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const wsRef = useRef<WebSocket | null>(null);
  const heroRef = useRef(hero);
  const heroPosRef = useRef(heroPos);
  const toastTimerRef = useRef<number | null>(null);
  const deepLinkAppliedRef = useRef(false);

  useEffect(() => {
    heroRef.current = hero;
  }, [hero]);

  useEffect(() => {
    heroPosRef.current = heroPos;
  }, [heroPos]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2800);
  }, []);

  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  useEffect(() => {
    try {
      window.localStorage.setItem(VISITED_STORAGE_KEY, JSON.stringify(visitedProgramIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [visitedProgramIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(HERO_STORAGE_KEY, JSON.stringify(hero));
    } catch {
      // Ignore storage quota issues
    }
  }, [hero]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
      if (u?.displayName) {
        setHero((prev) =>
          prev.name === DEFAULT_HERO.name
            ? { ...prev, name: sanitizeHeroName(u.displayName || DEFAULT_HERO.name) }
            : prev,
        );
      }
    });
    return unsub;
  }, []);

  // Live MMORPG WebSocket connection (/ws-mmo) active whenever in-game
  useEffect(() => {
    if (gameState === 'title') {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setSelfId(null);
      setRemotePlayers([]);
      return;
    }

    let cancelled = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      if (cancelled) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(`${proto}//${window.location.host}/ws-mmo`);
      wsRef.current = socket;

      socket.onopen = () => {
        if (cancelled) {
          socket.close();
          return;
        }
        const h = heroRef.current;
        const pos = heroPosRef.current;
        socket.send(
          JSON.stringify({
            type: 'player:join',
            name: sanitizeHeroName(h.name),
            heroClass: h.heroClass,
            level: h.level,
            xp: h.xp,
            gold: h.gold,
            kills: h.kills,
            weaponTier: h.weaponTier,
            armorTier: h.armorTier,
            talismanTier: h.talismanTier,
            x: pos.x,
            y: pos.y,
          }),
        );
      };

      socket.onmessage = (event) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data)) as Record<string, unknown>;
        } catch {
          return;
        }

        if (msg.type === 'world:init') {
          setSelfId(String(msg.selfId || ''));
          if (Array.isArray(msg.players)) {
            setRemotePlayers(msg.players as RemotePlayerState[]);
          }
          if (Array.isArray(msg.monsters)) {
            setMonsters(msg.monsters as MonsterEntity[]);
          }
          if (Array.isArray(msg.chatHistory)) {
            setChatMessages(msg.chatHistory as ChatMessageItem[]);
          }
        } else if (msg.type === 'world:state') {
          if (Array.isArray(msg.players)) {
            setRemotePlayers(msg.players as RemotePlayerState[]);
          }
          if (Array.isArray(msg.monsters)) {
            setMonsters(msg.monsters as MonsterEntity[]);
          }
          if (Array.isArray(msg.fx) && msg.fx.length > 0) {
            setCombatFx(msg.fx as CombatEffectEvent[]);
          }
        } else if (msg.type === 'player:progression') {
          const leveledUp = Boolean(msg.leveledUp);
          const gainedXp = Number(msg.gainedXp) || 0;
          const gainedGold = Number(msg.gainedGold) || 0;
          setHero((prev) => ({
            ...prev,
            level: Number(msg.level) || prev.level,
            xp: Number(msg.xp) ?? prev.xp,
            gold: Number(msg.gold) ?? prev.gold,
            kills: Number(msg.kills) ?? prev.kills,
            weaponTier: Number(msg.weaponTier) || prev.weaponTier,
            armorTier: Number(msg.armorTier) || prev.armorTier,
            talismanTier: Number(msg.talismanTier) || prev.talismanTier,
          }));
          if (leveledUp) {
            parkAudio.playLevelUp();
            showToast(`Niveau ${Number(msg.level)} atteint ! PV et PM restaurés.`);
          } else if (gainedXp > 0 || gainedGold > 0) {
            showToast(`+${gainedXp} XP · +${gainedGold} Or`);
          }
        } else if (msg.type === 'player:respawned') {
          const rx = Number(msg.x) || 1100 + PARK_OFFSET_X;
          const ry = Number(msg.y) || 910 + PARK_OFFSET_Y;
          setTeleportRequest({ x: rx, y: ry, nonce: Date.now() });
          showToast('PV épuisés — Retour à la Place du Parc !');
        } else if (msg.type === 'chat:message' && msg.message) {
          const chatItem = msg.message as ChatMessageItem;
          setChatMessages((prev) => [...prev.slice(-39), chatItem]);
        }
      };

      socket.onclose = () => {
        if (wsRef.current === socket) {
          wsRef.current = null;
        }
        if (!cancelled) {
          reconnectTimer = window.setTimeout(connect, 1800);
        }
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [gameState, showToast]);

  const sendSocket = useCallback((payload: unknown) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const loadPublic = useCallback(async () => {
    try {
      const items = await fetchPublicPrograms();
      setRemotePrograms(items);
    } catch {
      // Starter programs stay available offline
    }
  }, []);

  const loadMine = useCallback(async (uid: string) => {
    setLoadingMine(true);
    try {
      const items = await fetchUserPrograms(uid);
      setUserPrograms(items);
    } catch {
      setUserPrograms([]);
    } finally {
      setLoadingMine(false);
    }
  }, []);

  useEffect(() => {
    void loadPublic();
  }, [loadPublic]);

  useEffect(() => {
    if (!authReady) return;
    if (user) {
      void loadMine(user.uid);
    } else {
      setUserPrograms([]);
      setLikedIds({});
    }
  }, [authReady, user, loadMine]);

  const allPublicPrograms = useMemo(() => {
    const remoteIds = new Set(remotePrograms.map((p) => p.id));
    return [...remotePrograms, ...STARTER_PROGRAMS.filter((s) => !remoteIds.has(s.id))];
  }, [remotePrograms]);

  const filteredPrograms = useMemo(
    () =>
      filterAndSortPrograms(allPublicPrograms, {
        search,
        category,
        runtime,
        sortBy,
      }),
    [allPublicPrograms, search, category, runtime, sortBy],
  );

  // Deep-link ?program=<id> support
  useEffect(() => {
    if (deepLinkAppliedRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const programId = params.get('program');
    if (!programId) {
      deepLinkAppliedRef.current = true;
      return;
    }

    const localMatch = allPublicPrograms.find((p) => p.id === programId);
    if (localMatch) {
      deepLinkAppliedRef.current = true;
      setSelectedProgram(localMatch);
      setActiveModal({ type: 'program', program: localMatch });
      setVisitedProgramIds((prev) =>
        prev.includes(localMatch.id) ? prev : [...prev, localMatch.id],
      );
      setGameState('playing');
    } else {
      void fetchProgramById(programId)
        .then((found) => {
          if (found) {
            deepLinkAppliedRef.current = true;
            setSelectedProgram(found);
            setActiveModal({ type: 'program', program: found });
            setVisitedProgramIds((prev) =>
              prev.includes(found.id) ? prev : [...prev, found.id],
            );
            setGameState('playing');
          }
        })
        .catch(() => {});
    }
  }, [allPublicPrograms]);

  useEffect(() => {
    if (!user || !selectedProgram || selectedProgram.isStarter) return;
    const uid = user.uid;
    const pid = selectedProgram.id;
    void checkUserLike(pid, uid)
      .then((liked) => setLikedIds((prev) => ({ ...prev, [pid]: liked })))
      .catch(() => {});
  }, [user, selectedProgram]);

  const hasOpenModal = activeModal.type !== 'none' || accountOpen || forgeOpen;

  // Escape key closes open modal cleanly
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && hasOpenModal) {
        if (accountOpen) {
          setAccountOpen(false);
        } else if (forgeOpen) {
          setForgeOpen(false);
        } else {
          setActiveModal({ type: 'none' });
        }
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [hasOpenModal, accountOpen, forgeOpen]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
      setAccountOpen(false);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'La connexion avec Google a échoué.',
      );
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setAccountOpen(false);
  };

  const handleOpenProgramAttraction = useCallback((program: ProgramItem) => {
    setSelectedProgram(program);
    setActiveModal({ type: 'program', program });
    setVisitedProgramIds((prev) =>
      prev.includes(program.id) ? prev : [...prev, program.id],
    );
  }, []);

  const handleOpenNewPublish = useCallback(() => {
    setEditingProgramId(null);
    setStudioDraft({
      title: '',
      description: '',
      category: 'Utilitaire',
      runtime: 'web',
      code: '',
      defaultInput: '',
      isPublic: true,
    });
    setGameState('playing');
    setActiveModal({ type: 'publish' });
  }, []);

  const handleForkProgram = (program: ProgramItem) => {
    setEditingProgramId(null);
    setStudioDraft({
      title: `${program.title} (Copie)`,
      description: program.description,
      category: program.category,
      runtime: program.runtime,
      code: program.code,
      defaultInput: program.defaultInput,
      isPublic: true,
    });
    setActiveModal({ type: 'publish' });
  };

  const handleEditProgram = (program: ProgramItem) => {
    setEditingProgramId(program.id);
    setStudioDraft({
      title: program.title,
      description: program.description,
      category: program.category,
      runtime: program.runtime,
      code: program.code,
      defaultInput: program.defaultInput,
      isPublic: program.isPublic,
    });
    setActiveModal({ type: 'publish' });
  };

  const handleSaveProgram = async (draft: ProgramDraft, editingId: string | null) => {
    if (!user) return;
    if (editingId) {
      await updateProgram(editingId, draft);
      await Promise.all([loadPublic(), loadMine(user.uid)]);
      const updated = await fetchProgramById(editingId);
      if (updated) {
        setSelectedProgram(updated);
        setActiveModal({ type: 'program', program: updated });
      }
      showToast('Stand mis à jour dans le parc !');
    } else {
      const created = await createProgram(user, draft);
      await Promise.all([loadPublic(), loadMine(user.uid)]);
      setSelectedProgram(created);
      setActiveModal({ type: 'program', program: created });
      setVisitedProgramIds((prev) =>
        prev.includes(created.id) ? prev : [...prev, created.id],
      );
      showToast('Votre nouvelle attraction est installée dans le parc !');
    }
  };

  const handleDeleteProgram = async (programId: string) => {
    if (!user) return;
    await deleteProgram(programId);
    await Promise.all([loadPublic(), loadMine(user.uid)]);
    if (selectedProgram.id === programId) {
      setSelectedProgram(STARTER_PROGRAMS[0]);
    }
    showToast('Attraction retirée du parc.');
  };

  const handleToggleLike = async () => {
    if (selectedProgram.isStarter) return;
    if (!user) {
      setAccountOpen(true);
      return;
    }
    const currentlyLiked = Boolean(likedIds[selectedProgram.id]);
    const nextLiked = await toggleProgramLike(selectedProgram.id, user.uid, currentlyLiked);
    setLikedIds((prev) => ({ ...prev, [selectedProgram.id]: nextLiked }));
    if (nextLiked) {
      checkStoryTriggerRef.current('like');
    }
    const delta = nextLiked ? 1 : -1;
    setSelectedProgram((p) => ({ ...p, likesCount: Math.max(0, p.likesCount + delta) }));
    setRemotePrograms((list) =>
      list.map((p) =>
        p.id === selectedProgram.id
          ? { ...p, likesCount: Math.max(0, p.likesCount + delta) }
          : p,
      ),
    );
  };

  const handleProgramRun = (program: ProgramItem) => {
    setSelectedProgram((p) =>
      p.id === program.id ? { ...p, runsCount: p.runsCount + 1 } : p,
    );
    if (!program.isStarter && user && user.emailVerified) {
      void incrementProgramRun(program.id).catch(() => {});
    }
    checkStoryTriggerRef.current('run_program');
  };

  const handleInteract = useCallback(
    (item: ParkInteractable) => {
      if (item.kind === 'sapin') {
        parkAudio.playRideJoy();
        showToast('L’aura du Grand Sapin de Noël irradie de magie boréale !');
        checkStoryTriggerRef.current('sapin');
      } else if (item.kind === 'program' && item.program) {
        handleOpenProgramAttraction(item.program);
        checkStoryTriggerRef.current('program');
      } else if (item.kind === 'workshop') {
        handleOpenNewPublish();
        checkStoryTriggerRef.current('workshop');
      } else if (item.kind === 'my-programs') {
        setActiveModal({ type: 'mine' });
        checkStoryTriggerRef.current('mine');
      } else if (item.kind === 'directory') {
        setActiveModal({ type: 'directory' });
        checkStoryTriggerRef.current('directory');
      } else if (item.kind === 'account') {
        setAccountOpen(true);
        checkStoryTriggerRef.current('account');
      } else if (item.kind === 'merchant') {
        setForgeOpen(true);
        checkStoryTriggerRef.current('merchant');
      } else if (item.kind === 'ferris-wheel') {
        showToast('Tour panoramique à bord de la Grande Roue Polaire !');
        checkStoryTriggerRef.current('ferris-wheel');
      } else if (item.kind === 'carousel') {
        showToast('En selle sur le Carrousel Enchanté !');
        checkStoryTriggerRef.current('carousel');
      } else if (item.kind === 'cocoa-stand') {
        sendSocket({ type: 'player:heal' });
        showToast('Chocolat chaud servi ! PV et PM restaurés.');
        checkStoryTriggerRef.current('cocoa');
      }
    },
    [handleOpenProgramAttraction, handleOpenNewPublish, sendSocket, showToast],
  );

  const handlePlayerMove = useCallback(
    (x: number, y: number, facing: 'left' | 'right') => {
      setHeroPos({ x, y });
      sendSocket({ type: 'player:move', x, y, facing });
    },
    [sendSocket],
  );

  const handleCastSkill = useCallback(
    (skill: 1 | 2 | 3, targetX?: number, targetY?: number) => {
      if (skill === 1) parkAudio.playAttack();
      else if (skill === 2) parkAudio.playSpellNova();
      else parkAudio.playHeal();
      setSkillCastEvent({ skill, nonce: Date.now() + Math.random() });
      sendSocket({ type: 'player:action', skill, targetX, targetY });
      checkStoryTriggerRef.current('combat');
    },
    [sendSocket],
  );

  const handleUpgradeGear = useCallback(
    (slot: 'weapon' | 'armor' | 'talisman') => {
      parkAudio.playEnterAttraction();
      sendSocket({ type: 'player:upgrade', slot });
      showToast('Équipement forgé avec succès !');
      checkStoryTriggerRef.current('forge');
    },
    [sendSocket, showToast],
  );

  const handleBuyPerk = useCallback(
    (perkId: string, cost: number) => {
      if (hero.gold < cost || unlockedPerks[perkId]) return;
      setHero((h) => ({ ...h, gold: h.gold - cost }));
      setUnlockedPerks((prev) => ({ ...prev, [perkId]: true }));
      parkAudio.playEnterAttraction();
      showToast('Objet magique débloqué avec succès !');
    },
    [hero.gold, unlockedPerks, showToast],
  );

  const handleCompleteStoryLevel = useCallback(
    (lvl: StoryLevel) => {
      const globalIndex = (lvl.chapter - 1) * 10 + lvl.levelInChapter;
      if (globalIndex > storyProgress.completedLevelIndex) {
        const nextCompleted = globalIndex;
        const unlocked = nextCompleted >= 40 || storyProgress.unlockedFreeRoam;
        const nextProg = { completedLevelIndex: nextCompleted, unlockedFreeRoam: unlocked };
        setStoryProgress(nextProg);
        saveStoryProgress(nextProg);
        setActiveStoryLevel(getCurrentActiveLevel(nextCompleted));

        setHero((h) => ({
          ...h,
          gold: h.gold + lvl.rewardGold,
          xp: h.xp + lvl.rewardXp,
        }));
        parkAudio.playRideJoy();
        showToast(`🎉 Mission ${lvl.title} accomplie ! +${lvl.rewardGold} Or, +${lvl.rewardXp} XP`);
      } else {
        showToast(`Mission ${lvl.title} rejouée avec succès !`);
      }
    },
    [storyProgress, showToast],
  );

  const checkStoryTrigger = useCallback(
    (kind: StoryObjectiveKind) => {
      if (!activeStoryLevel || activeStoryLevel.targetKind !== kind) return;
      handleCompleteStoryLevel(activeStoryLevel);
    },
    [activeStoryLevel, handleCompleteStoryLevel],
  );

  useEffect(() => {
    checkStoryTriggerRef.current = checkStoryTrigger;
  }, [checkStoryTrigger]);

  const handleTeleportToStoryTarget = useCallback(
    (lvl: StoryLevel) => {
      setTeleportRequest({ x: lvl.targetPos.x, y: lvl.targetPos.y + 60, nonce: Date.now() });
      showToast(`Téléportation vers l'objectif : ${lvl.title}`);
    },
    [showToast],
  );

  const handleStartMission = useCallback(
    (lvl: StoryLevel, teleport: boolean) => {
      setActiveStoryLevel(lvl);
      setActiveChallengeLevel(lvl);
      setChallengeModalOpen(false);
      setStoryModalOpen(false);
      setGameState('playing');
      if (teleport) {
        setTeleportRequest({ x: lvl.targetPos.x, y: lvl.targetPos.y + 60, nonce: Date.now() });
        showToast(`Téléporté sur la mission : ${lvl.title}`);
      } else {
        showToast(`Mission en cours : ${lvl.title}`);
      }
    },
    [showToast],
  );

  const handleUnlockFreeRoamManual = useCallback(() => {
    const nextProg = { completedLevelIndex: 40, unlockedFreeRoam: true };
    setStoryProgress(nextProg);
    saveStoryProgress(nextProg);
    showToast('Mode Libre débloqué avec succès ! Bon jeu !');
    setStoryModalOpen(false);
    setGameState('playing');
  }, [showToast]);

  const handleSelectStoryLevel = useCallback((lvl: StoryLevel) => {
    setActiveChallengeLevel(lvl);
    setStoryModalOpen(false);
    setChallengeModalOpen(true);
  }, []);

  const handleSendChat = useCallback(
    (text: string) => {
      sendSocket({ type: 'chat:send', text });
      checkStoryTrigger('chat');
    },
    [sendSocket, checkStoryTrigger],
  );

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      parkAudio.setMuted(next);
      return next;
    });
  }, []);

  const handleTogglePause = useCallback(() => {
    setGameState((prev) => (prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev));
  }, []);

  const handleTeleportToProgram = (program: ProgramItem, indexInPark: number) => {
    const slot = getProgramSlotPosition(indexInPark);
    setActiveModal({ type: 'none' });
    setGameState('playing');
    setTeleportRequest({ x: slot.x, y: slot.y + 62, nonce: Date.now() });
    showToast(`En route vers ${program.title}`);
  };

  const heroStats = useMemo(
    () =>
      computeHeroStats(hero.heroClass, hero.level, {
        weaponTier: hero.weaponTier,
        armorTier: hero.armorTier,
        talismanTier: hero.talismanTier,
      }),
    [hero],
  );

  const selfRemote = useMemo(
    () => remotePlayers.find((p) => p.id === selfId) ?? null,
    [remotePlayers, selfId],
  );

  const currentHp = selfRemote?.hp ?? heroStats.maxHp;
  const currentMaxHp = selfRemote?.maxHp ?? heroStats.maxHp;
  const currentMp = selfRemote?.mp ?? heroStats.maxMp;
  const currentMaxMp = selfRemote?.maxMp ?? heroStats.maxMp;
  const inSafeZone = selfRemote?.inSafeZone ?? isInsideSafeZone(heroPos.x, heroPos.y);
  const onlineCount = Math.max(1, remotePlayers.length);

  return (
    <div className="h-screen w-screen overflow-hidden relative select-none bg-[#0c1d18]">
      <ParkGameCanvas
        gameState={gameState}
        hasOpenModal={hasOpenModal}
        programs={allPublicPrograms}
        visitedProgramIds={visitedProgramIds}
        heroName={sanitizeHeroName(hero.name)}
        heroClass={hero.heroClass}
        heroSpeed={heroStats.speed}
        selfId={selfId}
        remotePlayers={remotePlayers}
        monsters={monsters}
        combatFx={combatFx}
        teleportRequest={teleportRequest}
        skillCastEvent={skillCastEvent}
        dayNightOverride={dayNightOverride}
        touchMoveRef={touchMoveRef}
        activeStoryTarget={
          activeStoryLevel
            ? { x: activeStoryLevel.targetPos.x, y: activeStoryLevel.targetPos.y, title: activeStoryLevel.title }
            : null
        }
        onPlayerMove={handlePlayerMove}
        onCastSkill={handleCastSkill}
        onNearestChange={setNearestInteractable}
        onInteract={handleInteract}
        onTogglePause={handleTogglePause}
        onToggleMute={handleToggleMute}
        onOpenForge={() => setForgeOpen(true)}
        onDayNightChange={setDayNightInfo}
      />

      {gameState === 'title' && (
        <ParkTitleScreen
          totalAttractions={allPublicPrograms.length}
          heroName={hero.name}
          heroClass={hero.heroClass}
          onHeroNameChange={(name) => setHero((prev) => ({ ...prev, name }))}
          onHeroClassChange={(heroClass) => setHero((prev) => ({ ...prev, heroClass }))}
          onStart={() => {
            if (!storyProgress.unlockedFreeRoam) {
              setStoryModalOpen(true);
              showToast('Veuillez terminer le mode histoire ou débloquer le mode libre d’abord !');
              return;
            }
            setHero((prev) => ({ ...prev, name: sanitizeHeroName(prev.name) }))
            setGameState('playing');
          }}
          onOpenStory={() => setStoryModalOpen(true)}
          onOpenPublish={handleOpenNewPublish}
        />
      )}

      {gameState === 'playing' && !hasOpenModal && (
        <ParkHud
          heroName={sanitizeHeroName(hero.name)}
          heroClass={hero.heroClass}
          level={hero.level}
          xp={hero.xp}
          gold={hero.gold}
          hp={currentHp}
          maxHp={currentMaxHp}
          mp={currentMp}
          maxMp={currentMaxMp}
          inSafeZone={inSafeZone}
          onlineCount={onlineCount}
          nearest={nearestInteractable}
          muted={muted}
          toastMessage={toastMessage}
          chatMessages={chatMessages}
          touchMoveRef={touchMoveRef}
          onInteractNearest={() => {
            if (nearestInteractable) {
              if (nearestInteractable.kind === 'cocoa-stand') {
                parkAudio.playHeal();
              } else if (
                nearestInteractable.kind === 'ferris-wheel' ||
                nearestInteractable.kind === 'carousel'
              ) {
                parkAudio.playRideJoy();
              } else {
                parkAudio.playEnterAttraction();
              }
              handleInteract(nearestInteractable);
            }
          }}
          onCastSkill={(skill) => handleCastSkill(skill)}
          onSendChat={handleSendChat}
          onToggleMute={handleToggleMute}
          onOpenForge={() => setForgeOpen(true)}
          onOpenDirectory={() => setActiveModal({ type: 'directory' })}
          onOpenPublish={handleOpenNewPublish}
          onOpenMine={() => setActiveModal({ type: 'mine' })}
          onOpenAccount={() => setAccountOpen(true)}
          onPause={() => setGameState('paused')}
          storyCompletedIndex={storyProgress.completedLevelIndex}
          onOpenStory={() => setStoryModalOpen(true)}
          activeStoryLevel={activeStoryLevel}
          heroPos={heroPos}
          onTeleportToStoryTarget={handleTeleportToStoryTarget}
          onCompleteStoryLevel={handleCompleteStoryLevel}
          dayNightInfo={dayNightInfo}
          onCycleDayNight={() => {
            const nextTime = getNextDayNightPresetTime(dayNightInfo.timeOfDay);
            const meta = getDayNightPhase(nextTime);
            setDayNightOverride({ timeOfDay: nextTime, nonce: Date.now() });
            setDayNightInfo({
              phase: meta.phase,
              phaseLabel: meta.phaseLabel,
              formattedClock: formatTimeOfDayClock(nextTime),
              timeOfDay: nextTime,
            });
          }}
        />
      )}

      <PauseModal
        open={gameState === 'paused' && !hasOpenModal}
        onResume={() => setGameState('playing')}
        onOpenForge={() => {
          setGameState('playing');
          setForgeOpen(true);
        }}
        onOpenDirectory={() => {
          setGameState('playing');
          setActiveModal({ type: 'directory' });
        }}
        onOpenMine={() => {
          setGameState('playing');
          setActiveModal({ type: 'mine' });
        }}
        onOpenAccount={() => {
          setGameState('playing');
          setAccountOpen(true);
        }}
        onBackToTitle={() => setGameState('title')}
      />

      <HeroForgeModal
        open={forgeOpen}
        heroName={sanitizeHeroName(hero.name)}
        heroClass={hero.heroClass}
        level={hero.level}
        xp={hero.xp}
        gold={hero.gold}
        kills={hero.kills}
        weaponTier={hero.weaponTier}
        armorTier={hero.armorTier}
        talismanTier={hero.talismanTier}
        visitedCount={visitedProgramIds.length}
        unlockedPerks={unlockedPerks}
        onUpgrade={handleUpgradeGear}
        onBuyPerk={handleBuyPerk}
        onClose={() => setForgeOpen(false)}
      />

      <ParkDirectoryModal
        open={activeModal.type === 'directory'}
        allPrograms={allPublicPrograms}
        filteredPrograms={filteredPrograms}
        visitedIds={new Set(visitedProgramIds)}
        search={search}
        category={category}
        runtime={runtime}
        sortBy={sortBy}
        onSearchChange={setSearch}
        onCategoryChange={setCategory}
        onRuntimeChange={setRuntime}
        onSortChange={setSortBy}
        onTeleportToProgram={handleTeleportToProgram}
        onLaunchProgram={handleOpenProgramAttraction}
        onOpenPublish={handleOpenNewPublish}
        onClose={() => setActiveModal({ type: 'none' })}
      />

      <ParkContentModal
        modal={activeModal}
        selectedProgram={selectedProgram}
        liked={Boolean(likedIds[selectedProgram.id])}
        user={user}
        userPrograms={userPrograms}
        loadingMine={loadingMine}
        studioDraft={studioDraft}
        editingProgramId={editingProgramId}
        onClose={() => setActiveModal({ type: 'none' })}
        onToggleLike={handleToggleLike}
        onFork={handleForkProgram}
        onProgramRun={handleProgramRun}
        onSaveProgram={handleSaveProgram}
        onSignIn={handleSignIn}
        onOpenProgram={handleOpenProgramAttraction}
        onEditProgram={handleEditProgram}
        onDeleteProgram={handleDeleteProgram}
        onCreateNew={handleOpenNewPublish}
      />

      <AccountDialog
        open={accountOpen}
        user={user}
        authError={authError}
        onClose={() => setAccountOpen(false)}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <ChristmasLegendModal
        open={legendOpen}
        onClose={() => setLegendOpen(false)}
      />

      <StoryModeModal
        open={storyModalOpen}
        completedLevelIndex={storyProgress.completedLevelIndex}
        unlockedFreeRoam={storyProgress.unlockedFreeRoam}
        onSelectLevel={handleSelectStoryLevel}
        onUnlockFreeRoamManual={handleUnlockFreeRoamManual}
        onClose={() => setStoryModalOpen(false)}
      />

      <StoryChallengeModal
        open={challengeModalOpen}
        level={activeChallengeLevel}
        heroPos={heroPos}
        onStartMission={handleStartMission}
        onSuccess={(lvl) => {
          handleCompleteStoryLevel(lvl);
        }}
        onGoNextLevel={(nextLevel) => {
          setActiveChallengeLevel(nextLevel);
        }}
        onOpenChapters={() => {
          setChallengeModalOpen(false);
          setStoryModalOpen(true);
        }}
        onClose={() => {
          setChallengeModalOpen(false);
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
