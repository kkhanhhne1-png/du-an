import { soundEngine } from './audio';
import { BOSS_CATALOG, BOSS_ORDER, REGIONAL_BOSS_IDS, createAllNightBosses, getSealedBossIds } from './bosses';
import {
  CHARACTERS,
  CRAFT_RECIPES,
  FLOOR_META,
  GEAR_ITEMS,
  MAX_RESCUED_CLASSMATES,
  NIGHT_ENEMY_ARCHETYPES,
  PETS,
} from './data';
import {
  ALL_ROOM_CENTERS,
  FLOOR_LAYOUTS,
  STARTER_UNLOCKED_BOSSES,
  TILE_SIZE,
  VOID_ARENA,
  buildFloorWalls,
  createFinaleKeys,
  createNightHazards,
  createNightInteractables,
} from './floors';
import { ARENA_HEIGHT, ARENA_WIDTH, InputManager } from './input';
import { SpatialHashGrid } from './spatial';
import {
  applyCooldownReduction,
  applyCritMultipliers,
  calculateIncomingDamage,
  computeEffectiveStats,
  formatNightClock,
  getSerenaHealAmount,
  getSkillDamage,
  getVisionRadius,
} from './stats';
import type {
  AcousticWave,
  BossCatalogEntry,
  BossId,
  BossState,
  CharacterId,
  ClueId,
  CompassTrap,
  ComputedStats,
  ConsumableId,
  CraftingMaterialId,
  DayBonus,
  DoppelgangerState,
  Enemy,
  EnemyArchetypeId,
  EnemyProjectile,
  FanZone,
  FinaleStage,
  FloorHazard,
  FloorId,
  GameOutcome,
  GamePhase,
  GearSlot,
  GeometryWarning,
  HudSnapshot,
  MirrorNode,
  NightMinigameState,
  NonExistentKey,
  PetId,
  PlayerProjectile,
  Vec2,
  WallRect,
  WorldInteractable,
} from './types';

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface SlashEffect {
  x: number;
  y: number;
  angle: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface StartRunOptions {
  nightNumber?: number;
  quickArena?: boolean;
  petSlots?: (PetId | null)[];
  equippedGearBySlot?: Partial<Record<GearSlot, string>>;
  unlockedGearIds?: string[];
  consumables?: Record<ConsumableId, number>;
  discoveredClues?: ClueId[];
  dayBonus?: DayBonus;
  defeatedBossIds?: BossId[];
  unlockedBossIds?: BossId[];
  rescuedClassmates?: number;
  craftingMaterials?: Record<CraftingMaterialId, number>;
}

const STORAGE_KEY_COUNT = 'siys_v9_defeated_count';
const STORAGE_KEY_IDS = 'siys_v9_defeated_bosses';
const STORAGE_KEY_UNLOCKED = 'siys_v9_unlocked_bosses';

export function loadSavedNightProgress(): {
  defeatedBossIds: BossId[];
  unlockedBossIds: BossId[];
  defeatedCount: number;
} {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { defeatedBossIds: [], unlockedBossIds: [...STARTER_UNLOCKED_BOSSES], defeatedCount: 0 };
    }
    const rawIds = window.localStorage.getItem(STORAGE_KEY_IDS);
    const rawUnlocked = window.localStorage.getItem(STORAGE_KEY_UNLOCKED);
    const defeatedBossIds: BossId[] = rawIds ? (JSON.parse(rawIds) as BossId[]) : [];
    const unlockedBossIds: BossId[] = rawUnlocked ? (JSON.parse(rawUnlocked) as BossId[]) : [...STARTER_UNLOCKED_BOSSES];
    return {
      defeatedBossIds,
      unlockedBossIds,
      defeatedCount: defeatedBossIds.filter((id) => id !== 'CH1_FINAL').length,
    };
  } catch {
    return { defeatedBossIds: [], unlockedBossIds: [...STARTER_UNLOCKED_BOSSES], defeatedCount: 0 };
  }
}

export function saveNightProgress(defeatedBossIds: BossId[], unlockedBossIds: BossId[]) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const regionalCount = defeatedBossIds.filter((id) => id !== 'CH1_FINAL').length;
    window.localStorage.setItem(STORAGE_KEY_COUNT, String(regionalCount));
    window.localStorage.setItem(STORAGE_KEY_IDS, JSON.stringify(defeatedBossIds));
    window.localStorage.setItem(STORAGE_KEY_UNLOCKED, JSON.stringify(unlockedBossIds));
  } catch {
    // Ignore storage quota / SSR errors
  }
}

function circleIntersectsRect(cx: number, cy: number, cr: number, r: WallRect): boolean {
  const closestX = Math.max(r.x, Math.min(cx, r.x + r.w));
  const closestY = Math.max(r.y, Math.min(cy, r.y + r.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < cr * cr;
}

function distPointToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const l2 = (x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1);
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2));
  return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
}

function angleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

export class GameEngine {
  public phase: GamePhase = 'title';
  public outcome: GameOutcome = null;
  public nightNumber = 1;
  public quickArenaMode = false;

  public currentFloor: FloorId = 'F1';
  public floorFadeTimer = 0;
  public portalCooldown = 0;

  public characterId: CharacterId = 'serena';
  public petSlots: (PetId | null)[] = ['valord', null, null];
  public equippedGearBySlot: Partial<Record<GearSlot, string>> = {};
  public unlockedGearIds: string[] = [];
  public consumables: Record<ConsumableId, number> = {
    milk_box: 1,
    mint_candy: 1,
    peace_charm: 0,
    broken_hourglass: 0,
  };
  public discoveredClues: ClueId[] = ['prologue_veil'];
  public dayBonus: DayBonus = {};
  public unlockedBossIds: BossId[] = [...STARTER_UNLOCKED_BOSSES];
  public rescuedClassmates = 0;
  public craftingMaterials: Record<CraftingMaterialId, number> = {
    ruler_shard: 0,
    compass_part: 0,
    wire_coil: 0,
    textbook_page: 0,
  };
  public hallwayPowerOn = false;
  public lockoutUntilMs: Record<string, number> = {};

  public stats!: ComputedStats;
  public ghostHP = 185;
  public timeRemaining = 240;
  public hysteriaActive = false;

  public player = {
    x: 1000,
    y: 1000,
    vx: 0,
    vy: 0,
    radius: 15,
    facing: 1 as 1 | -1,
    aimAngle: 0,
    walkDist: 0,
    invulnTimer: 0,
    hitFlash: 0,
    m1Cd: 0,
    qCd: 0,
    qStacks: 2,
    qMaxStacks: 2,
    qRechargeTimer: 0,
    zCd: 0,
    xCd: 0,
    rCd: 0,
    petCds: [0, 0, 0] as [number, number, number],
    dashTimer: 0,
    dashDirX: 1,
    dashDirY: 0,
    dashThroughWalls: false,
    postDashEmpower: false,
    hidingInLocker: false,
    defBuffTimer: 0,
    defShredPenalty: 0,
    // Character-specific special state
    serenaHits: 0,
    serenaCritReady: false,
    serenaDashEmpowered: false,
    beliaMirrors: [] as MirrorNode[],
    beliaMirrorEmpower: false,
    beliaTpCd: 0,
    floraPenTimer: 0,
    floraInvulnTimer: 0,
    benevHitTracker: {} as Record<string, number>,
    benevAdaptiveSource: null as string | null,
    benevAdaptiveTimer: 0,
    benevShieldTimer: 0,
    felixTimeStopTimer: 0,
    felixInvisTimer: 0,
    felixCrit10xReady: false,
    aurelDrainTimer: 0,
    tristanPhaseTimer: 0,
    esmeEchoTimer: 0,
  };

  public cameraX = 0;
  public cameraY = 0;
  public trauma = 0;
  public hudDimmed = false;
  public movementHoldSec = 0;
  public combatTimer = 0;

  // V9 Status Debuffs
  public dashLockedTimer = 0;
  public skillsLockedTimer = 0;
  public curseMarkTimer = 0;
  public glitchInvertTimer = 0;
  public paintSlowTimer = 0;
  public paintBlurTimer = 0;
  public valordAlertActive = false;
  public valordAlertDistM: number | null = null;
  public valordAutoCd = 0;

  public walls: WallRect[] = [];
  public wallGrid = new SpatialHashGrid<WallRect>(64);
  public interactables: WorldInteractable[] = [];
  public hazards: FloorHazard[] = [];
  public lockedBossRoom: BossId | null = null;

  public enemies: Enemy[] = [];
  public bosses: Record<BossId, BossState> = {} as Record<BossId, BossState>;
  public activeBossId: BossId | null = null;

  // Finale (Inversion -> 5 Keys -> VOID_01 -> 90s Escape -> Teaser)
  public finaleStage: FinaleStage = 'none';
  public finaleKeys: NonExistentKey[] = [];
  public escapeTimerSec = 90;
  public escapeTremorTimer = 0;
  public doppelganger: DoppelgangerState = {
    active: false,
    invulnerable: true,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 20,
    hp: 8888,
    maxHp: 8888,
    def: 75,
    atk: 48,
    phase: 1,
    aimAngle: 0,
    hitFlash: 0,
    stunTimer: 0,
    attackCooldown: 1.5,
    mirrorCooldown: 0,
    ultimateCooldown: 8,
    dashTimer: 0,
    dashDirX: 1,
    dashDirY: 0,
    healLocked: false,
    defeated: false,
  };
  public doppelWarnings: GeometryWarning[] = [];
  private doppelMirrorQueue: Array<{ kind: 'Q' | 'Z' | 'X'; delay: number }> = [];
  private doppelPhantomTimer = 5;

  public playerProjectiles: PlayerProjectile[] = [];
  public enemyProjectiles: EnemyProjectile[] = [];
  public compassTraps: CompassTrap[] = [];
  public fanZones: FanZone[] = [];
  public acousticWaves: AcousticWave[] = [];
  public floatingTexts: FloatingText[] = [];
  public slashes: SlashEffect[] = [];
  public particles: Particle[] = [];

  public activeNightMinigame: NightMinigameState | null = null;
  public inventoryOpen = false;
  public bigMapOpen = false;
  public nearestInteractable: WorldInteractable | null = null;
  public nearestPrompt: string | null = null;
  public bannerMessage: string | null = null;
  private bannerTimer = 0;

  public runStats = {
    damageDealt: 0,
    damageTaken: 0,
    enemiesDefeated: 0,
    chestsOpened: 0,
    mathSolved: 0,
    elapsedSec: 0,
  };

  private nextId = 1;
  private stepWaveTimer = 0;
  private ambientFogTimer = 0;

  constructor() {
    this.initArena('serena');
  }

  private getNextId(): number {
    return this.nextId++;
  }

  private getActivePets() {
    return this.petSlots.filter((id): id is PetId => Boolean(id)).map((id) => PETS[id]);
  }

  private getEquippedGear() {
    return Object.values(this.equippedGearBySlot)
      .filter((id): id is string => Boolean(id))
      .map((id) => GEAR_ITEMS[id])
      .filter(Boolean);
  }

  public initArena(charId: CharacterId, opts?: StartRunOptions) {
    this.characterId = charId;
    this.phase = 'title';
    this.outcome = null;
    this.nightNumber = opts?.nightNumber ?? 1;
    this.quickArenaMode = opts?.quickArena ?? false;
    this.petSlots = opts?.petSlots ? [...opts.petSlots] : ['valord', null, null];
    this.equippedGearBySlot = opts?.equippedGearBySlot ? { ...opts.equippedGearBySlot } : {};
    this.unlockedGearIds = opts?.unlockedGearIds ? [...opts.unlockedGearIds] : [];
    this.consumables = opts?.consumables
      ? { ...opts.consumables }
      : { milk_box: 1, mint_candy: 1, peace_charm: 0, broken_hourglass: 0 };
    this.discoveredClues = opts?.discoveredClues ? [...opts.discoveredClues] : ['prologue_veil'];
    this.dayBonus = opts?.dayBonus ? { ...opts.dayBonus } : {};
    this.unlockedBossIds = opts?.unlockedBossIds
      ? [...opts.unlockedBossIds]
      : [...STARTER_UNLOCKED_BOSSES];
    this.rescuedClassmates = opts?.rescuedClassmates ?? 0;
    this.craftingMaterials = opts?.craftingMaterials
      ? { ...opts.craftingMaterials }
      : { ruler_shard: 0, compass_part: 0, wire_coil: 0, textbook_page: 0 };
    this.hallwayPowerOn = Boolean(this.dayBonus.powerRestored);
    this.lockoutUntilMs = {};

    this.stats = computeEffectiveStats(charId, this.getActivePets(), this.getEquippedGear(), this.dayBonus);
    this.ghostHP = this.stats.maxHP;
    this.timeRemaining = this.stats.totalTimeSec;
    this.hysteriaActive = false;

    this.currentFloor = this.quickArenaMode ? 'B1' : 'F1';
    this.floorFadeTimer = 0;
    this.portalCooldown = 0;
    const spawnCenter = this.quickArenaMode ? ALL_ROOM_CENTERS.B1_01 : ALL_ROOM_CENTERS.F1_03;
    this.resetPlayerPosition(spawnCenter.x, spawnCenter.y + 40);

    this.activeBossId = null;
    this.lockedBossRoom = null;
    this.bosses = createAllNightBosses(
      () => this.getNextId(),
      opts?.defeatedBossIds ?? [],
      ALL_ROOM_CENTERS,
    );

    if (this.quickArenaMode) {
      // Unlock all boss doors in Quick Arena so player can test immediately
      this.unlockedBossIds = [...REGIONAL_BOSS_IDS];
    }

    this.finaleStage = 'none';
    this.finaleKeys = createFinaleKeys();
    this.escapeTimerSec = 90;
    this.doppelganger.active = false;
    this.doppelganger.defeated = false;
    this.doppelWarnings = [];
    this.doppelMirrorQueue = [];

    this.interactables = createNightInteractables(this.unlockedBossIds, this.hallwayPowerOn);
    this.hazards = createNightHazards();
    this.spawnEnemiesAcrossFloors();

    this.rebuildWalls();
    this.snapCamera();

    this.playerProjectiles = [];
    this.enemyProjectiles = [];
    this.compassTraps = [];
    this.fanZones = [];
    this.acousticWaves = [];
    this.floatingTexts = [];
    this.slashes = [];
    this.particles = [];
    this.activeNightMinigame = null;
    this.inventoryOpen = false;
    this.bigMapOpen = false;
    this.bannerMessage = null;
    this.bannerTimer = 0;
    this.dashLockedTimer = 0;
    this.skillsLockedTimer = 0;
    this.curseMarkTimer = 0;
    this.glitchInvertTimer = 0;
    this.paintSlowTimer = 0;
    this.paintBlurTimer = 0;
    this.runStats = {
      damageDealt: 0,
      damageTaken: 0,
      enemiesDefeated: 0,
      chestsOpened: 0,
      mathSolved: 0,
      elapsedSec: 0,
    };

    soundEngine.setSanityRatio(this.stats.currentINT / this.stats.maxINT);
  }

