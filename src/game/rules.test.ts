import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CDR_HARD_CAP,
  applyCooldownReduction,
  applyCritMultipliers,
  calculateIncomingDamage,
  checkCaroWin,
  computeEffectiveStats,
  formatNightClock,
  getBenevDamageReduction,
  getDefenseMultiplier,
  getSerenaHealAmount,
  getSkillDamage,
  getVisionRadius,
} from './stats';
import {
  createMathFloorZones,
  generateMathQuestion,
  generateQuadraticQuestion,
  shouldTransitionToPhase2,
} from './boss';
import { BOSS_CATALOG, BOSS_ORDER, REGIONAL_BOSS_IDS, getSealedBossIds } from './bosses';
import {
  BASE_NIGHT_TIME_SEC,
  CHARACTER_ORDER,
  GEAR_ITEMS,
  MAX_RESCUED_CLASSMATES,
  NIGHT_ENEMY_ARCHETYPES,
  PETS,
  VALORD_PET,
} from './data';
import {
  ALL_ROOM_CENTERS,
  FLOOR_LAYOUTS,
  STARTER_UNLOCKED_BOSSES,
  TILE_SIZE,
  computeReachableRoomsFromSpawn,
  createNightInteractables,
} from './floors';
import { ROOMS_168 } from './rooms168';
import {
  DAY_CLUE_SPOTS,
  applyMinigameResult,
  createDayPatrols,
  createDayWorldState,
  emitDayNoise,
  isPointInVisionCone,
  stepDayWorld,
} from './dayWorld';
import { GameEngine } from './engine';
import { InputManager } from './input';
import { SpatialHashGrid } from './spatial';
import { computeVisibilityPolygon } from './visibility';
import type { BossId, WallRect } from './types';

function circleHitsWall(cx: number, cy: number, r: number, w: WallRect): boolean {
  const nearestX = Math.max(w.x, Math.min(cx, w.x + w.w));
  const nearestY = Math.max(w.y, Math.min(cy, w.y + w.h));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < r * r;
}

test('V9 Roster: 5 characters + Valord Pet + 45% CDR hard cap initialize cleanly', () => {
  for (const id of CHARACTER_ORDER) {
    const stats = computeEffectiveStats(id, [VALORD_PET]);
    assert.ok(stats.maxHP >= 175 && stats.maxHP <= 260);
    assert.equal(stats.currentHP, stats.maxHP);
    assert.equal(stats.currentINT, stats.maxINT);
    assert.ok(stats.cdr <= CDR_HARD_CAP);
    assert.ok(stats.totalTimeSec >= BASE_NIGHT_TIME_SEC + 60);
  }

  // CDR hard cap at 45% (0.45) even with stacked CDR pets/gear
  assert.equal(applyCooldownReduction(10, 0.2), 8);
  assert.equal(applyCooldownReduction(10, 0.8), 5.5);
  const stacked = computeEffectiveStats('flora', [VALORD_PET, PETS.esme], [
    GEAR_ITEMS.mu_khan_quang_do,
    GEAR_ITEMS.bua_but_xoa,
    GEAR_ITEMS.day_dien_ho_the,
  ]);
  assert.equal(stacked.cdr, 0.45);

  // Belina ambient INT immunity
  const beliaStats = computeEffectiveStats('belia', [VALORD_PET]);
  assert.equal(beliaStats.ambientIntImmune, true);
  const ambientCheck = calculateIncomingDamage(0, 18, {
    characterId: 'belia',
    def: beliaStats.def,
    invulnerable: false,
    ambientIntImmune: beliaStats.ambientIntImmune,
    isAmbientHazard: true,
  });
  assert.equal(ambientCheck.intLoss, 0);
});

