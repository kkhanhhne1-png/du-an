import { BOSS_CATALOG, REGIONAL_BOSS_IDS } from './bosses';
import { ROOMS_BY_FLOOR, ROOM_SPEC_BY_ID } from './rooms168';
import type {
  BossId,
  ClueId,
  FloorHazard,
  FloorId,
  NonExistentKey,
  RoomRect,
  RoomSpec168,
  StairPortal,
  Vec2,
  WallRect,
  WorldInteractable,
} from './types';

export const TILE_SIZE = 32; // V9 §1.1: 1 Tile = 32x32 px
export const ROOM_W = 448; // 14 tiles
export const ROOM_H = 320; // 10 tiles
export const CORR_W = 160; // 5 tiles wide corridors
export const MARGIN = 128; // 4 tiles outer perimeter corridor
export const DOOR_W = 128; // 4 tiles doorway

export const VOID_ARENA = {
  x: 160,
  y: 120,
  w: 960,
  h: 608,
};

export interface FloorGeometry {
  floor: FloorId;
  width: number;
  height: number;
  rooms: RoomRect[];
  roomById: Record<string, RoomRect>;
  roomCenters: Record<string, Vec2>;
  corridorRects: Array<{ id: string; name: string; x: number; y: number; w: number; h: number }>;
  lamps: Array<{ x: number; y: number; radius: number }>;
  portals: StairPortal[];
  baseWalls: WallRect[];
  doorways: Array<{
    roomId: string;
    bossId?: BossId;
    isPrincipal?: boolean;
    x: number;
    y: number;
    w: number;
    h: number;
    orientation: 'h' | 'v';
  }>;
  hidingSpots: Array<{ id: string; x: number; y: number; label: string }>;
  patrolWaypoints: Vec2[][];
}

function classifyFloorKind(spec: RoomSpec168): RoomRect['floorKind'] {
  if (spec.isPrincipal) return 'principal';
  if (spec.floor === 'B1') return 'basement';
  if (spec.floor === 'RF') return 'roof';
  if (spec.id === 'F1_01' || spec.id === 'F1_02' || spec.id === 'F1_03') return 'gate';
  if (spec.id === 'F1_14' || spec.id === 'F2_11') return 'med';
  if (spec.wing.includes('Căng-Tin')) return 'canteen';
  if (spec.wing.includes('Hành Chính')) return 'admin';
  if (spec.wing.includes('Thư Viện')) return 'library';
  if (spec.wing.includes('Tin Học')) return 'it';
  if (spec.name.includes('Vệ Sinh')) return 'wc';
  if (spec.wing.includes('Thể Chất') || spec.name.includes('Gym') || spec.name.includes('Bóng Chuyền')) return 'sports';
  if (spec.name.includes('Thí Nghiệm') || spec.name.includes('Hóa Chất') || spec.name.includes('Vườn')) return 'lab';
  if (spec.name.includes('Mỹ Thuật') || spec.name.includes('Âm Nhạc') || spec.name.includes('Tranh')) return 'art';
  if (spec.name.includes('Xưởng') || spec.name.includes('Điện Tử') || spec.name.includes('Cơ Khí')) return 'tech';
  return 'class';
}

function getFloorGridCols(floor: Exclude<FloorId, 'VOID'>): number {
  if (floor === 'B1' || floor === 'RF') return 4;
  if (floor === 'F3') return 6;
  return 8; // F1 (56 = 7x8), F2 (48 = 6x8)
}

