import { BOSS_CATALOG } from './bosses';
import { FLOOR_META } from './data';
import { ALL_ROOM_CENTERS, FLOOR_LAYOUTS, TILE_SIZE, buildFloorWalls } from './floors';
import { ARENA_HEIGHT, ARENA_WIDTH } from './input';
import { pixelAtlas } from './pixelArt';
import { ROOM_SPEC_BY_ID } from './rooms168';
import { BASE_CROUCH_MULT, BASE_SPRINT_MULT, BASE_WALK_SPEED } from './stats';
import type {
  BossId,
  CharacterId,
  ClueId,
  DayBonus,
  DayMinigameId,
  FloorId,
  PetId,
  SupervisorFsmState,
  Vec2,
  WallRect,
} from './types';

export interface PatrolGuard {
  id: string;
  name: string;
  role: 'red_star' | 'supervisor' | 'free_teacher';
  floor: FloorId;
  x: number;
  y: number;
  angle: number;
  speed: number;
  visionRange: number;
  fovHalfRad: number;
  waypoints: Vec2[];
  wpIdx: number;
  fsmState: SupervisorFsmState;
  suspicionGrace: number;
  stateTimer: number;
  searchX: number;
  searchY: number;
  lostSightTimer: number;
  calmTimer: number;
}

export interface InClassStealthState {
  teacherX: number;
  teacherY: number;
  teacherAngle: number;
  teacherStepIdx: number;
  teacherStepTimer: number;
  distractFrozenTimer: number;
  decoyPlaced: boolean;
  rollCallTimer: number;
  backDoorHoldTimer: number;
  backDoorOpenedQuietly: boolean;
  backDoorAlerted: boolean;
}

export interface NoiseWave {
  floor: FloorId;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color?: string;
}

export interface DayPeriodDef {
  id: string;
  timeRange: string;
  title: string;
  desc: string;
  durationSec: number;
  guardsStrict: boolean;
}

export const DAY_SCHEDULE_PERIODS: DayPeriodDef[] = [
  {
    id: 'p1_rollcall',
    timeRange: '06:45 – 07:00',
    title: '15 Phút Đầu Giờ',
    desc: 'Điểm danh tại Lớp 10A1 (F1_31), chuẩn bị Áo Khoác Thế Thân & đồ ăn vặt.',
    durationSec: 12,
    guardsStrict: false,
  },
  {
    id: 'p2_lesson1',
    timeRange: '07:00 – 07:45',
    title: 'Tiết Học Thứ 1',
    desc: 'Lén trốn qua Cửa Sau (Giữ [F/M2] 1.2s) hoặc làm trắc nghiệm trong lớp.',
    durationSec: 20,
    guardsStrict: true,
  },
  {
    id: 'p3_break1',
    timeRange: '07:45 – 07:55',
    title: 'Chuyển Tiết',
    desc: 'Tự do chuyển tầng qua Cầu Thang (B1/F1/F2/F3/RF) mở khóa phòng Boss.',
    durationSec: 14,
    guardsStrict: false,
  },
  {
    id: 'p4_lesson2',
    timeRange: '07:55 – 08:40',
    title: 'Tiết Học Thứ 2',
    desc: 'Cảnh giác Giám Thị 5 trạng thái & Giáo Viên Trống Tiết (Pop Quiz 10s).',
    durationSec: 20,
    guardsStrict: true,
  },
  {
    id: 'p5_recess',
    timeRange: '08:40 – 09:00',
    title: 'Giờ Ra Chơi Lớn',
    desc: 'Giờ vàng mở khóa phòng Boss trên Thư Viện F2, Tầng Hầm B1 & Sân Thượng RF.',
    durationSec: 22,
    guardsStrict: false,
  },
  {
    id: 'p6_late',
    timeRange: '09:00 – 11:30',
    title: 'Tiết 3, 4, 5 & Tan Trường',
    desc: 'Sao Đỏ tuần tra dày đặc — thu thập chìa khóa & ẩn nấp trong Tủ Locker!',
    durationSec: 22,
    guardsStrict: true,
  },
];

export const TOTAL_DAY_SCHEDULE_SEC = DAY_SCHEDULE_PERIODS.reduce((acc, p) => acc + p.durationSec, 0);

export function getScheduleAtElapsed(elapsedSec: number) {
  const clamped = Math.max(0, Math.min(TOTAL_DAY_SCHEDULE_SEC, elapsedSec));
  const dismissed = elapsedSec >= TOTAL_DAY_SCHEDULE_SEC;

  let acc = 0;
  let periodIdx = DAY_SCHEDULE_PERIODS.length - 1;
  let periodElapsed = DAY_SCHEDULE_PERIODS[periodIdx].durationSec;
  for (let i = 0; i < DAY_SCHEDULE_PERIODS.length; i++) {
    const p = DAY_SCHEDULE_PERIODS[i];
    if (clamped < acc + p.durationSec) {
      periodIdx = i;
      periodElapsed = clamped - acc;
      break;
    }
    acc += p.durationSec;
  }

  const period = DAY_SCHEDULE_PERIODS[periodIdx];
  const periodRemaining = Math.max(0, period.durationSec - periodElapsed);
  const mins = Math.round(405 + (clamped / TOTAL_DAY_SCHEDULE_SEC) * 285);
  const hh = Math.floor(mins / 60);
  const mm = mins % 60;
  const clockText = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;

  return { period, periodIdx, periodElapsed, periodRemaining, clockText, dismissed };
}

export interface DayQuestObjective {
  id: 'nv01' | 'nv02' | 'nv03' | 'nv04' | 'nv06' | 'nv08' | 'nv10';
  title: string;
  shortHint: string;
  status: 'pending' | 'active' | 'done' | 'failed';
  floor: FloorId;
  roomId: string;
  targetX: number;
  targetY: number;
  targetLabel: string;
}

export interface DayWorldState {
  dayNumber: number;
  rescuedClassmates: number;
  scheduleElapsedSec: number;
  currentFloor: FloorId;
  floorFadeTimer: number;
  portalCooldown: number;
  player: {
    x: number;
    y: number;
    radius: number;
    walkDist: number;
    facing: 1 | -1;
    crouching: boolean;
    sprinting: boolean;
    hidingInLocker: boolean;
    lockerHideTimer: number;
    snacksCount: number;
  };
  cameraX: number;
  cameraY: number;
  wallsByFloor: Record<FloorId, WallRect[]>;
  patrols: PatrolGuard[];
  inClass: InClassStealthState;
  noiseWaves: NoiseWave[];
  suspicion: number;
  isTruant: boolean;
  truancyElapsed: number;
  truancyHeatLevel: 0 | 1 | 2 | 3;
  truancyStrikes: number;
  detentionTimer: number;
  caughtCount: number;
  catchGraceTimer: number;
  powerRestored: boolean;
  discoveredDayClues: ClueId[];
  unlockedBossIds: BossId[];
  activeTaskBossId: BossId | null;
  bonus: DayBonus;
  quests: DayQuestObjective[];
  focusedQuestId: DayQuestObjective['id'];
  banner: string;
  bannerTimer: number;
  nearestPrompt: {
    label: string;
    kind:
      | 'decoy_desk'
      | 'distract_classmate'
      | 'backdoor_hold'
      | 'locker_hide'
      | 'room_boss_unlock'
      | 'room_inspect'
      | 'principal_observe'
      | 'nv01_electric'
      | 'nv04_board'
      | 'nv06_canteen'
      | 'nv08_library'
      | 'nv10_tech'
      | 'clue_note'
      | 'npc_valord'
      | 'npc_nurse';
    bossId?: BossId;
    roomId?: string;
    clueId?: ClueId;
  } | null;
}