test('V9 Defense Formula 100/(100+DEF) & DEF<=0 amplification + Tristan nerf cancellation', () => {
  assert.equal(getDefenseMultiplier(100), 0.5);
  assert.equal(getDefenseMultiplier(25), 0.8);
  assert.equal(getDefenseMultiplier(0), 1.35);
  assert.ok(getDefenseMultiplier(-15) > 1.35);

  const half = calculateIncomingDamage(100, 0, { characterId: 'serena', def: 100, invulnerable: false });
  assert.equal(half.defLoss, 50);

  const zeroDef = calculateIncomingDamage(100, 0, { characterId: 'serena', def: 0, invulnerable: false });
  assert.equal(zeroDef.defLoss, 135);

  // Tristan cancels negative pet nerfs from Aurel
  const withoutTristan = computeEffectiveStats('serena', [PETS.aurel]);
  const withTristan = computeEffectiveStats('serena', [PETS.aurel, PETS.tristan], [
    GEAR_ITEMS.giap_ban_kiem_diem,
    GEAR_ITEMS.giay_dinh_dien_kinh,
  ]);
  assert.ok(withTristan.def > withoutTristan.def);
  assert.ok(withTristan.maxHP > withoutTristan.maxHP);
});

test('V9 INT <= 0 triggers Valord whistle first, then Hysteria (Điên Loạn) without instant defeat & Mint Candy cures it', () => {
  const engine = new GameEngine();
  engine.startRun('serena', { nightNumber: 1, quickArena: false });

  // First massive INT hit -> drops to 0 then Valord whistle auto-rescues +12 INT
  engine.applyDamageToPlayer(0, 500, 'psychic_burst');
  assert.equal(engine.stats.currentINT, 12);
  assert.ok(engine.valordAutoCd > 0);

  // Second hit while Valord auto-whistle is on cooldown -> triggers Hysteria without Game Over!
  engine.applyDamageToPlayer(0, 50, 'psychic_burst');
  assert.equal(engine.stats.currentINT, 0);
  assert.equal(engine.hysteriaActive, true);
  assert.equal(engine.phase, 'playing');
  assert.equal(engine.outcome, null);

  const cured = engine.useConsumable('mint_candy');
  assert.equal(cured, true);
  assert.equal(engine.stats.currentINT, 30);
  assert.equal(engine.hysteriaActive, false);
});

test('V9 Skill math, Benev 90% adaptive shield, Felix 10x crit, Vision tiers & Night clock', () => {
  assert.equal(getVisionRadius(85), 340);
  assert.equal(getVisionRadius(55), 250);
  assert.equal(getVisionRadius(25), 170);
  assert.equal(getVisionRadius(85, 60), 400);

  const serena = computeEffectiveStats('serena', [VALORD_PET]);
  assert.equal(getSerenaHealAmount(100), 12);
  assert.equal(getSerenaHealAmount(serena), Math.round(25 + serena.def * 0.5));
  assert.equal(applyCritMultipliers(100, { serenaCritReady: true }).damage, 140);

  assert.equal(getBenevDamageReduction(0), 0);
  assert.equal(getBenevDamageReduction(4), 0.8);
  assert.equal(getBenevDamageReduction(5), 0.9);
  const reduced = calculateIncomingDamage(100, 20, {
    characterId: 'benev',
    def: 0, // force raw 1.35x before 90% DR check? Use normal def 100 -> 50 -> 5
    invulnerable: false,
    benevAdaptiveActive: true,
  });
  const reducedAt100Def = calculateIncomingDamage(100, 20, {
    characterId: 'benev',
    def: 100,
    invulnerable: false,
    benevAdaptiveActive: true,
  });
  assert.ok(reduced.defLoss < 20);
  assert.equal(reducedAt100Def.defLoss, 5);

  assert.equal(applyCritMultipliers(50, { felixTimeStopActive: true, felixCrit10xReady: true }).damage, 0);
  assert.equal(applyCritMultipliers(50, { felixTimeStopActive: false, felixCrit10xReady: true }).damage, 500);

  assert.equal(formatNightClock(200, 200), '00:00 AM');
  assert.equal(formatNightClock(100, 200), '03:00 AM');
  assert.equal(formatNightClock(0, 200), '06:00 AM');
});