function buildDiscreteFloor(floor: Exclude<FloorId, 'VOID'>): FloorGeometry {
  const specs = ROOMS_BY_FLOOR[floor];
  const cols = getFloorGridCols(floor);
  const rows = Math.ceil(specs.length / cols);
  const halfCols = cols / 2;
  const pairCount = Math.ceil(rows / 2);

  const width = MARGIN * 2 + cols * ROOM_W + CORR_W;
  const height = MARGIN * 2 + rows * ROOM_H + pairCount * CORR_W;

  const rooms: RoomRect[] = [];
  const roomById: Record<string, RoomRect> = {};
  const roomCenters: Record<string, Vec2> = {};
  const baseWalls: WallRect[] = [];
  const doorways: FloorGeometry['doorways'] = [];
  const hidingSpots: FloorGeometry['hidingSpots'] = [];
  const corridorRects: FloorGeometry['corridorRects'] = [];
  const lamps: Array<{ x: number; y: number; radius: number }> = [];

  // Outer floor boundary walls (thickness 40px)
  baseWalls.push(
    { x: 0, y: 0, w: width, h: 40, kind: 'wall' },
    { x: 0, y: height - 40, w: width, h: 40, kind: 'wall' },
    { x: 0, y: 40, w: 40, h: height - 80, kind: 'wall' },
    { x: width - 40, y: 40, w: 40, h: height - 80, kind: 'wall' },
  );

  // Spine vertical corridor X
  const spineX = MARGIN + halfCols * ROOM_W;
  corridorRects.push(
    { id: `${floor}_corr_west`, name: `Hành Lang Tây (${floor})`, x: 40, y: 40, w: MARGIN - 40, h: height - 80 },
    { id: `${floor}_corr_east`, name: `Hành Lang Đông (${floor})`, x: width - MARGIN, y: 40, w: MARGIN - 40, h: height - 80 },
    { id: `${floor}_corr_spine`, name: `Trục Hành Lang Giữa (${floor})`, x: spineX, y: 40, w: CORR_W, h: height - 80 },
  );

  // Horizontal corridors for each double-row pair
  for (let p = 0; p < pairCount; p++) {
    const corrY = MARGIN + p * (ROOM_H * 2 + CORR_W) + ROOM_H;
    corridorRects.push({
      id: `${floor}_corr_row_${p}`,
      name: `Hành Lang Tầng ${floor} (Dãy ${p + 1})`,
      x: 40,
      y: corrY,
      w: width - 80,
      h: CORR_W,
    });

    // Place lamps and corridor lockers along every horizontal corridor
    for (let lx = MARGIN + 224; lx < width - MARGIN; lx += ROOM_W * 2) {
      lamps.push({ x: lx, y: corrY + CORR_W / 2, radius: 220 });
    }
    const lockerX = spineX + 20;
    const lockerY = corrY + 12;
    baseWalls.push({ x: lockerX, y: lockerY, w: 40, h: 28, kind: 'locker', label: 'Tủ Locker (Ẩn nấp)' });
    hidingSpots.push({ id: `hide_${floor}_${p}`, x: lockerX + 20, y: lockerY + 42, label: `Tủ ẩn nấp ${floor}-${p + 1}` });
  }

  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    const row = Math.floor(i / cols);
    const col = i % cols;
    const pairIdx = Math.floor(row / 2);
    const isTopOfPair = row % 2 === 0;

    const x = MARGIN + col * ROOM_W + (col >= halfCols ? CORR_W : 0);
    const y = MARGIN + pairIdx * (ROOM_H * 2 + CORR_W) + (isTopOfPair ? 0 : ROOM_H + CORR_W);

    const floorKind = classifyFloorKind(spec);
    const roomRect: RoomRect = {
      id: spec.id,
      floor,
      name: spec.name,
      wing: spec.wing,
      x,
      y,
      w: ROOM_W,
      h: ROOM_H,
      floorKind,
      bossRoom: spec.bossId,
      propsDesc: spec.propsDesc,
      dayTaskDesc: spec.dayTaskDesc,
      nightDesc: spec.nightDesc,
    };
    rooms.push(roomRect);
    roomById[spec.id] = roomRect;
    roomCenters[spec.id] = { x: x + ROOM_W / 2, y: y + ROOM_H / 2 };

    const wallT = 20;
    const doorLeft = x + ROOM_W / 2 - DOOR_W / 2;
    const doorRight = doorLeft + DOOR_W;

    // Left & Right walls (with optional Back Door on West/East for Home Class F1_31!)
    if (spec.isHomeClass) {
      // Class 10A1 gets a Back Door facing the nearby corridor/neighbor opening on the West or East side
      baseWalls.push({ x, y, w: wallT, h: 100, kind: 'wall' });
      baseWalls.push({ x, y: y + 200, w: wallT, h: ROOM_H - 200, kind: 'wall' });
      baseWalls.push({ x: x + ROOM_W - wallT, y, w: wallT, h: ROOM_H, kind: 'wall' });
    } else {
      baseWalls.push({ x, y, w: wallT, h: ROOM_H, kind: 'wall' });
      baseWalls.push({ x: x + ROOM_W - wallT, y, w: wallT, h: ROOM_H, kind: 'wall' });
    }

    if (isTopOfPair) {
      // Top wall solid, bottom wall has doorway into corridor!
      baseWalls.push({ x, y, w: ROOM_W, h: wallT, kind: 'wall' });
      baseWalls.push({ x, y: y + ROOM_H - wallT, w: doorLeft - x, h: wallT, kind: 'wall' });
      baseWalls.push({ x: doorRight, y: y + ROOM_H - wallT, w: x + ROOM_W - doorRight, h: wallT, kind: 'wall' });
      doorways.push({
        roomId: spec.id,
        bossId: spec.bossId,
        isPrincipal: spec.isPrincipal,
        x: doorLeft,
        y: y + ROOM_H - wallT,
        w: DOOR_W,
        h: wallT,
        orientation: 'h',
      });
    } else {
      // Top wall has doorway into corridor, bottom wall solid!
      baseWalls.push({ x, y, w: doorLeft - x, h: wallT, kind: 'wall' });
      baseWalls.push({ x: doorRight, y, w: x + ROOM_W - doorRight, h: wallT, kind: 'wall' });
      baseWalls.push({ x, y: y + ROOM_H - wallT, w: ROOM_W, h: wallT, kind: 'wall' });
      doorways.push({
        roomId: spec.id,
        bossId: spec.bossId,
        isPrincipal: spec.isPrincipal,
        x: doorLeft,
        y,
        w: DOOR_W,
        h: wallT,
        orientation: 'h',
      });
    }

    // Principal office F3_01 sealed with 4 chains permanently in Chapter 1
    if (spec.isPrincipal) {
      const dw = doorways[doorways.length - 1];
      baseWalls.push({
        x: dw.x,
        y: dw.y,
        w: dw.w,
        h: dw.h,
        kind: 'sealed_door',
        label: 'P. Hiệu Trưởng (4 Xiềng Xích Chương 2)',
      });
    }

    // Interior furniture aligned to 32px grid, leaving clean walkable perimeter & center!
    if (floorKind === 'library') {
      baseWalls.push(
        { x: x + 64, y: y + 84, w: 128, h: 32, kind: 'bookshelf', label: 'Kệ Sách (Chắn tầm nhìn)' },
        { x: x + ROOM_W - 192, y: y + 84, w: 128, h: 32, kind: 'bookshelf', label: 'Kệ Sách (Chắn tầm nhìn)' },
      );
    } else if (floorKind === 'sports') {
      baseWalls.push(
        { x: x + 96, y: y + 96, w: 36, h: 36, kind: 'pillar', label: 'Cột bê tông' },
        { x: x + ROOM_W - 132, y: y + 96, w: 36, h: 36, kind: 'pillar', label: 'Cột bê tông' },
      );
    } else if (floorKind === 'class' || floorKind === 'admin' || floorKind === 'canteen') {
      // Two side desks (waist-high, flashlight shines over) away from center boss spawn & doorway
      baseWalls.push(
        { x: x + 48, y: y + 64, w: 84, h: 32, kind: 'desk', label: spec.isHomeClass ? 'Bàn 10A1' : 'Bàn học' },
        { x: x + ROOM_W - 132, y: y + 64, w: 84, h: 32, kind: 'desk', label: 'Tủ / Bàn' },
      );
    }

    // Every 4th room gets a corner locker hiding spot
    if (i % 4 === 1 && !spec.isPrincipal) {
      baseWalls.push({
        x: x + ROOM_W - 64,
        y: y + ROOM_H - 56,
        w: 36,
        h: 28,
        kind: 'locker',
        label: 'Tủ Locker (Ẩn nấp)',
      });
      hidingSpots.push({
        id: `hide_room_${spec.id}`,
        x: x + ROOM_W - 46,
        y: y + ROOM_H - 72,
        label: `Tủ đồ ${spec.id}`,
      });
    }
  }

  // Patrol loops along the floor's corridor grid
  const patrolWaypoints: Vec2[][] = [];
  for (let p = 0; p < pairCount; p++) {
    const corrY = MARGIN + p * (ROOM_H * 2 + CORR_W) + ROOM_H + CORR_W / 2;
    patrolWaypoints.push([
      { x: MARGIN - 44, y: corrY },
      { x: width - MARGIN + 44, y: corrY },
      { x: spineX + CORR_W / 2, y: corrY },
      { x: spineX + CORR_W / 2, y: Math.max(84, corrY - (ROOM_H + CORR_W)) },
      { x: MARGIN - 44, y: corrY },
    ]);
  }
  // Vertical patrol loops along East/West/Spine corridors
  patrolWaypoints.push([
    { x: MARGIN - 44, y: 84 },
    { x: width - MARGIN + 44, y: 84 },
    { x: width - MARGIN + 44, y: height - 84 },
    { x: MARGIN - 44, y: height - 84 },
  ]);

  return {
    floor,
    width,
    height,
    rooms,
    roomById,
    roomCenters,
    corridorRects,
    lamps,
    portals: [],
    baseWalls,
    doorways,
    hidingSpots,
    patrolWaypoints,
  };
}

