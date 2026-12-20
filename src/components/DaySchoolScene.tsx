import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Map } from 'lucide-react';
import { BOSS_CATALOG, REGIONAL_BOSS_IDS } from '../game/bosses';
import { FLOOR_META } from '../game/data';
import {
  DAY_CLUE_SPOTS,
  DAY_SCHEDULE_PERIODS,
  DayQuestObjective,
  DayWorldState,
  applyMinigameResult,
  createDayWorldState,
  getScheduleAtElapsed,
  renderDayWorld,
  stepDayWorld,
} from '../game/dayWorld';
import { ALL_ROOM_CENTERS, FLOOR_LAYOUTS } from '../game/floors';
import { ARENA_HEIGHT, ARENA_WIDTH } from '../game/input';
import { computeViewportTransform } from '../game/renderer';
import { checkCaroWin } from '../game/stats';
import type { BossId, CharacterId, ClueId, DayBonus, DayMinigameId, FloorId, PetId } from '../game/types';
import { BigMapModal, BigMapMarker } from './BigMapModal';

interface DaySchoolSceneProps {
  dayNumber: number;
  initialUnlockedBossIds: BossId[];
  rescuedClassmates: number;
  characterId: CharacterId;
  characterName: string;
  unlockedPets: PetId[];
  onDiscoverClue?: (clueId: ClueId) => void;
  onFinishDay: (bonus: DayBonus) => void;
}

interface QuickMath {
  prompt: string;
  answer: number;
  options: number[];
}

function makeDayMath(day: number): QuickMath {
  const mode = Math.random();
  let a = 7 + Math.floor(Math.random() * (day >= 2 ? 24 : 16));
  let b = 3 + Math.floor(Math.random() * 11);
  let ans = 0;
  let prompt = '';
  if (mode < 0.4) {
    ans = a + b;
    prompt = `${a} + ${b} = ?`;
  } else if (mode < 0.75) {
    if (a < b) [a, b] = [b + 6, a];
    ans = a - b;
    prompt = `${a} - ${b} = ?`;
  } else {
    a = 3 + Math.floor(Math.random() * 9);
    b = 3 + Math.floor(Math.random() * 9);
    ans = a * b;
    prompt = `${a} × ${b} = ?`;
  }
  const set = new Set<number>([ans]);
  while (set.size < 3) {
    const off = Math.floor(Math.random() * 7) - 3 || 2;
    if (ans + off > 0) set.add(ans + off);
  }
  return { prompt, answer: ans, options: Array.from(set).sort((x, y) => x - y) };
}

interface DayHudMirror {
  currentFloor: FloorId;
  floorLabel: string;
  floorW: number;
  floorH: number;
  suspicion: number;
  caughtCount: number;
  isTruant: boolean;
  truancyHeatLevel: 0 | 1 | 2 | 3;
  truancyStrikes: number;
  detentionTimer: number;
  crouching: boolean;
  sprinting: boolean;
  hidingInLocker: boolean;
  decoyPlaced: boolean;
  rollCallTimer: number;
  snacksCount: number;
  banner: string;
  bannerTimer: number;
  promptLabel: string | null;
  quests: DayQuestObjective[];
  focusedQuestId: DayQuestObjective['id'];
  playerX: number;
  playerY: number;
  playerNormX: number;
  playerNormY: number;
  currentRoomName: string;
  patrols: Array<{ floor: FloorId; x: number; y: number; normX: number; normY: number; name: string; role: string }>;
  bonus: DayBonus;
  powerRestored: boolean;
  clockText: string;
  periodTitle: string;
  periodTimeRange: string;
  periodRemaining: number;
  dismissed: boolean;
  unlockedBossIds: BossId[];
  rescuedClassmates: number;
}

function snapshotDayHud(st: DayWorldState): DayHudMirror {
  const geom = FLOOR_LAYOUTS[st.currentFloor];
  const room = geom.rooms.find(
    (r) => st.player.x >= r.x && st.player.x <= r.x + r.w && st.player.y >= r.y && st.player.y <= r.y + r.h,
  );
  const sched = getScheduleAtElapsed(st.scheduleElapsedSec);
  return {
    currentFloor: st.currentFloor,
    floorLabel: FLOOR_META[st.currentFloor].shortLabel,
    floorW: geom.width,
    floorH: geom.height,
    suspicion: Math.round(st.suspicion),
    caughtCount: st.caughtCount,
    isTruant: st.isTruant,
    truancyHeatLevel: st.truancyHeatLevel,
    truancyStrikes: st.truancyStrikes,
    detentionTimer: Math.ceil(st.detentionTimer),
    crouching: st.player.crouching,
    sprinting: st.player.sprinting,
    hidingInLocker: st.player.hidingInLocker,
    decoyPlaced: st.inClass.decoyPlaced,
    rollCallTimer: Math.ceil(st.inClass.rollCallTimer),
    snacksCount: st.player.snacksCount,
    banner: st.banner,
    bannerTimer: st.bannerTimer,
    promptLabel: st.nearestPrompt?.label ?? null,
    quests: st.quests.map((q) => ({ ...q })),
    focusedQuestId: st.focusedQuestId,
    playerX: st.player.x,
    playerY: st.player.y,
    playerNormX: st.player.x / geom.width,
    playerNormY: st.player.y / geom.height,
    currentRoomName: room ? `${room.id} · ${room.name}` : `Hành Lang (${st.currentFloor})`,
    patrols: st.patrols.map((p) => {
      const pg = FLOOR_LAYOUTS[p.floor];
      return {
        floor: p.floor,
        x: p.x,
        y: p.y,
        normX: p.x / pg.width,
        normY: p.y / pg.height,
        name: p.name,
        role: p.role,
      };
    }),
    bonus: {
      ...st.bonus,
      bonusConsumables: { ...st.bonus.bonusConsumables },
      unlockedBossIds: [...(st.bonus.unlockedBossIds ?? [])],
    },
    powerRestored: st.powerRestored,
    clockText: sched.clockText,
    periodTitle: sched.period.title,
    periodTimeRange: sched.period.timeRange,
    periodRemaining: Math.ceil(sched.periodRemaining),
    dismissed: sched.dismissed,
    unlockedBossIds: [...st.unlockedBossIds],
    rescuedClassmates: st.rescuedClassmates,
  };
}