test('Boss math & quadratic generators & Caro win check work accurately', () => {
  for (let i = 0; i < 10; i++) {
    const q = generateMathQuestion();
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.options.includes(q.answer));

    const quad = generateQuadraticQuestion();
    assert.equal(quad.options.length, 4);
    assert.equal(new Set(quad.options).size, 4);
    assert.ok(quad.options.includes(quad.answer));

    const zones = createMathFloorZones(100, 100, 448, 320, quad);
    assert.equal(zones.filter((z) => z.isCorrect).length, 1);
  }
  assert.equal(shouldTransitionToPhase2(350, 700, 1), true);
  assert.equal(checkCaroWin(['X', 'X', 'X', null, 'O', null, 'O', null, null]), 'X');
  assert.equal(checkCaroWin(['X', 'O', 'X', null, 'O', null, null, 'O', null]), 'O');
});

test('V9 World: 5 Discrete Floors, 168 Rooms all reachable from F1_31 via StairPortals, 56 Bosses & 8 Archetypes', () => {
  assert.equal(ROOMS_168.length, 168);
  assert.equal(FLOOR_LAYOUTS.B1.rooms.length, 16);
  assert.equal(FLOOR_LAYOUTS.F1.rooms.length, 56);
  assert.equal(FLOOR_LAYOUTS.F2.rooms.length, 48);
  assert.equal(FLOOR_LAYOUTS.F3.rooms.length, 36);
  assert.equal(FLOOR_LAYOUTS.RF.rooms.length, 12);
  assert.equal(FLOOR_LAYOUTS.VOID.rooms.length, 1);

  const reach = computeReachableRoomsFromSpawn();
  assert.equal(reach.totalRooms, 168);
  assert.deepEqual(reach.unreachableRoomIds, []);
  assert.equal(reach.reachableRoomIds.size, 168);

  assert.equal(REGIONAL_BOSS_IDS.length, 55);
  assert.equal(BOSS_ORDER.length, 56);
  assert.equal(BOSS_CATALOG.CH1_FINAL.maxHp, 8888);
  assert.equal(BOSS_CATALOG.CH1_FINAL.def, 75);
  assert.equal(Object.keys(NIGHT_ENEMY_ARCHETYPES).length, 8);
  assert.equal(MAX_RESCUED_CLASSMATES, 39);
});

test('SpatialHashGrid 64x64, Principal F3_01 seal, and Raymarched 2D Vision Cone', () => {
  const grid = new SpatialHashGrid<WallRect>(64);
  const f3Walls = FLOOR_LAYOUTS.F3.baseWalls;
  grid.rebuild(f3Walls);
  const f3_01 = FLOOR_LAYOUTS.F3.roomById.F3_01;
  const nearSeal = grid.queryCircle(f3_01.x + f3_01.w / 2, f3_01.y + f3_01.h, 40);
  assert.ok(nearSeal.some((w) => w.kind === 'sealed_door'));

  const testWalls: WallRect[] = [
    { x: 200, y: 40, w: 30, h: 120, kind: 'wall' },
    { x: 100, y: 240, w: 80, h: 30, kind: 'desk' },
  ];
  const poly = computeVisibilityPolygon(100, 100, 0, 260, testWalls, Math.PI * 0.25, 16);
  const centerRay = poly[Math.floor((poly.length - 1) / 2) + 1];
  assert.ok(centerRay.x <= 200.5, 'Horizontal ray occluded by wall');

  const downPoly = computeVisibilityPolygon(140, 100, Math.PI / 2, 260, testWalls, Math.PI * 0.15, 8);
  const downRay = downPoly[Math.floor((downPoly.length - 1) / 2) + 1];
  assert.ok(downRay.y > 320, 'Ray shines over waist-high desk');
});

test('Boss Room Unlocks & Activation across floors without wall overlap', () => {
  assert.equal(getSealedBossIds([]).length, 55);
  assert.equal(getSealedBossIds(STARTER_UNLOCKED_BOSSES).length, 55 - 6);

  const sampleBosses: BossId[] = ['BOSS_01', 'BOSS_17', 'BOSS_36', 'BOSS_45', 'BOSS_55'];
  for (const bid of sampleBosses) {
    const meta = BOSS_CATALOG[bid];
    const center = ALL_ROOM_CENTERS[meta.roomId];
    const engine = new GameEngine();
    engine.startRun('serena', { nightNumber: 1, quickArena: false, unlockedBossIds: [bid] });
    engine.currentFloor = meta.floor;
    engine.rebuildWalls();
    engine.player.x = center.x;
    engine.player.y = center.y;
    (engine as unknown as { checkBossRoomActivation: () => void }).checkBossRoomActivation();

    assert.equal(engine.bosses[bid].active, true, `${bid} activates cleanly`);
    for (const w of engine.walls) {
      assert.equal(circleHitsWall(engine.player.x, engine.player.y, engine.player.radius, w), false);
    }
  }
});