function buildVoidFloor(): FloorGeometry {
  const width = 1280;
  const height = 840;
  const room: RoomRect = {
    id: 'VOID_01',
    floor: 'VOID',
    name: 'Căn Phòng Không Tồn Tại (VOID_01)',
    wing: 'Chiều Không Gian Trắng',
    x: VOID_ARENA.x,
    y: VOID_ARENA.y,
    w: VOID_ARENA.w,
    h: VOID_ARENA.h,
    floorKind: 'principal',
    bossRoom: 'CH1_FINAL',
    propsDesc: 'Bàn cờ trắng đen vô tận với bàn ghế & bảng đen trôi lơ lửng.',
    dayTaskDesc: 'Mở bằng 5 Chìa Khóa Không Tồn Tại giữa F3_01 & F3_02',
    nightDesc: 'Đại chiến CH1_FINAL (Bản Thể Hắc Ám · 8888 HP)',
  };
  return {
    floor: 'VOID',
    width,
    height,
    rooms: [room],
    roomById: { VOID_01: room },
    roomCenters: { VOID_01: { x: VOID_ARENA.x + VOID_ARENA.w / 2, y: VOID_ARENA.y + VOID_ARENA.h / 2 } },
    corridorRects: [],
    lamps: [{ x: VOID_ARENA.x + VOID_ARENA.w / 2, y: VOID_ARENA.y + VOID_ARENA.h / 2, radius: 700 }],
    portals: [],
    baseWalls: [
      { x: 0, y: 0, w: width, h: VOID_ARENA.y, kind: 'wall' },
      { x: 0, y: VOID_ARENA.y + VOID_ARENA.h, w: width, h: height - (VOID_ARENA.y + VOID_ARENA.h), kind: 'wall' },
      { x: 0, y: VOID_ARENA.y, w: VOID_ARENA.x, h: VOID_ARENA.h, kind: 'wall' },
      { x: VOID_ARENA.x + VOID_ARENA.w, y: VOID_ARENA.y, w: width - (VOID_ARENA.x + VOID_ARENA.w), h: VOID_ARENA.h, kind: 'wall' },
    ],
    doorways: [],
    hidingSpots: [],
    patrolWaypoints: [],
  };
}