const TEACHER_PATH_OFFSETS: Array<{ dx: number; dy: number; angle: number; duration: number; label: string }> = [
  { dx: 0, dy: -92, angle: -Math.PI / 2, duration: 6.0, label: 'Viết bảng (Lưng quay lại)' },
  { dx: 0, dy: 0, angle: Math.PI / 2, duration: 4.0, label: 'Đi lối giữa' },
  { dx: -115, dy: 20, angle: Math.PI, duration: 5.0, label: 'Đi lối cửa sổ' },
  { dx: 95, dy: 78, angle: Math.PI, duration: 5.0, label: 'Kiểm tra dãy cuối' },
];

export function createDayPatrols(): PatrolGuard[] {
  const guards: PatrolGuard[] = [];
  const floors: Array<Exclude<FloorId, 'VOID'>> = ['B1', 'F1', 'F2', 'F3', 'RF'];

  // V9 §2.3: 12+ Red Prefects, 6+ Roaming Supervisors, plus Free-Period Teachers across floors
  let redCount = 0;
  let supCount = 0;

  for (const fl of floors) {
    const geom = FLOOR_LAYOUTS[fl];
    const loops = geom.patrolWaypoints;

    const redNum = fl === 'F1' ? 4 : fl === 'F2' ? 4 : fl === 'F3' ? 2 : 1;
    for (let i = 0; i < redNum; i++) {
      redCount++;
      const wp = loops[i % loops.length];
      const start = wp[i % wp.length];
      guards.push({
        id: `red_${redCount}`,
        name: `Sao Đỏ #${redCount} (${fl})`,
        role: 'red_star',
        floor: fl,
        x: start.x,
        y: start.y,
        angle: 0,
        speed: 70,
        visionRange: 256, // 8 tiles
        fovHalfRad: (75 * Math.PI) / 360,
        waypoints: wp,
        wpIdx: (i + 1) % wp.length,
        fsmState: 'PATROL',
        suspicionGrace: 0,
        stateTimer: 0,
        searchX: start.x,
        searchY: start.y,
        lostSightTimer: 0,
        calmTimer: 0,
      });
    }

    const supNum = fl === 'F1' ? 2 : fl === 'F2' ? 2 : 1;
    for (let i = 0; i < supNum; i++) {
      supCount++;
      const wp = loops[(i + 1) % loops.length];
      const start = wp[(i + 1) % wp.length];
      guards.push({
        id: `sup_${supCount}`,
        name: `Thầy Giám Thị #${supCount} (${fl})`,
        role: 'supervisor',
        floor: fl,
        x: start.x,
        y: start.y,
        angle: Math.PI,
        speed: 70,
        visionRange: 256,
        fovHalfRad: (75 * Math.PI) / 360,
        waypoints: wp,
        wpIdx: (i + 2) % wp.length,
        fsmState: 'PATROL',
        suspicionGrace: 0,
        stateTimer: 0,
        searchX: start.x,
        searchY: start.y,
        lostSightTimer: 0,
        calmTimer: 0,
      });
    }

    // Free-period teacher on F1, F2, F3
    if (fl === 'F1' || fl === 'F2' || fl === 'F3') {
      const rm = geom.rooms[Math.floor(geom.rooms.length / 2)];
      guards.push({
        id: `teacher_free_${fl}`,
        name: `Giáo Viên Trống Tiết (${fl})`,
        role: 'free_teacher',
        floor: fl,
        x: rm.x + rm.w / 2,
        y: rm.y + rm.h / 2,
        angle: 0,
        speed: 62,
        visionRange: 224,
        fovHalfRad: (80 * Math.PI) / 360,
        waypoints: [
          { x: rm.x + 80, y: rm.y + rm.h / 2 },
          { x: rm.x + rm.w - 80, y: rm.y + rm.h / 2 },
        ],
        wpIdx: 1,
        fsmState: 'PATROL',
        suspicionGrace: 0,
        stateTimer: 0,
        searchX: rm.x + rm.w / 2,
        searchY: rm.y + rm.h / 2,
        lostSightTimer: 0,
        calmTimer: 0,
      });
    }
  }

  return guards;
}

export const DAY_CLUE_SPOTS: Array<{ id: string; floor: FloorId; x: number; y: number; clueId: ClueId; label: string }> = [
  { id: 'dclue_1', floor: 'F1', x: ALL_ROOM_CENTERS.F1_31.x - 110, y: ALL_ROOM_CENTERS.F1_31.y + 70, clueId: 'class12a_diary', label: 'Sổ tay Trốn Tiết 10A1' },
  { id: 'dclue_2', floor: 'F1', x: ALL_ROOM_CENTERS.F1_01.x + 90, y: ALL_ROOM_CENTERS.F1_01.y, clueId: 'gate_desks_hint', label: 'Nét khắc Cổng Chính' },
  { id: 'dclue_3', floor: 'F2', x: ALL_ROOM_CENTERS.F2_28.x + 100, y: ALL_ROOM_CENTERS.F2_28.y, clueId: 'library_stealth_hint', label: 'Kệ sách Thư Viện' },
  { id: 'dclue_4', floor: 'F3', x: ALL_ROOM_CENTERS.F3_02.x + 90, y: ALL_ROOM_CENTERS.F3_02.y, clueId: 'principal_diary', label: 'Hồ sơ Niêm Phong F3_01' },
  { id: 'dclue_5', floor: 'B1', x: ALL_ROOM_CENTERS.B1_01.x + 90, y: ALL_ROOM_CENTERS.B1_01.y, clueId: 'b1_boss_hint', label: 'Sổ tay Kỹ Thuật B1' },
  { id: 'dclue_6', floor: 'RF', x: ALL_ROOM_CENTERS.RF_03.x + 90, y: ALL_ROOM_CENTERS.RF_03.y, clueId: 'rf_boss_hint', label: 'Nhật ký Sân Thượng' },
];