  private resetPlayerPosition(x: number, y: number) {
    const qMax = CHARACTERS[this.characterId].qMaxStacks;
    this.player = {
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 15,
      facing: 1,
      aimAngle: 0,
      walkDist: 0,
      invulnTimer: 0,
      hitFlash: 0,
      m1Cd: 0,
      qCd: 0,
      qStacks: qMax,
      qMaxStacks: qMax,
      qRechargeTimer: 0,
      zCd: 0,
      xCd: 0,
      rCd: 0,
      petCds: [0, 0, 0],
      dashTimer: 0,
      dashDirX: 1,
      dashDirY: 0,
      dashThroughWalls: false,
      postDashEmpower: false,
      hidingInLocker: false,
      defBuffTimer: 0,
      defShredPenalty: 0,
      serenaHits: 0,
      serenaCritReady: false,
      serenaDashEmpowered: false,
      beliaMirrors: [],
      beliaMirrorEmpower: false,
      beliaTpCd: 0,
      floraPenTimer: 0,
      floraInvulnTimer: 0,
      benevHitTracker: {},
      benevAdaptiveSource: null,
      benevAdaptiveTimer: 0,
      benevShieldTimer: 0,
      felixTimeStopTimer: 0,
      felixInvisTimer: 0,
      felixCrit10xReady: false,
      aurelDrainTimer: 0,
      tristanPhaseTimer: 0,
      esmeEchoTimer: 0,
    };
  }

  public startRun(charId: CharacterId, opts?: StartRunOptions) {
    this.initArena(charId, opts);
    this.phase = 'playing';
    this.outcome = null;
    this.setBanner(
      this.quickArenaMode
        ? 'Đấu Trường Nhanh V9 · Phòng B1_01 đã mở — Tiến vào đối đầu Boss!'
        : `Đêm ${this.nightNumber} · Tự do thám hiểm 5 tầng & 168 phòng. Cẩn thận đồng hồ thời gian thực!`,
      5.0,
    );
  }

  // Quick Showcase hook for URL autostart testing (?autostart=finale / void / escape)
  public startQuickFinaleShowcase(charId: CharacterId, stage: 'chase' | 'void_duel' | 'escape_run') {
    this.initArena(charId, { nightNumber: 3, quickArena: false });
    this.phase = 'playing';
    this.outcome = null;
    for (const id of REGIONAL_BOSS_IDS) {
      this.bosses[id].defeated = true;
    }
    this.rescuedClassmates = 39;

    if (stage === 'chase') {
      this.enterFinaleChase(true);
    } else if (stage === 'void_duel') {
      this.enterFinaleChase(false);
      this.finaleKeys.forEach((k) => {
        k.collected = true;
      });
      this.enterVoidDuel();
    } else {
      this.enterFinaleChase(false);
      this.finaleKeys.forEach((k) => {
        k.collected = true;
      });
      this.bosses.CH1_FINAL.defeated = true;
      this.doppelganger.defeated = true;
      this.enterEscapeRun();
    }
  }

  public rebuildWalls() {
    const sealed = getSealedBossIds(this.unlockedBossIds, this.quickArenaMode);
    const inversion = this.finaleStage === 'chase' || this.finaleStage === 'portal';
    this.walls = buildFloorWalls(this.currentFloor, false, sealed, this.lockedBossRoom, inversion);
    this.wallGrid.rebuild(this.walls);
  }

  private snapCamera() {
    const geom = FLOOR_LAYOUTS[this.currentFloor];
    this.cameraX = Math.max(0, Math.min(geom.width - ARENA_WIDTH, this.player.x - ARENA_WIDTH / 2));
    this.cameraY = Math.max(0, Math.min(geom.height - ARENA_HEIGHT, this.player.y - ARENA_HEIGHT / 2));
  }

  private spawnEnemiesAcrossFloors() {
    this.enemies = [];
    const archetypes: EnemyArchetypeId[] = [
      'zombie',
      'mutated_prefect',
      'dark_supervisor',
      'chalk_wraith',
      'automaton',
      'acid_slime',
      'grimoire',
      'stair_sentinel',
    ];
    const floors: Array<Exclude<FloorId, 'VOID'>> = ['B1', 'F1', 'F2', 'F3', 'RF'];

    for (const fl of floors) {
      const geom = FLOOR_LAYOUTS[fl];
      const count = fl === 'F1' ? 10 : fl === 'F2' ? 9 : fl === 'F3' ? 8 : 6;
      for (let i = 0; i < count; i++) {
        // Place staircase sentinels near portals, others along corridors & non-safe rooms
        const arch =
          i === count - 1 && geom.portals.length > 0
            ? 'stair_sentinel'
            : archetypes[(i + fl.charCodeAt(0)) % archetypes.length];
        const def = NIGHT_ENEMY_ARCHETYPES[arch];
        let sx = geom.width / 2;
        let sy = geom.height / 2;
        let roomId = geom.rooms[0]?.id ?? fl;

        if (arch === 'stair_sentinel' && geom.portals.length > 0) {
          const portal = geom.portals[i % geom.portals.length];
          sx = portal.x + portal.w / 2 + 78;
          sy = portal.y + portal.h / 2;
          roomId = portal.fromRoomId;
        } else {
          const corr = geom.corridorRects[(i + 2) % geom.corridorRects.length];
          if (corr) {
            sx = corr.x + ((i * 193) % Math.max(80, corr.w - 80)) + 40;
            sy = corr.y + ((i * 97) % Math.max(80, corr.h - 80)) + 40;
          }
        }

        // Keep safe spawn F1_03 clear at start
        if (fl === 'F1' && Math.hypot(sx - ALL_ROOM_CENTERS.F1_03.x, sy - ALL_ROOM_CENTERS.F1_03.y) < 320) {
          sx += 420;
        }

        this.enemies.push({
          id: this.getNextId(),
          archetype: arch,
          name: def.name,
          floor: fl,
          roomId,
          spawnX: sx,
          spawnY: sy,
          x: sx,
          y: sy,
          vx: 0,
          vy: 0,
          radius: arch === 'stair_sentinel' || arch === 'automaton' ? 20 : 16,
          hp: def.hp,
          maxHp: def.hp,
          def: def.def,
          atk: def.atk,
          speed: def.spd,
          color: def.color,
          facing: 1,
          walkPhase: 0,
          state: 'idle',
          stateTimer: 0,
          stunTimer: 0,
          slowTimer: 0,
          defShredTimer: 0,
          hitFlash: 0,
          koTimer: 0,
          aimX: sx,
          aimY: sy,
          attackCooldown: 1 + (i % 3) * 0.4,
          stepWaveTimer: 0,
        });
      }
    }
  }

  public setBanner(msg: string, duration = 3.2) {
    this.bannerMessage = msg;
    this.bannerTimer = duration;
  }

  public addFloatingText(x: number, y: number, text: string, color: string, scale = 1) {
    this.floatingTexts.push({ x, y, vy: -34, text, color, life: 0.9, maxLife: 0.9, scale });
  }