export const FLOOR_LAYOUTS: Record<FloorId, FloorGeometry> = {
  B1: buildDiscreteFloor('B1'),
  F1: buildDiscreteFloor('F1'),
  F2: buildDiscreteFloor('F2'),
  F3: buildDiscreteFloor('F3'),
  RF: buildDiscreteFloor('RF'),
  VOID: buildVoidFloor(),
};

export const ALL_ROOM_CENTERS: Record<string, Vec2> = {
  ...FLOOR_LAYOUTS.B1.roomCenters,
  ...FLOOR_LAYOUTS.F1.roomCenters,
  ...FLOOR_LAYOUTS.F2.roomCenters,
  ...FLOOR_LAYOUTS.F3.roomCenters,
  ...FLOOR_LAYOUTS.RF.roomCenters,
  ...FLOOR_LAYOUTS.VOID.roomCenters,
};

function wirePortalPair(
  idA: string,
  idB: string,
  floorA: FloorId,
  roomA: string,
  floorB: FloorId,
  roomB: string,
  labelAtoB: string,
  labelBtoA: string,
  color: string,
) {
  const cA = FLOOR_LAYOUTS[floorA].roomCenters[roomA];
  const cB = FLOOR_LAYOUTS[floorB].roomCenters[roomB];
  if (!cA || !cB) return;

  // Offset landing spot 76px from portal box so player does not ping-pong immediately
  const boxSize = 56;
  FLOOR_LAYOUTS[floorA].portals.push({
    id: idA,
    label: labelAtoB,
    fromFloor: floorA,
    toFloor: floorB,
    fromRoomId: roomA,
    toRoomId: roomB,
    x: cA.x - boxSize / 2,
    y: cA.y - boxSize / 2,
    w: boxSize,
    h: boxSize,
    targetX: cB.x - 80,
    targetY: cB.y,
    color,
  });

  FLOOR_LAYOUTS[floorB].portals.push({
    id: idB,
    label: labelBtoA,
    fromFloor: floorB,
    toFloor: floorA,
    fromRoomId: roomB,
    toRoomId: roomA,
    x: cB.x - boxSize / 2,
    y: cB.y - boxSize / 2,
    w: boxSize,
    h: boxSize,
    targetX: cA.x - 80,
    targetY: cA.y,
    color,
  });
}