export function createDayWorldState(
  dayNumber: number,
  initialUnlockedBossIds: BossId[] = [],
  rescuedClassmates = 0,
): DayWorldState {
  const f1_31 = ALL_ROOM_CENTERS.F1_31;
  const wallsByFloor: Record<FloorId, WallRect[]> = {
    B1: buildFloorWalls('B1', true),
    F1: buildFloorWalls('F1', true),
    F2: buildFloorWalls('F2', true),
    F3: buildFloorWalls('F3', true),
    RF: buildFloorWalls('RF', true),
    VOID: buildFloorWalls('VOID', true),
  };

  const quests: DayQuestObjective[] = [
    {
      id: 'nv01',
      title: 'Khởi động Cầu Dao Chính (F1_08)',
      shortHint: 'Tới Trạm Bảo Vệ Nội Khu F1_08 đấu dây bật đèn hành lang đêm.',
      status: 'active',
      floor: 'F1',
      roomId: 'F1_08',
      targetX: ALL_ROOM_CENTERS.F1_08.x,
      targetY: ALL_ROOM_CENTERS.F1_08.y,
      targetLabel: 'Trạm Điện F1_08',
    },
    {
      id: 'nv04',
      title: 'Làm bài Toán / Caro tại Lớp 10A1',
      shortHint: 'Tương tác bàn học tại F1_31 để cộng ATK & DEF.',
      status: 'pending',
      floor: 'F1',
      roomId: 'F1_31',
      targetX: f1_31.x,
      targetY: f1_31.y,
      targetLabel: 'Lớp 10A1 (F1_31)',
    },
    {
      id: 'nv06',
      title: 'Ghé Căng-Tin lấy Sữa & Kẹo (F1_18)',
      shortHint: 'Tích trữ đồ hồi phục & đồ ăn vặt hối lộ bạn học.',
      status: 'pending',
      floor: 'F1',
      roomId: 'F1_18',
      targetX: ALL_ROOM_CENTERS.F1_18.x,
      targetY: ALL_ROOM_CENTERS.F1_18.y,
      targetLabel: 'Căng-Tin (F1_18)',
    },
    {
      id: 'nv08',
      title: 'Thư Viện 3 Tầng Kệ (F2_28)',
      shortHint: 'Lên Cầu Thang F1_42 -> F2_28 xếp 4 cuốn sách kinh điển.',
      status: 'pending',
      floor: 'F2',
      roomId: 'F2_28',
      targetX: ALL_ROOM_CENTERS.F2_28.x,
      targetY: ALL_ROOM_CENTERS.F2_28.y,
      targetLabel: 'Thư Viện (F2_28)',
    },
    {
      id: 'nv10',
      title: 'Mở Khóa Phòng Máy Chủ Server (F3_08)',
      shortHint: 'Lên Tầng 3 (F3_08) khởi động lại Router mở BOSS_44.',
      status: 'pending',
      floor: 'F3',
      roomId: 'F3_08',
      targetX: ALL_ROOM_CENTERS.F3_08.x,
      targetY: ALL_ROOM_CENTERS.F3_08.y,
      targetLabel: 'Phòng Server (F3_08)',
    },
  ];

  const f1 = FLOOR_LAYOUTS.F1;

  return {
    dayNumber,
    rescuedClassmates,
    scheduleElapsedSec: 0,
    currentFloor: 'F1',
    floorFadeTimer: 0,
    portalCooldown: 0,
    player: {
      x: f1_31.x + 20,
      y: f1_31.y + 42,
      radius: 14,
      walkDist: 0,
      facing: 1,
      crouching: false,
      sprinting: false,
      hidingInLocker: false,
      lockerHideTimer: 0,
      snacksCount: 2,
    },
    cameraX: Math.max(0, Math.min(f1.width - ARENA_WIDTH, f1_31.x - ARENA_WIDTH / 2)),
    cameraY: Math.max(0, Math.min(f1.height - ARENA_HEIGHT, f1_31.y - ARENA_HEIGHT / 2)),
    wallsByFloor,
    patrols: createDayPatrols(),
    inClass: {
      teacherX: f1_31.x + TEACHER_PATH_OFFSETS[0].dx,
      teacherY: f1_31.y + TEACHER_PATH_OFFSETS[0].dy,
      teacherAngle: TEACHER_PATH_OFFSETS[0].angle,
      teacherStepIdx: 0,
      teacherStepTimer: TEACHER_PATH_OFFSETS[0].duration,
      distractFrozenTimer: 0,
      decoyPlaced: false,
      rollCallTimer: 90,
      backDoorHoldTimer: 0,
      backDoorOpenedQuietly: false,
      backDoorAlerted: false,
    },
    noiseWaves: [],
    suspicion: 0,
    isTruant: false,
    truancyElapsed: 0,
    truancyHeatLevel: 0,
    truancyStrikes: 0,
    detentionTimer: 0,
    caughtCount: 0,
    catchGraceTimer: 0,
    powerRestored: false,
    discoveredDayClues: [],
    unlockedBossIds: [...initialUnlockedBossIds],
    activeTaskBossId: null,
    bonus: {
      unlockedBossIds: [...initialUnlockedBossIds],
      bonusConsumables: {},
      bonusMaterials: {},
    },
    quests,
    focusedQuestId: 'nv01',
    banner: `Ngày ${dayNumber} (06:45) · Bạn đang ở Lớp 10A1 (F1_31). Hãy đặt Áo Khoác Thế Thân & lên kế hoạch mở khóa phòng Boss!`,
    bannerTimer: 5.5,
    nearestPrompt: null,
  };
}

