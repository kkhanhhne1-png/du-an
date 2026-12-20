import { BASE_NIGHT_TIME_SEC, CHARACTERS, VALORD_PET } from './data';
import type { CharacterId, ComputedStats, DayBonus, GearItem, PetDef } from './types';

// V9 §1.2: Hard cap CDR at 45% (0.45)
export const CDR_HARD_CAP = 0.45;
export const BASE_WALK_SPEED = 120;
export const BASE_SPRINT_MULT = 1.5; // 180 px/s
export const BASE_CROUCH_MULT = 0.45; // 54 px/s

export function computeEffectiveStats(
  characterId: CharacterId,
  pets: PetDef[] = [VALORD_PET],
  gear: GearItem[] = [],
  dayBonus: DayBonus = {},
): ComputedStats {
  const charDef = CHARACTERS[characterId];
  const hasTristan = pets.some((p) => p.removesPetNerfs);

  let hpPct = 0;
  let defPct = 0;
  let intPct = 0;
  let atkPct = dayBonus.atkPct ?? 0;
  let spdPct = (charDef.passiveBonus.spdPct ?? 0) + (dayBonus.spdPct ?? 0);
  let cdrAdd = (charDef.passiveBonus.cdrAdd ?? 0) + (dayBonus.cdrAdd ?? 0);
  let timeBonus = charDef.baseStats.timeBonusSec;

  for (const pet of pets) {
    const clean = (v?: number) => {
      if (!v) return 0;
      return hasTristan && v < 0 ? 0 : v;
    };
    hpPct += clean(pet.buffs.hpPct);
    defPct += clean(pet.buffs.defPct);
    intPct += clean(pet.buffs.intPct);
    atkPct += clean(pet.buffs.atkPct);
    spdPct += clean(pet.buffs.spdPct);
    cdrAdd += clean(pet.buffs.cdrAdd);
    timeBonus += clean(pet.buffs.timeBonusSec);
  }

  let hpFlat = dayBonus.hpFlat ?? 0;
  let defFlat = dayBonus.defFlat ?? 0;
  let intFlat = dayBonus.intFlat ?? 0;
  let atkFlat = 0;
  let spdFlat = 0;
  let visionBonus = 0;
  let dashCdReduce = 0;
  let postDashBonusDmg = 0;
  let m1RangeBonus = 0;
  let enemyDmgReduction = 0;
  let enemyIntReduction = 0;

  for (const item of gear) {
    hpFlat += item.bonuses.hpFlat ?? 0;
    defFlat += item.bonuses.defFlat ?? 0;
    intFlat += item.bonuses.intFlat ?? 0;
    atkFlat += item.bonuses.atkFlat ?? 0;
    atkPct += item.bonuses.atkPct ?? 0;
    spdFlat += item.bonuses.spdFlat ?? 0;
    spdPct += item.bonuses.spdPct ?? 0;
    cdrAdd += item.bonuses.cdrAdd ?? 0;
    timeBonus += item.bonuses.timeBonusSec ?? 0;
    visionBonus += item.bonuses.visionBonus ?? 0;
    dashCdReduce += item.bonuses.dashCdReduce ?? 0;
    postDashBonusDmg += item.bonuses.postDashBonusDmg ?? 0;
    m1RangeBonus += item.bonuses.m1RangeBonus ?? 0;
    enemyDmgReduction += item.bonuses.enemyDmgReduction ?? 0;
    enemyIntReduction += item.bonuses.enemyIntReduction ?? 0;
  }

  const maxHP = Math.max(80, Math.round(charDef.baseStats.maxHP * (1 + hpPct) + hpFlat));
  const def = Math.round(charDef.baseStats.def * (1 + defPct) + defFlat);
  const maxINT = Math.max(40, Math.round(charDef.baseStats.maxINT * (1 + intPct) + intFlat));
  const startINT = Math.max(10, maxINT - (dayBonus.startIntPenalty ?? 0));
  const atk = Math.max(5, Math.round(charDef.baseStats.atk * (1 + atkPct) + atkFlat));
  const spd = Math.max(80, Math.round(charDef.baseStats.spd * (1 + spdPct) + spdFlat));
  // V9 §1.2 hard cap: EffectiveCDR <= 45% (0.45)
  const cdr = Number(Math.min(CDR_HARD_CAP, Math.max(0, charDef.baseStats.cdr + cdrAdd)).toFixed(4));
  const totalTimeSec = Math.max(60, BASE_NIGHT_TIME_SEC + timeBonus - (dayBonus.nightTimePenaltySec ?? 0));

  return {
    maxHP,
    currentHP: maxHP,
    def,
    baseDef: def,
    maxINT,
    currentINT: startINT,
    atk,
    spd,
    cdr,
    totalTimeSec,
    intDrainMult: charDef.passiveBonus.intDrainMult ?? 1.0,
    ambientIntImmune: Boolean(charDef.passiveBonus.ambientIntImmune),
    visionBonus,
    dashCdReduce,
    postDashBonusDmg,
    m1RangeBonus,
    enemyDmgReduction: Math.min(0.6, enemyDmgReduction),
    enemyIntReduction: Math.min(0.6, enemyIntReduction),
  };
}