// Wire all V9 Pokémon-style StairPortals across the 5 discrete floors
wirePortalPair('SP_B1_F1_UP', 'SP_F1_B1_DN', 'B1', 'B1_16', 'F1', 'F1_17', 'Lên Tầng Trệt (F1)', 'Xuống Tầng Hầm (B1)', '#94a3b8');
wirePortalPair('SP_F1_F2_E', 'SP_F2_F1_E', 'F1', 'F1_41', 'F2', 'F2_01', 'Cầu Thang Đông → F2', 'Cầu Thang Đông → F1', '#38bdf8');
wirePortalPair('SP_F1_F2_W', 'SP_F2_F1_W', 'F1', 'F1_42', 'F2', 'F2_02', 'Cầu Thang Tây → F2', 'Cầu Thang Tây → F1', '#38bdf8');
wirePortalPair('SP_F2_F3_E', 'SP_F3_F2_E', 'F2', 'F2_46', 'F3', 'F3_10', 'Cầu Thang Đông → F3', 'Cầu Thang Đông → F2', '#c084fc');
wirePortalPair('SP_F2_F3_W', 'SP_F3_F2_W', 'F2', 'F2_47', 'F3', 'F3_19', 'Cầu Thang Tây → F3', 'Cầu Thang Tây → F2', '#c084fc');
wirePortalPair('SP_F3_RF_E', 'SP_RF_F3_E', 'F3', 'F3_33', 'RF', 'RF_01', 'Lên Sân Thượng Đông (RF)', 'Xuống Tầng 3 (F3)', '#f59e0b');
wirePortalPair('SP_F3_RF_W', 'SP_RF_F3_W', 'F3', 'F3_34', 'RF', 'RF_02', 'Lên Sân Thượng Tây (RF)', 'Xuống Tầng 3 (F3)', '#f59e0b');

export function buildFloorWalls(
  floor: FloorId,
  isDaytime = false,
  sealedBossIds: BossId[] = [],
  lockedBossRoom: BossId | null = null,
  finaleInversion = false,
): WallRect[] {
  const geom = FLOOR_LAYOUTS[floor];
  const walls: WallRect[] = [...geom.baseWalls];

  if (floor === 'VOID') return walls;

  if (!isDaytime) {
    const sealSet = new Set(sealedBossIds);
    for (const dw of geom.doorways) {
      if (dw.isPrincipal) continue;
      // During Finale Inversion, normal rooms lock down except stair rooms & key rooms!
      if (finaleInversion) {
        const spec = ROOM_SPEC_BY_ID[dw.roomId];
        const keepOpen =
          Boolean(spec?.stairTarget) ||
          Boolean(spec?.nonExistentKeyId) ||
          dw.roomId === 'F3_02' ||
          dw.roomId === 'F1_03' ||
          dw.roomId === 'F1_01';
        if (!keepOpen) {
          walls.push({
            x: dw.x,
            y: dw.y,
            w: dw.w,
            h: dw.h,
            kind: 'gate',
            label: 'Cửa bị dị biến khóa chặt',
          });
        }
        continue;
      }

      if (dw.bossId && sealSet.has(dw.bossId)) {
        walls.push({
          x: dw.x,
          y: dw.y,
          w: dw.w,
          h: dw.h,
          kind: 'barrier',
          bossLock: dw.bossId,
          label: `Khóa Phong Ấn: ${BOSS_CATALOG[dw.bossId].name}`,
        });
      }
      if (dw.bossId && lockedBossRoom === dw.bossId) {
        walls.push({
          x: dw.x,
          y: dw.y,
          w: dw.w,
          h: dw.h,
          kind: 'gate',
          label: `Đang giao chiến ${BOSS_CATALOG[dw.bossId].name}`,
        });
      }
    }
  }

  return walls;
}

