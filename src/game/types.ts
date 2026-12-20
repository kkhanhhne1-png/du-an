export type CharacterId = 'serena' | 'belia' | 'flora' | 'benev' | 'felix';

export type FloorId = 'B1' | 'F1' | 'F2' | 'F3' | 'RF' | 'VOID';

export type GamePhase =
  | 'title'
  | 'prologue'
  | 'day'
  | 'evening'
  | 'playing'
  | 'paused'
  | 'morning_prep'
  | 'gameover';

export type GameOutcome = 'victory' | 'dawn_survived' | 'defeat_def' | 'defeat_int' | 'chapter_clear' | null;

export type SkillKey = 'M1' | 'Q' | 'Z' | 'X' | 'R';

export interface SkillMeta {
  key: SkillKey;
  name: string;
  cooldown: number;
  summary: string;
}

export interface CharacterDef {
  id: CharacterId;
  name: string;
  title: string;
  role: string;
  weapon: string;
  color: string;
  accentColor: string;
  shape: 'hexagon' | 'diamond' | 'square' | 'octagon' | 'cube';
  baseStats: {
    maxHP: number;
    def: number;
    maxINT: number;
    atk: number;
    spd: number;
    cdr: number;
    timeBonusSec: number;
  };
  passiveBonus: {
    spdPct?: number;
    cdrAdd?: number;
    intDrainMult?: number;
    ambientIntImmune?: boolean;
  };
  passiveName: string;
  passiveDesc: string;
  petBuffDesc: string;
  qMaxStacks: number;
  skills: SkillMeta[];
}

export type PetId = 'valord' | 'esme' | 'tristan' | 'aurel' | 'skyla';

export interface PetDef {
  id: PetId;
  name: string;
  role: string;
  color: string;
  baseStats?: {
    def: number;
    int: number;
    atk: number;
    spd: number;
    cdr: number;
    timeBonusSec: number;
  };
  buffs: {
    defPct?: number;
    hpPct?: number;
    intPct?: number;
    atkPct?: number;
    spdPct?: number;
    cdrAdd?: number;
    timeBonusSec?: number;
  };
  removesPetNerfs?: boolean;
  buffLabel: string;
  passiveName: string;
  passiveDesc: string;
  activeName: string;
  activeDesc: string;
  activeCooldown: number;
}

export type GearSlot = 'head' | 'armor' | 'shoes' | 'accessory';
export type GearRarity = 'common' | 'rare' | 'epic';

export interface GearItem {
  id: string;
  name: string;
  slot: GearSlot;
  rarity: GearRarity;
  desc: string;
  bonuses: {
    hpFlat?: number;
    defFlat?: number;
    intFlat?: number;
    atkFlat?: number;
    atkPct?: number;
    spdFlat?: number;
    spdPct?: number;
    cdrAdd?: number;
    timeBonusSec?: number;
    visionBonus?: number;
    dashCdReduce?: number;
    postDashBonusDmg?: number;
    m1RangeBonus?: number;
    enemyDmgReduction?: number;
    enemyIntReduction?: number;
  };
}

export type CraftingMaterialId = 'ruler_shard' | 'compass_part' | 'wire_coil' | 'textbook_page';

export interface CraftRecipe {
  id: string;
  gearId: string;
  requiredRescued: number;
  materials: Partial<Record<CraftingMaterialId, number>>;
}

export type ConsumableId = 'milk_box' | 'mint_candy' | 'peace_charm' | 'broken_hourglass';

export interface ConsumableDef {
  id: ConsumableId;
  name: string;
  shortDesc: string;
  desc: string;
  color: string;
  autoTrigger?: boolean;
}

export type ClueId =
  | 'prologue_veil'
  | 'gate_desks_hint'
  | 'hallway_int_warning'
  | 'class12a_diary'
  | 'principal_diary'
  | 'library_stealth_hint'
  | 'lounge_locket_hint'
  | 'b1_boss_hint'
  | 'f1_boss_hint'
  | 'f2_boss_hint'
  | 'f3_boss_hint'
  | 'rf_boss_hint';