export function applyCooldownReduction(baseCooldown: number, cdr: number): number {
  const clampedCdr = Math.min(CDR_HARD_CAP, Math.max(0, cdr));
  return Number((baseCooldown * (1 - clampedCdr)).toFixed(2));
}

export function getBenevDamageReduction(stacks: number, adaptiveActive = false): number {
  if (adaptiveActive) return 0.9;
  const clamped = Math.max(0, Math.min(5, Math.floor(stacks)));
  if (clamped <= 4) return clamped * 0.2;
  return 0.9;
}

// V9 §1.2 exact Defense Formula: DamageTaken = RawDamage * (100 / (100 + DEF))
// If DEF <= 0, player suffers amplified true damage!
export function getDefenseMultiplier(def: number): number {
  if (def <= 0) {
    return 1.35 + Math.min(0.65, Math.abs(def) * 0.02);
  }
  return 100 / (100 + def);
}

export function getVisionRadius(currentINT: number, visionBonus = 0): number {
  const base = currentINT >= 70 ? 340 : currentINT >= 35 ? 250 : 170;
  return base + visionBonus;
}

export function calculateIncomingDamage(
  rawDefDmg: number,
  rawIntDmg: number,
  options: {
    characterId: CharacterId;
    def?: number;
    invulnerable: boolean;
    benevShieldActive?: boolean;
    benevStacks?: number;
    benevAdaptiveActive?: boolean;
    intDrainMult?: number;
    ambientIntImmune?: boolean;
    isAmbientHazard?: boolean;
    isNormalEnemy?: boolean;
    enemyDmgReduction?: number;
    enemyIntReduction?: number;
    vulnerabilityMult?: number;
  },
): { defLoss: number; intLoss: number; reductionPct: number } {
  if (options.invulnerable || options.benevShieldActive) {
    return { defLoss: 0, intLoss: 0, reductionPct: 1 };
  }

  const defMult = getDefenseMultiplier(options.def ?? 15);
  let specialReduction = 0;
  if (options.characterId === 'benev' && ((options.benevStacks ?? 0) > 0 || options.benevAdaptiveActive)) {
    specialReduction = getBenevDamageReduction(options.benevStacks ?? 0, options.benevAdaptiveActive);
  }
  const gearRed = options.isNormalEnemy ? (options.enemyDmgReduction ?? 0) : 0;
  const vuln = options.vulnerabilityMult ?? 1;

  const hpLoss =
    rawDefDmg > 0
      ? Math.max(1, Math.round(rawDefDmg * defMult * (1 - specialReduction) * (1 - gearRed) * vuln))
      : 0;

  if (options.ambientIntImmune && options.isAmbientHazard) {
    return { defLoss: hpLoss, intLoss: 0, reductionPct: Math.max(0, 1 - defMult * (1 - specialReduction)) };
  }

  const intMult = (options.intDrainMult ?? 1.0) * (1 - (options.isNormalEnemy ? (options.enemyIntReduction ?? 0) : 0));
  const intLoss =
    rawIntDmg > 0 ? Math.max(1, Math.round(rawIntDmg * (1 - specialReduction * 0.5) * intMult)) : 0;

  return { defLoss: hpLoss, intLoss, reductionPct: Math.max(0, 1 - defMult * (1 - specialReduction)) };
}