export function createNightInteractables(
  unlockedBossIds: BossId[] = [],
  powerAlreadyOn = false,
): WorldInteractable[] {
  const items: WorldInteractable[] = [];
  const unlockedSet = new Set(unlockedBossIds);

  // Breaker box on F1 & B1
  const f1Gate = FLOOR_LAYOUTS.F1.roomCenters.F1_08;
  items.push({
    id: 'night_breaker_f1',
    floor: 'F1',
    roomId: 'F1_08',
    kind: 'breaker_box',
    x: f1Gate.x - 100,
    y: f1Gate.y,
    label: 'Cầu Dao Tổng F1 (Bật sáng hành lang)',
    opened: powerAlreadyOn,
  });

  // Med cabinet in F1_14 (Phòng Y Tế)
  const medC = FLOOR_LAYOUTS.F1.roomCenters.F1_14;
  items.push({
    id: 'med_cab_f1_14',
    floor: 'F1',
    roomId: 'F1_14',
    kind: 'med_cabinet',
    x: medC.x - 110,
    y: medC.y - 40,
    label: 'Tủ Thuốc Phòng Y Tế (F1_14)',
    opened: false,
  });

  // Principal 4-chain seal at F3_01 doorway
  const p301 = FLOOR_LAYOUTS.F3.roomById.F3_01;
  items.push({
    id: 'principal_seal_f3_01',
    floor: 'F3',
    roomId: 'F3_01',
    kind: 'principal_seal',
    x: p301.x + p301.w / 2,
    y: p301.y + p301.h + 26,
    label: 'Ấn Ký Văn Phòng Hiệu Trưởng (4 Xiềng Xích Chương 2)',
    opened: false,
  });

  // VOID_01 seam wall between F3_01 and F3_02
  const f302 = FLOOR_LAYOUTS.F3.roomById.F3_02;
  items.push({
    id: 'void_rift_f3_02',
    floor: 'F3',
    roomId: 'F3_02',
    kind: 'void_rift_wall',
    x: f302.x + 80,
    y: f302.y + 80,
    label: 'Bức Tường Méo Mó VOID_01 (Giữa F3_01 & F3_02)',
    opened: false,
  });

  // Escape main gate in F1_03
  const f103 = FLOOR_LAYOUTS.F1.roomCenters.F1_03;
  items.push({
    id: 'escape_gate_f1_03',
    floor: 'F1',
    roomId: 'F1_03',
    kind: 'escape_main_gate',
    x: f103.x,
    y: f103.y + 70,
    label: 'Cổng Chính Trường Học (Phá Cổng Thoát!)',
    opened: false,
  });

  // Clues on each floor
  const clueSpots: Array<{ id: string; floor: FloorId; roomId: string; label: string; clueId: ClueId }> = [
    { id: 'clue_f1_01', floor: 'F1', roomId: 'F1_01', label: 'Nét khắc bốt bảo vệ', clueId: 'gate_desks_hint' },
    { id: 'clue_f1_31', floor: 'F1', roomId: 'F1_31', label: 'Sổ tay Trốn Tiết 10A1', clueId: 'class12a_diary' },
    { id: 'clue_f1_03', floor: 'F1', roomId: 'F1_03', label: 'Bảng tin Tâm Lý', clueId: 'hallway_int_warning' },
    { id: 'clue_b1_01', floor: 'B1', roomId: 'B1_01', label: 'Sổ tay Tầng Hầm', clueId: 'b1_boss_hint' },
    { id: 'clue_f2_28', floor: 'F2', roomId: 'F2_28', label: 'Sách kẹp Thư Viện', clueId: 'library_stealth_hint' },
    { id: 'clue_f2_10', floor: 'F2', roomId: 'F2_10', label: 'Ghi chú Phòng Nghỉ GV', clueId: 'lounge_locket_hint' },
    { id: 'clue_f3_02', floor: 'F3', roomId: 'F3_02', label: 'Hồ sơ Niêm Phong F3_01', clueId: 'principal_diary' },
    { id: 'clue_rf_03', floor: 'RF', roomId: 'RF_03', label: 'Nhật ký Sân Thượng', clueId: 'rf_boss_hint' },
  ];
  for (const cs of clueSpots) {
    const c = FLOOR_LAYOUTS[cs.floor].roomCenters[cs.roomId];
    if (!c) continue;
    items.push({
      id: cs.id,
      floor: cs.floor,
      roomId: cs.roomId,
      kind: 'clue_spot',
      x: c.x + 110,
      y: c.y + 60,
      label: cs.label,
      opened: false,
      clueId: cs.clueId,
    });
  }

  // Rescue Cages for Esme, Tristan, Aurel, Skyla
  const cages: Array<{ id: string; floor: FloorId; roomId: string; label: string; pets: ('esme' | 'tristan' | 'aurel' | 'skyla')[] }> = [
    { id: 'cage_f1_18', floor: 'F1', roomId: 'F1_18', label: 'Lồng bạn học: Esme', pets: ['esme'] },
    { id: 'cage_f2_03', floor: 'F2', roomId: 'F2_03', label: 'Lồng bạn học: Tristan', pets: ['tristan'] },
    { id: 'cage_f2_15', floor: 'F2', roomId: 'F2_15', label: 'Lồng bạn học: Aurel', pets: ['aurel'] },
    { id: 'cage_f3_11', floor: 'F3', roomId: 'F3_11', label: 'Lồng bạn học: Skyla', pets: ['skyla'] },
  ];
  for (const cg of cages) {
    const c = FLOOR_LAYOUTS[cg.floor].roomCenters[cg.roomId];
    if (!c) continue;
    items.push({
      id: cg.id,
      floor: cg.floor,
      roomId: cg.roomId,
      kind: 'cage',
      x: c.x - 105,
      y: c.y + 65,
      label: cg.label,
      opened: false,
      cagePets: cg.pets,
    });
  }

  // Supply lockers & locked chests distributed across floors
  const floors: Array<Exclude<FloorId, 'VOID'>> = ['B1', 'F1', 'F2', 'F3', 'RF'];
  for (const fl of floors) {
    const geom = FLOOR_LAYOUTS[fl];
    geom.rooms.forEach((rm, idx) => {
      if (rm.id === 'F3_01') return;
      if (idx % 5 === 2) {
        items.push({
          id: `chest_lock_${rm.id}`,
          floor: fl,
          roomId: rm.id,
          kind: idx % 10 === 2 ? 'chest_mystic' : 'chest_locked',
          x: rm.x + 95,
          y: rm.y + rm.h - 65,
          label: idx % 10 === 2 ? `Rương Bùa Chú (${rm.id})` : `Rương Khóa Số (${rm.id})`,
          opened: false,
        });
      } else if (idx % 3 === 0) {
        items.push({
          id: `locker_loot_${rm.id}`,
          floor: fl,
          roomId: rm.id,
          kind: 'locker',
          x: rm.x + 85,
          y: rm.y + rm.h - 60,
          label: `Tủ vật tư (${rm.id})`,
          opened: false,
        });
      }

      // Emergency real-time lock outside sealed Boss rooms (isTimePaused = false!)
      if (rm.bossRoom && !unlockedSet.has(rm.bossRoom)) {
        const dw = geom.doorways.find((d) => d.roomId === rm.id);
        if (dw) {
          const isTopRoom = dw.y > rm.y + rm.h / 2;
          items.push({
            id: `seal_${rm.bossRoom}`,
            floor: fl,
            roomId: rm.id,
            kind: 'boss_seal_lock',
            bossId: rm.bossRoom,
            x: dw.x + dw.w / 2,
            y: isTopRoom ? dw.y + dw.h + 26 : dw.y - 26,
            label: `Giải Mã Khẩn Cấp (${rm.bossRoom}: ${BOSS_CATALOG[rm.bossRoom].name})`,
            opened: false,
          });
        }
      }
    });
  }

  return items;
}

