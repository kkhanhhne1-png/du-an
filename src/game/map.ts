import { FLOOR_LAYOUTS, VOID_ARENA, buildFloorWalls, createFinaleKeys, createNightHazards, createNightInteractables } from './floors';

export {
  ALL_ROOM_CENTERS,
  CORR_W,
  DOOR_W,
  FLOOR_LAYOUTS,
  MARGIN,
  ROOM_H,
  ROOM_W,
  STARTER_UNLOCKED_BOSSES,
  TILE_SIZE,
  VOID_ARENA,
  buildFloorWalls,
  computeReachableRoomsFromSpawn,
  createFinaleKeys,
  createNightHazards,
  createNightInteractables,
} from './floors';

export const WORLD_WIDTH = FLOOR_LAYOUTS.F1.width;
export const WORLD_HEIGHT = FLOOR_LAYOUTS.F1.height;
export const HALLWAY_LAMPS = FLOOR_LAYOUTS.F1.lamps;
export const SCHOOL_ROOMS = FLOOR_LAYOUTS.F1.rooms;
export const VOID_PORTAL_POS = {
  x: FLOOR_LAYOUTS.F3.roomById.F3_02.x + 80,
  y: FLOOR_LAYOUTS.F3.roomById.F3_02.y + 80,
};

export function buildSchoolWalls(isDaytime = false) {
  return buildFloorWalls('F1', isDaytime);
}

export { createNightHazards as createDefaultNightHazards, createNightInteractables as createDefaultNightInteractables, createFinaleKeys as createDefaultFinaleKeys, VOID_ARENA as DEFAULT_VOID_ARENA };
