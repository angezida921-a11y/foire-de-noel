import type { Server as HttpServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import {
  clampOutsideSafeZone,
  computeHeroStats,
  createInitialMonsters,
  getGearUpgradeCost,
  grantHeroExperience,
  HERO_CLASSES,
  isInsideSafeZone,
  sanitizeHeroName,
  type ChatMessageItem,
  type CombatEffectEvent,
  type HeroClass,
  type MonsterEntity,
  type RemotePlayerState,
} from '../src/game/mmoEngine.ts';
import { PARK_OFFSET_X, PARK_OFFSET_Y, WORLD_HEIGHT, WORLD_WIDTH } from '../src/game/parkWorld.ts';

interface ServerPlayer extends RemotePlayerState {
  xp: number;
  gold: number;
  kills: number;
  cd1: number;
  cd2: number;
  cd3: number;
}

interface ClientConnection {
  id: string;
  ws: WebSocket;
  joined: boolean;
}

export function attachMmoWebSocketServer(httpServer: HttpServer) {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws-mmo' });

  const players = new Map<string, ServerPlayer>();
  const connections = new Map<string, ClientConnection>();
  const monsters: MonsterEntity[] = createInitialMonsters();
  const chatHistory: ChatMessageItem[] = [
    {
      id: 'sys-welcome',
      senderId: 'system',
      senderName: 'Gardien du Parc',
      text: 'Bienvenue dans CodexLibre MMORPG ! Place du Parc = Zone Sûre. Explorez les forêts autour pour combattre !',
      system: true,
      timestamp: Date.now(),
    },
  ];
  let pendingFx: CombatEffectEvent[] = [];
  let seqId = 1;
  let tickTimer: NodeJS.Timeout | null = null;
  let lastTickMs = Date.now();

  const nextId = (prefix: string) => `${prefix}-${seqId++}`;

  const pushChat = (msg: ChatMessageItem) => {
    chatHistory.push(msg);
    if (chatHistory.length > 30) {
      chatHistory.shift();
    }
    broadcast({ type: 'chat:message', message: msg });
  };

  const sendTo = (ws: WebSocket, payload: unknown) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  };

  const broadcast = (payload: unknown) => {
    const raw = JSON.stringify(payload);
    for (const conn of connections.values()) {
      if (conn.joined && conn.ws.readyState === WebSocket.OPEN) {
        conn.ws.send(raw);
      }
    }
  };

  const toPublicPlayer = (p: ServerPlayer): RemotePlayerState => ({
    id: p.id,
    name: p.name,
    heroClass: p.heroClass,
    level: p.level,
    x: p.x,
    y: p.y,
    facing: p.facing,
    hp: Math.round(p.hp),
    maxHp: p.maxHp,
    mp: Math.round(p.mp),
    maxMp: p.maxMp,
    weaponTier: p.weaponTier,
    armorTier: p.armorTier,
    talismanTier: p.talismanTier,
    attackAnim: p.attackAnim,
    skillAnim: p.skillAnim,
    inSafeZone: p.inSafeZone,
  });

  const startLoopIfNeeded = () => {
    if (tickTimer || players.size === 0) return;
    lastTickMs = Date.now();
    tickTimer = setInterval(runTick, 50);
  };

  const stopLoopIfEmpty = () => {
    if (players.size === 0 && tickTimer) {
      clearInterval(tickTimer);
      tickTimer = null;
    }
  };

  const runTick = () => {
    const now = Date.now();
    const dt = Math.min(0.1, Math.max(0.01, (now - lastTickMs) / 1000));
    lastTickMs = now;

    // 1. Update players cooldowns & regeneration
    for (const p of players.values()) {
      p.cd1 = Math.max(0, p.cd1 - dt);
      p.cd2 = Math.max(0, p.cd2 - dt);
      p.cd3 = Math.max(0, p.cd3 - dt);
      p.attackAnim = Math.max(0, p.attackAnim - dt);
      p.skillAnim = Math.max(0, p.skillAnim - dt);

      if (p.inSafeZone) {
        p.hp = Math.min(p.maxHp, p.hp + 14 * dt);
        p.mp = Math.min(p.maxMp, p.mp + 12 * dt);
      } else {
        p.mp = Math.min(p.maxMp, p.mp + 3.5 * dt);
      }
    }

    // 2. Update monsters AI & respawns
    for (const m of monsters) {
      m.hitFlash = Math.max(0, m.hitFlash - dt);
      m.attackCooldown = Math.max(0, m.attackCooldown - dt);

      if (!m.alive) {
        m.respawnTimer -= dt;
        if (m.respawnTimer <= 0) {
          m.alive = true;
          m.hp = m.maxHp;
          m.x = m.spawnX;
          m.y = m.spawnY;
          m.contributors = {};
        }
        continue;
      }

      // Find nearest player outside Safe Zone within aggro radius
      let target: ServerPlayer | null = null;
      let bestDist = 250;
      for (const p of players.values()) {
        if (p.inSafeZone || p.hp <= 0) continue;
        const d = Math.hypot(p.x - m.x, p.y - m.y);
        if (d < bestDist) {
          bestDist = d;
          target = p;
        }
      }

      if (target) {
        const moveSpeed = m.kind === 'loup' ? 128 : m.kind === 'yeti-boss' ? 92 : 102;
        if (bestDist > m.radius + 24) {
          const nx = m.x + ((target.x - m.x) / bestDist) * moveSpeed * dt;
          const ny = m.y + ((target.y - m.y) / bestDist) * moveSpeed * dt;
          const clamped = clampOutsideSafeZone(nx, ny, m.radius + 10);
          m.x = clamped.x;
          m.y = clamped.y;
        } else if (m.attackCooldown <= 0) {
          m.attackCooldown = m.kind === 'yeti-boss' ? 1.5 : 1.25;
          const stats = computeHeroStats(target.heroClass, target.level, {
            weaponTier: target.weaponTier,
            armorTier: target.armorTier,
            talismanTier: target.talismanTier,
          });
          const mitigated = Math.max(2, m.attack - Math.floor(stats.defense * 0.6));
          target.hp = Math.max(0, target.hp - mitigated);
          pendingFx.push({
            id: nextId('fx'),
            kind: 'hit',
            x: target.x,
            y: target.y - 16,
            value: mitigated,
            color: '#f87171',
          });

          if (target.hp <= 0) {
            target.hp = target.maxHp;
            target.mp = target.maxMp;
            target.x = 1100 + PARK_OFFSET_X;
            target.y = 910 + PARK_OFFSET_Y;
            target.inSafeZone = true;
            const conn = connections.get(target.id);
            if (conn) {
              sendTo(conn.ws, {
                type: 'player:respawned',
                x: target.x,
                y: target.y,
              });
            }
          }
        }
      } else {
        // Return gently to spawn
        const dSpawn = Math.hypot(m.spawnX - m.x, m.spawnY - m.y);
        if (dSpawn > 6) {
          m.x += ((m.spawnX - m.x) / dSpawn) * 70 * dt;
          m.y += ((m.spawnY - m.y) / dSpawn) * 70 * dt;
        }
      }
    }

    // 3. Broadcast snapshot
    broadcast({
      type: 'world:state',
      players: Array.from(players.values()).map(toPublicPlayer),
      monsters: monsters.map((m) => ({
        id: m.id,
        kind: m.kind,
        name: m.name,
        level: m.level,
        x: Math.round(m.x),
        y: Math.round(m.y),
        hp: m.hp,
        maxHp: m.maxHp,
        radius: m.radius,
        alive: m.alive,
        hitFlash: m.hitFlash,
      })),
      fx: pendingFx,
    });
    pendingFx = [];
  };

  wss.on('connection', (ws) => {
    const id = nextId('hero');
    const conn: ClientConnection = { id, ws, joined: false };
    connections.set(id, conn);

    ws.on('message', (rawBuf) => {
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(rawBuf.toString()) as Record<string, unknown>;
      } catch {
        return;
      }

      if (data.type === 'player:join') {
        const heroClass: HeroClass =
          data.heroClass === 'mage' || data.heroClass === 'rodeur'
            ? data.heroClass
            : 'paladin';
        const level = Math.max(1, Math.min(50, Number(data.level) || 1));
        const xp = Math.max(0, Number(data.xp) || 0);
        const gold = Math.max(0, Number(data.gold) || 0);
        const kills = Math.max(0, Number(data.kills) || 0);
        const weaponTier = Math.max(1, Math.min(5, Number(data.weaponTier) || 1));
        const armorTier = Math.max(1, Math.min(5, Number(data.armorTier) || 1));
        const talismanTier = Math.max(1, Math.min(5, Number(data.talismanTier) || 1));
        const stats = computeHeroStats(heroClass, level, {
          weaponTier,
          armorTier,
          talismanTier,
        });

        const startX =
          typeof data.x === 'number'
            ? Math.max(40, Math.min(WORLD_WIDTH - 40, data.x))
            : 1100 + PARK_OFFSET_X;
        const startY =
          typeof data.y === 'number'
            ? Math.max(40, Math.min(WORLD_HEIGHT - 40, data.y))
            : 910 + PARK_OFFSET_Y;

        const hero: ServerPlayer = {
          id,
          name: sanitizeHeroName(String(data.name || 'Aventurier')),
          heroClass,
          level,
          xp,
          gold,
          kills,
          x: startX,
          y: startY,
          facing: 'right',
          hp: stats.maxHp,
          maxHp: stats.maxHp,
          mp: stats.maxMp,
          maxMp: stats.maxMp,
          weaponTier,
          armorTier,
          talismanTier,
          attackAnim: 0,
          skillAnim: 0,
          cd1: 0,
          cd2: 0,
          cd3: 0,
          inSafeZone: isInsideSafeZone(startX, startY),
        };

        players.set(id, hero);
        conn.joined = true;
        startLoopIfNeeded();

        sendTo(ws, {
          type: 'world:init',
          selfId: id,
          players: Array.from(players.values()).map(toPublicPlayer),
          monsters,
          chatHistory,
        });

        pushChat({
          id: nextId('chat'),
          senderId: 'system',
          senderName: 'Parc',
          text: `${hero.name} (${HERO_CLASSES[hero.heroClass].name} Niv.${hero.level}) vient d'entrer dans le royaume.`,
          system: true,
          timestamp: Date.now(),
        });
        return;
      }

      const hero = players.get(id);
      if (!hero) return;

      if (data.type === 'player:move') {
        const nx = Math.max(36, Math.min(WORLD_WIDTH - 36, Number(data.x) || hero.x));
        const ny = Math.max(36, Math.min(WORLD_HEIGHT - 36, Number(data.y) || hero.y));
        hero.x = nx;
        hero.y = ny;
        hero.facing = data.facing === 'left' ? 'left' : 'right';
        hero.inSafeZone = isInsideSafeZone(nx, ny);
        return;
      }

      if (data.type === 'player:heal') {
        if (hero.inSafeZone) {
          hero.hp = hero.maxHp;
          hero.mp = hero.maxMp;
          pendingFx.push({
            id: nextId('fx'),
            kind: 'heal',
            x: hero.x,
            y: hero.y - 20,
            value: hero.maxHp,
            color: '#34d399',
          });
        }
        return;
      }

      if (data.type === 'player:upgrade') {
        const slot = data.slot;
        let currentTier = 1;
        if (slot === 'weapon') currentTier = hero.weaponTier;
        else if (slot === 'armor') currentTier = hero.armorTier;
        else if (slot === 'talisman') currentTier = hero.talismanTier;
        else return;

        const cost = getGearUpgradeCost(currentTier);
        if (cost === null || hero.gold < cost) return;

        hero.gold -= cost;
        if (slot === 'weapon') hero.weaponTier += 1;
        else if (slot === 'armor') hero.armorTier += 1;
        else hero.talismanTier += 1;

        const nextStats = computeHeroStats(hero.heroClass, hero.level, {
          weaponTier: hero.weaponTier,
          armorTier: hero.armorTier,
          talismanTier: hero.talismanTier,
        });
        hero.maxHp = nextStats.maxHp;
        hero.maxMp = nextStats.maxMp;
        hero.hp = hero.maxHp;
        hero.mp = hero.maxMp;

        sendTo(ws, {
          type: 'player:progression',
          level: hero.level,
          xp: hero.xp,
          gold: hero.gold,
          kills: hero.kills,
          weaponTier: hero.weaponTier,
          armorTier: hero.armorTier,
          talismanTier: hero.talismanTier,
          leveledUp: false,
          gainedXp: 0,
          gainedGold: 0,
        });
        return;
      }

      if (data.type === 'player:action') {
        const skill = Number(data.skill);
        const stats = computeHeroStats(hero.heroClass, hero.level, {
          weaponTier: hero.weaponTier,
          armorTier: hero.armorTier,
          talismanTier: hero.talismanTier,
        });

        if (skill === 1 && hero.cd1 <= 0) {
          hero.cd1 = hero.heroClass === 'rodeur' ? 0.35 : 0.45;
          hero.attackAnim = 0.25;

          // Target closest monster in skill range (or near target point)
          const aimX = typeof data.targetX === 'number' ? data.targetX : hero.x;
          const aimY = typeof data.targetY === 'number' ? data.targetY : hero.y;

          let bestMonster: MonsterEntity | null = null;
          let bestScore = Infinity;
          for (const m of monsters) {
            if (!m.alive) continue;
            const dPlayer = Math.hypot(m.x - hero.x, m.y - hero.y);
            if (dPlayer > stats.range + m.radius + 16) continue;
            const dAim = Math.hypot(m.x - aimX, m.y - aimY);
            const score = dAim * 0.6 + dPlayer * 0.4;
            if (score < bestScore) {
              bestScore = score;
              bestMonster = m;
            }
          }

          const skill1Kind =
            hero.heroClass === 'paladin' ? 'slash' : hero.heroClass === 'rodeur' ? 'star' : 'frost';

          if (bestMonster) {
            pendingFx.push({
              id: nextId('fx'),
              kind: skill1Kind,
              x: hero.x,
              y: hero.y - 6,
              targetX: bestMonster.x,
              targetY: bestMonster.y,
              color: HERO_CLASSES[hero.heroClass].accentColor,
            });
            applyMonsterDamage(bestMonster, hero, stats.attack * (0.95 + Math.random() * 0.2));
          } else {
            const reach = hero.facing === 'right' ? 48 : -48;
            pendingFx.push({
              id: nextId('fx'),
              kind: skill1Kind,
              x: hero.x,
              y: hero.y - 6,
              targetX: hero.x + reach,
              targetY: hero.y - 6,
              color: HERO_CLASSES[hero.heroClass].accentColor,
            });
          }
          return;
        }

        if (skill === 2 && hero.cd2 <= 0) {
          const mpCost = hero.heroClass === 'mage' ? 22 : hero.heroClass === 'rodeur' ? 18 : 16;
          if (hero.mp < mpCost) return;
          hero.mp -= mpCost;
          hero.cd2 = 4.0;
          hero.skillAnim = 0.4;

          const aoeRadius = hero.heroClass === 'mage' ? 185 : 165;
          pendingFx.push({
            id: nextId('fx'),
            kind: 'nova',
            x: hero.x,
            y: hero.y,
            color: HERO_CLASSES[hero.heroClass].accentColor,
          });

          for (const m of monsters) {
            if (!m.alive) continue;
            if (Math.hypot(m.x - hero.x, m.y - hero.y) <= aoeRadius + m.radius) {
              applyMonsterDamage(m, hero, bestMult(hero.heroClass) * stats.attack);
            }
          }
          return;
        }

        if (skill === 3 && hero.cd3 <= 0) {
          const mpCost = 18;
          if (hero.mp < mpCost) return;
          hero.mp -= mpCost;
          hero.cd3 = 6.0;
          hero.skillAnim = 0.35;
          const healAmt = Math.round(hero.maxHp * 0.42);
          hero.hp = Math.min(hero.maxHp, hero.hp + healAmt);
          if (hero.heroClass === 'mage') {
            hero.mp = Math.min(hero.maxMp, hero.mp + 24);
          }
          pendingFx.push({
            id: nextId('fx'),
            kind: 'heal',
            x: hero.x,
            y: hero.y - 20,
            value: healAmt,
            color: '#34d399',
          });
          return;
        }
        return;
      }

      if (data.type === 'chat:send') {
        const text = String(data.text || '').trim().slice(0, 160);
        if (!text) return;
        pushChat({
          id: nextId('chat'),
          senderId: hero.id,
          senderName: hero.name,
          heroClass: hero.heroClass,
          text,
          timestamp: Date.now(),
        });
      }
    });

    ws.on('close', () => {
      const removed = players.get(id);
      players.delete(id);
      connections.delete(id);
      if (removed) {
        pushChat({
          id: nextId('chat'),
          senderId: 'system',
          senderName: 'Parc',
          text: `${removed.name} a quitté le parc.`,
          system: true,
          timestamp: Date.now(),
        });
      }
      stopLoopIfEmpty();
    });
  });

  function bestMult(heroClass: HeroClass): number {
    return heroClass === 'mage' ? 1.85 : heroClass === 'rodeur' ? 1.7 : 1.75;
  }

  function applyMonsterDamage(monster: MonsterEntity, attacker: ServerPlayer, rawDmg: number) {
    if (!monster.alive) return;
    const dmg = Math.max(4, Math.round(rawDmg));
    monster.hp = Math.max(0, monster.hp - dmg);
    monster.hitFlash = 0.25;
    monster.contributors[attacker.id] = true;

    pendingFx.push({
      id: nextId('fx'),
      kind: 'hit',
      x: monster.x,
      y: monster.y - 18,
      value: dmg,
      color: '#fde047',
    });

    if (monster.hp <= 0) {
      monster.alive = false;
      monster.respawnTimer = monster.kind === 'yeti-boss' ? 16 : 9;

      const contributorIds = Object.keys(monster.contributors);
      for (const pid of contributorIds) {
        const hero = players.get(pid);
        if (!hero) continue;
        hero.gold += monster.goldReward;
        hero.kills += 1;
        const nextProg = grantHeroExperience(hero.level, hero.xp, monster.xpReward);
        hero.level = nextProg.level;
        hero.xp = nextProg.xp;

        const updatedStats = computeHeroStats(hero.heroClass, hero.level, {
          weaponTier: hero.weaponTier,
          armorTier: hero.armorTier,
          talismanTier: hero.talismanTier,
        });
        hero.maxHp = updatedStats.maxHp;
        hero.maxMp = updatedStats.maxMp;
        if (nextProg.leveledUp) {
          hero.hp = hero.maxHp;
          hero.mp = hero.maxMp;
          pendingFx.push({
            id: nextId('fx'),
            kind: 'levelup',
            x: hero.x,
            y: hero.y - 26,
            value: hero.level,
            color: '#34d399',
          });
          pushChat({
            id: nextId('chat'),
            senderId: 'system',
            senderName: 'Annonce',
            text: `${hero.name} passe niveau ${hero.level} !`,
            system: true,
            timestamp: Date.now(),
          });
        }

        const conn = connections.get(pid);
        if (conn) {
          sendTo(conn.ws, {
            type: 'player:progression',
            level: hero.level,
            xp: hero.xp,
            gold: hero.gold,
            kills: hero.kills,
            weaponTier: hero.weaponTier,
            armorTier: hero.armorTier,
            talismanTier: hero.talismanTier,
            leveledUp: nextProg.leveledUp,
            gainedXp: monster.xpReward,
            gainedGold: monster.goldReward,
          });
        }
      }

      if (monster.kind === 'yeti-boss') {
        pushChat({
          id: nextId('chat'),
          senderId: 'system',
          senderName: 'Boss Vaincu',
          text: `Le ${monster.name} a été vaincu par ${attacker.name} (+${monster.goldReward} Or, +${monster.xpReward} XP) !`,
          system: true,
          timestamp: Date.now(),
        });
      }
      monster.contributors = {};
    }
  }

  return wss;
}