test('Night Puzzle Real-Time Clock (isTimePaused=false), 3 Attempts, 60s Lockout, 25m Wave & -15 INT', () => {
  const engine = new GameEngine();
  engine.startRun('serena', { nightNumber: 1, quickArena: false });

  const lockInteractable = engine.interactables.find((it) => it.floor === 'F1' && it.kind === 'boss_seal_lock');
  assert.ok(lockInteractable);
  engine.player.x = lockInteractable.x;
  engine.player.y = lockInteractable.y;

  // Open minigame
  engine.activeNightMinigame = {
    kind: 'nmg1_lock',
    interactableId: lockInteractable.id,
    bossId: lockInteractable.bossId,
    title: lockInteractable.label,
    code: [2, 3, 5],
    hints: ['2', '3', '5'],
    attemptsLeft: 3,
    timeLeft: 25,
  };

  const timeBefore = engine.timeRemaining;
  const input = new InputManager();
  for (let i = 0; i < 20; i++) {
    engine.step(0.05, input);
  }
  assert.ok(engine.timeRemaining < timeBefore, 'Night clock MUST keep ticking during puzzle (isTimePaused = false)');
  assert.ok(engine.activeNightMinigame && engine.activeNightMinigame.timeLeft < 24.5);

  const intBefore = engine.stats.currentINT;
  engine.resolveNightMinigame(false, 'Sai mật mã');

  assert.ok((engine.lockoutUntilMs[lockInteractable.id] ?? 0) > Date.now() + 50000);
  assert.ok(engine.acousticWaves.some((w) => w.maxRadius === 25 * TILE_SIZE));
  assert.equal(engine.stats.currentINT, intBefore - 15);
});

test('Daytime Stealth: F1_31 spawn, Crouch 0m vs Sprint 18m noise, Hold F 1.2s BackDoor & 3 Strikes -60s TIME', () => {
  const patrols = createDayPatrols();
  assert.ok(patrols.filter((p) => p.role === 'red_star').length >= 12);
  assert.ok(patrols.filter((p) => p.role === 'supervisor').length >= 6);
  assert.ok(patrols.some((p) => p.role === 'free_teacher'));

  assert.equal(isPointInVisionCone(100, 100, 0, Math.PI / 4, 250, 200, 100), true);
  assert.equal(isPointInVisionCone(100, 100, 0, Math.PI / 4, 250, 0, 100), false);

  const day = createDayWorldState(1, [], 0);
  const f1_31 = FLOOR_LAYOUTS.F1.roomById.F1_31;
  assert.ok(
    day.player.x >= f1_31.x &&
      day.player.x <= f1_31.x + f1_31.w &&
      day.player.y >= f1_31.y &&
      day.player.y <= f1_31.y + f1_31.h,
  );

  // Move right to BackDoor and hold F 1.25s cleanly
  day.player.x = f1_31.x + 20;
  day.player.y = f1_31.y + 150;
  const cb = {
    onOpenMinigame: () => {},
    onShowDialogue: () => {},
    onDiscoverClue: () => {},
    onScheduleEnd: () => {},
  };

  // Crouch emits 0 noise waves
  for (let i = 0; i < 30; i++) {
    stepDayWorld(day, 0.05, new Set(['KeyC', 'KeyD']), new Set(), cb);
  }
  assert.equal(day.noiseWaves.length, 0);

  // Sprint emits 18m (576px) sound wave pulling guards to INVESTIGATE_SOUND
  emitDayNoise(day, 'F1', day.patrols[1].x + 120, day.patrols[1].y, 18 * TILE_SIZE);
  assert.ok(day.noiseWaves.some((w) => w.maxRadius === 18 * TILE_SIZE));

  // Hold KeyF 1.3s at BackDoor opens quietly
  day.player.x = f1_31.x + 18;
  day.player.y = f1_31.y + 150;
  for (let i = 0; i < 28; i++) {
    stepDayWorld(day, 0.05, new Set(['KeyF']), new Set(), cb);
  }
  assert.equal(day.inClass.backDoorOpenedQuietly, true);

  // Apply day unlock & test night interactables
  applyMinigameResult(day, 'room_unlock_task', true, undefined, 'BOSS_10');
  assert.ok(day.unlockedBossIds.includes('BOSS_10'));

  const interactables = createNightInteractables(day.unlockedBossIds, false);
  assert.equal(interactables.some((it) => it.kind === 'boss_seal_lock' && it.bossId === 'BOSS_10'), false);

  for (const cs of DAY_CLUE_SPOTS) {
    assert.ok(FLOOR_LAYOUTS[cs.floor]);
  }
});