function circleIntersectsRect(cx: number, cy: number, cr: number, r: WallRect): boolean {
  const closestX = Math.max(r.x, Math.min(cx, r.x + r.w));
  const closestY = Math.max(r.y, Math.min(cy, r.y + r.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < cr * cr;
}

function moveWithWalls(x: number, y: number, r: number, dx: number, dy: number, walls: WallRect[], maxW: number, maxH: number): Vec2 {
  let nx = Math.max(44 + r, Math.min(maxW - 44 - r, x + dx));
  for (const w of walls) {
    if (circleIntersectsRect(nx, y, r, w)) {
      nx = x;
      break;
    }
  }
  let ny = Math.max(44 + r, Math.min(maxH - 44 - r, y + dy));
  for (const w of walls) {
    if (circleIntersectsRect(nx, ny, r, w)) {
      ny = y;
      break;
    }
  }
  return { x: nx, y: ny };
}

function segmentHitsWall(x1: number, y1: number, x2: number, y2: number, walls: WallRect[]): boolean {
  const steps = 12;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = x1 + (x2 - x1) * t;
    const py = y1 + (y2 - y1) * t;
    for (const w of walls) {
      if (w.kind === 'desk') continue;
      if (px >= w.x && px <= w.x + w.w && py >= w.y && py <= w.y + w.h) return true;
    }
  }
  return false;
}

function angleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

export function emitDayNoise(st: DayWorldState, floor: FloorId, x: number, y: number, maxRadius: number, color = '#38bdf8') {
  st.noiseWaves.push({ floor, x, y, radius: 10, maxRadius, life: 0.9, maxLife: 0.9, color });
  // V9 §2.1: Sound >= 15m (480px) pulls nearby Supervisors / Prefects into INVESTIGATE_SOUND
  if (maxRadius >= 15 * TILE_SIZE) {
    for (const p of st.patrols) {
      if (p.floor !== floor || p.fsmState === 'PURSUIT_ALERT') continue;
      const hearRange = maxRadius + (st.truancyHeatLevel >= 3 ? 25 * TILE_SIZE : 8 * TILE_SIZE);
      if (Math.hypot(p.x - x, p.y - y) <= hearRange) {
        p.fsmState = 'INVESTIGATE_SOUND';
        p.searchX = x;
        p.searchY = y;
        p.stateTimer = 6.0;
      }
    }
  }
}

export function isPlayerInsideRoom(st: DayWorldState, roomId: string): boolean {
  const r = FLOOR_LAYOUTS[st.currentFloor].roomById[roomId];
  if (!r) return false;
  return st.player.x >= r.x && st.player.x <= r.x + r.w && st.player.y >= r.y && st.player.y <= r.y + r.h;
}

export function switchDayFloor(st: DayWorldState, toFloor: FloorId, targetX: number, targetY: number, label: string) {
  const oldFloor = st.currentFloor;
  // Cross-floor pursuit! Supervisors in PURSUIT_ALERT follow the player through StairPortals!
  for (const p of st.patrols) {
    if (p.floor === oldFloor && p.fsmState === 'PURSUIT_ALERT') {
      p.floor = toFloor;
      p.x = targetX;
      p.y = targetY;
      p.lostSightTimer = 0;
    }
  }
  st.currentFloor = toFloor;
  st.player.x = targetX;
  st.player.y = targetY;
  st.floorFadeTimer = 0.3;
  st.portalCooldown = 0.85;
  st.banner = `Đã chuyển lên/xuống ${FLOOR_META[toFloor].label} (${label}).`;
  st.bannerTimer = 3.0;
}

export interface DayStepCallbacks {
  onOpenMinigame: (mgId: DayMinigameId, bossId?: BossId) => void;
  onShowDialogue: (msg: string) => void;
  onDiscoverClue: (clueId: ClueId) => void;
  onScheduleEnd: () => void;
}

export function stepDayWorld(
  st: DayWorldState,
  dt: number,
  heldKeys: Set<string>,
  justPressed: Set<string>,
  cb: DayStepCallbacks,
) {
  st.scheduleElapsedSec += dt;
  const sched = getScheduleAtElapsed(st.scheduleElapsedSec);
  if (sched.dismissed) {
    cb.onScheduleEnd();
    return;
  }

  if (st.bannerTimer > 0) st.bannerTimer = Math.max(0, st.bannerTimer - dt);
  if (st.catchGraceTimer > 0) st.catchGraceTimer = Math.max(0, st.catchGraceTimer - dt);
  if (st.floorFadeTimer > 0) st.floorFadeTimer = Math.max(0, st.floorFadeTimer - dt);
  if (st.portalCooldown > 0) st.portalCooldown = Math.max(0, st.portalCooldown - dt);

  // Detention lock inside F1_12 (Văn Phòng Ban Giám Thị)
  if (st.detentionTimer > 0) {
    st.detentionTimer = Math.max(0, st.detentionTimer - dt);
    if (st.detentionTimer === 0) {
      st.banner = 'Hết thời gian giam giữ 30s tại F1_12! Bạn được thả về hành lang.';
      st.bannerTimer = 3.5;
    }
    return;
  }

  const floorGeom = FLOOR_LAYOUTS[st.currentFloor];
  const walls = st.wallsByFloor[st.currentFloor];

  // Quick focus objective cycling with Tab
  if (justPressed.has('Tab')) {
    justPressed.delete('Tab');
    const pending = st.quests.filter((q) => q.status !== 'done');
    if (pending.length > 0) {
      const idx = pending.findIndex((q) => q.id === st.focusedQuestId);
      st.focusedQuestId = pending[(idx + 1) % pending.length].id;
    }
  }

  // Movement: Crouch [C] = 0.45 * SPD (0m noise), Sprint [Shift] = 1.5 * SPD (loud), Walk = 120 px/s
  let ix = 0;
  let iy = 0;
  if (heldKeys.has('KeyW') || heldKeys.has('ArrowUp')) iy -= 1;
  if (heldKeys.has('KeyS') || heldKeys.has('ArrowDown')) iy += 1;
  if (heldKeys.has('KeyA') || heldKeys.has('ArrowLeft')) ix -= 1;
  if (heldKeys.has('KeyD') || heldKeys.has('ArrowRight')) ix += 1;

  if (st.player.hidingInLocker) {
    st.player.lockerHideTimer += dt;
    // Heat Level 2 pulls player out after 10s
    if (st.truancyHeatLevel >= 2 && st.player.lockerHideTimer >= 10) {
      st.player.hidingInLocker = false;
      st.player.lockerHideTimer = 0;
      st.suspicion = Math.min(100, st.suspicion + 45);
      st.banner = 'Cấp độ 2: Sao Đỏ kiểm tra tủ locker và phát hiện bạn!';
      st.bannerTimer = 3.5;
    } else if (justPressed.has('KeyF') || justPressed.has('Space')) {
      justPressed.delete('KeyF');
      justPressed.delete('Space');
      st.player.hidingInLocker = false;
      st.player.lockerHideTimer = 0;
    }
    return;
  }

  st.player.crouching = heldKeys.has('KeyC');
  st.player.sprinting = !st.player.crouching && (heldKeys.has('ShiftLeft') || heldKeys.has('ShiftRight'));
  const speed = st.player.crouching
    ? BASE_WALK_SPEED * BASE_CROUCH_MULT
    : st.player.sprinting
      ? BASE_WALK_SPEED * BASE_SPRINT_MULT
      : BASE_WALK_SPEED;

  if (ix !== 0 || iy !== 0) {
    const len = Math.hypot(ix, iy);
    const dx = (ix / len) * speed * dt;
    const dy = (iy / len) * speed * dt;
    const oldDist = st.player.walkDist;
    const moved = moveWithWalls(st.player.x, st.player.y, st.player.radius, dx, dy, walls, floorGeom.width, floorGeom.height);
    st.player.walkDist += Math.hypot(moved.x - st.player.x, moved.y - st.player.y);
    st.player.x = moved.x;
    st.player.y = moved.y;
    if (ix !== 0) st.player.facing = ix > 0 ? 1 : -1;

    // Crouch produces 0m acoustic waves! Sprint produces loud 18m (576px) wave!
    if (!st.player.crouching && Math.floor(st.player.walkDist / 90) > Math.floor(oldDist / 90)) {
      emitDayNoise(st, st.currentFloor, st.player.x, st.player.y, st.player.sprinting ? 18 * TILE_SIZE : 8 * TILE_SIZE);
    }
  }

  // Camera follow
  const targetCamX = Math.max(0, Math.min(floorGeom.width - ARENA_WIDTH, st.player.x - ARENA_WIDTH / 2));
  const targetCamY = Math.max(0, Math.min(floorGeom.height - ARENA_HEIGHT, st.player.y - ARENA_HEIGHT / 2));
  st.cameraX += (targetCamX - st.cameraX) * Math.min(1, dt * 8);
  st.cameraY += (targetCamY - st.cameraY) * Math.min(1, dt * 8);

  // Check StairPortals (Pokémon-style discrete floor transitions)
  if (st.portalCooldown <= 0) {
    for (const p of floorGeom.portals) {
      if (st.player.x >= p.x && st.player.x <= p.x + p.w && st.player.y >= p.y && st.player.y <= p.y + p.h) {
        switchDayFloor(st, p.toFloor, p.targetX, p.targetY, p.label);
        return;
      }
    }
  }

  // IN_CLASS_STEALTH update (F1_31 Teacher Patrol & Roll Call)
  const f1_31 = ALL_ROOM_CENTERS.F1_31;
  const inHomeClass = st.currentFloor === 'F1' && isPlayerInsideRoom(st, 'F1_31');
  if (st.inClass.distractFrozenTimer > 0) {
    st.inClass.distractFrozenTimer = Math.max(0, st.inClass.distractFrozenTimer - dt);
  } else {
    st.inClass.teacherStepTimer -= dt;
    if (st.inClass.teacherStepTimer <= 0) {
      st.inClass.teacherStepIdx = (st.inClass.teacherStepIdx + 1) % TEACHER_PATH_OFFSETS.length;
      st.inClass.teacherStepTimer = TEACHER_PATH_OFFSETS[st.inClass.teacherStepIdx].duration;
    }
    const stepTarget = TEACHER_PATH_OFFSETS[st.inClass.teacherStepIdx];
    const tx = f1_31.x + stepTarget.dx;
    const ty = f1_31.y + stepTarget.dy;
    st.inClass.teacherX += (tx - st.inClass.teacherX) * Math.min(1, dt * 4);
    st.inClass.teacherY += (ty - st.inClass.teacherY) * Math.min(1, dt * 4);
    st.inClass.teacherAngle = stepTarget.angle;
  }

  // RollCallTimer (every 90s): if strict period and player left F1_31 without Decoy Dummy -> alert!
  if (sched.period.guardsStrict) {
    st.inClass.rollCallTimer -= dt;
    if (st.inClass.rollCallTimer <= 0) {
      st.inClass.rollCallTimer = 90;
      if (!inHomeClass && !st.inClass.decoyPlaced) {
        st.suspicion = Math.min(100, st.suspicion + 40);
        st.banner = 'Điểm danh giữa tiết! Bạn trốn học không đặt Áo Khoác Thế Thân — Báo động!';
        st.bannerTimer = 4.0;
      }
    }
  }

  // Teacher Vision Cone inside F1_31 (when not writing on board step 0 & not distracted)
  if (inHomeClass && sched.period.guardsStrict && st.inClass.teacherStepIdx !== 0 && st.inClass.distractFrozenTimer <= 0 && !st.player.crouching) {
    const d = Math.hypot(st.player.x - st.inClass.teacherX, st.player.y - st.inClass.teacherY);
    const aToP = Math.atan2(st.player.y - st.inClass.teacherY, st.player.x - st.inClass.teacherX);
    if (d <= 224 && angleDiff(aToP, st.inClass.teacherAngle) <= (95 * Math.PI) / 360) {
      st.suspicion = Math.min(100, st.suspicion + dt * 35);
    }
  }

  // Truancy state & 45s Heat Escalation
  st.isTruant = sched.period.guardsStrict && !inHomeClass;
  if (st.isTruant) {
    st.truancyElapsed += dt;
    st.truancyHeatLevel = st.truancyElapsed >= 90 ? 3 : st.truancyElapsed >= 45 ? 2 : 1;
  } else if (!sched.period.guardsStrict) {
    st.truancyElapsed = Math.max(0, st.truancyElapsed - dt * 2);
    st.truancyHeatLevel = 0;
  }

  // Update noise waves
  for (let i = st.noiseWaves.length - 1; i >= 0; i--) {
    const w = st.noiseWaves[i];
    w.life -= dt;
    w.radius = w.maxRadius * (1 - w.life / w.maxLife);
    if (w.life <= 0) st.noiseWaves.splice(i, 1);
  }

  // Update 5-State FSM Patrols on current floor (and pursue across floors!)
  let anyChasing = false;
  for (const p of st.patrols) {
    if (p.calmTimer > 0) p.calmTimer = Math.max(0, p.calmTimer - dt);
    if (p.floor !== st.currentFloor) continue;

    const heatSpeedBoost = st.truancyHeatLevel >= 3 && p.role === 'supervisor' ? 1.2 : 1.0;
    const distToPlayer = Math.hypot(st.player.x - p.x, st.player.y - p.y);
    const angleToPlayer = Math.atan2(st.player.y - p.y, st.player.x - p.x);
    const canSee =
      st.catchGraceTimer <= 0 &&
      p.calmTimer <= 0 &&
      !st.player.hidingInLocker &&
      distToPlayer <= p.visionRange &&
      angleDiff(angleToPlayer, p.angle) <= p.fovHalfRad &&
      !segmentHitsWall(p.x, p.y, st.player.x, st.player.y, walls);

    if (canSee && (st.isTruant || st.suspicion >= 30 || p.fsmState === 'PURSUIT_ALERT')) {
      if (p.fsmState !== 'PURSUIT_ALERT') {
        if (st.player.crouching && p.fsmState !== 'SUSPICIOUS') {
          p.fsmState = 'SUSPICIOUS';
          p.suspicionGrace = 0.8; // V9 §2.1: 0.8s Lock-on Grace Period
        } else if (p.fsmState === 'SUSPICIOUS') {
          p.suspicionGrace -= dt;
          if (p.suspicionGrace <= 0) {
            p.fsmState = 'PURSUIT_ALERT';
            emitDayNoise(st, st.currentFloor, p.x, p.y, 40 * TILE_SIZE, '#ef4444');
          }
        } else {
          p.fsmState = 'PURSUIT_ALERT';
          emitDayNoise(st, st.currentFloor, p.x, p.y, 40 * TILE_SIZE, '#ef4444');
        }
      }
      p.lostSightTimer = 0;
      p.searchX = st.player.x;
      p.searchY = st.player.y;
    }

    let targetX = p.x;
    let targetY = p.y;
    let moveSpd = 70 * heatSpeedBoost;

    if (p.fsmState === 'PURSUIT_ALERT') {
      anyChasing = true;
      moveSpd = (p.role === 'supervisor' ? 260 : 210) * heatSpeedBoost; // V9 §2.1: 260 px/s
      targetX = st.player.x;
      targetY = st.player.y;

      if (!canSee) {
        p.lostSightTimer += dt;
        if (p.lostSightTimer >= 3.2 && distToPlayer <= 5 * TILE_SIZE) {
          p.fsmState = 'SEARCH_HIDING_SPOTS';
          p.stateTimer = 25;
        } else if (p.lostSightTimer >= 6.0) {
          p.fsmState = 'SEARCH_HIDING_SPOTS';
          p.stateTimer = 15;
        }
      }

      if (distToPlayer <= guardRadius(p) + 26 && st.catchGraceTimer <= 0) {
        handleGuardCatch(st, p, cb);
        return;
      }
    } else if (p.fsmState === 'INVESTIGATE_SOUND') {
      moveSpd = 110 * heatSpeedBoost;
      targetX = p.searchX;
      targetY = p.searchY;
      p.stateTimer -= dt;
      if (p.stateTimer <= 0 || Math.hypot(targetX - p.x, targetY - p.y) < 18) {
        p.fsmState = 'PATROL';
      }
    } else if (p.fsmState === 'SUSPICIOUS') {
      moveSpd = 85;
      targetX = st.player.x;
      targetY = st.player.y;
      if (!canSee) p.fsmState = 'PATROL';
    } else if (p.fsmState === 'SEARCH_HIDING_SPOTS') {
      moveSpd = 95;
      targetX = p.searchX;
      targetY = p.searchY;
      p.stateTimer -= dt;
      if (p.stateTimer <= 0) p.fsmState = 'PATROL';
    } else {
      const wp = p.waypoints[p.wpIdx];
      targetX = wp.x;
      targetY = wp.y;
      if (Math.hypot(targetX - p.x, targetY - p.y) < 18) {
        p.wpIdx = (p.wpIdx + 1) % p.waypoints.length;
      }
    }

    const dx = targetX - p.x;
    const dy = targetY - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 2) {
      p.angle = Math.atan2(dy, dx);
      const stepDist = Math.min(d, moveSpd * dt);
      const moved = moveWithWalls(
        p.x,
        p.y,
        14,
        (dx / d) * stepDist,
        (dy / d) * stepDist,
        walls,
        floorGeom.width,
        floorGeom.height,
      );
      p.x = moved.x;
      p.y = moved.y;
    }
  }

  if (!anyChasing && st.suspicion > 0) {
    st.suspicion = Math.max(0, st.suspicion - dt * 6);
  }

  // Nearest Prompt resolution
  st.nearestPrompt = null;
  const px = st.player.x;
  const py = st.player.y;

  // BackDoor of F1_31 (Hold 1.2s quiet vs Tap loud slam)
  const r10a1 = FLOOR_LAYOUTS.F1.roomById.F1_31;
  if (st.currentFloor === 'F1' && Math.hypot(px - r10a1.x, py - (r10a1.y + 150)) < 68) {
    st.nearestPrompt = {
      label: `Cửa Sau Lén Lút: GIỮ [F/M2] 1.2s mở êm (${Math.min(100, Math.round((st.inClass.backDoorHoldTimer / 1.2) * 100))}%)`,
      kind: 'backdoor_hold',
    };
    const holding = heldKeys.has('KeyF') || heldKeys.has('MouseRight');
    if (holding) {
      st.inClass.backDoorHoldTimer += dt;
      if (st.inClass.backDoorHoldTimer >= 1.2 && !st.inClass.backDoorOpenedQuietly) {
        st.inClass.backDoorOpenedQuietly = true;
        st.banner = 'Mở Cửa Sau êm ái (0m tiếng ồn)! Đã trốn khỏi Lớp 10A1 thành công!';
        st.bannerTimer = 3.5;
      }
    } else if (st.inClass.backDoorHoldTimer > 0 && st.inClass.backDoorHoldTimer < 1.0 && !st.inClass.backDoorOpenedQuietly) {
      // Tapped F instead of holding! Loud slam 12m!
      st.inClass.backDoorHoldTimer = 0;
      emitDayNoise(st, 'F1', r10a1.x, r10a1.y + 150, 12 * TILE_SIZE, '#f43f5e');
      st.suspicion = Math.min(100, st.suspicion + 35);
      st.banner = 'Đóng sầm Cửa Sau (12m sóng âm)! Giáo viên chú ý!';
      st.bannerTimer = 3.0;
    }
    return;
  } else {
    st.inClass.backDoorHoldTimer = 0;
  }

  // Class 10A1 Decoy Dummy & Distraction Quest
  if (st.currentFloor === 'F1' && Math.hypot(px - (f1_31.x - 80), py - (f1_31.y + 40)) < 60 && !st.inClass.decoyPlaced) {
    st.nearestPrompt = { label: 'Đặt Áo Khoác Thế Thân tại bàn [F]', kind: 'decoy_desk' };
  } else if (
    st.currentFloor === 'F1' &&
    Math.hypot(px - (f1_31.x + 80), py - (f1_31.y + 40)) < 60 &&
    st.player.snacksCount > 0 &&
    st.inClass.distractFrozenTimer <= 0
  ) {
    st.nearestPrompt = { label: `Hối lộ bạn học Đồ ăn vặt (${st.player.snacksCount}) làm rơi hộp bút [F]`, kind: 'distract_classmate' };
  }

  // Locker Hiding spots on current floor
  if (!st.nearestPrompt) {
    for (const hs of floorGeom.hidingSpots) {
      if (Math.hypot(px - hs.x, py - hs.y) < 52) {
        st.nearestPrompt = { label: `Trốn vào ${hs.label} [F]`, kind: 'locker_hide' };
        break;
      }
    }
  }

  // Room Task / Boss Unlock Node in whichever room player is standing inside
  if (!st.nearestPrompt) {
    const currentRoom = floorGeom.rooms.find((r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
    if (currentRoom) {
      const spec = ROOM_SPEC_BY_ID[currentRoom.id];
      const cx = currentRoom.x + currentRoom.w / 2;
      const cy = currentRoom.y + currentRoom.h / 2;
      if (Math.hypot(px - cx, py - cy) < 95) {
        if (spec?.isPrincipal) {
          st.nearestPrompt = { label: 'Quan sát 4 Xiềng Xích Văn Phòng Hiệu Trưởng [F]', kind: 'principal_observe', roomId: currentRoom.id };
        } else if (currentRoom.id === 'F1_08' && !st.powerRestored) {
          st.nearestPrompt = { label: 'Kích hoạt Cầu Dao Điện Toàn Trường (F1_08) [F]', kind: 'nv01_electric', roomId: currentRoom.id };
        } else if (currentRoom.id === 'F1_31') {
          st.nearestPrompt = { label: 'Làm bài Toán / Caro Lớp 10A1 [F]', kind: 'nv04_board', roomId: currentRoom.id };
        } else if (currentRoom.id === 'F1_18') {
          st.nearestPrompt = { label: 'Mua Sữa & Kẹo Căng-Tin (F1_18) [F]', kind: 'nv06_canteen', roomId: currentRoom.id };
        } else if (currentRoom.id === 'F2_28' && !st.unlockedBossIds.includes('BOSS_36')) {
          st.nearestPrompt = { label: 'Xếp 4 Sách Kinh Điển Kệ Số 3 (F2_28) [F]', kind: 'nv08_library', roomId: currentRoom.id, bossId: 'BOSS_36' };
        } else if (currentRoom.id === 'F3_08' && !st.unlockedBossIds.includes('BOSS_44')) {
          st.nearestPrompt = { label: 'Khởi động lại Router Server (F3_08) [F]', kind: 'nv10_tech', roomId: currentRoom.id, bossId: 'BOSS_44' };
        } else if (currentRoom.bossRoom && !st.unlockedBossIds.includes(currentRoom.bossRoom)) {
          const bossMeta = BOSS_CATALOG[currentRoom.bossRoom];
          st.nearestPrompt = {
            label: `Mở khóa ${currentRoom.bossRoom}: ${bossMeta.dayUnlockTask} [F]`,
            kind: 'room_boss_unlock',
            bossId: currentRoom.bossRoom,
            roomId: currentRoom.id,
          };
        }
      }
    }
  }

  // Clue spots on current floor
  if (!st.nearestPrompt) {
    for (const cs of DAY_CLUE_SPOTS) {
      if (cs.floor === st.currentFloor && !st.discoveredDayClues.includes(cs.clueId) && Math.hypot(px - cs.x, py - cs.y) < 58) {
        st.nearestPrompt = { label: `Đọc ${cs.label} [F]`, kind: 'clue_note', clueId: cs.clueId };
        break;
      }
    }
  }

  // Handle Interact [F]
  if (justPressed.has('KeyF') && st.nearestPrompt) {
    justPressed.delete('KeyF');
    const np = st.nearestPrompt;
    if (np.kind === 'decoy_desk') {
      st.inClass.decoyPlaced = true;
      st.banner = 'Đã đặt Áo Khoác Thế Thân! Giáo viên điểm danh sẽ không phát hiện trong 90s.';
      st.bannerTimer = 3.5;
    } else if (np.kind === 'distract_classmate') {
      st.player.snacksCount--;
      st.inClass.distractFrozenTimer = 4.5;
      st.banner = 'Bạn học đánh rơi hộp bút kim loại! Giáo viên quay nhìn chỗ khác 4.5s!';
      st.bannerTimer = 3.5;
    } else if (np.kind === 'locker_hide') {
      st.player.hidingInLocker = true;
      st.player.lockerHideTimer = 0;
      st.banner = 'Đang trốn trong Tủ Locker! Nhấn [F] hoặc [Space] để bước ra.';
      st.bannerTimer = 3.0;
    } else if (np.kind === 'principal_observe') {
      cb.onShowDialogue('Văn Phòng Hiệu Trưởng (F3_01) bị niêm phong bằng 4 sợi xiềng xích năng lượng Hư Vô. Khe nứt VOID_01 nằm ở vách tường giáp Phòng Bí Thư (F3_02)!');
    } else if (np.kind === 'nv01_electric') {
      cb.onOpenMinigame('nv01_breaker');
    } else if (np.kind === 'nv04_board') {
      cb.onOpenMinigame('nv04_caro');
    } else if (np.kind === 'nv06_canteen') {
      cb.onOpenMinigame('nv06_canteen');
    } else if (np.kind === 'nv08_library') {
      st.activeTaskBossId = np.bossId ?? null;
      cb.onOpenMinigame('nv08_library', np.bossId);
    } else if (np.kind === 'nv10_tech') {
      st.activeTaskBossId = np.bossId ?? null;
      cb.onOpenMinigame('nv10_tech', np.bossId);
    } else if (np.kind === 'room_boss_unlock' && np.bossId) {
      st.activeTaskBossId = np.bossId;
      cb.onOpenMinigame('room_unlock_task', np.bossId);
    } else if (np.kind === 'clue_note' && np.clueId) {
      st.discoveredDayClues.push(np.clueId);
      cb.onDiscoverClue(np.clueId);
      st.banner = 'Đã ghi nhận manh mối mới vào Sổ Tay!';
      st.bannerTimer = 3.0;
    }
  }
}

function guardRadius(_g: PatrolGuard): number {
  return 16;
}

export function isPointInVisionCone(
  originX: number,
  originY: number,
  facingAngle: number,
  fovHalfRad: number,
  range: number,
  px: number,
  py: number,
): boolean {
  const dx = px - originX;
  const dy = py - originY;
  const dist = Math.hypot(dx, dy);
  if (dist > range) return false;
  if (dist < 4) return true;
  return angleDiff(Math.atan2(dy, dx), facingAngle) <= fovHalfRad;
}

function handleGuardCatch(st: DayWorldState, g: PatrolGuard, cb: DayStepCallbacks) {
  st.caughtCount++;
  st.catchGraceTimer = 3.0;
  g.fsmState = 'PATROL';
  g.calmTimer = 4.0;
  const f1_31 = ALL_ROOM_CENTERS.F1_31;

  if (g.role === 'free_teacher') {
    cb.onOpenMinigame('pop_quiz_battle');
    return;
  }

  if (g.role === 'supervisor') {
    // V9 §2.3: Supervisor catch -> -25 INT, -10 DEF, escort to F1_12 & lock 30s!
    st.bonus.startIntPenalty = (st.bonus.startIntPenalty ?? 0) + 25;
    st.bonus.defFlat = (st.bonus.defFlat ?? 0) - 10;
    const f1_12 = ALL_ROOM_CENTERS.F1_12;
    st.currentFloor = 'F1';
    st.player.x = f1_12.x;
    st.player.y = f1_12.y;
    st.detentionTimer = 30;
    st.banner = 'BỊ GIÁM THỊ BẮT! -25 INT, -10 DEF · Bị giam tại Văn Phòng Ban Giám Thị (F1_12) 30 giây!';
    st.bannerTimer = 5.0;
    return;
  }

  // Red Prefect catch -> -15 INT, +1 strike, return to F1_31 seat; 3 strikes = -60s TIME!
  st.bonus.startIntPenalty = (st.bonus.startIntPenalty ?? 0) + 15;
  st.truancyStrikes++;
  st.bonus.truancyStrikes = st.truancyStrikes;
  if (st.truancyStrikes >= 3) {
    st.bonus.nightTimePenaltySec = (st.bonus.nightTimePenaltySec ?? 0) + 60;
  }
  st.currentFloor = 'F1';
  st.player.x = f1_31.x + 20;
  st.player.y = f1_31.y + 42;
  st.banner =
    st.truancyStrikes >= 3
      ? 'Bị Sao Đỏ ghi đủ 3 lỗi Sổ Đầu Bài! Phạt lao động cuối ngày: -60s TIME ban đêm!'
      : `Bị Sao Đỏ bắt (${st.truancyStrikes}/3 lỗi Sổ Đầu Bài): -15 INT & áp giải về Lớp 10A1!`;
  st.bannerTimer = 4.5;
}

export function applyMinigameResult(
  st: DayWorldState,
  mgId: DayMinigameId,
  success: boolean,
  choice?: string,
  bossId?: BossId | null,
) {
  const markQuestDone = (id: DayQuestObjective['id']) => {
    const q = st.quests.find((x) => x.id === id);
    if (q) q.status = 'done';
  };

  if (mgId === 'nv01_breaker' && success) {
    st.powerRestored = true;
    st.bonus.powerRestored = true;
    markQuestDone('nv01');
    st.banner = 'Đã bật Cầu Dao Tổng F1! Đêm nay hành lang sẽ sáng rõ hơn!';
    st.bannerTimer = 4.0;
  } else if (mgId === 'nv04_caro' && success) {
    st.bonus.atkPct = (st.bonus.atkPct ?? 0) + 0.12;
    st.bonus.defFlat = (st.bonus.defFlat ?? 0) + 5;
    markQuestDone('nv04');
    st.banner = 'Thắng Caro Toán Học! +12% ATK & +5 DEF cho đêm nay!';
    st.bannerTimer = 3.5;
  } else if (mgId === 'nv06_canteen' && success) {
    const item = choice === 'mint_candy' ? 'mint_candy' : 'milk_box';
    st.bonus.bonusConsumables = st.bonus.bonusConsumables ?? {};
    st.bonus.bonusConsumables[item] = (st.bonus.bonusConsumables[item] ?? 0) + 1;
    st.player.snacksCount++;
    markQuestDone('nv06');
    st.banner = `Đã nhận ${item === 'milk_box' ? 'Hộp Sữa (+50 HP)' : 'Kẹo Bạc Hà (+30 INT)'} & +1 Đồ ăn vặt!`;
    st.bannerTimer = 3.5;
  } else if (mgId === 'nv08_library' && success) {
    if (!st.unlockedBossIds.includes('BOSS_36')) st.unlockedBossIds.push('BOSS_36');
    st.bonus.unlockedBossIds = [...st.unlockedBossIds];
    markQuestDone('nv08');
    st.banner = 'Xếp đúng 4 sách kinh điển! Đã mở khóa phong ấn BOSS_36 (Thủ Thư Câm Lặng)!';
    st.bannerTimer = 4.0;
  } else if (mgId === 'nv10_tech' && success) {
    if (!st.unlockedBossIds.includes('BOSS_44')) st.unlockedBossIds.push('BOSS_44');
    st.bonus.unlockedBossIds = [...st.unlockedBossIds];
    markQuestDone('nv10');
    st.banner = 'Khởi động lại Router Server! Đã mở khóa phong ấn BOSS_44 (Quản Trị Mạng)!';
    st.bannerTimer = 4.0;
  } else if (mgId === 'room_unlock_task' && success && (bossId || st.activeTaskBossId)) {
    const bid = (bossId || st.activeTaskBossId)!;
    if (!st.unlockedBossIds.includes(bid)) st.unlockedBossIds.push(bid);
    st.bonus.unlockedBossIds = [...st.unlockedBossIds];
    st.activeTaskBossId = null;
    st.banner = `Hoàn thành nhiệm vụ phòng! Đã mở khóa ${bid}: ${BOSS_CATALOG[bid].name}!`;
    st.bannerTimer = 4.0;
  } else if (mgId === 'pop_quiz_battle') {
    if (success) {
      st.bonus.intFlat = (st.bonus.intFlat ?? 0) + 10;
      st.banner = 'Trả lời chuẩn 3 câu Pop Quiz trong 10s! Giáo Viên cho qua & +10 INT!';
    } else {
      const f1_31 = ALL_ROOM_CENTERS.F1_31;
      st.bonus.startIntPenalty = (st.bonus.startIntPenalty ?? 0) + 20;
      st.currentFloor = 'F1';
      st.player.x = f1_31.x + 20;
      st.player.y = f1_31.y + 42;
      st.banner = 'Trượt Pop Quiz! -20 INT & bị đưa về Lớp 10A1!';
    }
    st.bannerTimer = 4.0;
  }
}

export function renderDayWorld(
  ctx: CanvasRenderingContext2D,
  st: DayWorldState,
  characterId: CharacterId,
  unlockedPets: PetId[],
) {
  const geom = FLOOR_LAYOUTS[st.currentFloor];
  const walls = st.wallsByFloor[st.currentFloor];

  ctx.save();
  ctx.fillStyle = '#0c1322';
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

  ctx.translate(-st.cameraX, -st.cameraY);

  // Corridors (Frustum culled)
  for (const c of geom.corridorRects) {
    if (
      c.x + c.w < st.cameraX - 40 ||
      c.x > st.cameraX + ARENA_WIDTH + 40 ||
      c.y + c.h < st.cameraY - 40 ||
      c.y > st.cameraY + ARENA_HEIGHT + 40
    ) {
      continue;
    }
    ctx.fillStyle = st.currentFloor === 'B1' ? '#1e293b' : st.currentFloor === 'RF' ? '#334155' : '#cbd5e1';
    ctx.fillRect(c.x, c.y, c.w, c.h);
  }

  // Rooms
  for (const r of geom.rooms) {
    if (
      r.x + r.w < st.cameraX - 60 ||
      r.x > st.cameraX + ARENA_WIDTH + 60 ||
      r.y + r.h < st.cameraY - 60 ||
      r.y > st.cameraY + ARENA_HEIGHT + 60
    ) {
      continue;
    }
    ctx.fillStyle =
      r.floorKind === 'principal'
        ? '#3b0764'
        : r.floorKind === 'med'
          ? '#dcfce7'
          : r.floorKind === 'library'
            ? '#fef3c7'
            : r.floorKind === 'basement'
              ? '#334155'
              : '#f1f5f9';
    ctx.fillRect(r.x, r.y, r.w, r.h);

    ctx.fillStyle = r.floorKind === 'principal' || r.floorKind === 'basement' ? '#e2e8f0' : '#0f172a';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${r.id} · ${r.name}`, r.x + r.w / 2, r.y + 38);

    if (r.bossRoom) {
      const unlocked = st.unlockedBossIds.includes(r.bossRoom);
      ctx.fillStyle = unlocked ? '#059669' : '#d97706';
      ctx.font = '11px monospace';
      ctx.fillText(
        unlocked ? `✓ Đã mở khóa ${r.bossRoom}` : `🔑 Nhiệm vụ mở khóa ${r.bossRoom} [F]`,
        r.x + r.w / 2,
        r.y + r.h / 2 - 22,
      );
    }
  }

  // StairPortals
  for (const p of geom.portals) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(p.label, p.x + p.w / 2, p.y - 6);
  }

  // Walls & Furniture
  for (const w of walls) {
    if (
      w.x + w.w < st.cameraX - 40 ||
      w.x > st.cameraX + ARENA_WIDTH + 40 ||
      w.y + w.h < st.cameraY - 40 ||
      w.y > st.cameraY + ARENA_HEIGHT + 40
    ) {
      continue;
    }
    ctx.fillStyle =
      w.kind === 'sealed_door'
        ? '#7e22ce'
        : w.kind === 'bookshelf'
          ? '#78350f'
          : w.kind === 'desk'
            ? '#b45309'
            : w.kind === 'locker'
              ? '#0284c7'
              : '#334155';
    ctx.fillRect(w.x, w.y, w.w, w.h);
  }

  // F1_31 Teacher Vision Cone & Decoy Dummy
  if (st.currentFloor === 'F1') {
    const f1_31 = ALL_ROOM_CENTERS.F1_31;
    if (st.inClass.decoyPlaced) {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(f1_31.x - 90, f1_31.y + 30, 20, 20);
      ctx.fillStyle = '#0f172a';
      ctx.font = '10px monospace';
      ctx.fillText('Áo thế thân', f1_31.x - 80, f1_31.y + 24);
    }

    if (st.inClass.teacherStepIdx !== 0 && st.inClass.distractFrozenTimer <= 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
      ctx.beginPath();
      ctx.moveTo(st.inClass.teacherX, st.inClass.teacherY);
      ctx.arc(st.inClass.teacherX, st.inClass.teacherY, 224, st.inClass.teacherAngle - (95 * Math.PI) / 360, st.inClass.teacherAngle + (95 * Math.PI) / 360);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(st.inClass.teacherX, st.inClass.teacherY, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(st.inClass.teacherStepIdx === 0 ? 'GV (Quay bảng)' : 'GV (Tuần tra)', st.inClass.teacherX, st.inClass.teacherY + 27);
  }

  // Acoustic Noise Waves
  for (const w of st.noiseWaves) {
    if (w.floor !== st.currentFloor) continue;
    ctx.strokeStyle = w.color ?? '#38bdf8';
    ctx.globalAlpha = Math.max(0, w.life / w.maxLife);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Patrol Guards + Vision Cones
  for (const g of st.patrols) {
    if (g.floor !== st.currentFloor) continue;
    const coneColor =
      g.fsmState === 'PURSUIT_ALERT'
        ? 'rgba(239,68,68,0.32)'
        : g.fsmState === 'SUSPICIOUS' || g.fsmState === 'INVESTIGATE_SOUND'
          ? 'rgba(245,158,11,0.28)'
          : 'rgba(251,191,36,0.18)';
    ctx.fillStyle = coneColor;
    ctx.beginPath();
    ctx.moveTo(g.x, g.y);
    ctx.arc(g.x, g.y, g.visionRange, g.angle - g.fovHalfRad, g.angle + g.fovHalfRad);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = g.role === 'supervisor' ? '#e11d48' : g.role === 'free_teacher' ? '#9333ea' : '#f59e0b';
    ctx.beginPath();
    ctx.arc(g.x, g.y, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${g.name} [${g.fsmState}]`, g.x, g.y - 20);
  }

  // Player
  if (!st.player.hidingInLocker) {
    const sprite = pixelAtlas.getCharacter(characterId, Math.floor(st.player.walkDist / 26) % 2);
    ctx.drawImage(sprite, st.player.x - 18, st.player.y - (st.player.crouching ? 12 : 18), 36, st.player.crouching ? 26 : 36);
    if (unlockedPets.length > 0) {
      const ps = pixelAtlas.getPet(unlockedPets[0]);
      ctx.drawImage(ps, st.player.x - 32, st.player.y - 6, 20, 20);
    }
  }

  ctx.restore();

  // 0.3s Fade-to-Black overlay during StairPortal transitions
  if (st.floorFadeTimer > 0) {
    ctx.fillStyle = `rgba(0,0,0,${Math.min(1, st.floorFadeTimer / 0.3)})`;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  }
}