export interface DayBonus {
  defFlat?: number;
  hpFlat?: number;
  intFlat?: number;
  atkPct?: number;
  spdPct?: number;
  cdrAdd?: number;
  startIntPenalty?: number;
  nightTimePenaltySec?: number;
  powerRestored?: boolean;
  craftedGearId?: string;
  bonusConsumables?: Partial<Record<ConsumableId, number>>;
  unlockedBossIds?: BossId[];
  bonusMaterials?: Partial<Record<CraftingMaterialId, number>>;
  truancyStrikes?: number;
}

export interface ClueDef {
  id: ClueId;
  title: string;
  source: string;
  text: string;
  hintTag: string;
}

export interface ComputedStats {
  maxHP: number;
  currentHP: number;
  def: number;
  baseDef: number;
  maxINT: number;
  currentINT: number;
  atk: number;
  spd: number;
  cdr: number; // V9 §1.2 hard cap: 45% (0.45)
  totalTimeSec: number;
  intDrainMult: number;
  ambientIntImmune: boolean;
  visionBonus: number;
  dashCdReduce: number;
  postDashBonusDmg: number;
  m1RangeBonus: number;
  enemyDmgReduction: number;
  enemyIntReduction: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface AcousticWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface MirrorNode {
  id: number;
  x: number;
  y: number;
  label: string;
  pulse: number;
}

export interface CompassTrap {
  id: number;
  x: number;
  y: number;
  radius: number;
  remaining: number;
  tickTimer: number;
}

export interface FanZone {
  id: number;
  x: number;
  y: number;
  radius: number;
  remaining: number;
}

export interface PlayerProjectile {
  id: number;
  kind: 'fan' | 'cube' | 'hoverboard' | 'rain_cube' | 'pet_bolt' | 'acid_flask';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  color: string;
  life: number;
  maxLife: number;
  exploded?: boolean;
  explosionDamage?: number;
  explosionRadius?: number;
  pierce?: boolean;
  hitIds: Set<number>;
}

export interface EnemyProjectile {
  id: number;
  sourceId: number;
  attackType: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  defDamage: number;
  intDamage: number;
  meltDef?: number;
  lockSkillsSec?: number;
  color: string;
  life: number;
  bouncesLeft?: number;
  glyph?: string;
}

// V9 §3.1: 8 Night Monster Archetypes
export type EnemyArchetypeId =
  | 'zombie'
  | 'mutated_prefect'
  | 'dark_supervisor'
  | 'chalk_wraith'
  | 'automaton'
  | 'acid_slime'
  | 'grimoire'
  | 'stair_sentinel';

export interface EnemyArchetypeDef {
  id: EnemyArchetypeId;
  code: string;
  name: string;
  enName: string;
  hp: number;
  def: number;
  atk: number;
  spd: number;
  color: string;
  mechanicSummary: string;
}

export interface Enemy {
  id: number;
  archetype: EnemyArchetypeId;
  name: string;
  floor: FloorId;
  roomId: string;
  spawnX: number;
  spawnY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  def: number;
  atk: number;
  speed: number;
  color: string;
  facing: 1 | -1;
  walkPhase: number;
  state: 'idle' | 'windup' | 'attack' | 'recover' | 'ko';
  stateTimer: number;
  stunTimer: number;
  slowTimer: number;
  defShredTimer: number;
  hitFlash: number;
  koTimer: number;
  aimX: number;
  aimY: number;
  attackCooldown: number;
  stepWaveTimer: number;
}

// V9 §3.2: 55 Regional Bosses + CH1_FINAL
export type BossId =
  | 'BOSS_01' | 'BOSS_02' | 'BOSS_03' | 'BOSS_04' | 'BOSS_05' | 'BOSS_06' | 'BOSS_07' | 'BOSS_08'
  | 'BOSS_09' | 'BOSS_10' | 'BOSS_11' | 'BOSS_12' | 'BOSS_13' | 'BOSS_14' | 'BOSS_15' | 'BOSS_16'
  | 'BOSS_17' | 'BOSS_18' | 'BOSS_19' | 'BOSS_20' | 'BOSS_21' | 'BOSS_22' | 'BOSS_23' | 'BOSS_24'
  | 'BOSS_25' | 'BOSS_26' | 'BOSS_27' | 'BOSS_28' | 'BOSS_29' | 'BOSS_30'
  | 'BOSS_31' | 'BOSS_32' | 'BOSS_33' | 'BOSS_34' | 'BOSS_35' | 'BOSS_36' | 'BOSS_37' | 'BOSS_38'
  | 'BOSS_39' | 'BOSS_40' | 'BOSS_41' | 'BOSS_42'
  | 'BOSS_43' | 'BOSS_44' | 'BOSS_45' | 'BOSS_46' | 'BOSS_47' | 'BOSS_48' | 'BOSS_49'
  | 'BOSS_50' | 'BOSS_51' | 'BOSS_52' | 'BOSS_53' | 'BOSS_54' | 'BOSS_55'
  | 'CH1_FINAL';

export type BossArchetypeStyle =
  | 'brute'
  | 'caster'
  | 'trapper'
  | 'acoustic'
  | 'electric'
  | 'toxic'
  | 'mirror'
  | 'sentinel';

export interface BossCatalogEntry {
  id: BossId;
  orderIndex: number;
  name: string;
  roomId: string;
  floor: FloorId;
  tier: 1 | 2 | 3;
  tierLabel: string;
  maxHp: number;
  def: number;
  phaseAttacks: string;
  antiCheeseMechanic: string;
  dayUnlockTask: string;
  style: BossArchetypeStyle;
  color: string;
  radius: number;
}

export type SupervisorFsmState =
  | 'PATROL'
  | 'INVESTIGATE_SOUND'
  | 'SUSPICIOUS'
  | 'PURSUIT_ALERT'
  | 'SEARCH_HIDING_SPOTS';

export type FinaleStage = 'none' | 'chase' | 'portal' | 'void_duel' | 'escape_run' | 'teaser';

export interface NonExistentKey {
  id: string;
  label: string;
  floor: FloorId;
  roomId: string;
  x: number;
  y: number;
  collected: boolean;
}

export interface DoppelgangerState {
  active: boolean;
  invulnerable: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  def: number;
  atk: number;
  phase: 1 | 2;
  aimAngle: number;
  hitFlash: number;
  stunTimer: number;
  attackCooldown: number;
  mirrorCooldown: number;
  ultimateCooldown: number;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;
  healLocked: boolean;
  defeated: boolean;
}

export interface GeometryWarning {
  id: number;
  kind:
    | 'line_laser'
    | 'ring_shock'
    | 'cone_sweep'
    | 'acid_pool'
    | 'void_ray_360';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  radius: number;
  angleStart: number;
  angleEnd: number;
  windupRemaining: number;
  windupTotal: number;
  activeRemaining: number;
  triggered: boolean;
  defDamage: number;
  intDamage: number;
  label: string;
}

export interface BossState {
  id: number;
  bossKind: BossId;
  floor: FloorId;
  tier: 1 | 2 | 3;
  tierLabel: string;
  name: string;
  roomId: string;
  active: boolean;
  defeated: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  def: number;
  phase: 1 | 2;
  enrageTimer: number;
  enraged: boolean;
  phaseTransitionTimer: number;
  stunTimer: number;
  hitFlash: number;
  actionTimer: number;
  basicAttackTimer: number;
  warnings: GeometryWarning[];
  chargeVx: number;
  chargeVy: number;
  chargeTimer: number;
}

export interface RoomSpec168 {
  id: string;
  index: number;
  floor: FloorId;
  wing: string;
  name: string;
  propsDesc: string;
  dayTaskDesc: string;
  nightDesc: string;
  bossId?: BossId;
  enemyArchetype?: EnemyArchetypeId;
  isPrincipal?: boolean;
  isMedSpawn?: boolean;
  isHomeClass?: boolean;
  stairTarget?: string;
  nonExistentKeyId?: string;
}

export interface RoomRect {
  id: string;
  floor: FloorId;
  name: string;
  wing: string;
  x: number;
  y: number;
  w: number;
  h: number;
  floorKind:
    | 'basement'
    | 'hall'
    | 'admin'
    | 'canteen'
    | 'class'
    | 'wc'
    | 'med'
    | 'sports'
    | 'library'
    | 'lab'
    | 'art'
    | 'tech'
    | 'it'
    | 'principal'
    | 'roof'
    | 'gate';
  bossRoom?: BossId;
  propsDesc: string;
  dayTaskDesc: string;
  nightDesc: string;
}

export interface StairPortal {
  id: string;
  label: string;
  fromFloor: FloorId;
  toFloor: FloorId;
  fromRoomId: string;
  toRoomId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  targetX: number;
  targetY: number;
  color: string;
}

export interface WallRect {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'wall' | 'desk' | 'gate' | 'barrier' | 'pillar' | 'bookshelf' | 'sealed_door' | 'locker';
  label?: string;
  bossLock?: BossId;
}

export interface WorldInteractable {
  id: string;
  floor: FloorId;
  roomId: string;
  kind:
    | 'locker'
    | 'chest_locked'
    | 'chest_mystic'
    | 'med_cabinet'
    | 'clue_spot'
    | 'cage'
    | 'breaker_box'
    | 'day_task_node'
    | 'boss_seal_lock'
    | 'principal_seal'
    | 'void_rift_wall'
    | 'escape_main_gate';
  x: number;
  y: number;
  label: string;
  opened: boolean;
  bossId?: BossId;
  clueId?: ClueId;
  cagePets?: PetId[];
}

export interface FloorHazard {
  id: string;
  floor: FloorId;
  kind: 'dark_fog' | 'wet_wc' | 'whisper_trap' | 'acid_puddle' | 'flora_acid_zone';
  x: number;
  y: number;
  radius: number;
  life?: number;
  triggered?: boolean;
  cooldown?: number;
}

export type NightMinigameState =
  | {
      kind: 'nmg1_lock';
      interactableId: string;
      bossId?: BossId;
      title: string;
      code: [number, number, number];
      hints: [string, string, string];
      attemptsLeft: number; // V9 §1.3: maxAttempts = 3
      timeLeft: number;
    }
  | {
      kind: 'nmg2_seal';
      interactableId: string;
      bossId?: BossId;
      title: string;
      sequence: number[];
      attemptsLeft: number;
      timeLeft: number;
    }
  | {
      kind: 'nmg3_calm';
      hazardId: string;
      timeLeft: number;
    }
  | {
      kind: 'nmg4_med';
      interactableId: string;
      timeLeft: number;
    }
  | {
      kind: 'void_keys_lock';
      title: string;
      keysCollected: number;
      timeLeft: number;
    };

export type DayMinigameId =
  | 'nv01_breaker'
  | 'nv02_wc_wash'
  | 'nv03_office_lock'
  | 'nv04_caro'
  | 'nv06_canteen'
  | 'nv07_copy'
  | 'nv08_library'
  | 'nv09_lounge'
  | 'nv10_tech'
  | 'room_unlock_task'
  | 'pop_quiz_battle';

export interface HudSnapshot {
  phase: GamePhase;
  outcome: GameOutcome;
  nightNumber: number;
  currentFloor: FloorId;
  floorLabel: string;
  floorW: number;
  floorH: number;
  floorFadeAlpha: number;
  characterId: CharacterId;
  characterName: string;
  currentDEF: number;
  maxDEF: number;
  defenseStat: number;
  ghostDEF: number;
  currentINT: number;
  maxINT: number;
  hysteriaActive: boolean;
  visionRadius: number;
  atk: number;
  spd: number;
  cdrPct: number;
  timeRemaining: number;
  totalTime: number;
  clockText: string;
  currentRoomId: string;
  currentRoomName: string;
  playerNormX: number;
  playerNormY: number;
  playerAimAngle: number;
  bossNormX: number;
  bossNormY: number;
  bossActive: boolean;
  bossMarkers: Array<{
    id: BossId;
    name: string;
    floor: FloorId;
    roomId: string;
    tier: 1 | 2 | 3;
    tierLabel: string;
    x: number;
    y: number;
    defeated: boolean;
    sealedByDay: boolean;
    sealHint?: string;
  }>;
  interactPrompt: string | null;
  petSlots: (PetId | null)[];
  valordAlertActive: boolean;
  valordAlertDistM: number | null;
  consumables: Record<ConsumableId, number>;
  equippedGearBySlot: Partial<Record<GearSlot, string>>;
  unlockedGearIds: string[];
  craftingMaterials: Record<CraftingMaterialId, number>;
  rescuedClassmates: number;
  unlockedBossIds: BossId[];
  discoveredClues: ClueId[];
  activeNightMinigame: NightMinigameState | null;
  inventoryOpen: boolean;
  bigMapOpen: boolean;
  bossesDefeatedCount: number;
  totalBossCount: number;
  canSwitchCharInSafeZone: boolean;
  hudDimmed: boolean;
  dashLockedTimer: number;
  skillsLockedTimer: number;
  curseMarkTimer: number;
  glitchInvertTimer: number;
  paintSlowTimer: number;
  paintBlurTimer: number;
  finaleStage: FinaleStage;
  finaleKeysCollected: number;
  finaleKeysTotal: number;
  escapeTimerSec: number;
  doppelganger: {
    active: boolean;
    invulnerable: boolean;
    hp: number;
    maxHp: number;
    phase: 1 | 2;
    healLocked: boolean;
  };
  cooldowns: {
    Q: number;
    QMax: number;
    qStacks: number;
    qMaxStacks: number;
    Z: number;
    ZMax: number;
    X: number;
    XMax: number;
    R: number;
    RMax: number;
    pets: [number, number, number];
    petsMax: [number, number, number];
  };
  specialState: {
    serenaHits: number;
    serenaCritReady: boolean;
    serenaDashEmpowered: boolean;
    beliaMirrors: number;
    beliaMirrorEmpower: boolean;
    beliaTpCd: number;
    floraPenTimer: number;
    floraInvulnTimer: number;
    benevMaxStacks: number;
    benevAdaptiveTimer: number;
    benevLastSourceLabel: string;
    felixTimeStopTimer: number;
    felixInvisTimer: number;
    felixCrit10xReady: boolean;
    aurelDrainTimer: number;
    tristanPhaseTimer: number;
    esmeEchoTimer: number;
  };
  boss: {
    active: boolean;
    defeated: boolean;
    bossKind: BossId;
    tier: 1 | 2 | 3;
    tierLabel: string;
    name: string;
    hp: number;
    maxHp: number;
    def: number;
    phase: 1 | 2;
    enraged: boolean;
    enrageTimer: number;
    stunned: boolean;
    phaseBannerTimer: number;
  };
  stats: {
    damageDealt: number;
    damageTaken: number;
    enemiesDefeated: number;
    chestsOpened: number;
    mathSolved: number;
    elapsedSec: number;
  };
  muted: boolean;
  bannerMessage: string | null;
  hallwayPowerOn: boolean;
  lockoutUntilMs: Record<string, number>;
  nearbyChests: Array<{ x: number; y: number; opened: boolean; kind: WorldInteractable['kind'] }>;
  hidingInLocker: boolean;
}