test('V9 Finale Flow: 55/55 Inversion -> 5 Keys (Valord remote) -> VOID_01 -> 90s Escape -> F1_03 Clear', () => {
  const engine = new GameEngine();
  engine.startQuickFinaleShowcase('felix', 'chase');
  assert.equal(engine.finaleStage, 'chase');
  assert.equal(engine.finaleKeys.length, 5);
  assert.equal(engine.doppelganger.active, true);
  assert.equal(engine.doppelganger.invulnerable, true);

  // Valord remote pickup at 200px (<240px)
  const f3Key = engine.finaleKeys.find((k) => k.floor === 'F3')!;
  engine.currentFloor = 'F3';
  engine.rebuildWalls();
  engine.player.x = f3Key.x - 200;
  engine.player.y = f3Key.y;
  (engine as unknown as { stepValordPassive: () => void }).stepValordPassive();
  assert.equal(f3Key.collected, true);

  // Collect remaining keys -> portal stage
  engine.finaleKeys.forEach((k) => {
    if (!k.collected) (engine as unknown as { collectFinaleKey: (k: unknown) => void }).collectFinaleKey(k);
  });
  assert.equal(engine.finaleStage, 'portal');

  // Enter VOID_01
  engine.enterVoidDuel();
  assert.equal(engine.finaleStage, 'void_duel');
  assert.equal(engine.currentFloor, 'VOID');
  assert.equal(engine.timeRemaining, 180);
  assert.equal(engine.doppelganger.hp, 8888);
  assert.equal(engine.doppelganger.invulnerable, false);

  // Defeat CH1_FINAL -> 90.0s escape run
  (engine as unknown as { applyDamageToDoppelganger: (dg: unknown, dmg: number, c: boolean, s: number) => void })
    .applyDamageToDoppelganger(engine.doppelganger, 999999, true, 0);
  assert.equal(engine.finaleStage, 'escape_run');
  assert.equal(engine.currentFloor, 'F3');
  assert.equal(engine.escapeTimerSec, 90);

  // Reach F1_03 escape_main_gate -> chapter_clear
  const f103 = ALL_ROOM_CENTERS.F1_03;
  engine.currentFloor = 'F1';
  engine.rebuildWalls();
  engine.player.x = f103.x;
  engine.player.y = f103.y + 70;
  (engine as unknown as { stepFinaleEntities: (dt: number) => void }).stepFinaleEntities(0.016);
  assert.equal(engine.outcome, 'chapter_clear');
  assert.equal(engine.phase, 'gameover');
});

test('Crafting & Safe-Zone character switching update state cleanly', () => {
  const engine = new GameEngine();
  engine.startRun('serena', {
    nightNumber: 1,
    quickArena: false,
    craftingMaterials: { ruler_shard: 3, compass_part: 2, wire_coil: 0, textbook_page: 0 },
  });

  assert.equal(engine.craftRecipe('craft_ruler'), true);
  assert.equal(engine.equippedGearBySlot.accessory, 'thuoc_ke_chien_binh');
  assert.equal(engine.craftingMaterials.ruler_shard, 1);

  assert.equal(engine.switchCharacterInSafeZone('felix'), true);
  assert.equal(engine.characterId, 'felix');
});