export function createNightHazards(): FloorHazard[] {
  const hazards: FloorHazard[] = [];
  const floors: Array<Exclude<FloorId, 'VOID'>> = ['B1', 'F1', 'F2', 'F3', 'RF'];
  for (const fl of floors) {
    const geom = FLOOR_LAYOUTS[fl];
    geom.lamps.slice(0, 3).forEach((l, i) => {
      hazards.push({
        id: `fog_${fl}_${i}`,
        floor: fl,
        kind: 'dark_fog',
        x: l.x + 90,
        y: l.y,
        radius: 75,
      });
    });
    if (geom.corridorRects[3]) {
      const c = geom.corridorRects[3];
      hazards.push({
        id: `trap_${fl}_1`,
        floor: fl,
        kind: 'whisper_trap',
        x: c.x + c.w * 0.45,
        y: c.y + c.h / 2,
        radius: 40,
        triggered: false,
        cooldown: 0,
      });
    }
  }
  return hazards;
}

// V9 §5.2: 5 Non-Existent Keys across 5 floors
export function createFinaleKeys(): NonExistentKey[] {
  const spots: Array<{ id: string; label: string; floor: FloorId; roomId: string }> = [
    { id: 'NonExistentKey_01', label: 'Chìa Khóa #1 · Tranh Sơn Mài (F3_04)', floor: 'F3', roomId: 'F3_04' },
    { id: 'NonExistentKey_02', label: 'Chìa Khóa #2 · Bảng Điện Ngầm (B1_16)', floor: 'B1', roomId: 'B1_16' },
    { id: 'NonExistentKey_03', label: 'Chìa Khóa #3 · Sân Khấu Đa Năng (F1_52)', floor: 'F1', roomId: 'F1_52' },
    { id: 'NonExistentKey_04', label: 'Chìa Khóa #4 · Bồn Nước Inox (RF_06)', floor: 'RF', roomId: 'RF_06' },
    { id: 'NonExistentKey_05', label: 'Chìa Khóa #5 · Lõi Cột Cờ Mái (RF_10)', floor: 'RF', roomId: 'RF_10' },
  ];
  return spots.map((s) => {
    const c = ALL_ROOM_CENTERS[s.roomId] ?? { x: 400, y: 300 };
    return {
      id: s.id,
      label: s.label,
      floor: s.floor,
      roomId: s.roomId,
      x: c.x + 90,
      y: c.y,
      collected: false,
    };
  });
}