const DayMinimapRooms = memo(function DayMinimapRooms({ floor }: { floor: FloorId }) {
  const geom = FLOOR_LAYOUTS[floor];
  return (
    <>
      {geom.rooms.map((r) => (
        <div
          key={r.id}
          className={`absolute border ${
            r.bossRoom
              ? 'bg-rose-950/60 border-rose-600/40'
              : r.floorKind === 'library'
                ? 'bg-amber-950/60 border-amber-600/40'
                : r.floorKind === 'admin'
                  ? 'bg-purple-950/50 border-purple-500/40'
                  : 'bg-slate-800/70 border-slate-600/30'
          }`}
          style={{
            left: `${(r.x / geom.width) * 100}%`,
            top: `${(r.y / geom.height) * 100}%`,
            width: `${(r.w / geom.width) * 100}%`,
            height: `${(r.h / geom.height) * 100}%`,
          }}
        />
      ))}
    </>
  );
});

export const DaySchoolScene: React.FC<DaySchoolSceneProps> = ({
  dayNumber,
  initialUnlockedBossIds,
  rescuedClassmates,
  characterId,
  characterName,
  unlockedPets,
  onDiscoverClue,
  onFinishDay,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<DayWorldState>(createDayWorldState(dayNumber, initialUnlockedBossIds, rescuedClassmates));
  const heldKeysRef = useRef<Set<string>>(new Set());
  const justPressedRef = useRef<Set<string>>(new Set());

  const [hud, setHud] = useState<DayHudMirror>(() => snapshotDayHud(worldRef.current));
  const [questOpen, setQuestOpen] = useState(false);
  const [bigMapOpen, setBigMapOpen] = useState(false);
  const [activeMg, setActiveMg] = useState<DayMinigameId | null>(null);
  const [activeTaskBossId, setActiveTaskBossId] = useState<BossId | null>(null);
  const [npcDialogue, setNpcDialogue] = useState<string | null>(null);
  const [showSummary, setShowSummary] = useState(false);

  // Minigame sub-states
  const [mgTimer, setMgTimer] = useState(14);
  const [wiresDone, setWiresDone] = useState<string[]>([]);
  const [switchesDone, setSwitchesDone] = useState<number>(0);
  const [caroBoard, setCaroBoard] = useState<(null | 'X' | 'O')[]>(Array(9).fill(null));
  const [pendingCell, setPendingCell] = useState<number | null>(null);
  const [mathQ, setMathQ] = useState<QuickMath>(() => makeDayMath(dayNumber));
  const [caroSolved, setCaroSolved] = useState(0);
  const [caroNote, setCaroNote] = useState('Chọn 1 ô trên bàn cờ Caro rồi giải toán để đánh X!');
  const [libShelfOrder, setLibShelfOrder] = useState<string[]>([]);
  const [techNodes, setTechNodes] = useState<number[]>([]);
  const [roomTaskStep, setRoomTaskStep] = useState(0);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizQ, setQuizQ] = useState<QuickMath>(() => makeDayMath(dayNumber));

  const modalBlocking = activeMg !== null || showSummary || npcDialogue !== null || bigMapOpen;
  const modalBlockingRef = useRef(modalBlocking);
  modalBlockingRef.current = modalBlocking;

  const openMinigameModal = (mgId: DayMinigameId, bossId?: BossId) => {
    heldKeysRef.current.clear();
    justPressedRef.current.clear();
    setActiveTaskBossId(bossId ?? null);
    if (mgId === 'nv01_breaker') {
      setMgTimer(14);
      setWiresDone([]);
      setSwitchesDone(0);
    } else if (mgId === 'nv04_caro') {
      setMgTimer(30);
      setCaroBoard(Array(9).fill(null));
      setPendingCell(null);
      setMathQ(makeDayMath(dayNumber));
      setCaroSolved(0);
      setCaroNote('Chọn 1 ô trên bàn cờ Caro rồi giải toán để đánh X!');
    } else if (mgId === 'nv06_canteen') {
      setMgTimer(20);
    } else if (mgId === 'nv08_library') {
      setMgTimer(18);
      setLibShelfOrder([]);
    } else if (mgId === 'nv10_tech') {
      setMgTimer(18);
      setTechNodes([]);
    } else if (mgId === 'room_unlock_task') {
      setMgTimer(20);
      setRoomTaskStep(0);
    } else if (mgId === 'pop_quiz_battle') {
      setMgTimer(10);
      setQuizIndex(0);
      setQuizQ(makeDayMath(dayNumber));
    }
    setActiveMg(mgId);
  };

  const closeMinigame = (mgId: DayMinigameId, success: boolean, choice?: string) => {
    applyMinigameResult(worldRef.current, mgId, success, choice, activeTaskBossId);
    if (success && mgId === 'nv08_library') onDiscoverClue?.('library_stealth_hint');
    setActiveMg(null);
    setActiveTaskBossId(null);
    setHud(snapshotDayHud(worldRef.current));
    canvasRef.current?.focus();
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Tab') {
        e.preventDefault();
        if (!modalBlockingRef.current) setQuestOpen((o) => !o);
        return;
      }
      if (e.code === 'KeyM') {
        e.preventDefault();
        setBigMapOpen((o) => !o);
        heldKeysRef.current.clear();
        return;
      }
      if (e.code === 'Escape' && bigMapOpen) {
        e.preventDefault();
        setBigMapOpen(false);
        return;
      }
      // Auto-collapse quest drawer when moving/dashing (never intercept KeyC — KeyC is Crouch!)
      if (
        e.code === 'KeyW' ||
        e.code === 'KeyA' ||
        e.code === 'KeyS' ||
        e.code === 'KeyD' ||
        e.code === 'KeyQ'
      ) {
        setQuestOpen(false);
      }

      if (!heldKeysRef.current.has(e.code)) {
        justPressedRef.current.add(e.code);
      }
      heldKeysRef.current.add(e.code);

      if (npcDialogue && (e.code === 'KeyF' || e.code === 'Space' || e.code === 'Escape')) {
        e.preventDefault();
        setNpcDialogue(null);
        justPressedRef.current.clear();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      heldKeysRef.current.delete(e.code);
    };
    const onBlur = () => {
      heldKeysRef.current.clear();
      justPressedRef.current.clear();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [npcDialogue, bigMapOpen]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let viewW = container.clientWidth || ARENA_WIDTH;
    let viewH = container.clientHeight || ARENA_HEIGHT;
    let transform = computeViewportTransform(viewW, viewH);

    const drawFrame = () => {
      ctx.save();
      ctx.fillStyle = '#0c1322';
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.translate(transform.offsetX, transform.offsetY);
      ctx.scale(transform.scale, transform.scale);
      renderDayWorld(ctx, worldRef.current, characterId, unlockedPets);
      ctx.restore();
    };

    const resize = () => {
      viewW = Math.max(320, container.clientWidth);
      viewH = Math.max(240, container.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
      canvas.style.width = `${viewW}px`;
      canvas.style.height = `${viewH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      transform = computeViewportTransform(viewW, viewH);
      drawFrame();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let raf = 0;
    let last = performance.now();
    let hudSyncAcc = 0;
    let renderAcc = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (!modalBlockingRef.current) {
        stepDayWorld(worldRef.current, dt, heldKeysRef.current, justPressedRef.current, {
          onOpenMinigame: openMinigameModal,
          onShowDialogue: (msg) => setNpcDialogue(msg),
          onDiscoverClue: (cid) => onDiscoverClue?.(cid),
          onScheduleEnd: () => {
            heldKeysRef.current.clear();
            setShowSummary(true);
          },
        });
        justPressedRef.current.clear();

        hudSyncAcc += dt;
        if (hudSyncAcc >= 0.12) {
          hudSyncAcc = 0;
          setHud(snapshotDayHud(worldRef.current));
        }

        renderAcc += dt;
        if (renderAcc >= 0.028) {
          renderAcc = 0;
          drawFrame();
        }
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [characterId, unlockedPets]);

  useEffect(() => {
    if (!activeMg) return;
    const iv = window.setInterval(() => {
      setMgTimer((t) => {
        if (t <= 0.2) {
          window.clearInterval(iv);
          closeMinigame(activeMg, false);
          return 0;
        }
        return Number((t - 0.2).toFixed(1));
      });
    }, 200);
    return () => window.clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeMg]);

  const caroWinner = checkCaroWin(caroBoard);
  const caroDone = caroWinner !== null || caroBoard.every((c) => c !== null) || caroSolved >= 3;
  const doneCount = hud.quests.filter((q) => q.status === 'done').length;
  const focusQ = hud.quests.find((q) => q.id === hud.focusedQuestId);

  const computedEndBonus: DayBonus = useMemo(() => {
    const b: DayBonus = { ...hud.bonus, bonusConsumables: { ...hud.bonus.bonusConsumables } };
    if (doneCount >= 4) {
      b.intFlat = (b.intFlat ?? 0) + 15;
      b.cdrAdd = (b.cdrAdd ?? 0) + 0.1;
    }
    return b;
  }, [doneCount, hud.bonus]);

  const bigMapMarkers: BigMapMarker[] = [
    ...REGIONAL_BOSS_IDS.map((bid) => {
      const meta = BOSS_CATALOG[bid];
      const pos = ALL_ROOM_CENTERS[meta.roomId] ?? { x: 0, y: 0 };
      const unlocked = hud.unlockedBossIds.includes(bid);
      return {
        id: `boss_${bid}`,
        floor: meta.floor,
        label: meta.name,
        x: pos.x,
        y: pos.y,
        kind: 'boss' as const,
        defeated: false,
        sealedByDay: !unlocked,
        sealHint: unlocked ? `${meta.tierLabel} · Đã mở khóa cho đêm nay` : `${meta.tierLabel} · ${meta.dayUnlockTask}`,
      };
    }),
    ...hud.patrols.map((pt, i) => ({
      id: `guard_${i}`,
      floor: pt.floor,
      label: pt.name,
      x: pt.x,
      y: pt.y,
      kind: 'guard' as const,
    })),
    ...(focusQ && focusQ.status !== 'done'
      ? [
          {
            id: 'obj',
            floor: focusQ.floor,
            label: focusQ.targetLabel,
            x: focusQ.targetX,
            y: focusQ.targetY,
            kind: 'objective' as const,
          },
        ]
      : []),
    ...DAY_CLUE_SPOTS.filter((sp) => !worldRef.current.discoveredDayClues.includes(sp.clueId)).map((sp) => ({
      id: sp.id,
      floor: sp.floor,
      label: sp.label,
      x: sp.x,
      y: sp.y,
      kind: 'chest' as const,
    })),
  ];

  const activeBossMeta = activeTaskBossId ? BOSS_CATALOG[activeTaskBossId] : null;

  return (
    <div className="fixed inset-0 z-30 overflow-hidden bg-[#0f172a] text-slate-100 select-none">
      <div ref={containerRef} className="absolute inset-0">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          data-testid="day-canvas"
          onContextMenu={(e) => e.preventDefault()}
          onMouseDown={(e) => {
            if (e.button === 2) heldKeysRef.current.add('MouseRight');
          }}
          onMouseUp={(e) => {
            if (e.button === 2) heldKeysRef.current.delete('MouseRight');
          }}
          className="block w-full h-full outline-none"
        />
      </div>

      {/* Daytime Collapsible Edge HUD */}
      <div className="fixed inset-0 pointer-events-none flex flex-col justify-between p-3 md:p-4">
        <div className="flex items-start justify-between gap-3">
          {/* Top-Left: Minimal Status + Collapsible Quests Drawer */}
          <div className="flex flex-col gap-2 pointer-events-auto max-w-xs">
            <div className="bg-[#0b1019]/92 border border-slate-700 rounded-xl p-2.5 shadow-xl flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-amber-400 truncate">
                    NGÀY {dayNumber} · {hud.clockText} · {hud.floorLabel}
                  </div>
                  <div className="text-[11px] text-slate-300 truncate">{characterName} · {hud.currentRoomName}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setQuestOpen((o) => !o)}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold text-amber-300 flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <span>NV ({doneCount})</span>
                  {questOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>

              {/* V9 Real-Time Schedule 06:45 - 11:30 */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-2 py-1.5 text-[10px] flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sky-300 truncate">
                    {hud.periodTimeRange} · {hud.periodTitle}
                  </span>
                  <span className="font-mono-num text-amber-300 shrink-0">
                    {hud.dismissed ? '11:30 TAN HỌC' : `${hud.periodRemaining}s`}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {DAY_SCHEDULE_PERIODS.map((p) => {
                    const active = p.timeRange === hud.periodTimeRange && !hud.dismissed;
                    return (
                      <div
                        key={p.id}
                        className={`h-1 flex-1 rounded-full ${
                          hud.dismissed ? 'bg-emerald-400' : active ? 'bg-amber-400' : 'bg-slate-700'
                        }`}
                      />
                    );
                  })}
                </div>
                <div className="flex items-center justify-between text-slate-300 pt-0.5">
                  <span>Phòng Boss đã mở:</span>
                  <span className="font-mono-num font-bold text-amber-300">{hud.unlockedBossIds.length}/55</span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Điểm danh (90s) / Thế thân:</span>
                  <span className="font-mono-num font-bold text-sky-300">
                    {hud.rollCallTimer}s · {hud.decoyPlaced ? 'Đã đặt ✓' : 'Chưa đặt'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-400">
                  <span>Cấp trốn tiết / Sổ đầu bài:</span>
                  <span
                    className={`font-mono-num font-bold ${
                      hud.truancyHeatLevel >= 3
                        ? 'text-rose-400'
                        : hud.truancyHeatLevel >= 1
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                    }`}
                  >
                    Cấp {hud.truancyHeatLevel} · Lỗi {hud.truancyStrikes}/3
                  </span>
                </div>
              </div>

              {/* Suspicion Bar */}
              <div>
                <div className="flex items-center justify-between text-[10px] mb-0.5">
                  <span className={hud.suspicion > 35 ? 'font-bold text-rose-400' : 'text-slate-300'}>
                    Cảnh giác Giám Thị / Sao Đỏ
                  </span>
                  <span className="font-mono-num text-amber-300">
                    {hud.crouching ? '[C] Ngồi êm (0m)' : hud.sprinting ? '[Shift] Chạy (18m)' : 'Đi thường (8m)'}
                  </span>
                </div>
                <div className="h-1.5 bg-slate-900 border border-slate-700 rounded-sm overflow-hidden">
                  <div
                    className={`h-full transition-all duration-75 ${hud.suspicion > 60 ? 'bg-rose-500' : 'bg-amber-400'}`}
                    style={{ width: `${hud.suspicion}%` }}
                  />
                </div>
              </div>

              {hud.detentionTimer > 0 && (
                <div className="text-xs font-mono-num font-bold text-rose-200 bg-rose-950/85 border border-rose-500 rounded px-2 py-1">
                  ĐANG GIAM GIỮ TẠI F1_12: Còn {hud.detentionTimer}s!
                </div>
              )}

              {focusQ && focusQ.status !== 'done' && (
                <div className="text-[11px] text-amber-200 bg-amber-950/40 border border-amber-500/40 rounded px-2 py-1 truncate">
                  Mục tiêu ({focusQ.floor}): {focusQ.targetLabel}
                </div>
              )}
            </div>

            {/* Collapsible Quests Drawer */}
            {questOpen && (
              <div className="bg-[#0b1019]/95 border border-slate-700 rounded-xl p-2.5 shadow-2xl flex flex-col gap-1.5 max-h-64 overflow-y-auto thin-scroll">
                <div className="text-[11px] font-bold text-slate-400">
                  Chọn mục tiêu dẫn đường (Tự thu gọn khi di chuyển WASD)
                </div>
                {hud.quests.map((q) => {
                  const isFocus = q.id === hud.focusedQuestId;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        worldRef.current.focusedQuestId = q.id;
                        setHud(snapshotDayHud(worldRef.current));
                        canvasRef.current?.focus();
                      }}
                      className={`text-left px-2.5 py-1.5 rounded-lg border text-[11px] cursor-pointer transition-colors ${
                        q.status === 'done'
                          ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-300'
                          : isFocus
                            ? 'bg-amber-950/50 border-amber-400 text-amber-100'
                            : 'bg-slate-900/80 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 font-bold">
                        <span className="truncate">{q.title}</span>
                        <span>{q.status === 'done' ? 'Xong' : isFocus ? 'Mục tiêu' : q.floor}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">{q.shortHint}</div>
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              data-start="true"
              disabled={!hud.dismissed}
              onClick={() => setShowSummary(true)}
              className={`w-full px-3 py-2 rounded-lg font-display font-bold text-[11px] leading-snug text-center whitespace-normal shadow-lg transition-colors ${
                hud.dismissed
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                  : 'bg-slate-900/90 border border-slate-700 text-slate-400 cursor-not-allowed'
              }`}
            >
              {hud.dismissed
                ? `11:30 Tan Học · Tổng Kết & Về Nhà (${doneCount} NV)`
                : `Chờ Tan Trường 11:30 (${hud.clockText}) · Không bỏ qua`}
            </button>
          </div>

          {/* Top-Center: Banner & Interact Prompt */}
          <div className="flex-1 max-w-lg flex flex-col items-center gap-2">
            {hud.bannerTimer > 0 && (
              <div className="bg-[#0b1019]/92 border border-slate-700 rounded-lg px-4 py-2 text-xs text-amber-200 text-center shadow-lg">
                {hud.banner}
              </div>
            )}
            {hud.promptLabel && (
              <button
                type="button"
                onClick={() => {
                  justPressedRef.current.add('KeyF');
                }}
                className="pointer-events-auto bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-4 py-2 rounded-lg shadow-xl cursor-pointer"
              >
                {hud.promptLabel}
              </button>
            )}
          </div>

          {/* Top-Right: [M] Big Map button + Per-Floor Minimap */}
          <div className="flex flex-col items-end gap-2">
            <button
              type="button"
              onClick={() => setBigMapOpen(true)}
              className="pointer-events-auto h-8 px-2.5 flex items-center gap-1.5 rounded-lg bg-[#0b1019]/92 border border-slate-700 hover:border-amber-400 text-amber-300 text-xs font-bold cursor-pointer shadow-lg"
            >
              <Map className="w-3.5 h-3.5" />
              <span>Bản Đồ Lớn [M] ({hud.currentFloor})</span>
            </button>

            <div
              className="relative w-44 h-28 bg-[#090e17]/92 border border-slate-700 rounded-lg overflow-hidden shadow-xl"
              aria-label={`Bản đồ thu nhỏ tầng ${hud.currentFloor}`}
            >
              <DayMinimapRooms floor={hud.currentFloor} />

              {hud.patrols
                .filter((pt) => pt.floor === hud.currentFloor)
                .map((pt, idx) => (
                  <div
                    key={idx}
                    className={`absolute w-2 h-2 rounded-full -translate-x-1/2 -translate-y-1/2 ${
                      pt.role === 'supervisor'
                        ? 'bg-rose-500'
                        : pt.role === 'free_teacher'
                          ? 'bg-purple-400'
                          : 'bg-yellow-300'
                    }`}
                    style={{ left: `${pt.normX * 100}%`, top: `${pt.normY * 100}%` }}
                  />
                ))}

              {focusQ && focusQ.status !== 'done' && focusQ.floor === hud.currentFloor && (
                <div
                  className="absolute w-2.5 h-2.5 rounded-full bg-amber-400 border border-white -translate-x-1/2 -translate-y-1/2"
                  style={{
                    left: `${(focusQ.targetX / hud.floorW) * 100}%`,
                    top: `${(focusQ.targetY / hud.floorH) * 100}%`,
                  }}
                />
              )}

              <div
                className="absolute w-2.5 h-2.5 rounded-full bg-emerald-400 border border-slate-950 -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${hud.playerNormX * 100}%`, top: `${hud.playerNormY * 100}%` }}
              />
            </div>

            <div className="bg-[#0b1019]/90 border border-slate-800 rounded-lg px-2.5 py-1 text-[10px] text-slate-400 text-right">
              [WASD] Đi · [C] Ngồi êm · [Shift] Chạy · [F/M2] Tương tác · [M] Bản đồ
            </div>
          </div>
        </div>
      </div>

      {/* Big Map Modal [M] */}
      <BigMapModal
        open={bigMapOpen}
        isDaytime={true}
        currentFloor={hud.currentFloor}
        playerX={hud.playerX}
        playerY={hud.playerY}
        currentRoomName={hud.currentRoomName}
        markers={bigMapMarkers}
        onClose={() => {
          setBigMapOpen(false);
          canvasRef.current?.focus();
        }}
      />

      {/* NPC Dialogue Popup */}
      {npcDialogue && (
        <div className="fixed inset-0 z-40 flex items-end justify-center p-6 bg-black/50">
          <div className="max-w-2xl w-full bg-[#0f1623] border border-sky-500/50 rounded-xl p-5 shadow-2xl">
            <p className="text-sm md:text-base text-slate-100 leading-relaxed">{npcDialogue}</p>
            <div className="flex justify-end mt-4">
              <button
                type="button"
                onClick={() => setNpcDialogue(null)}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                Đóng [F / Esc]
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Field Minigame Modals */}
      {activeMg && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-lg w-full bg-[#0f1623] border border-amber-500/50 rounded-xl p-5 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <span className="font-display font-bold text-base text-amber-300">
                {activeMg === 'nv01_breaker' && 'NV-01 · Đấu Dây & Gạt Cầu Dao Toàn Trường (F1_08)'}
                {activeMg === 'nv04_caro' && 'NV-04 · Cờ Caro Tốc Độ Lớp 10A1 (F1_31)'}
                {activeMg === 'nv06_canteen' && 'NV-06 · Quầy Căng-Tin Trường (F1_18)'}
                {activeMg === 'nv08_library' && 'NV-08 · Sắp Xếp Kệ Sách Thư Viện (F2_28)'}
                {activeMg === 'nv10_tech' && 'NV-10 · Đồng Bộ Máy Chủ Tin Học (F3_08)'}
                {activeMg === 'room_unlock_task' &&
                  `Mở Khóa ${activeTaskBossId ?? ''} · ${activeBossMeta?.name ?? 'Phòng Boss'}`}
                {activeMg === 'pop_quiz_battle' && 'Bị Giáo Viên Trống Tiết Chặn! Pop Quiz 10s'}
              </span>
              <span className="font-mono-num text-sm font-bold text-rose-300">{mgTimer.toFixed(1)}s</span>
            </div>

            {activeMg === 'nv01_breaker' && (
              <div className="flex flex-col gap-4">
                <div>
                  <div className="text-xs text-slate-300 mb-2">Bước 1: Nối đủ 3 dây nguồn ({wiresDone.length}/3)</div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'Đỏ', cls: 'border-rose-500 bg-rose-950/60 text-rose-200' },
                      { id: 'Xanh', cls: 'border-sky-500 bg-sky-950/60 text-sky-200' },
                      { id: 'Vàng', cls: 'border-amber-500 bg-amber-950/60 text-amber-200' },
                    ].map((w) => {
                      const done = wiresDone.includes(w.id);
                      return (
                        <button
                          key={w.id}
                          type="button"
                          disabled={done}
                          onClick={() => setWiresDone((p) => [...p, w.id])}
                          className={`py-2.5 rounded-lg border text-xs font-bold cursor-pointer ${
                            done ? 'bg-emerald-950/60 border-emerald-400 text-emerald-300' : w.cls
                          }`}
                        >
                          {done ? `Đã nối ${w.id}` : `Nối dây ${w.id}`}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-300 mb-2">
                    Bước 2: Gạt công tắc theo thứ tự 1 → 2 → 3 → 4 ({switchesDone}/4)
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {[1, 2, 3, 4].map((num) => {
                      const on = switchesDone >= num;
                      return (
                        <button
                          key={num}
                          type="button"
                          disabled={wiresDone.length < 3 || on}
                          onClick={() => {
                            if (num === switchesDone + 1) {
                              setSwitchesDone(num);
                              if (num === 4) closeMinigame('nv01_breaker', true);
                            } else {
                              setSwitchesDone(0);
                            }
                          }}
                          className={`py-3 rounded-lg border font-mono-num font-bold text-sm cursor-pointer ${
                            on
                              ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                              : wiresDone.length < 3
                                ? 'bg-slate-900 border-slate-800 text-slate-600'
                                : 'bg-slate-800 border-slate-600 text-white hover:border-amber-400'
                          }`}
                        >
                          #{num}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeMg === 'nv04_caro' && (
              <div className="flex flex-col gap-3">
                <p className="text-xs text-sky-300">{caroNote}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div className="grid grid-cols-3 gap-2 w-48 mx-auto">
                    {caroBoard.map((cell, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={cell !== null || caroDone}
                        onClick={() => {
                          setPendingCell(idx);
                          setMathQ(makeDayMath(dayNumber));
                          setCaroNote(`Giải toán để đánh X vào ô #${idx + 1}:`);
                        }}
                        className={`h-13 rounded-lg border text-lg font-bold cursor-pointer ${
                          pendingCell === idx
                            ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                            : cell === 'X'
                              ? 'bg-sky-950/60 border-sky-500 text-sky-300'
                              : cell === 'O'
                                ? 'bg-rose-950/60 border-rose-500 text-rose-300'
                                : 'bg-slate-900 border-slate-700 hover:border-slate-500'
                        }`}
                      >
                        {cell ?? (pendingCell === idx ? '?' : '')}
                      </button>
                    ))}
                  </div>
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-3.5">
                    {pendingCell !== null && !caroDone ? (
                      <>
                        <div className="font-mono-num text-lg font-bold text-white mb-2.5">{mathQ.prompt}</div>
                        <div className="grid grid-cols-3 gap-2">
                          {mathQ.options.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                if (opt !== mathQ.answer) {
                                  setCaroNote('Sai rồi! Chọn lại đáp án đúng.');
                                  return;
                                }
                                const next = [...caroBoard];
                                next[pendingCell] = 'X';
                                const solved = caroSolved + 1;
                                setCaroSolved(solved);
                                setPendingCell(null);
                                if (checkCaroWin(next) === 'X') {
                                  setCaroBoard(next);
                                  setCaroNote('Thắng Caro X/O!');
                                  return;
                                }
                                const empties = next.map((v, i) => (v === null ? i : -1)).filter((i) => i !== -1);
                                if (empties.length > 0) {
                                  next[empties[Math.floor(Math.random() * empties.length)]] = 'O';
                                }
                                setCaroBoard(next);
                                setCaroNote(`Chính xác (${solved}/3)!`);
                              }}
                              className="py-2 rounded bg-slate-800 hover:bg-amber-500 hover:text-slate-950 font-mono-num font-bold text-sm cursor-pointer"
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="text-xs text-slate-400">
                        {caroDone ? 'Đã hoàn thành tiết Toán bảng đen!' : 'Bấm chọn 1 ô trống trên bảng Caro.'}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={!caroDone}
                    onClick={() => closeMinigame('nv04_caro', true)}
                    className="px-5 py-2 rounded-lg bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Nhận +12% ATK &amp; +5 DEF Đêm Nay
                  </button>
                </div>
              </div>
            )}

            {activeMg === 'nv06_canteen' && (
              <div className="flex flex-col gap-3">
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-xs text-amber-200 leading-relaxed">
                  <strong>Tin đồn bạn học ở Căng-Tin:</strong> "Toàn trường có 55 phòng Boss trải 5 tầng (B1, F1, F2, F3, RF). Khi hạ hết 55 Boss sẽ mở khe nứt VOID_01 ở tầng 3!"
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => closeMinigame('nv06_canteen', true, 'milk_box')}
                    className="p-3 rounded-lg bg-sky-950/60 border border-sky-500 hover:bg-sky-900/60 text-left text-xs cursor-pointer"
                  >
                    <div className="font-bold text-sky-300">Mua Hộp Sữa Học Đường</div>
                    <div className="text-slate-300 mt-0.5">Hồi +50 HP ban đêm [4] &amp; +1 Đồ ăn vặt</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => closeMinigame('nv06_canteen', true, 'mint_candy')}
                    className="p-3 rounded-lg bg-emerald-950/60 border border-emerald-500 hover:bg-emerald-900/60 text-left text-xs cursor-pointer"
                  >
                    <div className="font-bold text-emerald-300">Mua Kẹo Bạc Hà Tỉnh Táo</div>
                    <div className="text-slate-300 mt-0.5">Hồi +30 INT ban đêm [5] &amp; +1 Đồ ăn vặt</div>
                  </button>
                </div>
              </div>
            )}

            {activeMg === 'nv08_library' && (
              <div className="flex flex-col gap-3">
                <p className="text-xs text-slate-300">
                  Xếp lại 4 cuốn văn học kinh điển tại <strong>Kệ Số 3 (F2_28)</strong> từ <strong>1 → 4</strong> ({libShelfOrder.length}/4) để mở khóa BOSS_36:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: '1', label: '1. Truyện Kiều' },
                    { id: '2', label: '2. Chí Phèo' },
                    { id: '3', label: '3. Số Đỏ' },
                    { id: '4', label: '4. Vợ Nhặt' },
                  ].map((bk) => {
                    const done = libShelfOrder.includes(bk.id);
                    return (
                      <button
                        key={bk.id}
                        type="button"
                        disabled={done}
                        onClick={() => {
                          if (bk.id === String(libShelfOrder.length + 1)) {
                            const next = [...libShelfOrder, bk.id];
                            setLibShelfOrder(next);
                            if (next.length === 4) closeMinigame('nv08_library', true);
                          } else {
                            setLibShelfOrder([]);
                          }
                        }}
                        className={`p-3 rounded-lg border text-xs font-bold cursor-pointer ${
                          done ? 'bg-emerald-950/60 border-emerald-400 text-emerald-300' : 'bg-slate-900 border-slate-700 hover:border-amber-400'
                        }`}
                      >
                        {done ? `Đã xếp ${bk.label}` : bk.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeMg === 'nv10_tech' && (
              <div className="flex flex-col gap-3">
                <p className="text-xs text-slate-300">
                  Kích hoạt cả 4 nút đồng bộ Server F3_08 để mở khóa BOSS_44 ({techNodes.length}/4):
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {[1, 2, 3, 4].map((num) => {
                    const active = techNodes.includes(num);
                    return (
                      <button
                        key={num}
                        type="button"
                        disabled={active}
                        onClick={() => {
                          const next = [...techNodes, num];
                          setTechNodes(next);
                          if (next.length === 4) closeMinigame('nv10_tech', true);
                        }}
                        className={`py-3 rounded-lg border font-mono-num font-bold text-xs cursor-pointer ${
                          active
                            ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                            : 'bg-slate-900 border-slate-700 hover:border-cyan-400'
                        }`}
                      >
                        NODE #{num}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeMg === 'room_unlock_task' && activeBossMeta && (
              <div className="flex flex-col gap-3">
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-xs text-slate-200">
                  <div>
                    Nhiệm vụ ban ngày tại <strong>{activeBossMeta.roomId}</strong>: {activeBossMeta.dayUnlockTask}
                  </div>
                  <div className="text-slate-400 mt-1">Hoàn thành 3 bước thao tác để phá Khóa Cấm Thuật cho {activeBossMeta.name}.</div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {['1. Kiểm tra niêm phong', '2. Giải mã thiết bị', '3. Rút chốt mở cửa'].map((stepLabel, idx) => (
                    <button
                      key={stepLabel}
                      type="button"
                      disabled={roomTaskStep !== idx}
                      onClick={() => {
                        const next = idx + 1;
                        setRoomTaskStep(next);
                        if (next >= 3) closeMinigame('room_unlock_task', true);
                      }}
                      className={`py-3 px-2 rounded-lg border text-xs font-bold cursor-pointer ${
                        roomTaskStep > idx
                          ? 'bg-emerald-950/60 border-emerald-400 text-emerald-300'
                          : roomTaskStep === idx
                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                            : 'bg-slate-900 border-slate-800 text-slate-500'
                      }`}
                    >
                      {stepLabel}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeMg === 'pop_quiz_battle' && (
              <div className="flex flex-col gap-3">
                <p className="text-xs text-rose-300 font-semibold">
                  Trả lời chuẩn 3 câu hỏi kiểm tra miệng trong 10 giây (Câu {quizIndex + 1}/3):
                </p>
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 text-center">
                  <div className="font-mono-num text-xl font-bold text-white mb-3">{quizQ.prompt}</div>
                  <div className="grid grid-cols-3 gap-2">
                    {quizQ.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          if (opt !== quizQ.answer) {
                            closeMinigame('pop_quiz_battle', false);
                            return;
                          }
                          const next = quizIndex + 1;
                          if (next >= 3) {
                            closeMinigame('pop_quiz_battle', true);
                          } else {
                            setQuizIndex(next);
                            setQuizQ(makeDayMath(dayNumber));
                          }
                        }}
                        className="py-2.5 rounded bg-slate-800 hover:bg-amber-500 hover:text-slate-950 font-mono-num font-bold text-sm cursor-pointer"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end border-t border-slate-800 pt-2">
              <button
                type="button"
                onClick={() => closeMinigame(activeMg, false)}
                className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                Đóng / Thoát tạm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* End-of-Day Evaluation Modal */}
      {showSummary && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-lg w-full bg-[#0f1623] border border-slate-700 rounded-xl p-6 shadow-2xl flex flex-col gap-4">
            <h2 className="font-display text-xl font-bold text-white">
              Tổng Kết Ban Ngày · Ngày {dayNumber}
            </h2>
            <p className="text-xs text-slate-300">
              Bạn đã hoàn thành <strong className="text-emerald-400">{doneCount} nhiệm vụ</strong> thực địa, mở khóa{' '}
              <strong className="text-sky-400">{hud.unlockedBossIds.length}/55 phòng Boss</strong> và vi phạm Sổ đầu bài{' '}
              <strong className="text-rose-400">{hud.truancyStrikes}/3 lần</strong>.
            </p>
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-3.5 text-xs flex flex-col gap-1.5">
              <div className="font-bold text-amber-300">
                {doneCount >= 4
                  ? 'Trạng thái: TÂM LÝ VỮNG VÀNG (+15 maxINT, +10% CDR)'
                  : 'Mẹo: Hoàn thành >= 4 nhiệm vụ sẽ nhận thêm Tâm Lý Vững Vàng!'}
              </div>
              <div className="text-slate-300">
                Tổng kết Đêm {dayNumber}:{' '}
                {hud.powerRestored ? 'Đèn Hành Lang F1 Bật · ' : ''}
                {computedEndBonus.defFlat ? `${computedEndBonus.defFlat > 0 ? '+' : ''}${computedEndBonus.defFlat} DEF · ` : ''}
                {computedEndBonus.intFlat ? `+${computedEndBonus.intFlat} maxINT · ` : ''}
                {computedEndBonus.atkPct ? `+${Math.round(computedEndBonus.atkPct * 100)}% ATK · ` : ''}
                {computedEndBonus.cdrAdd ? `+${Math.round(computedEndBonus.cdrAdd * 100)}% CDR · ` : ''}
                {computedEndBonus.nightTimePenaltySec ? `-${computedEndBonus.nightTimePenaltySec}s TIME · ` : ''}
                {computedEndBonus.startIntPenalty ? `Phạt -${computedEndBonus.startIntPenalty} INT khởi đầu` : 'Không bị phạt INT'}
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowSummary(false)}
                className="px-4 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold cursor-pointer"
              >
                Làm thêm nhiệm vụ
              </button>
              <button
                type="button"
                data-start="true"
                onClick={() => onFinishDay(computedEndBonus)}
                className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-xs cursor-pointer"
              >
                Tan Học — Về Nhà Buổi Tối
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
