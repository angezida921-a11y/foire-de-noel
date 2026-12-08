import {
  BookOpen,
  Compass,
  FolderCode,
  Heart,
  Map,
  MessageSquare,
  Moon,
  Pause,
  Plus,
  Send,
  Shield,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Sword,
  UserCircle2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { DayNightPhase } from '../game/graphics/dayNightCycle';
import { HERO_CLASSES, xpForNextLevel, type ChatMessageItem, type HeroClass } from '../game/mmoEngine';
import type { ParkInteractable } from '../game/parkWorld';
import type { StoryLevel } from '../game/storyMode';
import type { TouchMoveState } from './ParkGameCanvas';

interface ParkHudProps {
  heroName: string;
  heroClass: HeroClass;
  level: number;
  xp: number;
  gold: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  inSafeZone: boolean;
  onlineCount: number;
  nearest: ParkInteractable | null;
  muted: boolean;
  toastMessage: string | null;
  chatMessages: ChatMessageItem[];
  touchMoveRef: React.RefObject<TouchMoveState>;
  onInteractNearest: () => void;
  onCastSkill: (skill: 1 | 2 | 3) => void;
  onSendChat: (text: string) => void;
  onToggleMute: () => void;
  onOpenForge: () => void;
  onOpenDirectory: () => void;
  onOpenPublish: () => void;
  onOpenMine: () => void;
  onOpenAccount: () => void;
  onPause: () => void;
  storyCompletedIndex?: number;
  onOpenStory?: () => void;
  activeStoryLevel?: StoryLevel | null;
  heroPos?: { x: number; y: number };
  onTeleportToStoryTarget?: (level: StoryLevel) => void;
  onCompleteStoryLevel?: (level: StoryLevel) => void;
  dayNightInfo?: {
    phase: DayNightPhase;
    phaseLabel: string;
    formattedClock: string;
  };
  onCycleDayNight?: () => void;
}

export function ParkHud({
  heroName,
  heroClass,
  level,
  xp,
  gold,
  hp,
  maxHp,
  mp,
  maxMp,
  inSafeZone,
  onlineCount,
  nearest,
  muted,
  toastMessage,
  chatMessages,
  touchMoveRef,
  onInteractNearest,
  onCastSkill,
  onSendChat,
  onToggleMute,
  onOpenForge,
  onOpenDirectory,
  onOpenPublish,
  onOpenMine,
  onOpenAccount,
  onPause,
  storyCompletedIndex = 0,
  onOpenStory,
  activeStoryLevel,
  heroPos,
  onTeleportToStoryTarget,
  onCompleteStoryLevel,
  dayNightInfo,
  onCycleDayNight,
}: ParkHudProps) {
  const [chatOpen, setChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const meta = HERO_CLASSES[heroClass];
  const hpPct = Math.max(0, Math.min(100, Math.round((hp / Math.max(1, maxHp)) * 100)));
  const mpPct = Math.max(0, Math.min(100, Math.round((mp / Math.max(1, maxMp)) * 100)));
  const xpPct = Math.max(0, Math.min(100, Math.round((xp / Math.max(1, xpForNextLevel(level))) * 100)));

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [chatMessages, chatOpen]);

  // Press 'T' to focus chat input cleanly
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'KeyT') {
        e.preventDefault();
        setChatOpen(true);
        window.setTimeout(() => chatInputRef.current?.focus(), 20);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const setTouchDir = (dir: keyof TouchMoveState, pressed: boolean) => {
    if (touchMoveRef.current) {
      touchMoveRef.current[dir] = pressed;
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (trimmed) {
      onSendChat(trimmed);
      setChatInput('');
    }
    chatInputRef.current?.blur();
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 p-3 sm:p-4 flex flex-col justify-between">
      {/* Top Row: Hero Unit Frame (left) + Toast (center) + Compact Action Toolbar (right) */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* Top-left: Stylized Cartoon Hero Unit Frame + Active Quest Mission */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenForge();
            }}
            title="Ouvrir la fiche de héros et la Forge (C)"
            className="pointer-events-auto text-left rounded-2xl bg-[#0e2d24] border-3 border-[#091512] px-2.5 sm:px-3.5 py-2 text-amber-50 shadow-[0_4px_0_#091512] w-[184px] sm:w-[248px] shrink-0 cursor-pointer hover:bg-[#133b2f]"
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-display font-black truncate text-amber-100">
                {heroName}
              </span>
              <span className="font-display font-black px-1.5 py-0.5 rounded-md bg-amber-400 text-[#091512] border border-[#091512] text-[11px] tabular-nums shrink-0">
                Niv.{level}
              </span>
            </div>

            {/* Glossy Cartoon HP / MP / XP Bars */}
            <div className="mt-1.5 space-y-1">
              <div className="h-3 rounded-md bg-[#091512] border border-[#091512] overflow-hidden relative">
                <div
                  className="h-full bg-rose-500 transition-all"
                  style={{ width: `${hpPct}%` }}
                />
                <span className="hidden sm:block absolute inset-0 text-[9px] leading-[12px] font-black text-center text-white tabular-nums drop-shadow-[0_1px_0_#091512]">
                  {hp}/{maxHp} PV
                </span>
              </div>
              <div className="h-2 rounded-md bg-[#091512] border border-[#091512] overflow-hidden relative">
                <div
                  className="h-full bg-sky-400 transition-all"
                  style={{ width: `${mpPct}%` }}
                />
              </div>
              <div className="h-1.5 rounded-md bg-[#091512] overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>

            <div className="mt-1.5 flex items-center justify-between text-[10px] sm:text-[11px] font-extrabold">
              <span className="text-amber-300 tabular-nums">{gold} Or</span>
              <span
                className={`px-1.5 py-0.5 rounded-md border border-[#091512] ${
                  inSafeZone
                    ? 'bg-emerald-500 text-[#091512]'
                    : 'bg-rose-500 text-white'
                }`}
              >
                {inSafeZone ? 'Zone Sûre' : 'Combat'}
              </span>
              <span className="hidden sm:inline text-emerald-200 tabular-nums">
                {onlineCount} en ligne
              </span>
            </div>
          </button>

          {activeStoryLevel && (
            <div className="pointer-events-auto rounded-2xl bg-[#0e2d24] border-3 border-[#091512] p-2.5 text-amber-50 shadow-[0_4px_0_#091512] w-[184px] sm:w-[248px] space-y-1.5">
              <div className="flex items-center justify-between gap-1 text-[10px] font-black uppercase text-amber-400">
                <span className="flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5 text-amber-400" />
                  Mission {activeStoryLevel.chapter}.{activeStoryLevel.levelInChapter}
                </span>
                <span className="text-emerald-300">
                  {heroPos
                    ? `~${Math.max(0, Math.round(Math.sqrt((heroPos.x - activeStoryLevel.targetPos.x) ** 2 + (heroPos.y - activeStoryLevel.targetPos.y) ** 2) / 15))}m`
                    : ''}
                </span>
              </div>
              <p className="font-display font-black text-xs text-stone-100 line-clamp-2 leading-tight">
                {activeStoryLevel.description}
              </p>
              <div className="flex items-center gap-1.5 pt-0.5">
                {onTeleportToStoryTarget && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onTeleportToStoryTarget(activeStoryLevel);
                    }}
                    className="flex-1 py-1 px-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#091512] font-display font-black text-[10px] border border-[#091512] shadow-[0_1px_0_#091512] cursor-pointer text-center"
                  >
                    ⚡ Téléporter
                  </button>
                )}
                {onCompleteStoryLevel && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onCompleteStoryLevel(activeStoryLevel);
                    }}
                    className="flex-1 py-1 px-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-display font-black text-[10px] border border-[#091512] shadow-[0_1px_0_#091512] cursor-pointer text-center"
                  >
                    ✓ Valider
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Center Toast & Story Mode Quest Tracker */}
        <div className="flex items-center gap-2">
          {toastMessage && (
            <div
              role="status"
              className="hidden md:flex items-center px-4 py-2 rounded-2xl bg-[#dc2626] border-3 border-[#091512] text-amber-50 text-xs font-black shadow-[0_4px_0_#091512]"
            >
              {toastMessage}
            </div>
          )}

          {onOpenStory && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenStory();
              }}
              title="Mode Histoire : 4 Chapitres, 40 Niveaux pour débloquer le Mode Libre"
              className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-amber-400 hover:bg-amber-300 active:translate-y-0.5 border-2 border-[#091512] text-[#091512] font-display font-black text-xs shadow-[0_3px_0_#091512] cursor-pointer"
            >
              <span>📖 Histoire : Niv.{Math.min(40, storyCompletedIndex + 1)}/40</span>
            </button>
          )}

          {dayNightInfo && onCycleDayNight && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="day-night-toggle"
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleDayNight();
              }}
              title={`${dayNightInfo.phaseLabel} — Cliquer pour passer au moment suivant`}
              className={`pointer-events-auto flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl active:translate-y-0.5 border-2 border-[#091512] font-display font-black text-xs shadow-[0_3px_0_#091512] cursor-pointer ${
                dayNightInfo.phase === 'night'
                  ? 'bg-[#1e1b4b] hover:bg-[#312e81] text-amber-300'
                  : dayNightInfo.phase === 'dusk'
                    ? 'bg-orange-400 hover:bg-orange-300 text-[#091512]'
                    : dayNightInfo.phase === 'dawn'
                      ? 'bg-amber-300 hover:bg-amber-200 text-[#091512]'
                      : 'bg-sky-300 hover:bg-sky-200 text-[#091512]'
              }`}
            >
              {dayNightInfo.phase === 'night' ? (
                <Moon className="w-3.5 h-3.5 text-amber-300" />
              ) : dayNightInfo.phase === 'dusk' ? (
                <Sunset className="w-3.5 h-3.5 text-[#091512]" />
              ) : dayNightInfo.phase === 'dawn' ? (
                <Sunrise className="w-3.5 h-3.5 text-[#091512]" />
              ) : (
                <Sun className="w-3.5 h-3.5 text-[#091512]" />
              )}
              <span className="tabular-nums">{dayNightInfo.formattedClock}</span>
              <span className="hidden lg:inline">· {dayNightInfo.phaseLabel}</span>
            </button>
          )}
        </div>

        {/* Top-right: Chunky Cartoon Arcade Action Buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            title={muted ? 'Activer le son (M)' : 'Couper le son (M)'}
            aria-label={muted ? 'Activer le son' : 'Couper le son'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#0e2d24] border-2 border-[#091512] text-amber-50 hover:bg-[#174a3c] active:translate-y-0.5 flex items-center justify-center shadow-[0_3px_0_#091512] cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Héros & Forge (C)"
            aria-label="Héros et Forge"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenForge();
            }}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#0e2d24] border-2 border-[#091512] text-amber-50 hover:bg-[#174a3c] active:translate-y-0.5 flex items-center justify-center shadow-[0_3px_0_#091512] cursor-pointer"
          >
            <Shield className="w-4 h-4 text-emerald-300" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Légende de Noël & Histoire du Parc"
            aria-label="Légende de Noël et histoire du parc"
            onClick={(e) => {
              e.currentTarget.blur();
              const event = new CustomEvent('open-legend');
              window.dispatchEvent(event);
            }}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#0e2d24] border-2 border-[#091512] text-amber-50 hover:bg-[#174a3c] active:translate-y-0.5 flex items-center justify-center shadow-[0_3px_0_#091512] cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-amber-300" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Plan du parc & Catalogue"
            aria-label="Plan du parc et catalogue"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenDirectory();
            }}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#0e2d24] border-2 border-[#091512] text-amber-50 hover:bg-[#174a3c] active:translate-y-0.5 flex items-center justify-center shadow-[0_3px_0_#091512] cursor-pointer"
          >
            <Map className="w-4 h-4 text-amber-300" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Publier un programme"
            aria-label="Publier un programme"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenPublish();
            }}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#dc2626] border-2 border-[#091512] text-amber-50 hover:bg-[#ef4444] active:translate-y-0.5 flex items-center justify-center shadow-[0_3px_0_#091512] cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Mes attractions"
            aria-label="Mes attractions"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMine();
            }}
            className="hidden sm:flex w-10 h-10 rounded-xl bg-[#0e2d24] border-2 border-[#091512] text-amber-50 hover:bg-[#174a3c] active:translate-y-0.5 items-center justify-center shadow-[0_3px_0_#091512] cursor-pointer"
          >
            <FolderCode className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Compte Google"
            aria-label="Compte Google"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenAccount();
            }}
            className="hidden sm:flex w-10 h-10 rounded-xl bg-[#0e2d24] border-2 border-[#091512] text-amber-50 hover:bg-[#174a3c] active:translate-y-0.5 items-center justify-center shadow-[0_3px_0_#091512] cursor-pointer"
          >
            <UserCircle2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            title="Pause (Échap)"
            aria-label="Mettre en pause"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#0e2d24] border-2 border-[#091512] text-amber-50 hover:bg-[#174a3c] active:translate-y-0.5 flex items-center justify-center shadow-[0_3px_0_#091512] cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mobile Toast */}
      {toastMessage && (
        <div
          role="status"
          className="md:hidden self-center px-3.5 py-1.5 rounded-xl bg-[#dc2626] border-2 border-[#091512] text-amber-50 text-xs font-black shadow-[0_3px_0_#091512]"
        >
          {toastMessage}
        </div>
      )}

      {/* Bottom Row: Chat (bottom-left desktop), Touch D-pad (mobile), Contextual Stand Prompt + 3-Skill Action Bar */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-left: Live MMORPG World Chat (desktop) + Touch D-pad (mobile) */}
        <div className="flex flex-col gap-2">
          {/* Desktop live chat box */}
          <div className="hidden md:flex flex-col w-72 rounded-2xl bg-[#0e2d24] border-3 border-[#091512] shadow-[0_4px_0_#091512] overflow-hidden pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                setChatOpen((o) => !o);
              }}
              className="px-3 py-1.5 bg-[#081c16] border-b-2 border-[#091512] flex items-center justify-between text-[11px] font-black text-amber-200 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-amber-300" />
                Chat du Royaume ({onlineCount})
              </span>
              <span className="text-[10px] text-emerald-300">
                {chatOpen ? 'Réduire' : 'Ouvrir [T]'}
              </span>
            </button>

            {chatOpen && (
              <>
                <div
                  ref={chatScrollRef}
                  className="p-2.5 space-y-1 max-h-32 overflow-y-auto text-[11px] leading-snug"
                >
                  {chatMessages.slice(-15).map((m) => (
                    <div key={m.id} className={m.system ? 'text-amber-300 font-bold' : 'text-amber-50'}>
                      <span className="font-black">
                        {m.system ? '★ ' : `${m.senderName}: `}
                      </span>
                      <span>{m.text}</span>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={handleChatSubmit}
                  className="flex border-t-2 border-[#091512] bg-[#071913]"
                >
                  <input
                    ref={chatInputRef}
                    type="text"
                    value={chatInput}
                    maxLength={160}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.code === 'Escape') {
                        e.stopPropagation();
                        chatInputRef.current?.blur();
                      }
                    }}
                    placeholder="Discuter avec le royaume…"
                    className="flex-1 px-2.5 py-1.5 bg-transparent text-xs font-semibold text-amber-50 placeholder:text-emerald-200/40 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Envoyer le message"
                    className="px-2.5 text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </>
            )}
          </div>

          {/* Mobile Touch D-Pad */}
          <div className="md:hidden pointer-events-auto grid grid-cols-3 gap-1 w-28 h-28 select-none">
            <div />
            <button
              type="button"
              aria-label="Aller en haut"
              onPointerDown={() => setTouchDir('up', true)}
              onPointerUp={() => setTouchDir('up', false)}
              onPointerLeave={() => setTouchDir('up', false)}
              onPointerCancel={() => setTouchDir('up', false)}
              className="rounded-xl bg-[#0e2d24] border-2 border-[#091512] text-amber-50 text-xs font-black shadow-[0_2px_0_#091512] active:bg-amber-400 active:text-[#091512]"
            >
              ▲
            </button>
            <div />
            <button
              type="button"
              aria-label="Aller à gauche"
              onPointerDown={() => setTouchDir('left', true)}
              onPointerUp={() => setTouchDir('left', false)}
              onPointerLeave={() => setTouchDir('left', false)}
              onPointerCancel={() => setTouchDir('left', false)}
              className="rounded-xl bg-[#0e2d24] border-2 border-[#091512] text-amber-50 text-xs font-black shadow-[0_2px_0_#091512] active:bg-amber-400 active:text-[#091512]"
            >
              ◀
            </button>
            <div />
            <button
              type="button"
              aria-label="Aller à droite"
              onPointerDown={() => setTouchDir('right', true)}
              onPointerUp={() => setTouchDir('right', false)}
              onPointerLeave={() => setTouchDir('right', false)}
              onPointerCancel={() => setTouchDir('right', false)}
              className="rounded-xl bg-[#0e2d24] border-2 border-[#091512] text-amber-50 text-xs font-black shadow-[0_2px_0_#091512] active:bg-amber-400 active:text-[#091512]"
            >
              ▶
            </button>
            <div />
            <button
              type="button"
              aria-label="Aller en bas"
              onPointerDown={() => setTouchDir('down', true)}
              onPointerUp={() => setTouchDir('down', false)}
              onPointerLeave={() => setTouchDir('down', false)}
              onPointerCancel={() => setTouchDir('down', false)}
              className="rounded-xl bg-[#0e2d24] border-2 border-[#091512] text-amber-50 text-xs font-black shadow-[0_2px_0_#091512] active:bg-amber-400 active:text-[#091512]"
            >
              ▼
            </button>
            <div />
          </div>
        </div>

        {/* Center/Right: Contextual Interact Prompt + 3-Skill Arcade Action Bar */}
        <div className="flex flex-col items-end md:items-center gap-2 flex-1">
          {nearest && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="interact-prompt-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onInteractNearest();
              }}
              className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-400 hover:bg-amber-300 active:translate-y-0.5 text-[#091512] font-black text-xs sm:text-sm shadow-[0_4px_0_#091512] border-3 border-[#091512] cursor-pointer"
            >
              <span className="truncate max-w-[200px] sm:max-w-none">
                Entrer : {nearest.title}
              </span>
              <span className="text-[11px] font-black px-1.5 py-0.5 rounded-md bg-[#091512] text-amber-300">
                E
              </span>
            </button>
          )}

          {/* 3-Skill Hotbar */}
          <div className="pointer-events-auto flex items-center gap-2 rounded-2xl bg-[#0e2d24] border-3 border-[#091512] p-1.5 shadow-[0_4px_0_#091512]">
            <button
              type="button"
              tabIndex={-1}
              data-testid="skill-1-btn"
              title={`${meta.skill1Name} (1 ou Espace)`}
              onClick={(e) => {
                e.currentTarget.blur();
                onCastSkill(1);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#dc2626] hover:bg-[#ef4444] active:translate-y-0.5 border-2 border-[#091512] text-amber-50 text-xs font-black shadow-[0_2px_0_#091512] cursor-pointer"
            >
              <Sword className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{meta.skill1Name}</span>
              <span className="text-[10px] px-1 rounded bg-[#091512]/40">1</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="skill-2-btn"
              title={`${meta.skill2Name} (2)`}
              onClick={(e) => {
                e.currentTarget.blur();
                onCastSkill(2);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0284c7] hover:bg-[#0ea5e9] active:translate-y-0.5 border-2 border-[#091512] text-white text-xs font-black shadow-[0_2px_0_#091512] cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-200" />
              <span className="hidden sm:inline">{meta.skill2Name}</span>
              <span className="text-[10px] px-1 rounded bg-[#091512]/35">2</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="skill-3-btn"
              title={`${meta.skill3Name} (3)`}
              onClick={(e) => {
                e.currentTarget.blur();
                onCastSkill(3);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#059669] hover:bg-[#10b981] active:translate-y-0.5 border-2 border-[#091512] text-white text-xs font-black shadow-[0_2px_0_#091512] cursor-pointer"
            >
              <Heart className="w-3.5 h-3.5 text-amber-200" />
              <span className="hidden sm:inline">{meta.skill3Name}</span>
              <span className="text-[10px] px-1 rounded bg-[#091512]/35">3</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