  public spawnParticles(x: number, y: number, color: string, count = 8, speed = 130) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = speed * (0.5 + Math.random() * 0.7);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: 2 + Math.random() * 2.5,
        color,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
      });
    }
  }

  private emitAcousticWave(x: number, y: number, maxRadius: number, color = '#38bdf8') {
    this.acousticWaves.push({ x, y, radius: 12, maxRadius, life: 0.75, maxLife: 0.75, color });
  }

  private moveWithWallSlide(x: number, y: number, r: number, dx: number, dy: number, skipWalls = false): Vec2 {
    const geom = FLOOR_LAYOUTS[this.currentFloor];
    const minB = 44 + r;
    const maxW = geom.width - 44 - r;
    const maxH = geom.height - 44 - r;

    if (skipWalls) {
      return {
        x: Math.max(minB, Math.min(maxW, x + dx)),
        y: Math.max(minB, Math.min(maxH, y + dy)),
      };
    }

    let nx = Math.max(minB, Math.min(maxW, x + dx));
    const xWalls = this.wallGrid.queryCircle(nx, y, r + 4);
    for (let i = 0; i < xWalls.length; i++) {
      const w = xWalls[i];
      if (this.player.dashThroughWalls && (w.kind === 'desk' || w.kind === 'bookshelf')) continue;
      if (circleIntersectsRect(nx, y, r, w)) {
        nx = x;
        break;
      }
    }

    let ny = Math.max(minB, Math.min(maxH, y + dy));
    const yWalls = this.wallGrid.queryCircle(nx, ny, r + 4);
    for (let i = 0; i < yWalls.length; i++) {
      const w = yWalls[i];
      if (this.player.dashThroughWalls && (w.kind === 'desk' || w.kind === 'bookshelf')) continue;
      if (circleIntersectsRect(nx, ny, r, w)) {
        ny = y;
        break;
      }
    }

    return { x: nx, y: ny };
  }

  private getEffectivePlayerDef(): number {
    const base = this.stats.def - this.player.defShredPenalty;
    return this.player.defBuffTimer > 0 ? Math.round(base * 1.25) : base;
  }

  public applyDamageToPlayer(rawHpDmg: number, rawIntDmg: number, sourceLabel = 'Quái vật', isAmbient = false) {
    if (this.phase !== 'playing') return;
    if (this.finaleStage === 'teaser') return;

    const invuln =
      this.player.invulnTimer > 0 ||
      this.player.floraInvulnTimer > 0 ||
      this.player.tristanPhaseTimer > 0 ||
      this.player.benevShieldTimer > 0;

    if (invuln) {
      this.addFloatingText(this.player.x, this.player.y - 24, 'MIỄN THƯƠNG!', '#34d399', 1.0);
      return;
    }

    // Benev adaptive tracker (5 consecutive hits from same source -> 90% DR for 6s)
    if (this.characterId === 'benev' && !isAmbient) {
      const count = (this.player.benevHitTracker[sourceLabel] ?? 0) + 1;
      this.player.benevHitTracker[sourceLabel] = count;
      if (count >= 5 && this.player.benevAdaptiveTimer <= 0) {
        this.player.benevAdaptiveTimer = 6.0;
        this.player.benevAdaptiveSource = sourceLabel;
        const cost = Math.round(this.stats.maxINT * 0.05);
        this.stats.currentINT = Math.max(0, this.stats.currentINT - cost);
        this.setBanner(`Thích Nghi Tuyệt Đối (${sourceLabel}): Giảm 90% sát thương trong 6s (-${cost} INT)!`, 3.0);
      }
    }

    const vulnMult = this.curseMarkTimer > 0 ? 1.35 : 1.0;
    const calc = calculateIncomingDamage(rawHpDmg, rawIntDmg, {
      characterId: this.characterId,
      def: this.getEffectivePlayerDef(),
      invulnerable: false,
      benevShieldActive: this.player.benevShieldTimer > 0,
      benevStacks: this.player.benevHitTracker[sourceLabel] ?? 0,
      benevAdaptiveActive: this.player.benevAdaptiveTimer > 0 && this.player.benevAdaptiveSource === sourceLabel,
      intDrainMult: this.stats.intDrainMult,
      ambientIntImmune: this.stats.ambientIntImmune,
      isAmbientHazard: isAmbient,
      isNormalEnemy: sourceLabel.startsWith('enemy_'),
      enemyDmgReduction: this.stats.enemyDmgReduction,
      enemyIntReduction: this.stats.enemyIntReduction,
      vulnerabilityMult: vulnMult,
    });

    if (calc.defLoss > 0) {
      this.stats.currentHP = Math.max(0, this.stats.currentHP - calc.defLoss);
      this.runStats.damageTaken += calc.defLoss;
      this.player.hitFlash = 0.16;
      this.trauma = Math.min(1, this.trauma + 0.35);
      this.combatTimer = 3.0;
      this.addFloatingText(this.player.x, this.player.y - 20, `-${calc.defLoss} HP`, '#fb7185', 1.1);
      soundEngine.playHurt();
    }

    if (calc.intLoss > 0) {
      this.stats.currentINT = Math.max(0, this.stats.currentINT - calc.intLoss);
      this.addFloatingText(this.player.x + 12, this.player.y - 34, `-${calc.intLoss} INT`, '#c084fc', 0.95);
    }

    // Peace charm auto-trigger at <20 INT
    if (this.stats.currentINT < 20 && this.consumables.peace_charm > 0) {
      this.consumables.peace_charm--;
      this.stats.currentINT = Math.min(this.stats.maxINT, this.stats.currentINT + 45);
      this.setBanner('Bùa Giấy Bình An tự kích hoạt: +45 INT!', 3.2);
      soundEngine.playHeal();
    }

    // Check Hysteria (V9 §1.2: INT <= 0 does NOT end the game! Triggers Điên Loạn instead)
    this.updateHysteriaState();

    // Valord auto whistle under 30% HP or INT
    if (
      this.valordAutoCd <= 0 &&
      this.petSlots.includes('valord') &&
      (this.stats.currentHP < this.stats.maxHP * 0.3 || this.stats.currentINT < this.stats.maxINT * 0.3)
    ) {
      this.triggerValordWhistle();
    }

    if (this.stats.currentHP <= 0) {
      this.endNight('defeat_def');
    }
  }

  private updateHysteriaState() {
    if (this.stats.currentINT <= 0) {
      this.stats.currentINT = 0;
      if (!this.hysteriaActive) {
        this.hysteriaActive = true;
        this.setBanner('ĐIÊN LOẠN (INT = 0)! Đảo phím WASD & khóa Z/X! Hãy dùng Kẹo Bạc Hà [5] hoặc hồi INT!', 4.5);
        this.trauma = 0.7;
      }
      soundEngine.setSanityRatio(0);
    } else {
      if (this.hysteriaActive) {
        this.hysteriaActive = false;
        this.setBanner('Đã thoát trạng thái Điên Loạn (INT > 0)!', 2.8);
      }
      soundEngine.setSanityRatio(this.stats.currentINT / Math.max(1, this.stats.maxINT));
    }
  }

  public finishNightEarly() {
    if (this.phase !== 'playing' && this.phase !== 'paused') return;
    this.endNight('victory');
  }

  private endNight(outcome: GameOutcome) {
    this.outcome = outcome;
    this.phase = 'gameover';
    const defeatedIds = BOSS_ORDER.filter((id) => this.bosses[id]?.defeated);
    saveNightProgress(defeatedIds, this.unlockedBossIds);

    if (outcome === 'victory' || outcome === 'chapter_clear') {
      soundEngine.playVictory();
    } else if (outcome === 'defeat_def') {
      soundEngine.playGameOver();
    }
  }

  public equipGear(slot: GearSlot, gearId: string | undefined) {
    const prevRatioHp = this.stats.currentHP / Math.max(1, this.stats.maxHP);
    const prevRatioInt = this.stats.currentINT / Math.max(1, this.stats.maxINT);
    if (gearId) this.equippedGearBySlot[slot] = gearId;
    else delete this.equippedGearBySlot[slot];

    const updated = computeEffectiveStats(this.characterId, this.getActivePets(), this.getEquippedGear(), this.dayBonus);
    updated.currentHP = Math.max(1, Math.round(updated.maxHP * prevRatioHp));
    updated.currentINT = Math.max(0, Math.round(updated.maxINT * prevRatioInt));
    this.stats = updated;
    this.ghostHP = Math.min(updated.maxHP, Math.max(updated.currentHP, this.ghostHP));
    this.updateHysteriaState();
  }

  public switchCharacterInSafeZone(charId: CharacterId): boolean {
    if (!this.canSwitchInSafeZone()) return false;
    if (this.characterId === charId) return false;
    const prevHpRatio = this.stats.currentHP / Math.max(1, this.stats.maxHP);
    const prevIntRatio = this.stats.currentINT / Math.max(1, this.stats.maxINT);
    this.characterId = charId;
    const updated = computeEffectiveStats(charId, this.getActivePets(), this.getEquippedGear(), this.dayBonus);
    updated.currentHP = Math.max(1, Math.round(updated.maxHP * prevHpRatio));
    updated.currentINT = Math.max(0, Math.round(updated.maxINT * prevIntRatio));
    this.stats = updated;
    this.ghostHP = updated.currentHP;
    this.player.qMaxStacks = CHARACTERS[charId].qMaxStacks;
    this.player.qStacks = this.player.qMaxStacks;
    this.updateHysteriaState();
    this.setBanner(`Đã chuyển sang điều khiển ${CHARACTERS[charId].name}!`, 3.0);
    return true;
  }

  public canSwitchInSafeZone(): boolean {
    if (this.currentFloor !== 'F1') return false;
    const room = this.getCurrentRoom();
    return room?.id === 'F1_03' || room?.id === 'F1_31' || room?.id === 'F1_14';
  }

  public useConsumable(id: ConsumableId): boolean {
    if ((this.consumables[id] ?? 0) <= 0) return false;
    if (id === 'peace_charm') return false;

    if (id === 'milk_box') {
      if (this.finaleStage === 'void_duel' && this.doppelganger.healLocked) {
        this.setBanner('Hồi máu bị Khóa trong Giai Đoạn 2 Hư Vô!', 2.2);
        return false;
      }
      this.consumables.milk_box--;
      this.stats.currentHP = Math.min(this.stats.maxHP, this.stats.currentHP + 50);
      this.addFloatingText(this.player.x, this.player.y - 24, '+50 HP', '#38bdf8', 1.15);
      soundEngine.playHeal();
      return true;
    }

    if (id === 'mint_candy') {
      this.consumables.mint_candy--;
      this.stats.currentINT = Math.min(this.stats.maxINT, this.stats.currentINT + 30);
      this.paintSlowTimer = 0;
      this.dashLockedTimer = 0;
      this.updateHysteriaState();
      this.addFloatingText(this.player.x, this.player.y - 24, '+30 INT', '#34d399', 1.15);
      soundEngine.playHeal();
      return true;
    }

    if (id === 'broken_hourglass') {
      this.consumables.broken_hourglass--;
      this.timeRemaining += 25;
      this.addFloatingText(this.player.x, this.player.y - 24, '+25s TIME', '#a78bfa', 1.15);
      soundEngine.playHeal();
      return true;
    }

    return false;
  }

  public craftRecipe(recipeId: string): boolean {
    const rec = CRAFT_RECIPES.find((r) => r.id === recipeId);
    if (!rec) return false;
    if (this.unlockedGearIds.includes(rec.gearId)) return false;
    if (this.rescuedClassmates < rec.requiredRescued) return false;
    for (const [m, q] of Object.entries(rec.materials) as [CraftingMaterialId, number][]) {
      if ((this.craftingMaterials[m] ?? 0) < q) return false;
    }
    for (const [m, q] of Object.entries(rec.materials) as [CraftingMaterialId, number][]) {
      this.craftingMaterials[m] = (this.craftingMaterials[m] ?? 0) - q;
    }
    this.unlockedGearIds.push(rec.gearId);
    const item = GEAR_ITEMS[rec.gearId];
    if (item) this.equipGear(item.slot, item.id);
    soundEngine.playHeal();
    return true;
  }

  // Main Fixed/Variable Frame Step
  public step(rawDt: number, input: InputManager) {
    if (this.phase !== 'playing') return;
    const dt = Math.min(rawDt, 0.05);
    this.runStats.elapsedSec += dt;

    if (this.floorFadeTimer > 0) this.floorFadeTimer = Math.max(0, this.floorFadeTimer - dt);
    if (this.portalCooldown > 0) this.portalCooldown = Math.max(0, this.portalCooldown - dt);
    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - dt);
      if (this.bannerTimer === 0) this.bannerMessage = null;
    }
    if (this.trauma > 0) this.trauma = Math.max(0, this.trauma - dt * 1.4);
    if (this.combatTimer > 0) this.combatTimer = Math.max(0, this.combatTimer - dt);
    if (this.valordAutoCd > 0) this.valordAutoCd = Math.max(0, this.valordAutoCd - dt);

    // Ghost HP trailing bar decay
    if (this.ghostHP > this.stats.currentHP) {
      this.ghostHP = Math.max(this.stats.currentHP, this.ghostHP - dt * 65);
    } else {
      this.ghostHP = this.stats.currentHP;
    }

    // Hotkeys [Tab] Inventory, [M] BigMap, [4][5][6] Consumables
    if (input.consumeJustPressed('Tab')) {
      if (!this.activeNightMinigame) {
        this.inventoryOpen = !this.inventoryOpen;
        if (this.inventoryOpen) this.bigMapOpen = false;
        input.clearAll();
        return;
      }
    }
    if (input.consumeJustPressed('KeyM')) {
      if (!this.activeNightMinigame) {
        this.bigMapOpen = !this.bigMapOpen;
        if (this.bigMapOpen) this.inventoryOpen = false;
        input.clearAll();
        return;
      }
    }

    if (this.inventoryOpen || this.bigMapOpen) return;

    // V9 Real-Time Clock: ALWAYS runs even while activeNightMinigame is open (isTimePaused = false)!
    if (this.finaleStage === 'escape_run') {
      this.escapeTimerSec -= dt;
      this.escapeTremorTimer -= dt;
      if (this.escapeTremorTimer <= 0) {
        this.escapeTremorTimer = 1.6;
        this.trauma = Math.min(0.65, this.trauma + 0.28);
      }
      if (this.escapeTimerSec <= 0) {
        this.escapeTimerSec = 0;
        this.setBanner('Hết 90s đào thoát! Hư Vô nuốt chửng hành lang — quay lại B1/Y Tế!', 4.0);
        this.endNight('defeat_def');
        return;
      }
    } else if (this.finaleStage !== 'chase' && this.finaleStage !== 'portal' && this.finaleStage !== 'teaser') {
      this.timeRemaining -= dt;
      if (this.timeRemaining <= 0) {
        this.timeRemaining = 0;
        this.endNight('dawn_survived');
        return;
      }
    }

    // Active Real-Time Minigame Timer
    if (this.activeNightMinigame) {
      this.activeNightMinigame.timeLeft -= dt;
      if (this.activeNightMinigame.timeLeft <= 0) {
        this.resolveNightMinigame(false, 'Hết giờ giải mã!');
      }
    }

    // Status Debuffs & Cooldowns
    this.tickPlayerCooldownsAndBuffs(dt);

    // Only allow player controls when minigame modal is not capturing UI focus
    if (!this.activeNightMinigame) {
      this.handlePlayerControls(dt, input);
    } else {
      input.tick(dt);
    }

    // Ambient Fog / Sanity Hazard check
    this.stepHazards(dt);

    // Check StairPortal transitions
    this.checkPortalTransitions();

    // Dynamic Boss activation if player walks inside an unlocked Boss room
    this.checkBossRoomActivation();

    // Enemies, Projectiles, Traps, Waves
    this.stepEnemies(dt);
    this.stepActiveBoss(dt);
    this.stepFinaleEntities(dt);
    this.stepProjectilesAndZones(dt);
    this.stepParticlesAndTexts(dt);

    // Valord passive proximity alarm (10m = 320px) & remote key pickup (240px)
    this.stepValordPassive();

    // Update Nearest Interactable
    this.updateNearestPrompt();

    // Camera Smooth Follow
    const geom = FLOOR_LAYOUTS[this.currentFloor];
    const targetCamX = Math.max(0, Math.min(geom.width - ARENA_WIDTH, this.player.x - ARENA_WIDTH / 2));
    const targetCamY = Math.max(0, Math.min(geom.height - ARENA_HEIGHT, this.player.y - ARENA_HEIGHT / 2));
    this.cameraX += (targetCamX - this.cameraX) * Math.min(1, dt * 8);
    this.cameraY += (targetCamY - this.cameraY) * Math.min(1, dt * 8);
    input.setCamera(this.cameraX, this.cameraY, geom.width, geom.height);
    input.tick(dt);
  }

  private tickPlayerCooldownsAndBuffs(dt: number) {
    const p = this.player;
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);
    if (p.m1Cd > 0) p.m1Cd = Math.max(0, p.m1Cd - dt);
    if (p.zCd > 0) p.zCd = Math.max(0, p.zCd - dt);
    if (p.xCd > 0) p.xCd = Math.max(0, p.xCd - dt);
    if (p.rCd > 0) p.rCd = Math.max(0, p.rCd - dt);
    if (p.beliaTpCd > 0) p.beliaTpCd = Math.max(0, p.beliaTpCd - dt);
    if (p.defBuffTimer > 0) p.defBuffTimer = Math.max(0, p.defBuffTimer - dt);
    if (p.floraPenTimer > 0) p.floraPenTimer = Math.max(0, p.floraPenTimer - dt);
    if (p.floraInvulnTimer > 0) {
      p.floraInvulnTimer = Math.max(0, p.floraInvulnTimer - dt);
      if (p.floraInvulnTimer === 0) {
        // Flora R explosion upon shield expiry!
        this.triggerAoEPlayerHit(p.x, p.y, 170, getSkillDamage('flora', 'R_TICK', this.stats), '#10b981', 'NỔ THIÊN THƯ!');
      }
    }
    if (p.benevAdaptiveTimer > 0) p.benevAdaptiveTimer = Math.max(0, p.benevAdaptiveTimer - dt);
    if (p.benevShieldTimer > 0) p.benevShieldTimer = Math.max(0, p.benevShieldTimer - dt);
    if (p.felixTimeStopTimer > 0) p.felixTimeStopTimer = Math.max(0, p.felixTimeStopTimer - dt);
    if (p.felixInvisTimer > 0) p.felixInvisTimer = Math.max(0, p.felixInvisTimer - dt);
    if (p.tristanPhaseTimer > 0) p.tristanPhaseTimer = Math.max(0, p.tristanPhaseTimer - dt);
    if (p.esmeEchoTimer > 0) p.esmeEchoTimer = Math.max(0, p.esmeEchoTimer - dt);

    if (p.aurelDrainTimer > 0) {
      const prev = Math.ceil(p.aurelDrainTimer);
      p.aurelDrainTimer = Math.max(0, p.aurelDrainTimer - dt);
      if (Math.ceil(p.aurelDrainTimer) < prev) {
        this.stats.currentHP = Math.min(this.stats.maxHP, this.stats.currentHP + 6);
        this.stats.currentINT = Math.min(this.stats.maxINT, this.stats.currentINT + 3);
        this.updateHysteriaState();
      }
    }

    for (let i = 0; i < 3; i++) {
      if (p.petCds[i] > 0) p.petCds[i] = Math.max(0, p.petCds[i] - dt);
    }

    // Q stack recharge
    if (p.qStacks < p.qMaxStacks) {
      const qMax = Math.max(1.2, applyCooldownReduction(3.4 - this.stats.dashCdReduce, this.stats.cdr));
      p.qRechargeTimer += dt;
      p.qCd = Math.max(0, qMax - p.qRechargeTimer);
      if (p.qRechargeTimer >= qMax) {
        p.qRechargeTimer = 0;
        p.qStacks++;
        p.qCd = 0;
      }
    } else {
      p.qCd = 0;
    }

    if (this.dashLockedTimer > 0) this.dashLockedTimer = Math.max(0, this.dashLockedTimer - dt);
    if (this.skillsLockedTimer > 0) this.skillsLockedTimer = Math.max(0, this.skillsLockedTimer - dt);
    if (this.curseMarkTimer > 0) this.curseMarkTimer = Math.max(0, this.curseMarkTimer - dt);
    if (this.glitchInvertTimer > 0) this.glitchInvertTimer = Math.max(0, this.glitchInvertTimer - dt);
    if (this.paintSlowTimer > 0) this.paintSlowTimer = Math.max(0, this.paintSlowTimer - dt);
    if (this.paintBlurTimer > 0) this.paintBlurTimer = Math.max(0, this.paintBlurTimer - dt);

    // Mirror pulse
    for (const m of p.beliaMirrors) m.pulse += dt * 4;
  }

  private handlePlayerControls(dt: number, input: InputManager) {
    const p = this.player;
    p.aimAngle = Math.atan2(input.worldY - p.y, input.worldX - p.x);

    // Locker hiding exit
    if (p.hidingInLocker) {
      if (input.consumeJustPressed('KeyF') || input.consumeRightMouseJustPressed() || input.consumeJustPressed('Space')) {
        p.hidingInLocker = false;
        this.setBanner('Đã rời khỏi Tủ Locker.', 2.0);
      }
      return;
    }

    // Consumables [4][5][6]
    if (input.consumeJustPressed('Digit4')) this.useConsumable('milk_box');
    if (input.consumeJustPressed('Digit5')) this.useConsumable('mint_candy');
    if (input.consumeJustPressed('Digit6')) this.useConsumable('broken_hourglass');

    // Pet Skills [1][2][3]
    if (input.consumeJustPressed('Digit1')) this.triggerPetSlot(0);
    if (input.consumeJustPressed('Digit2')) this.triggerPetSlot(1);
    if (input.consumeJustPressed('Digit3')) this.triggerPetSlot(2);

    // Dash motion override
    if (p.dashTimer > 0) {
      p.dashTimer = Math.max(0, p.dashTimer - dt);
      const dashSpd = 680;
      const moved = this.moveWithWallSlide(p.x, p.y, p.radius, p.dashDirX * dashSpd * dt, p.dashDirY * dashSpd * dt);
      p.x = moved.x;
      p.y = moved.y;
      if (p.dashTimer === 0) {
        p.dashThroughWalls = false;
      }
    } else {
      let ix = 0;
      let iy = 0;
      if (input.isHeld('KeyW') || input.isHeld('ArrowUp')) iy -= 1;
      if (input.isHeld('KeyS') || input.isHeld('ArrowDown')) iy += 1;
      if (input.isHeld('KeyA') || input.isHeld('ArrowLeft')) ix -= 1;
      if (input.isHeld('KeyD') || input.isHeld('ArrowRight')) ix += 1;

      // V9 Hysteria (INT <= 0) or BOSS_43 Glitch inverts WASD!
      if (this.hysteriaActive || this.glitchInvertTimer > 0) {
        ix = -ix;
        iy = -iy;
      }

      if (ix !== 0 || iy !== 0) {
        this.movementHoldSec += dt;
        const len = Math.hypot(ix, iy);
        const crouching = input.isHeld('KeyC');
        const speedMult =
          (crouching ? 0.55 : 1.0) *
          (this.paintSlowTimer > 0 ? 0.35 : 1.0) *
          (p.tristanPhaseTimer > 0 ? 1.3 : 1.0) *
          (this.finaleStage === 'escape_run' ? 1.15 : 1.0);
        const effSpd = this.stats.spd * speedMult * 1.4; // crisp arcade responsiveness on V9 scale
        const dx = (ix / len) * effSpd * dt;
        const dy = (iy / len) * effSpd * dt;
        const oldDist = p.walkDist;
        const moved = this.moveWithWallSlide(p.x, p.y, p.radius, dx, dy);
        p.walkDist += Math.hypot(moved.x - p.x, moved.y - p.y);
        p.x = moved.x;
        p.y = moved.y;
        if (ix !== 0) p.facing = ix > 0 ? 1 : -1;

        this.stepWaveTimer += dt;
        if (!crouching && Math.floor(p.walkDist / 96) > Math.floor(oldDist / 96)) {
          this.emitAcousticWave(p.x, p.y, 180, '#38bdf8');
        }
      } else {
        this.movementHoldSec = Math.max(0, this.movementHoldSec - dt * 2);
      }
      this.hudDimmed = this.movementHoldSec > 1.0 || this.combatTimer > 0;
    }

    // [Q] Dash (2 stacks, 0.25s I-frame)
    if (input.consumeJustPressed('KeyQ')) {
      if (this.dashLockedTimer > 0) {
        this.addFloatingText(p.x, p.y - 24, 'KHÓA [Q]!', '#f59e0b');
      } else if (p.qStacks > 0 && p.dashTimer <= 0) {
        p.qStacks--;
        let dx = 0;
        let dy = 0;
        if (input.isHeld('KeyW')) dy -= 1;
        if (input.isHeld('KeyS')) dy += 1;
        if (input.isHeld('KeyA')) dx -= 1;
        if (input.isHeld('KeyD')) dx += 1;
        if (this.hysteriaActive || this.glitchInvertTimer > 0) {
          dx = -dx;
          dy = -dy;
        }
        if (dx === 0 && dy === 0) {
          dx = Math.cos(p.aimAngle);
          dy = Math.sin(p.aimAngle);
        } else {
          const l = Math.hypot(dx, dy);
          dx /= l;
          dy /= l;
        }
        p.dashDirX = dx;
        p.dashDirY = dy;
        p.dashTimer = 0.2;
        p.invulnTimer = Math.max(p.invulnTimer, 0.25);
        p.dashThroughWalls = this.petSlots.includes('tristan');
        if (this.stats.postDashBonusDmg > 0) p.postDashEmpower = true;
        soundEngine.playDash();
        this.spawnParticles(p.x, p.y, CHARACTERS[this.characterId].color, 7, 110);
        this.queueDoppelMirror('Q');
      }
    }

    // [F] or [M2] Interact / Mirror TP
    if (input.consumeJustPressed('KeyF') || input.consumeRightMouseJustPressed()) {
      if (this.nearestInteractable) {
        this.interactWithNearest();
        return;
      }
      // Belina Mirror Teleport via M2
      if (this.characterId === 'belia' && p.beliaMirrors.length === 2 && p.beliaTpCd <= 0) {
        const nearIdx = p.beliaMirrors.findIndex((m) => Math.hypot(m.x - p.x, m.y - p.y) <= 70);
        if (nearIdx !== -1) {
          const other = p.beliaMirrors[1 - nearIdx];
          p.x = other.x;
          p.y = other.y;
          p.beliaTpCd = 1.8;
          p.beliaMirrorEmpower = true;
          soundEngine.playSkill('mirror');
          this.spawnParticles(p.x, p.y, '#e879f9', 10, 140);
          return;
        }
      }
    }

    // [M1] Basic Attack
    if ((input.mouseHeld || input.consumeMouseJustPressed() || input.consumeJustPressed('Space')) && p.m1Cd <= 0) {
      this.performBasicAttack();
    }

    // [Z] Skill 1 (Blocked if Hysteria active or skillsLockedTimer > 0!)
    if (input.consumeJustPressed('KeyZ') && p.zCd <= 0) {
      if (this.hysteriaActive || this.skillsLockedTimer > 0) {
        this.addFloatingText(p.x, p.y - 24, 'KHÓA [Z]!', '#f43f5e');
      } else {
        this.performSkillZ();
        this.queueDoppelMirror('Z');
      }
    }

    // [X] Skill 2
    if (input.consumeJustPressed('KeyX') && p.xCd <= 0) {
      if (this.hysteriaActive || this.skillsLockedTimer > 0) {
        this.addFloatingText(p.x, p.y - 24, 'KHÓA [X]!', '#f43f5e');
      } else {
        this.performSkillX();
        this.queueDoppelMirror('X');
      }
    }

    // [R] Ultimate / Passive Active
    if (input.consumeJustPressed('KeyR') && p.rCd <= 0) {
      this.performSkillR();
    }
  }

  private queueDoppelMirror(kind: 'Q' | 'Z' | 'X') {
    if (this.finaleStage === 'void_duel' && this.doppelganger.active && this.doppelganger.phase === 1) {
      // V9 §5.3: 0.1s delay 1:1 skill mirror!
      this.doppelMirrorQueue.push({ kind, delay: 0.1 });
    }
  }

  private performBasicAttack() {
    const p = this.player;
    const def = CHARACTERS[this.characterId];
    const baseCd = def.skills[0].cooldown * (this.characterId === 'flora' && p.floraPenTimer > 0 ? 0.68 : 1);
    p.m1Cd = applyCooldownReduction(baseCd, this.stats.cdr);
    this.combatTimer = 3.0;

    let rawDmg = getSkillDamage(
      this.characterId,
      p.beliaMirrorEmpower ? 'M1_EMPOWERED' : 'M1',
      this.stats,
      { floraPenActive: p.floraPenTimer > 0 },
    );
    if (p.postDashEmpower) {
      rawDmg += this.stats.postDashBonusDmg;
      p.postDashEmpower = false;
    }

    const critRes = applyCritMultipliers(rawDmg, {
      serenaCritReady: this.characterId === 'serena' && p.serenaCritReady,
      felixTimeStopActive: this.characterId === 'felix' && p.felixTimeStopTimer > 0,
      felixCrit10xReady: this.characterId === 'felix' && p.felixCrit10xReady,
      currentINT: this.stats.currentINT,
    });
    if (this.characterId === 'serena' && p.serenaCritReady) p.serenaCritReady = false;
    if (this.characterId === 'felix' && p.felixCrit10xReady && p.felixTimeStopTimer <= 0) {
      p.felixCrit10xReady = false;
    }

    // Serena empowered dash M1 after [X]
    if (this.characterId === 'serena' && p.serenaDashEmpowered) {
      p.serenaDashEmpowered = false;
      const moved = this.moveWithWallSlide(p.x, p.y, p.radius, Math.cos(p.aimAngle) * 110, Math.sin(p.aimAngle) * 110);
      p.x = moved.x;
      p.y = moved.y;
    }

    if (this.characterId === 'felix' || (this.characterId === 'belia' && p.beliaMirrorEmpower)) {
      const isLaser = this.characterId === 'belia' && p.beliaMirrorEmpower;
      p.beliaMirrorEmpower = false;
      this.playerProjectiles.push({
        id: this.getNextId(),
        kind: isLaser ? 'fan' : 'cube',
        x: p.x + Math.cos(p.aimAngle) * 16,
        y: p.y + Math.sin(p.aimAngle) * 16,
        vx: Math.cos(p.aimAngle) * (isLaser ? 660 : 540),
        vy: Math.sin(p.aimAngle) * (isLaser ? 660 : 540),
        radius: isLaser ? 14 : 9,
        damage: critRes.damage,
        color: isLaser ? '#e879f9' : def.color,
        life: 0.9,
        maxLife: 0.9,
        pierce: isLaser,
        hitIds: new Set(),
      });
      soundEngine.playHit(isLaser);
      return;
    }

    const range =
      (this.characterId === 'flora' && p.floraPenTimer > 0
        ? 175
        : this.characterId === 'belia'
          ? 165
          : 112) + this.stats.m1RangeBonus;

    this.slashes.push({
      x: p.x,
      y: p.y,
      angle: p.aimAngle,
      radius: range,
      color: critRes.isCrit ? '#facc15' : def.color,
      life: 0.16,
      maxLife: 0.16,
    });
    soundEngine.playHit(critRes.isCrit);

    const hits = this.hitEnemiesInCone(p.x, p.y, p.aimAngle, range, Math.PI * 0.48, critRes.damage, critRes.isCrit);
    if (hits > 0 && this.characterId === 'serena') {
      p.serenaHits++;
      p.zCd = Math.max(0, p.zCd - 0.4);
      p.xCd = Math.max(0, p.xCd - 0.4);
      p.rCd = Math.max(0, p.rCd - 0.4);
      if (p.serenaHits >= 5) {
        p.serenaHits = 0;
        p.serenaCritReady = true;
      }
    }
    if (hits > 0 && this.characterId === 'flora') {
      this.spawnParticles(p.x + Math.cos(p.aimAngle) * (range * 0.65), p.y + Math.sin(p.aimAngle) * (range * 0.65), '#10b981', 6, 90);
    }
  }

  private performSkillZ() {
    const p = this.player;
    const sk = CHARACTERS[this.characterId].skills[2];
    p.zCd = applyCooldownReduction(sk.cooldown, this.stats.cdr);
    this.combatTimer = 3.0;

    if (this.characterId === 'serena') {
      // V9 §1.2 Serena Z: +25% DEF temp buff 6s, heal +15 INT +25 HP
      p.defBuffTimer = 6.0;
      const healHp = getSerenaHealAmount(this.stats);
      this.stats.currentHP = Math.min(this.stats.maxHP, this.stats.currentHP + healHp);
      this.stats.currentINT = Math.min(this.stats.maxINT, this.stats.currentINT + 15);
      this.updateHysteriaState();
      this.addFloatingText(p.x, p.y - 26, `+25% DEF · +${healHp} HP · +15 INT`, '#f97316', 1.1);
      soundEngine.playHeal();
    } else if (this.characterId === 'belia') {
      // V9 §1.2 Belina Z: 220% ATK + stun 1.5s
      const dmg = getSkillDamage('belia', 'Z_HIT', this.stats);
      this.slashes.push({ x: p.x, y: p.y, angle: p.aimAngle, radius: 175, color: '#a855f7', life: 0.22, maxLife: 0.22 });
      this.hitEnemiesInCone(p.x, p.y, p.aimAngle, 185, Math.PI * 0.55, dmg, true, 1.5, 45);
      soundEngine.playSkill('fan');
    } else if (this.characterId === 'flora') {
      // V9 §1.2 Flora Z: Acid smoke flask (50% slow, -40% enemy DEF) + pen reach boost
      p.floraPenTimer = 8.0;
      const tx = p.x + Math.cos(p.aimAngle) * 140;
      const ty = p.y + Math.sin(p.aimAngle) * 140;
      this.hazards.push({
        id: `flora_acid_${this.getNextId()}`,
        floor: this.currentFloor,
        kind: 'flora_acid_zone',
        x: tx,
        y: ty,
        radius: 135,
        life: 6.5,
      });
      this.addFloatingText(tx, ty - 20, 'KHÓI AXIT -40% DEF!', '#10b981', 1.05);
      soundEngine.playSkill('pen');
    } else if (this.characterId === 'benev') {
      // V9 §1.2 Benev Z: Iron Shield blocking 100% attacks for 4s
      p.benevShieldTimer = 4.0;
      this.addFloatingText(p.x, p.y - 26, 'LÁ CHẮN SẮT 4.0s!', '#eab308', 1.1);
      soundEngine.playSkill('wall');
    } else if (this.characterId === 'felix') {
      // V9 §1.2 Felix Z: 8 tiles (256px) sprint + 1.5s invisibility
      const moved = this.moveWithWallSlide(
        p.x,
        p.y,
        p.radius,
        Math.cos(p.aimAngle) * (8 * TILE_SIZE),
        Math.sin(p.aimAngle) * (8 * TILE_SIZE),
      );
      p.x = moved.x;
      p.y = moved.y;
      p.felixInvisTimer = 1.5;
      p.invulnTimer = Math.max(p.invulnTimer, 0.5);
      this.triggerAoEPlayerHit(p.x, p.y, 130, getSkillDamage('felix', 'Z_EXPLODE', this.stats), '#06b6d4', 'TÀNG HÌNH 1.5s!');
      soundEngine.playSkill('board');
    }
  }

  private performSkillX() {
    const p = this.player;
    const sk = CHARACTERS[this.characterId].skills[3];
    p.xCd = applyCooldownReduction(sk.cooldown, this.stats.cdr);
    this.combatTimer = 3.0;

    if (this.characterId === 'serena') {
      p.serenaDashEmpowered = true;
      const dmg = getSkillDamage('serena', 'X_HIT', this.stats);
      this.slashes.push({ x: p.x, y: p.y, angle: p.aimAngle, radius: 135, color: '#fb923c', life: 0.22, maxLife: 0.22 });
      this.hitEnemiesInCone(p.x, p.y, p.aimAngle, 145, Math.PI * 0.55, dmg, false, 0.6, 120);
      soundEngine.playHit(true);
    } else if (this.characterId === 'belia') {
      if (p.beliaMirrors.length >= 2) p.beliaMirrors.shift();
      p.beliaMirrors.push({
        id: this.getNextId(),
        x: p.x,
        y: p.y,
        label: `Gương ${p.beliaMirrors.length + 1}`,
        pulse: 0,
      });
      this.addFloatingText(p.x, p.y - 20, 'ĐẶT GƯƠNG [M2]', '#e879f9');
      soundEngine.playSkill('mirror');
    } else if (this.characterId === 'flora') {
      const moved = this.moveWithWallSlide(p.x, p.y, p.radius, Math.cos(p.aimAngle) * 90, Math.sin(p.aimAngle) * 90);
      p.x = moved.x;
      p.y = moved.y;
      this.hitEnemiesInCone(p.x, p.y, p.aimAngle, 150, Math.PI * 0.65, getSkillDamage('flora', 'X_HIT', this.stats), false, 0.8, 130);
      soundEngine.playSkill('wall');
    } else if (this.characterId === 'benev') {
      this.compassTraps.push({
        id: this.getNextId(),
        x: p.x,
        y: p.y,
        radius: 95,
        remaining: 5.5,
        tickTimer: 0.2,
      });
      soundEngine.playSkill('compass');
    } else if (this.characterId === 'felix') {
      const dmg = getSkillDamage('felix', 'X_HIT', this.stats);
      for (let i = -2; i <= 3; i++) {
        const a = p.aimAngle + i * 0.14;
        this.playerProjectiles.push({
          id: this.getNextId(),
          kind: 'rain_cube',
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * 340,
          vy: Math.sin(a) * 340,
          radius: 10,
          damage: dmg,
          color: '#22d3ee',
          life: 1.5,
          maxLife: 1.5,
          explosionDamage: dmg,
          explosionRadius: 72,
          hitIds: new Set(),
        });
      }
      soundEngine.playSkill('board');
    }
  }

  private performSkillR() {
    const p = this.player;
    const sk = CHARACTERS[this.characterId].skills[4];
    p.rCd = applyCooldownReduction(sk.cooldown, this.stats.cdr);
    this.combatTimer = 3.0;

    if (this.characterId === 'serena') {
      this.triggerAoEPlayerHit(p.x, p.y, 200, getSkillDamage('serena', 'R_TICK', this.stats), '#f97316', 'HỘI ĐỒNG XUNG KÍCH!');
      soundEngine.playSkill('slam');
    } else if (this.characterId === 'belia') {
      this.fanZones.push({ id: this.getNextId(), x: p.x, y: p.y, radius: 145, remaining: 4.5 });
      this.hitEnemiesInCone(p.x, p.y, p.aimAngle, 200, Math.PI * 2, getSkillDamage('belia', 'R_TICK', this.stats), false, 0.5, 110);
      soundEngine.playSkill('fan');
    } else if (this.characterId === 'flora') {
      p.floraInvulnTimer = 2.5;
      this.addFloatingText(p.x, p.y - 24, 'MIỄN NHIỄM 2.5s!', '#34d399', 1.15);
      soundEngine.playSkill('pen');
    } else if (this.characterId === 'benev') {
      const dmg = getSkillDamage('benev', 'R_TICK', this.stats);
      this.hitEnemiesInCone(p.x, p.y, p.aimAngle, 150, Math.PI * 0.75, dmg, true, 1.4, -120);
      soundEngine.playSkill('slam');
    } else if (this.characterId === 'felix') {
      p.felixTimeStopTimer = 3.0;
      p.felixCrit10xReady = true;
      this.addFloatingText(p.x, p.y - 26, 'NGƯNG ĐỌNG 3.0s · x10 SẴN!', '#22d3ee', 1.2);
      soundEngine.playTimeStop();
    }
  }

  private triggerPetSlot(slotIdx: number) {
    const pid = this.petSlots[slotIdx];
    if (!pid || this.player.petCds[slotIdx] > 0) return;

    const pDef = PETS[pid];
    this.player.petCds[slotIdx] = pDef.activeCooldown;

    if (pid === 'valord') {
      this.triggerValordWhistle();
    } else if (pid === 'esme') {
      this.player.esmeEchoTimer = 5.0;
      const target = this.findNearestTargetOnFloor(this.player.x, this.player.y, 460);
      if (target) {
        this.damageTarget(target, 160 + this.stats.atk * 2, true);
      }
      this.setBanner('Esme: Thuần Khiết Xuất Kích!', 2.2);
    } else if (pid === 'tristan') {
      this.player.tristanPhaseTimer = 2.5;
      this.player.invulnTimer = Math.max(this.player.invulnTimer, 2.0);
      this.paintSlowTimer = 0;
      this.setBanner('Tristan: Miễn nhiễm 2s & +30% SPD!', 2.2);
    } else if (pid === 'aurel') {
      this.player.aurelDrainTimer = 4.0;
      this.setBanner('Aurel: Hút máu & hồi phục 4s!', 2.2);
    } else if (pid === 'skyla') {
      for (let i = 0; i < 3; i++) {
        if (i !== slotIdx && this.player.petCds[i] > 0) {
          this.player.petCds[i] = Math.max(0, this.player.petCds[i] - 5);
        }
      }
      this.player.zCd = Math.max(0, this.player.zCd - 3);
      this.player.xCd = Math.max(0, this.player.xCd - 3);
      this.setBanner('Skyla: Tua giảm 5s hồi chiêu đồng đội!', 2.2);
    }
    soundEngine.playPet();
  }

  private triggerValordWhistle() {
    this.valordAutoCd = 20;
    this.stats.currentINT = Math.min(this.stats.maxINT, this.stats.currentINT + 12);
    this.updateHysteriaState();
    for (const e of this.enemies) {
      if (e.floor === this.currentFloor && Math.hypot(e.x - this.player.x, e.y - this.player.y) <= 360) {
        e.slowTimer = Math.max(e.slowTimer, 4.0);
        e.stunTimer = Math.max(e.stunTimer, 1.5);
      }
    }
    this.emitAcousticWave(this.player.x, this.player.y, 340, '#38bdf8');
    this.addFloatingText(this.player.x, this.player.y - 30, 'VALORD HÚ CÒI! +12 INT', '#38bdf8', 1.1);
  }

  private stepValordPassive() {
    if (!this.petSlots.includes('valord')) {
      this.valordAlertActive = false;
      this.valordAlertDistM = null;
      return;
    }

    let minDist = Infinity;
    for (const e of this.enemies) {
      if (e.floor !== this.currentFloor || e.hp <= 0 || e.koTimer > 0) continue;
      const d = Math.hypot(e.x - this.player.x, e.y - this.player.y);
      if (d < minDist) minDist = d;
    }
    if (this.finaleStage === 'chase' && this.doppelganger.active) {
      const d = Math.hypot(this.doppelganger.x - this.player.x, this.doppelganger.y - this.player.y);
      if (d < minDist) minDist = d;
    }

    // V9 §1.2 Valord 10m (320px) proximity radar
    if (minDist <= 10 * TILE_SIZE) {
      this.valordAlertActive = true;
      this.valordAlertDistM = Number((minDist / TILE_SIZE).toFixed(1));
    } else {
      this.valordAlertActive = false;
      this.valordAlertDistM = null;
    }

    // Remote Key pickup within 240px
    if (this.finaleStage === 'chase') {
      for (const k of this.finaleKeys) {
        if (!k.collected && k.floor === this.currentFloor && Math.hypot(k.x - this.player.x, k.y - this.player.y) <= 240) {
          this.collectFinaleKey(k);
        }
      }
    }
  }

  private triggerAoEPlayerHit(x: number, y: number, radius: number, rawDmg: number, color: string, label?: string) {
    this.spawnParticles(x, y, color, 14, 160);
    if (label) this.addFloatingText(x, y - 22, label, color, 1.15);
    this.hitEnemiesInCone(x, y, 0, radius, Math.PI * 2, rawDmg, false);
  }

  private hitEnemiesInCone(
    ox: number,
    oy: number,
    dirAngle: number,
    range: number,
    fovHalf: number,
    dmg: number,
    isCrit: boolean,
    stunSec = 0,
    knockback = 35,
  ): number {
    let hitCount = 0;

    for (const e of this.enemies) {
      if (e.floor !== this.currentFloor || e.hp <= 0 || e.koTimer > 0) continue;
      const d = Math.hypot(e.x - ox, e.y - oy);
      if (d > range + e.radius) continue;
      if (fovHalf < Math.PI && angleDiff(Math.atan2(e.y - oy, e.x - ox), dirAngle) > fovHalf) continue;
      this.applyDamageToEnemy(e, dmg, isCrit, stunSec, knockback, ox, oy);
      hitCount++;
    }

    if (this.activeBossId) {
      const b = this.bosses[this.activeBossId];
      if (b && !b.defeated && b.floor === this.currentFloor) {
        const d = Math.hypot(b.x - ox, b.y - oy);
        if (d <= range + b.radius && (fovHalf >= Math.PI || angleDiff(Math.atan2(b.y - oy, b.x - ox), dirAngle) <= fovHalf)) {
          this.applyDamageToBoss(b, dmg, isCrit, stunSec);
          hitCount++;
        }
      }
    }

    if (this.finaleStage === 'void_duel' && this.doppelganger.active && !this.doppelganger.invulnerable) {
      const dg = this.doppelganger;
      const d = Math.hypot(dg.x - ox, dg.y - oy);
      if (d <= range + dg.radius && (fovHalf >= Math.PI || angleDiff(Math.atan2(dg.y - oy, dg.x - ox), dirAngle) <= fovHalf)) {
        this.applyDamageToDoppelganger(dg, dmg, isCrit, stunSec);
        hitCount++;
      }
    }

    return hitCount;
  }

  private findNearestTargetOnFloor(x: number, y: number, maxRange: number): Enemy | BossState | null {
    let best: Enemy | BossState | null = null;
    let bestD = maxRange;
    for (const e of this.enemies) {
      if (e.floor !== this.currentFloor || e.hp <= 0 || e.koTimer > 0) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    if (this.activeBossId) {
      const b = this.bosses[this.activeBossId];
      if (b && !b.defeated && b.floor === this.currentFloor) {
        const d = Math.hypot(b.x - x, b.y - y);
        if (d < bestD) best = b;
      }
    }
    return best;
  }

  private damageTarget(t: Enemy | BossState, dmg: number, isCrit: boolean) {
    if ('archetype' in t) this.applyDamageToEnemy(t, dmg, isCrit, 0, 20, this.player.x, this.player.y);
    else this.applyDamageToBoss(t, dmg, isCrit, 0);
  }

  private applyDamageToEnemy(e: Enemy, rawDmg: number, isCrit: boolean, stunSec: number, kb: number, ox: number, oy: number) {
    const defMult = e.defShredTimer > 0 ? 1.4 : 100 / (100 + e.def);
    const archMult = e.archetype === 'automaton' ? 0.5 : 1.0; // Automaton 50% DR
    const finalDmg = Math.max(4, Math.round(rawDmg * defMult * archMult));
    e.hp = Math.max(0, e.hp - finalDmg);
    e.hitFlash = 0.14;
    if (stunSec > 0) e.stunTimer = Math.max(e.stunTimer, stunSec);
    this.runStats.damageDealt += finalDmg;

    const a = Math.atan2(e.y - oy, e.x - ox);
    const moved = this.moveWithWallSlide(e.x, e.y, e.radius, Math.cos(a) * kb, Math.sin(a) * kb, e.archetype === 'chalk_wraith');
    e.x = moved.x;
    e.y = moved.y;

    if (this.player.aurelDrainTimer > 0) {
      this.stats.currentHP = Math.min(this.stats.maxHP, this.stats.currentHP + Math.round(finalDmg * 0.2));
    }

    this.addFloatingText(e.x, e.y - 20, `${finalDmg}${isCrit ? '!' : ''}`, isCrit ? '#facc15' : '#ffffff', isCrit ? 1.25 : 0.95);
    this.spawnParticles(e.x, e.y, e.color, 6, 120);

    if (e.hp <= 0) {
      e.koTimer = 24;
      this.runStats.enemiesDefeated++;
      this.addFloatingText(e.x, e.y - 34, 'HẠ GỤC!', '#34d399', 1.1);
      // V9 Automaton death self-destruct blast
      if (e.archetype === 'automaton') {
        this.spawnParticles(e.x, e.y, '#f97316', 18, 220);
        if (Math.hypot(this.player.x - e.x, this.player.y - e.y) <= 105) {
          this.applyDamageToPlayer(48, 8, 'enemy_automaton_boom');
        }
      }
      // Small material drop
      const mats: CraftingMaterialId[] = ['ruler_shard', 'compass_part', 'wire_coil', 'textbook_page'];
      const drop = mats[e.id % mats.length];
      this.craftingMaterials[drop] = (this.craftingMaterials[drop] ?? 0) + 1;
    }
  }

  private applyDamageToBoss(b: BossState, rawDmg: number, isCrit: boolean, stunSec: number) {
    // BOSS_55 anti-cheese note in catalog: allow victory once fought cleanly, reduce DR by defeated count
    const defMult = 100 / (100 + Math.max(0, b.def));
    const finalDmg = Math.max(5, Math.round(rawDmg * defMult));
    b.hp = Math.max(0, b.hp - finalDmg);
    b.hitFlash = 0.14;
    if (stunSec > 0) b.stunTimer = Math.max(b.stunTimer, stunSec * 0.65);
    this.runStats.damageDealt += finalDmg;

    if (this.player.aurelDrainTimer > 0) {
      this.stats.currentHP = Math.min(this.stats.maxHP, this.stats.currentHP + Math.round(finalDmg * 0.16));
    }

    this.addFloatingText(b.x, b.y - 28, `${finalDmg}${isCrit ? '!' : ''}`, isCrit ? '#facc15' : '#ffffff', isCrit ? 1.3 : 1.0);
    this.spawnParticles(b.x, b.y, '#fb7185', 6, 130);

    if (b.phase === 1 && b.hp > 0 && b.hp <= b.maxHp * 0.5) {
      b.phase = 2;
      b.phaseTransitionTimer = 1.6;
      this.trauma = 0.5;
      this.setBanner(`${b.name} bước vào GIAI ĐOẠN 2 (CUỒNG NỘ)!`, 3.5);
    }

    if (b.hp <= 0) {
      this.handleBossDefeated(b);
    }
  }

  private handleBossDefeated(b: BossState) {
    b.defeated = true;
    b.active = false;
    b.warnings = [];
    this.activeBossId = null;
    this.lockedBossRoom = null;
    this.rebuildWalls();

    this.rescuedClassmates = Math.min(MAX_RESCUED_CLASSMATES, this.rescuedClassmates + 1);
    const mats: CraftingMaterialId[] = ['ruler_shard', 'compass_part', 'wire_coil', 'textbook_page'];
    for (const m of mats) this.craftingMaterials[m] = (this.craftingMaterials[m] ?? 0) + 1;

    const defeatedIds = BOSS_ORDER.filter((id) => this.bosses[id]?.defeated);
    saveNightProgress(defeatedIds, this.unlockedBossIds);

    soundEngine.playVictory();
    this.setBanner(`ĐÃ HẠ ${b.name}! Cứu thêm 1 bạn học (${this.rescuedClassmates}/39) & +Nguyên Liệu Chế Tạo!`, 4.5);

    // Check if all 55 Regional Bosses are defeated -> Chapter 1 Finale!
    const regionalDefeated = REGIONAL_BOSS_IDS.filter((id) => this.bosses[id]?.defeated).length;
    if (regionalDefeated >= REGIONAL_BOSS_IDS.length && this.finaleStage === 'none') {
      this.enterFinaleChase(true);
    }
  }

  private applyDamageToDoppelganger(dg: DoppelgangerState, rawDmg: number, isCrit: boolean, stunSec: number) {
    const defMult = 100 / (100 + dg.def);
    const finalDmg = Math.max(8, Math.round(rawDmg * defMult));
    dg.hp = Math.max(0, dg.hp - finalDmg);
    dg.hitFlash = 0.14;
    if (stunSec > 0) dg.stunTimer = Math.max(dg.stunTimer, stunSec * 0.5);
    this.runStats.damageDealt += finalDmg;

    this.addFloatingText(dg.x, dg.y - 28, `${finalDmg}${isCrit ? '!' : ''}`, isCrit ? '#facc15' : '#ffffff', 1.2);
    this.spawnParticles(dg.x, dg.y, '#f43f5e', 8, 150);

    if (dg.phase === 1 && dg.hp > 0 && dg.hp <= dg.maxHp * 0.5) {
      dg.phase = 2;
      dg.healLocked = true;
      this.trauma = 0.7;
      this.setBanner('CH1_FINAL GIAI ĐOẠN 2: Xúc tu Hư Vô, Khóa Hồi Máu & Tia Chết 360°!', 4.5);
    }

    if (dg.hp <= 0) {
      dg.defeated = true;
      dg.active = false;
      this.bosses.CH1_FINAL.defeated = true;
      this.doppelWarnings = [];
      saveNightProgress(BOSS_ORDER.filter((id) => this.bosses[id]?.defeated), this.unlockedBossIds);
      this.enterEscapeRun();
    }
  }

  public enterFinaleChase(showBanner = true) {
    this.finaleStage = 'chase';
    this.finaleKeys = createFinaleKeys();
    this.activeBossId = null;
    this.lockedBossRoom = null;
    this.doppelganger.active = true;
    this.doppelganger.invulnerable = true;
    this.doppelganger.hp = 8888;
    this.doppelganger.maxHp = 8888;
    this.doppelganger.phase = 1;
    this.doppelganger.x = this.player.x + 260;
    this.doppelganger.y = this.player.y;
    this.rebuildWalls();
    if (showBanner) {
      this.trauma = 0.85;
      this.setBanner('BIẾN DỊ TOÀN TRƯỜNG (55/55 BOSS)! Bản Thể Hắc Ám truy sát — Tìm đủ 5 Chìa Khóa Không Tồn Tại!', 5.5);
    }
  }

  private collectFinaleKey(k: NonExistentKey) {
    if (k.collected) return;
    k.collected = true;
    soundEngine.playMathSuccess();
    const collected = this.finaleKeys.filter((x) => x.collected).length;
    this.addFloatingText(k.x, k.y - 20, `${collected}/5 CHÌA KHÓA!`, '#c084fc', 1.25);
    if (collected >= this.finaleKeys.length) {
      this.finaleStage = 'portal';
      this.rebuildWalls();
      this.setBanner('ĐỦ 5/5 CHÌA KHÓA! Chạy tới Khe Nứt VOID_01 giữa F3_01 & F3_02!', 5.0);
    } else {
      this.setBanner(`Đã thu ${collected}/5 Chìa Khóa Không Tồn Tại (${k.label})!`, 3.5);
    }
  }

  public enterVoidDuel() {
    this.finaleStage = 'void_duel';
    this.currentFloor = 'VOID';
    this.floorFadeTimer = 0.3;
    const center = ALL_ROOM_CENTERS.VOID_01;
    this.player.x = center.x - 240;
    this.player.y = center.y;
    this.doppelganger.active = true;
    this.doppelganger.invulnerable = false;
    this.doppelganger.hp = 8888;
    this.doppelganger.maxHp = 8888;
    this.doppelganger.phase = 1;
    this.doppelganger.healLocked = false;
    this.doppelganger.defeated = false;
    this.doppelganger.x = center.x + 240;
    this.doppelganger.y = center.y;
    this.doppelWarnings = [];
    this.doppelMirrorQueue = [];
    this.timeRemaining = 180;
    this.rebuildWalls();
    this.snapCamera();
    this.setBanner('VOID_01 · ĐẠI CHIẾN CH1_FINAL (8888 HP)! Né Tia Hư Vô 360° bằng [Q]!', 5.0);
  }

  public enterEscapeRun() {
    this.finaleStage = 'escape_run';
    this.currentFloor = 'F3';
    this.floorFadeTimer = 0.3;
    const f302 = ALL_ROOM_CENTERS.F3_02;
    this.player.x = f302.x;
    this.player.y = f302.y;
    this.escapeTimerSec = 90.0;
    this.rebuildWalls();
    this.snapCamera();
    this.setBanner('ĐÃ HẠ CH1_FINAL! CHẠY TRỐN TRONG 90 GIÂY VỀ CỔNG CHÍNH (F1_03)!', 5.5);
  }

  private checkPortalTransitions() {
    if (this.portalCooldown > 0) return;
    const geom = FLOOR_LAYOUTS[this.currentFloor];
    for (const p of geom.portals) {
      if (this.player.x >= p.x && this.player.x <= p.x + p.w && this.player.y >= p.y && this.player.y <= p.y + p.h) {
        this.currentFloor = p.toFloor;
        this.player.x = p.targetX;
        this.player.y = p.targetY;
        this.floorFadeTimer = 0.3;
        this.portalCooldown = 0.85;
        this.player.beliaMirrors = [];
        this.rebuildWalls();
        this.snapCamera();
        this.setBanner(`${FLOOR_META[p.toFloor].label} · ${p.label}`, 2.5);
        // Doppelganger crosses floors during chase!
        if (this.finaleStage === 'chase' && this.doppelganger.active) {
          this.doppelganger.x = p.targetX + 210;
          this.doppelganger.y = p.targetY;
        }
        return;
      }
    }
  }

  private checkBossRoomActivation() {
    if (this.finaleStage !== 'none') return;
    if (this.activeBossId) {
      const b = this.bosses[this.activeBossId];
      if (!b || b.defeated || b.floor !== this.currentFloor) {
        this.activeBossId = null;
        this.lockedBossRoom = null;
        this.rebuildWalls();
      }
      return;
    }

    const room = this.getCurrentRoom();
    if (!room || !room.bossRoom) return;
    const boss = this.bosses[room.bossRoom];
    if (!boss || boss.defeated) return;
    if (!this.quickArenaMode && !this.unlockedBossIds.includes(boss.bossKind)) return;

    // Must be comfortably inside the room beyond doorway threshold
    if (
      this.player.x > room.x + 42 &&
      this.player.x < room.x + room.w - 42 &&
      this.player.y > room.y + 42 &&
      this.player.y < room.y + room.h - 42
    ) {
      boss.active = true;
      this.activeBossId = boss.bossKind;
      this.lockedBossRoom = boss.bossKind;
      this.rebuildWalls();
      this.setBanner(`GIAO CHIẾN BOSS: ${boss.name} (${boss.maxHp} HP)!`, 3.5);
      soundEngine.playWarning();
    }
  }

  private stepHazards(dt: number) {
    this.ambientFogTimer += dt;
    const applyAmbientTick = this.ambientFogTimer >= 1.2;
    if (applyAmbientTick) this.ambientFogTimer = 0;

    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const hz = this.hazards[i];
      if (hz.life !== undefined) {
        hz.life -= dt;
        if (hz.life <= 0) {
          this.hazards.splice(i, 1);
          continue;
        }
      }
      if (hz.cooldown && hz.cooldown > 0) hz.cooldown = Math.max(0, hz.cooldown - dt);
      if (hz.floor !== this.currentFloor) continue;

      const dist = Math.hypot(this.player.x - hz.x, this.player.y - hz.y);
      if (hz.kind === 'dark_fog' && !this.hallwayPowerOn && applyAmbientTick && dist <= hz.radius) {
        this.applyDamageToPlayer(0, 3, 'ambient_dark_fog', true);
      } else if (hz.kind === 'acid_puddle' && dist <= hz.radius && (hz.cooldown ?? 0) <= 0) {
        hz.cooldown = 1.6;
        // V9 §3.1 Acid Slime puddle melts -5 DEF permanently for the night!
        this.player.defShredPenalty += 5;
        this.applyDamageToPlayer(14, 0, 'enemy_acid_puddle');
        this.addFloatingText(this.player.x, this.player.y - 36, 'AXIT -5 DEF!', '#a3e635', 1.15);
      } else if (hz.kind === 'whisper_trap' && !hz.triggered && dist <= hz.radius) {
        hz.triggered = true;
        this.activeNightMinigame = { kind: 'nmg3_calm', hazardId: hz.id, timeLeft: 10 };
      } else if (hz.kind === 'flora_acid_zone') {
        for (const e of this.enemies) {
          if (e.floor === hz.floor && e.hp > 0 && Math.hypot(e.x - hz.x, e.y - hz.y) <= hz.radius) {
            e.slowTimer = Math.max(e.slowTimer, 0.5);
            e.defShredTimer = Math.max(e.defShredTimer, 0.8);
          }
        }
      }
    }
  }

  private stepEnemies(dt: number) {
    if (this.player.felixTimeStopTimer > 0) return;

    for (const e of this.enemies) {
      if (e.koTimer > 0) {
        e.koTimer = Math.max(0, e.koTimer - dt);
        if (e.koTimer === 0) {
          e.hp = e.maxHp;
          e.x = e.spawnX;
          e.y = e.spawnY;
        }
        continue;
      }
      if (e.floor !== this.currentFloor || e.hp <= 0) continue;
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.defShredTimer > 0) e.defShredTimer = Math.max(0, e.defShredTimer - dt);
      if (e.slowTimer > 0) e.slowTimer = Math.max(0, e.slowTimer - dt);
      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        continue;
      }

      if (e.attackCooldown > 0) e.attackCooldown = Math.max(0, e.attackCooldown - dt);

      const playerHidden = this.player.hidingInLocker || this.player.felixInvisTimer > 0;
      const d = Math.hypot(this.player.x - e.x, this.player.y - e.y);
      const aggroRange = e.archetype === 'dark_supervisor' ? 420 : e.archetype === 'zombie' ? 380 : 320;

      if (!playerHidden && d <= aggroRange) {
        const a = Math.atan2(this.player.y - e.y, this.player.x - e.x);
        const spd = e.speed * (e.slowTimer > 0 ? 0.5 : 1.0);
        const stopDist = e.archetype === 'acid_slime' || e.archetype === 'grimoire' ? 165 : e.radius + this.player.radius + 6;
        if (d > stopDist) {
          const moved = this.moveWithWallSlide(
            e.x,
            e.y,
            e.radius,
            Math.cos(a) * spd * dt,
            Math.sin(a) * spd * dt,
            e.archetype === 'chalk_wraith',
          );
          e.x = moved.x;
          e.y = moved.y;
          e.walkPhase += dt * 6;
          e.facing = Math.cos(a) >= 0 ? 1 : -1;
        }

        // Acoustic footstep wave (mutated_prefect is completely silent!)
        if (e.archetype !== 'mutated_prefect') {
          e.stepWaveTimer -= dt;
          if (e.stepWaveTimer <= 0) {
            e.stepWaveTimer = 1.4;
            this.emitAcousticWave(e.x, e.y, 130, e.color);
          }
        }

        // Archetype Attacks
        if (e.attackCooldown <= 0) {
          if (e.archetype === 'acid_slime') {
            e.attackCooldown = 2.6;
            this.enemyProjectiles.push({
              id: this.getNextId(),
              sourceId: e.id,
              attackType: 'acid_spit',
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 240,
              vy: Math.sin(a) * 240,
              radius: 9,
              defDamage: e.atk,
              intDamage: 2,
              color: '#a3e635',
              life: 1.8,
            });
            this.hazards.push({
              id: `acid_pool_${this.getNextId()}`,
              floor: this.currentFloor,
              kind: 'acid_puddle',
              x: this.player.x,
              y: this.player.y,
              radius: 42,
              life: 7.0,
              cooldown: 0.5,
            });
          } else if (e.archetype === 'grimoire') {
            e.attackCooldown = 2.4;
            this.enemyProjectiles.push({
              id: this.getNextId(),
              sourceId: e.id,
              attackType: 'grimoire_book',
              x: e.x,
              y: e.y,
              vx: Math.cos(a) * 280,
              vy: Math.sin(a) * 280,
              radius: 10,
              defDamage: e.atk,
              intDamage: 6,
              lockSkillsSec: 3.0,
              color: '#c084fc',
              life: 2.0,
            });
          } else if (d <= e.radius + this.player.radius + 22) {
            e.attackCooldown = 1.5;
            if (e.archetype === 'mutated_prefect') {
              this.curseMarkTimer = 6.0;
              this.applyDamageToPlayer(e.atk, 15, 'enemy_prefect');
            } else if (e.archetype === 'dark_supervisor') {
              this.dashLockedTimer = 5.0;
              this.emitAcousticWave(e.x, e.y, 25 * TILE_SIZE, '#fb7185');
              this.applyDamageToPlayer(e.atk, 8, 'enemy_supervisor');
            } else if (e.archetype === 'chalk_wraith') {
              this.paintBlurTimer = 2.5;
              this.applyDamageToPlayer(e.atk, 5, 'enemy_wraith');
            } else if (e.archetype === 'stair_sentinel') {
              const movedP = this.moveWithWallSlide(this.player.x, this.player.y, this.player.radius, Math.cos(a) * 110, Math.sin(a) * 110);
              this.player.x = movedP.x;
              this.player.y = movedP.y;
              this.applyDamageToPlayer(e.atk, 6, 'enemy_sentinel');
            } else {
              this.applyDamageToPlayer(e.atk, 2, `enemy_${e.archetype}`);
            }
          }
        }
      }
    }
  }

  private stepActiveBoss(dt: number) {
    if (!this.activeBossId) return;
    const b = this.bosses[this.activeBossId];
    if (!b || b.defeated || b.floor !== this.currentFloor) return;
    if (this.player.felixTimeStopTimer > 0) return;

    if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt);
    if (b.phaseTransitionTimer > 0) {
      b.phaseTransitionTimer = Math.max(0, b.phaseTransitionTimer - dt);
      return;
    }
    if (b.stunTimer > 0) {
      b.stunTimer = Math.max(0, b.stunTimer - dt);
      return;
    }

    const meta: BossCatalogEntry = BOSS_CATALOG[b.bossKind];
    const phaseMult = b.phase === 2 ? 1.35 : 1.0;

    // Move toward player
    const dx = this.player.x - b.x;
    const dy = this.player.y - b.y;
    const d = Math.hypot(dx, dy) || 1;
    const baseSpd = meta.style === 'brute' ? 128 : meta.style === 'caster' ? 88 : 108;
    if (d > 85) {
      const moved = this.moveWithWallSlide(b.x, b.y, b.radius, (dx / d) * baseSpd * phaseMult * dt, (dy / d) * baseSpd * phaseMult * dt);
      b.x = moved.x;
      b.y = moved.y;
    }

    // Step geometry warnings
    for (let i = b.warnings.length - 1; i >= 0; i--) {
      const w = b.warnings[i];
      if (w.windupRemaining > 0) {
        w.windupRemaining -= dt;
        if (w.windupRemaining <= 0) {
          this.triggerGeometryWarning(w, b.bossKind);
        }
      } else {
        w.activeRemaining -= dt;
        if (w.activeRemaining <= 0) b.warnings.splice(i, 1);
      }
    }

    // Issue boss pattern
    b.actionTimer -= dt;
    if (b.actionTimer <= 0) {
      b.actionTimer = b.phase === 2 ? 1.9 : 2.6;
      const a = Math.atan2(dy, dx);
      if (meta.style === 'caster' || meta.style === 'mirror') {
        b.warnings.push({
          id: this.getNextId(),
          kind: 'line_laser',
          x1: b.x,
          y1: b.y,
          x2: b.x + Math.cos(a) * 340,
          y2: b.y + Math.sin(a) * 340,
          width: 44,
          radius: 0,
          angleStart: a,
          angleEnd: a,
          windupRemaining: 0.95,
          windupTotal: 0.95,
          activeRemaining: 0.35,
          triggered: false,
          defDamage: 38 + meta.tier * 10,
          intDamage: 8,
          label: meta.name,
        });
      } else if (meta.style === 'toxic' || meta.style === 'trapper') {
        b.warnings.push({
          id: this.getNextId(),
          kind: 'acid_pool',
          x1: this.player.x,
          y1: this.player.y,
          x2: this.player.x,
          y2: this.player.y,
          width: 0,
          radius: 95,
          angleStart: 0,
          angleEnd: Math.PI * 2,
          windupRemaining: 0.9,
          windupTotal: 0.9,
          activeRemaining: 0.4,
          triggered: false,
          defDamage: 32 + meta.tier * 10,
          intDamage: 10,
          label: 'Vùng Nguy Hiểm',
        });
      } else if (meta.style === 'acoustic' || meta.style === 'sentinel') {
        b.warnings.push({
          id: this.getNextId(),
          kind: 'ring_shock',
          x1: b.x,
          y1: b.y,
          x2: b.x,
          y2: b.y,
          width: 0,
          radius: 175,
          angleStart: 0,
          angleEnd: Math.PI * 2,
          windupRemaining: 0.95,
          windupTotal: 0.95,
          activeRemaining: 0.3,
          triggered: false,
          defDamage: 36 + meta.tier * 10,
          intDamage: 12,
          label: 'Sóng Âm Chấn Động',
        });
      } else {
        b.warnings.push({
          id: this.getNextId(),
          kind: 'cone_sweep',
          x1: b.x,
          y1: b.y,
          x2: b.x,
          y2: b.y,
          width: 0,
          radius: 185,
          angleStart: a - 0.65,
          angleEnd: a + 0.65,
          windupRemaining: 0.85,
          windupTotal: 0.85,
          activeRemaining: 0.3,
          triggered: false,
          defDamage: 42 + meta.tier * 10,
          intDamage: 5,
          label: 'Quét Cận Chiến',
        });
      }

      if (b.bossKind === 'BOSS_43' && Math.random() < 0.35) {
        this.glitchInvertTimer = 3.0;
        this.setBanner('BOSS_43 Glitch: Đảo ngược phím WASD trong 3 giây!', 2.5);
      }
    }
  }

  private triggerGeometryWarning(w: GeometryWarning, source: string) {
    w.triggered = true;
    const px = this.player.x;
    const py = this.player.y;
    let hit = false;

    if (w.kind === 'line_laser') {
      hit = distPointToSegment(px, py, w.x1, w.y1, w.x2, w.y2) <= w.width / 2 + this.player.radius;
    } else if (w.kind === 'ring_shock' || w.kind === 'acid_pool') {
      hit = Math.hypot(px - w.x1, py - w.y1) <= w.radius + this.player.radius;
    } else if (w.kind === 'cone_sweep') {
      const dist = Math.hypot(px - w.x1, py - w.y1);
      const mid = (w.angleStart + w.angleEnd) / 2;
      const half = Math.abs(w.angleEnd - w.angleStart) / 2;
      hit = dist <= w.radius + this.player.radius && angleDiff(Math.atan2(py - w.y1, px - w.x1), mid) <= half;
    } else if (w.kind === 'void_ray_360') {
      hit = Math.hypot(px - w.x1, py - w.y1) <= w.radius;
    }

    if (hit) {
      this.applyDamageToPlayer(w.defDamage, w.intDamage, `boss_${source}`);
    }
    soundEngine.playSkill('slam');
  }

  private stepFinaleEntities(dt: number) {
    // Check finaleKeys direct pickup
    if (this.finaleStage === 'chase') {
      for (const k of this.finaleKeys) {
        if (!k.collected && k.floor === this.currentFloor && Math.hypot(k.x - this.player.x, k.y - this.player.y) <= 44) {
          this.collectFinaleKey(k);
        }
      }
    }

    // Check Escape Gate overlap in F1_03 during escape_run
    if (this.finaleStage === 'escape_run' && this.currentFloor === 'F1') {
      const f103 = ALL_ROOM_CENTERS.F1_03;
      if (Math.hypot(this.player.x - f103.x, this.player.y - (f103.y + 70)) <= 56) {
        this.finaleStage = 'teaser';
        this.endNight('chapter_clear');
        return;
      }
    }

    if (!this.doppelganger.active || this.doppelganger.defeated) return;
    if (this.player.felixTimeStopTimer > 0) return;

    const dg = this.doppelganger;
    if (dg.hitFlash > 0) dg.hitFlash = Math.max(0, dg.hitFlash - dt);
    if (dg.stunTimer > 0) {
      dg.stunTimer = Math.max(0, dg.stunTimer - dt);
      return;
    }

    // Mirror queue (0.1s reaction in VOID_01 Phase 1!)
    for (let i = this.doppelMirrorQueue.length - 1; i >= 0; i--) {
      const mq = this.doppelMirrorQueue[i];
      mq.delay -= dt;
      if (mq.delay <= 0) {
        this.doppelMirrorQueue.splice(i, 1);
        const a = Math.atan2(this.player.y - dg.y, this.player.x - dg.x);
        if (mq.kind === 'Q') {
          dg.dashTimer = 0.18;
          dg.dashDirX = Math.cos(a);
          dg.dashDirY = Math.sin(a);
        } else {
          this.enemyProjectiles.push({
            id: this.getNextId(),
            sourceId: 999,
            attackType: `mirror_${mq.kind}`,
            x: dg.x,
            y: dg.y,
            vx: Math.cos(a) * 440,
            vy: Math.sin(a) * 440,
            radius: 13,
            defDamage: 48,
            intDamage: 16,
            color: '#f43f5e',
            life: 1.8,
          });
        }
      }
    }

    // Doppel warnings (Phase 2 Void Laser 360 + Tentacle)
    for (let i = this.doppelWarnings.length - 1; i >= 0; i--) {
      const w = this.doppelWarnings[i];
      if (w.windupRemaining > 0) {
        w.windupRemaining -= dt;
        if (w.windupRemaining <= 0) this.triggerGeometryWarning(w, 'CH1_FINAL');
      } else {
        w.activeRemaining -= dt;
        if (w.activeRemaining <= 0) this.doppelWarnings.splice(i, 1);
      }
    }

    const dx = this.player.x - dg.x;
    const dy = this.player.y - dg.y;
    const d = Math.hypot(dx, dy) || 1;
    const spd = this.finaleStage === 'chase' ? 165 : dg.phase === 2 ? 150 : 120;
    const stepD = dg.dashTimer > 0 ? 520 : spd;
    if (dg.dashTimer > 0) dg.dashTimer = Math.max(0, dg.dashTimer - dt);

    const moved = this.moveWithWallSlide(
      dg.x,
      dg.y,
      dg.radius,
      ((dg.dashTimer > 0 ? dg.dashDirX : dx / d) * stepD) * dt,
      ((dg.dashTimer > 0 ? dg.dashDirY : dy / d) * stepD) * dt,
      this.finaleStage === 'chase',
    );
    dg.x = moved.x;
    dg.y = moved.y;
    dg.aimAngle = Math.atan2(dy, dx);

    dg.attackCooldown -= dt;
    if (dg.attackCooldown <= 0) {
      dg.attackCooldown = dg.phase === 2 ? 1.8 : 2.4;
      if (d <= 64) {
        this.applyDamageToPlayer(this.finaleStage === 'chase' ? 70 : 52, 18, 'CH1_FINAL_melee');
      } else if (this.finaleStage === 'void_duel') {
        if (dg.phase === 2) {
          this.doppelWarnings.push({
            id: this.getNextId(),
            kind: 'void_ray_360',
            x1: dg.x,
            y1: dg.y,
            x2: dg.x,
            y2: dg.y,
            width: 0,
            radius: 360,
            angleStart: 0,
            angleEnd: Math.PI * 2,
            windupRemaining: 1.05,
            windupTotal: 1.05,
            activeRemaining: 0.35,
            triggered: false,
            defDamage: 75,
            intDamage: 24,
            label: 'HƯ VÔ TẬN DIỆT 360°',
          });
        } else {
          const a = Math.atan2(dy, dx);
          this.doppelWarnings.push({
            id: this.getNextId(),
            kind: 'line_laser',
            x1: dg.x,
            y1: dg.y,
            x2: dg.x + Math.cos(a) * 420,
            y2: dg.y + Math.sin(a) * 420,
            width: 48,
            radius: 0,
            angleStart: a,
            angleEnd: a,
            windupRemaining: 0.85,
            windupTotal: 0.85,
            activeRemaining: 0.3,
            triggered: false,
            defDamage: 54,
            intDamage: 16,
            label: 'Tia Hắc Ám',
          });
        }
      }
    }

    // Phase 2 summons 5 Pet Phantasms bolts periodically
    if (this.finaleStage === 'void_duel' && dg.phase === 2) {
      this.doppelPhantomTimer -= dt;
      if (this.doppelPhantomTimer <= 0) {
        this.doppelPhantomTimer = 5.5;
        for (let i = 0; i < 5; i++) {
          const a = dg.aimAngle + ((i - 2) * 0.32);
          this.enemyProjectiles.push({
            id: this.getNextId(),
            sourceId: 999,
            attackType: 'pet_phantom',
            x: VOID_ARENA.x + VOID_ARENA.w / 2 + Math.cos(a) * 160,
            y: VOID_ARENA.y + VOID_ARENA.h / 2 + Math.sin(a) * 160,
            vx: Math.cos(a + Math.PI) * 260,
            vy: Math.sin(a + Math.PI) * 260,
            radius: 12,
            defDamage: 32,
            intDamage: 10,
            color: '#a855f7',
            life: 2.2,
          });
        }
      }
    }
  }

  private stepProjectilesAndZones(dt: number) {
    // Player Projectiles
    for (let i = this.playerProjectiles.length - 1; i >= 0; i--) {
      const pr = this.playerProjectiles[i];
      pr.life -= dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      let expired = pr.life <= 0;
      const nearbyWalls = this.wallGrid.queryCircle(pr.x, pr.y, pr.radius + 2);
      if (nearbyWalls.some((w) => w.kind !== 'desk' && circleIntersectsRect(pr.x, pr.y, pr.radius, w))) {
        expired = true;
      }

      for (const e of this.enemies) {
        if (e.floor !== this.currentFloor || e.hp <= 0 || e.koTimer > 0 || pr.hitIds.has(e.id)) continue;
        if (Math.hypot(e.x - pr.x, e.y - pr.y) <= e.radius + pr.radius) {
          pr.hitIds.add(e.id);
          this.applyDamageToEnemy(e, pr.damage, false, 0, 20, pr.x, pr.y);
          if (!pr.pierce) expired = true;
        }
      }

      if (this.activeBossId) {
        const b = this.bosses[this.activeBossId];
        if (b && !b.defeated && !pr.hitIds.has(b.id) && Math.hypot(b.x - pr.x, b.y - pr.y) <= b.radius + pr.radius) {
          pr.hitIds.add(b.id);
          this.applyDamageToBoss(b, pr.damage, false, 0);
          if (!pr.pierce) expired = true;
        }
      }

      if (this.finaleStage === 'void_duel' && this.doppelganger.active && !this.doppelganger.invulnerable) {
        const dg = this.doppelganger;
        if (!pr.hitIds.has(99999) && Math.hypot(dg.x - pr.x, dg.y - pr.y) <= dg.radius + pr.radius) {
          pr.hitIds.add(99999);
          this.applyDamageToDoppelganger(dg, pr.damage, false, 0);
          if (!pr.pierce) expired = true;
        }
      }

      if (expired) {
        if (pr.explosionDamage && pr.explosionRadius) {
          this.triggerAoEPlayerHit(pr.x, pr.y, pr.explosionRadius, pr.explosionDamage, pr.color);
        }
        this.playerProjectiles.splice(i, 1);
      }
    }

    // Enemy Projectiles
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      ep.life -= dt;
      ep.x += ep.vx * dt;
      ep.y += ep.vy * dt;

      // Destroyed by Benev Compass Trap
      if (this.compassTraps.some((ct) => Math.hypot(ct.x - ep.x, ct.y - ep.y) <= ct.radius)) {
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      if (Math.hypot(ep.x - this.player.x, ep.y - this.player.y) <= ep.radius + this.player.radius) {
        if (ep.lockSkillsSec) this.skillsLockedTimer = Math.max(this.skillsLockedTimer, ep.lockSkillsSec);
        this.applyDamageToPlayer(ep.defDamage, ep.intDamage, ep.attackType);
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      const walls = this.wallGrid.queryCircle(ep.x, ep.y, ep.radius + 2);
      if (ep.life <= 0 || walls.some((w) => w.kind !== 'desk' && circleIntersectsRect(ep.x, ep.y, ep.radius, w))) {
        this.enemyProjectiles.splice(i, 1);
      }
    }

    // Benev Compass Traps & Belina Fan Zones
    for (let i = this.compassTraps.length - 1; i >= 0; i--) {
      const ct = this.compassTraps[i];
      ct.remaining -= dt;
      ct.tickTimer -= dt;
      if (ct.tickTimer <= 0) {
        ct.tickTimer = 0.5;
        this.hitEnemiesInCone(ct.x, ct.y, 0, ct.radius, Math.PI * 2, getSkillDamage('benev', 'X_HIT', this.stats), false, 0, 12);
      }
      if (ct.remaining <= 0) this.compassTraps.splice(i, 1);
    }

    for (let i = this.fanZones.length - 1; i >= 0; i--) {
      const fz = this.fanZones[i];
      fz.remaining -= dt;
      for (const e of this.enemies) {
        if (e.floor === this.currentFloor && e.hp > 0 && Math.hypot(e.x - fz.x, e.y - fz.y) <= fz.radius) {
          e.defShredTimer = Math.max(e.defShredTimer, 1.0);
        }
      }
      if (fz.remaining <= 0) this.fanZones.splice(i, 1);
    }

    // Acoustic waves
    for (let i = this.acousticWaves.length - 1; i >= 0; i--) {
      const w = this.acousticWaves[i];
      w.life -= dt;
      w.radius = w.maxRadius * (1 - w.life / w.maxLife);
      if (w.life <= 0) this.acousticWaves.splice(i, 1);
    }
  }

  private stepParticlesAndTexts(dt: number) {
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  private updateNearestPrompt() {
    this.nearestInteractable = null;
    this.nearestPrompt = null;

    let best: WorldInteractable | null = null;
    let bestDist = 72;
    for (const it of this.interactables) {
      if (it.floor !== this.currentFloor || it.opened) continue;
      if (it.kind === 'void_rift_wall' && this.finaleStage !== 'portal') continue;
      if (it.kind === 'escape_main_gate' && this.finaleStage !== 'escape_run') continue;
      const d = Math.hypot(it.x - this.player.x, it.y - this.player.y);
      if (d < bestDist) {
        bestDist = d;
        best = it;
      }
    }

    if (best) {
      this.nearestInteractable = best;
      const lockedUntil = this.lockoutUntilMs[best.id] ?? 0;
      const now = Date.now();
      if (lockedUntil > now) {
        const rem = Math.ceil((lockedUntil - now) / 1000);
        this.nearestPrompt = `Đang khóa phạt (${rem}s) — ${best.label}`;
      } else {
        this.nearestPrompt = `[F/M2] ${best.label}`;
      }
    }
  }

  private interactWithNearest() {
    const it = this.nearestInteractable;
    if (!it) return;

    const lockedUntil = this.lockoutUntilMs[it.id] ?? 0;
    if (lockedUntil > Date.now()) {
      const rem = Math.ceil((lockedUntil - Date.now()) / 1000);
      this.setBanner(`Bảng mật mã bị khóa phạt! Chờ ${rem} giây nữa.`, 2.5);
      return;
    }

    if (it.kind === 'principal_seal') {
      this.setBanner('Văn Phòng Hiệu Trưởng (F3_01) niêm phong bởi 4 sợi xiềng xích Chương 2!', 4.0);
      return;
    }

    if (it.kind === 'escape_main_gate') {
      if (this.finaleStage === 'escape_run') {
        this.finaleStage = 'teaser';
        this.endNight('chapter_clear');
      }
      return;
    }

    if (it.kind === 'void_rift_wall') {
      this.activeNightMinigame = {
        kind: 'void_keys_lock',
        title: 'Mở Cánh Cửa Căn Phòng Không Tồn Tại (VOID_01)',
        keysCollected: this.finaleKeys.filter((k) => k.collected).length,
        timeLeft: 16,
      };
      return;
    }

    if (it.kind === 'breaker_box') {
      it.opened = true;
      this.hallwayPowerOn = true;
      this.setBanner('Đã bật Cầu Dao Tổng! Hành lang sáng rực!', 3.2);
      soundEngine.playMathSuccess();
      return;
    }

    if (it.kind === 'clue_spot' && it.clueId) {
      it.opened = true;
      if (!this.discoveredClues.includes(it.clueId)) this.discoveredClues.push(it.clueId);
      this.setBanner('Đã ghi nhận manh mối mới vào Sổ Tay [Tab]!', 3.0);
      soundEngine.playMathSuccess();
      return;
    }

    if (it.kind === 'cage') {
      it.opened = true;
      this.rescuedClassmates = Math.min(MAX_RESCUED_CLASSMATES, this.rescuedClassmates + 1);
      this.setBanner(`${it.label} đã được giải cứu! Cứu: ${this.rescuedClassmates}/39`, 3.5);
      soundEngine.playMathSuccess();
      return;
    }

    if (it.kind === 'locker') {
      it.opened = true;
      this.runStats.chestsOpened++;
      const roll = Math.random();
      if (roll < 0.45) {
        this.consumables.milk_box++;
        this.setBanner('Tủ đồ: Tìm thấy +1 Hộp Sữa Học Đường [4]!', 3.0);
      } else {
        this.consumables.mint_candy++;
        this.setBanner('Tủ đồ: Tìm thấy +1 Kẹo Bạc Hà Tỉnh Táo [5]!', 3.0);
      }
      soundEngine.playMathSuccess();
      return;
    }

    if (it.kind === 'med_cabinet') {
      this.activeNightMinigame = { kind: 'nmg4_med', interactableId: it.id, timeLeft: 18 };
      return;
    }

    if (it.kind === 'chest_locked' || it.kind === 'boss_seal_lock') {
      const a = 2 + Math.floor(Math.random() * 5);
      const b = 1 + Math.floor(Math.random() * 4);
      const c = (a + b) % 10;
      this.activeNightMinigame = {
        kind: 'nmg1_lock',
        interactableId: it.id,
        bossId: it.bossId,
        title: it.label,
        code: [a, b, c],
        hints: [
          `Số thứ nhất là ${a}`,
          `Số thứ hai là ${b}`,
          `Số thứ ba là (${a} + ${b}) chia lấy dư 10 = ${c}`,
        ],
        attemptsLeft: 3, // V9 §1.3: maxAttempts = 3
        timeLeft: 25,
      };
      return;
    }

    if (it.kind === 'chest_mystic') {
      const seq = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
      this.activeNightMinigame = {
        kind: 'nmg2_seal',
        interactableId: it.id,
        title: it.label,
        sequence: seq,
        attemptsLeft: 3,
        timeLeft: 20,
      };
    }
  }

  public resolveNightMinigame(success: boolean, note?: string) {
    const mg = this.activeNightMinigame;
    if (!mg) return;
    this.activeNightMinigame = null;

    if (mg.kind === 'void_keys_lock') {
      if (success) {
        const rift = this.interactables.find((x) => x.kind === 'void_rift_wall');
        if (rift) rift.opened = true;
        this.enterVoidDuel();
      } else {
        this.setBanner(note ?? 'Chưa mở được khe nứt VOID_01!', 3.0);
      }
      return;
    }

    if (mg.kind === 'nmg3_calm') {
      if (success) {
        this.stats.currentINT = Math.min(this.stats.maxINT, this.stats.currentINT + 8);
        this.updateHysteriaState();
        this.setBanner('Trấn tĩnh thành công (+8 INT)!', 2.5);
      } else {
        this.applyDamageToPlayer(0, 15, 'ambient_whisper');
      }
      return;
    }

    const it = this.interactables.find((x) => x.id === mg.interactableId);
    if (success && it) {
      it.opened = true;
      this.runStats.chestsOpened++;
      if (mg.kind === 'nmg4_med') {
        this.stats.currentHP = Math.min(this.stats.maxHP, this.stats.currentHP + Math.round(this.stats.maxHP * 0.4));
        this.stats.currentINT = Math.min(this.stats.maxINT, this.stats.currentINT + 30);
        this.updateHysteriaState();
        this.setBanner('Tủ thuốc Y Tế: Hồi +40% HP & +30 INT!', 3.5);
      } else if (mg.kind === 'nmg1_lock' && mg.bossId) {
        if (!this.unlockedBossIds.includes(mg.bossId)) this.unlockedBossIds.push(mg.bossId);
        this.rebuildWalls();
        this.setBanner(`Giải mã thành công! Đã phá phong ấn ${mg.bossId}: ${BOSS_CATALOG[mg.bossId].name}!`, 4.0);
      } else {
        this.consumables.peace_charm++;
        this.consumables.broken_hourglass++;
        this.setBanner('Mở rương thành công! Nhận +1 Bùa Bình An & +1 Đồng Hồ Cát!', 3.5);
      }
      soundEngine.playMathSuccess();
      return;
    }

    // V9 §1.3 Failure -> 60s Lockout, 25m Acoustic Wave Alert, and -15 INT penalty!
    if (it) {
      this.lockoutUntilMs[it.id] = Date.now() + 60000;
      this.emitAcousticWave(it.x, it.y, 25 * TILE_SIZE, '#f43f5e');
      // Pull nearby enemies on the same floor toward the alarm!
      for (const e of this.enemies) {
        if (e.floor === this.currentFloor && Math.hypot(e.x - it.x, e.y - it.y) <= 25 * TILE_SIZE) {
          e.x += (it.x - e.x) * 0.35;
          e.y += (it.y - e.y) * 0.35;
        }
      }
    }
    this.applyDamageToPlayer(0, 15, 'puzzle_lockout');
    this.setBanner(note ? `${note} Bảng khóa 60s, còi báo 25m & -15 INT!` : 'Giải mã thất bại! Khóa 60s, còi 25m & -15 INT!', 4.2);
  }

  public getCurrentRoom() {
    const geom = FLOOR_LAYOUTS[this.currentFloor];
    return geom.rooms.find(
      (r) =>
        this.player.x >= r.x &&
        this.player.x <= r.x + r.w &&
        this.player.y >= r.y &&
        this.player.y <= r.y + r.h,
    );
  }

  public getVisionRadius(): number {
    return getVisionRadius(this.stats.currentINT, this.stats.visionBonus + (this.hallwayPowerOn ? 90 : 0));
  }

  public getHudSnapshot(): HudSnapshot {
    const geom = FLOOR_LAYOUTS[this.currentFloor];
    const room = this.getCurrentRoom();
    const activeBoss = this.activeBossId ? this.bosses[this.activeBossId] : null;
    const defeatedRegional = REGIONAL_BOSS_IDS.filter((id) => this.bosses[id]?.defeated).length;

    const bossMarkers = REGIONAL_BOSS_IDS.map((bid) => {
      const b = this.bosses[bid];
      const meta = BOSS_CATALOG[bid];
      return {
        id: bid,
        name: meta.name,
        floor: meta.floor,
        roomId: meta.roomId,
        tier: meta.tier,
        tierLabel: meta.tierLabel,
        x: b?.x ?? ALL_ROOM_CENTERS[meta.roomId].x,
        y: b?.y ?? ALL_ROOM_CENTERS[meta.roomId].y,
        defeated: Boolean(b?.defeated),
        sealedByDay: !this.quickArenaMode && !this.unlockedBossIds.includes(bid),
        sealHint: meta.dayUnlockTask,
      };
    });

    const p = this.player;
    const qMax = Math.max(1.2, applyCooldownReduction(3.4 - this.stats.dashCdReduce, this.stats.cdr));

    return {
      phase: this.phase,
      outcome: this.outcome,
      nightNumber: this.nightNumber,
      currentFloor: this.currentFloor,
      floorLabel: FLOOR_META[this.currentFloor].label,
      floorW: geom.width,
      floorH: geom.height,
      floorFadeAlpha: Math.min(1, this.floorFadeTimer / 0.3),
      characterId: this.characterId,
      characterName: CHARACTERS[this.characterId].name,
      currentDEF: Math.round(this.stats.currentHP),
      maxDEF: Math.round(this.stats.maxHP),
      defenseStat: this.getEffectivePlayerDef(),
      ghostDEF: Math.round(this.ghostHP),
      currentINT: Math.round(this.stats.currentINT),
      maxINT: Math.round(this.stats.maxINT),
      hysteriaActive: this.hysteriaActive,
      visionRadius: this.getVisionRadius(),
      atk: this.stats.atk,
      spd: this.stats.spd,
      cdrPct: Math.round(this.stats.cdr * 100),
      timeRemaining: Math.ceil(this.timeRemaining),
      totalTime: this.stats.totalTimeSec,
      clockText: formatNightClock(this.timeRemaining, this.stats.totalTimeSec),
      currentRoomId: room?.id ?? `${this.currentFloor}_HALL`,
      currentRoomName: room ? `${room.id} · ${room.name}` : `Hành Lang (${FLOOR_META[this.currentFloor].shortLabel})`,
      playerNormX: p.x / geom.width,
      playerNormY: p.y / geom.height,
      playerAimAngle: p.aimAngle,
      bossNormX: activeBoss ? activeBoss.x / geom.width : 0.5,
      bossNormY: activeBoss ? activeBoss.y / geom.height : 0.5,
      bossActive: Boolean(activeBoss && !activeBoss.defeated),
      bossMarkers,
      interactPrompt: this.nearestPrompt,
      petSlots: [...this.petSlots],
      valordAlertActive: this.valordAlertActive,
      valordAlertDistM: this.valordAlertDistM,
      consumables: { ...this.consumables },
      equippedGearBySlot: { ...this.equippedGearBySlot },
      unlockedGearIds: [...this.unlockedGearIds],
      craftingMaterials: { ...this.craftingMaterials },
      rescuedClassmates: this.rescuedClassmates,
      unlockedBossIds: [...this.unlockedBossIds],
      discoveredClues: [...this.discoveredClues],
      activeNightMinigame: this.activeNightMinigame ? { ...this.activeNightMinigame } : null,
      inventoryOpen: this.inventoryOpen,
      bigMapOpen: this.bigMapOpen,
      bossesDefeatedCount: defeatedRegional,
      totalBossCount: REGIONAL_BOSS_IDS.length,
      canSwitchCharInSafeZone: this.canSwitchInSafeZone(),
      hudDimmed: this.hudDimmed,
      dashLockedTimer: this.dashLockedTimer,
      skillsLockedTimer: this.skillsLockedTimer,
      curseMarkTimer: this.curseMarkTimer,
      glitchInvertTimer: this.glitchInvertTimer,
      paintSlowTimer: this.paintSlowTimer,
      paintBlurTimer: this.paintBlurTimer,
      finaleStage: this.finaleStage,
      finaleKeysCollected: this.finaleKeys.filter((k) => k.collected).length,
      finaleKeysTotal: this.finaleKeys.length,
      escapeTimerSec: Math.max(0, Number(this.escapeTimerSec.toFixed(1))),
      doppelganger: {
        active: this.doppelganger.active,
        invulnerable: this.doppelganger.invulnerable,
        hp: this.doppelganger.hp,
        maxHp: this.doppelganger.maxHp,
        phase: this.doppelganger.phase,
        healLocked: this.doppelganger.healLocked,
      },
      cooldowns: {
        Q: p.qCd,
        QMax: qMax,
        qStacks: p.qStacks,
        qMaxStacks: p.qMaxStacks,
        Z: p.zCd,
        ZMax: applyCooldownReduction(CHARACTERS[this.characterId].skills[2].cooldown, this.stats.cdr),
        X: p.xCd,
        XMax: applyCooldownReduction(CHARACTERS[this.characterId].skills[3].cooldown, this.stats.cdr),
        R: p.rCd,
        RMax: applyCooldownReduction(CHARACTERS[this.characterId].skills[4].cooldown, this.stats.cdr),
        pets: [...p.petCds] as [number, number, number],
        petsMax: [
          this.petSlots[0] ? PETS[this.petSlots[0]].activeCooldown : 1,
          this.petSlots[1] ? PETS[this.petSlots[1]].activeCooldown : 1,
          this.petSlots[2] ? PETS[this.petSlots[2]].activeCooldown : 1,
        ],
      },
      specialState: {
        serenaHits: p.serenaHits,
        serenaCritReady: p.serenaCritReady,
        serenaDashEmpowered: p.serenaDashEmpowered,
        beliaMirrors: p.beliaMirrors.length,
        beliaMirrorEmpower: p.beliaMirrorEmpower,
        beliaTpCd: p.beliaTpCd,
        floraPenTimer: p.floraPenTimer,
        floraInvulnTimer: p.floraInvulnTimer,
        benevMaxStacks: Object.values(p.benevHitTracker).reduce((mx, v) => Math.max(mx, v), 0),
        benevAdaptiveTimer: p.benevAdaptiveTimer,
        benevLastSourceLabel: p.benevAdaptiveSource ?? '',
        felixTimeStopTimer: p.felixTimeStopTimer,
        felixInvisTimer: p.felixInvisTimer,
        felixCrit10xReady: p.felixCrit10xReady,
        aurelDrainTimer: p.aurelDrainTimer,
        tristanPhaseTimer: p.tristanPhaseTimer,
        esmeEchoTimer: p.esmeEchoTimer,
      },
      boss: {
        active: Boolean(activeBoss && !activeBoss.defeated),
        defeated: Boolean(activeBoss?.defeated),
        bossKind: activeBoss?.bossKind ?? 'BOSS_01',
        tier: activeBoss?.tier ?? 1,
        tierLabel: activeBoss?.tierLabel ?? '',
        name: activeBoss?.name ?? '',
        hp: activeBoss?.hp ?? 0,
        maxHp: activeBoss?.maxHp ?? 1,
        def: activeBoss?.def ?? 0,
        phase: activeBoss?.phase ?? 1,
        enraged: Boolean(activeBoss?.enraged),
        enrageTimer: activeBoss?.enrageTimer ?? 0,
        stunned: Boolean(activeBoss && activeBoss.stunTimer > 0),
        phaseBannerTimer: activeBoss?.phaseTransitionTimer ?? 0,
      },
      stats: { ...this.runStats },
      muted: soundEngine.muted,
      bannerMessage: this.bannerMessage,
      hallwayPowerOn: this.hallwayPowerOn,
      lockoutUntilMs: { ...this.lockoutUntilMs },
      nearbyChests: this.interactables
        .filter((it) => it.floor === this.currentFloor)
        .map((it) => ({ x: it.x / geom.width, y: it.y / geom.height, opened: it.opened, kind: it.kind })),
      hidingInLocker: p.hidingInLocker,
    };
  }
}