// Helper for unit testing & pathfinding: verify all 168 rooms across 5 floors are connected via walkable tiles + StairPortals
export function computeReachableRoomsFromSpawn(): {
  reachableRoomIds: Set<string>;
  totalRooms: number;
  unreachableRoomIds: string[];
} {
  const tileSize = 32;
  const floorWalkable = new Map<FloorId, { cols: number; rows: number; blocked: Uint8Array }>();
  const floors: Array<Exclude<FloorId, 'VOID'>> = ['B1', 'F1', 'F2', 'F3', 'RF'];

  for (const fl of floors) {
    const geom = FLOOR_LAYOUTS[fl];
    const cols = Math.ceil(geom.width / tileSize);
    const rows = Math.ceil(geom.height / tileSize);
    const blocked = new Uint8Array(cols * rows);
    const walls = buildFloorWalls(fl, true);
    for (const w of walls) {
      const c0 = Math.max(0, Math.floor(w.x / tileSize));
      const c1 = Math.min(cols - 1, Math.floor((w.x + w.w - 1) / tileSize));
      const r0 = Math.max(0, Math.floor(w.y / tileSize));
      const r1 = Math.min(rows - 1, Math.floor((w.y + w.h - 1) / tileSize));
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          blocked[r * cols + c] = 1;
        }
      }
    }
    floorWalkable.set(fl, { cols, rows, blocked });
  }

  const spawn = ALL_ROOM_CENTERS.F1_31;
  const visited = new Set<string>();
  const queue: Array<{ floor: Exclude<FloorId, 'VOID'>; c: number; r: number }> = [];
  const startC = Math.floor(spawn.x / tileSize);
  const startR = Math.floor(spawn.y / tileSize);
  queue.push({ floor: 'F1', c: startC, r: startR });
  visited.add(`F1:${startC},${startR}`);

  const portalByCell = new Map<string, StairPortal>();
  for (const fl of floors) {
    for (const p of FLOOR_LAYOUTS[fl].portals) {
      const c0 = Math.floor(p.x / tileSize);
      const c1 = Math.floor((p.x + p.w) / tileSize);
      const r0 = Math.floor(p.y / tileSize);
      const r1 = Math.floor((p.y + p.h) / tileSize);
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          portalByCell.set(`${fl}:${c},${r}`, p);
        }
      }
    }
  }

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    const grid = floorWalkable.get(cur.floor)!;
    const p = portalByCell.get(`${cur.floor}:${cur.c},${cur.r}`);
    if (p && p.toFloor !== 'VOID') {
      const tc = Math.floor(p.targetX / tileSize);
      const tr = Math.floor(p.targetY / tileSize);
      const tKey = `${p.toFloor}:${tc},${tr}`;
      const tGrid = floorWalkable.get(p.toFloor)!;
      if (!visited.has(tKey) && !tGrid.blocked[tr * tGrid.cols + tc]) {
        visited.add(tKey);
        queue.push({ floor: p.toFloor, c: tc, r: tr });
      }
    }

    for (const [dc, dr] of dirs) {
      const nc = cur.c + dc;
      const nr = cur.r + dr;
      if (nc < 0 || nr < 0 || nc >= grid.cols || nr >= grid.rows) continue;
      if (grid.blocked[nr * grid.cols + nc]) continue;
      const key = `${cur.floor}:${nc},${nr}`;
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({ floor: cur.floor, c: nc, r: nr });
      }
    }
  }

  const reachableRoomIds = new Set<string>();
  const unreachableRoomIds: string[] = [];
  let totalRooms = 0;

  for (const fl of floors) {
    for (const rm of FLOOR_LAYOUTS[fl].rooms) {
      totalRooms++;
      const center = FLOOR_LAYOUTS[fl].roomCenters[rm.id];
      const cc = Math.floor(center.x / tileSize);
      const cr = Math.floor(center.y / tileSize);
      if (visited.has(`${fl}:${cc},${cr}`) || rm.id === 'F3_01') {
        // F3_01 is intentionally sealed by 4 chains in Chapter 1; verify doorway threshold outside F3_01 is reachable!
        if (rm.id === 'F3_01') {
          const thresholdKey = `F3:${Math.floor((rm.x + rm.w / 2) / tileSize)},${Math.floor((rm.y + rm.h + 24) / tileSize)}`;
          if (visited.has(thresholdKey)) reachableRoomIds.add(rm.id);
          else unreachableRoomIds.push(rm.id);
        } else {
          reachableRoomIds.add(rm.id);
        }
      } else {
        unreachableRoomIds.push(rm.id);
      }
    }
  }

  return { reachableRoomIds, totalRooms, unreachableRoomIds };
}

export const STARTER_UNLOCKED_BOSSES: BossId[] = REGIONAL_BOSS_IDS.slice(0, 6);