export function getSkillDamage(
  characterId: CharacterId,
  skill: 'M1' | 'Z_HIT' | 'X_HIT' | 'R_TICK' | 'Z_EXPLODE' | 'M1_EMPOWERED',
  stats: Pick<ComputedStats, 'atk' | 'def'>,
  options?: { floraPenActive?: boolean },
): number {
  const { atk, def } = stats;
  // Balanced combat multipliers so V9 base ATK (14..26) clears 220-800 HP mobs & 1600-8888 HP bosses crisply
  switch (characterId) {
    case 'serena':
      if (skill === 'M1') return Math.round(2.4 * atk);
      if (skill === 'Z_HIT') return Math.round(35 + 2.8 * atk);
      if (skill === 'X_HIT') return Math.round(45 + 3.2 * atk);
      return Math.round(80 + 5.5 * atk);

    case 'belia':
      // V9 §1.2 Belina Z: 220% ATK + stun 1.5s
      if (skill === 'M1') return Math.round(2.3 * atk);
      if (skill === 'M1_EMPOWERED') return Math.round(70 + 3.6 * atk);
      if (skill === 'Z_HIT') return Math.round(2.2 * atk * 2.2);
      return Math.round(90 + 4.8 * atk);

    case 'flora':
      if (skill === 'M1') {
        return options?.floraPenActive ? Math.round(45 + 3.0 * atk) : Math.round(2.3 * atk);
      }
      if (skill === 'Z_HIT') return Math.round(35 + 2.4 * atk);
      if (skill === 'X_HIT') return Math.round(65 + 3.4 * atk + 1.2 * Math.max(0, def));
      if (skill === 'R_TICK') return Math.round(75 + 4.2 * atk);
      return Math.round(2.3 * atk);

    case 'benev':
      if (skill === 'M1') return Math.round(1.9 * atk + 1.4 * Math.max(0, def));
      if (skill === 'Z_HIT') return Math.round(45 + 3.0 * Math.max(0, def));
      if (skill === 'X_HIT') return Math.round(30 + 1.8 * atk + 0.9 * Math.max(0, def));
      return Math.round(80 + 2.6 * atk + 2.4 * Math.max(0, def));

    case 'felix':
      if (skill === 'M1') return Math.round(2.35 * atk);
      if (skill === 'Z_HIT') return Math.round(55 + 3.1 * atk);
      if (skill === 'Z_EXPLODE') return Math.round(90 + 4.2 * atk);
      if (skill === 'X_HIT') return Math.round(28 + 1.65 * atk);
      return Math.round(2.35 * atk);
  }
}

export function getSerenaHealAmount(statsOrDmg: Pick<ComputedStats, 'atk' | 'def'> | number): number {
  if (typeof statsOrDmg === 'number') {
    return Math.max(12, Math.round(statsOrDmg * 0.1));
  }
  return Math.round(25 + statsOrDmg.def * 0.5);
}

export function applyCritMultipliers(
  baseDamage: number,
  options: {
    serenaCritReady?: boolean;
    felixTimeStopActive?: boolean;
    felixCrit10xReady?: boolean;
    bossStunned?: boolean;
    currentINT?: number;
    rollCrit?: number;
  },
): { damage: number; isCrit: boolean; critLabel: string | null } {
  if (options.felixTimeStopActive) {
    return { damage: 0, isCrit: false, critLabel: 'NGƯNG ĐỌNG' };
  }

  let dmg = baseDamage;
  let isCrit = false;
  let critLabel: string | null = null;

  if (options.felixCrit10xReady) {
    dmg = Math.round(dmg * 10);
    isCrit = true;
    critLabel = 'ĐÓNG BĂNG x10!';
  } else if (options.serenaCritReady) {
    dmg = Math.round(dmg * 1.4);
    isCrit = true;
    critLabel = 'CHÍ MẠNG +40%!';
  } else if (options.currentINT !== undefined) {
    const critChance = 6 + options.currentINT * 0.14;
    const roll = options.rollCrit ?? Math.random() * 100;
    if (roll < critChance) {
      dmg = Math.round(dmg * 1.75);
      isCrit = true;
      critLabel = 'CHÍ MẠNG!';
    }
  }

  if (options.bossStunned) {
    dmg = Math.round(dmg * 1.35);
  }

  return { damage: dmg, isCrit, critLabel };
}

export function formatNightClock(remainingSec: number, totalSec: number): string {
  const safeTotal = Math.max(1, totalSec);
  const elapsedRatio = Math.max(0, Math.min(1, (safeTotal - remainingSec) / safeTotal));
  const totalMinutes = Math.round(elapsedRatio * 360);
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} AM`;
}

export function checkCaroWin(board: (null | 'X' | 'O')[]): 'X' | 'O' | null {
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  for (const [a, b, c] of lines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  return null;
}
