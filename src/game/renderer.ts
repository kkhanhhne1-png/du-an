import { BOSS_CATALOG } from './bosses';
import { CHARACTERS, FLOOR_META, PETS } from './data';
import { GameEngine } from './engine';
import { FLOOR_LAYOUTS, VOID_ARENA } from './floors';
import { ARENA_HEIGHT, ARENA_WIDTH, ViewportTransform } from './input';
import { pixelAtlas } from './pixelArt';
import type { GeometryWarning } from './types';
import { computeVisibilityPolygon } from './visibility';

export function computeViewportTransform(canvasWidth: number, canvasHeight: number): ViewportTransform {
  const scale = Math.min(canvasWidth / ARENA_WIDTH, canvasHeight / ARENA_HEIGHT);
  const offsetX = (canvasWidth - ARENA_WIDTH * scale) / 2;
  const offsetY = (canvasHeight - ARENA_HEIGHT * scale) / 2;
  return { scale, offsetX, offsetY, canvasWidth, canvasHeight };
}

const patternCache = new WeakMap<CanvasRenderingContext2D, Record<string, CanvasPattern | null>>();
const DARKNESS_SCALE = 0.5;
let darknessCanvas: HTMLCanvasElement | null = null;

function getDarknessCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (!darknessCanvas) {
    darknessCanvas = document.createElement('canvas');
    darknessCanvas.width = Math.round(ARENA_WIDTH * DARKNESS_SCALE);
    darknessCanvas.height = Math.round(ARENA_HEIGHT * DARKNESS_SCALE);
  }
  return darknessCanvas;
}

function getFloorPatterns(ctx: CanvasRenderingContext2D): Record<string, CanvasPattern | null> {
  let cached = patternCache.get(ctx);
  if (!cached) {
    pixelAtlas.ensureBaked();
    cached = {
      basement: ctx.createPattern(pixelAtlas.floorBasementTile, 'repeat'),
      hall: ctx.createPattern(pixelAtlas.floorTile, 'repeat'),
      admin: ctx.createPattern(pixelAtlas.floorOfficeTile, 'repeat'),
      canteen: ctx.createPattern(pixelAtlas.floorCanteenTile, 'repeat'),
      class: ctx.createPattern(pixelAtlas.floorTile, 'repeat'),
      wc: ctx.createPattern(pixelAtlas.floorWcTile, 'repeat'),
      med: ctx.createPattern(pixelAtlas.floorTile, 'repeat'),
      sports: ctx.createPattern(pixelAtlas.floorPeTile, 'repeat'),
      library: ctx.createPattern(pixelAtlas.floorLibraryTile, 'repeat'),
      lab: ctx.createPattern(pixelAtlas.floorScienceTile, 'repeat'),
      art: ctx.createPattern(pixelAtlas.floorArtTile, 'repeat'),
      tech: ctx.createPattern(pixelAtlas.floorElectricTile, 'repeat'),
      it: ctx.createPattern(pixelAtlas.floorTechTile, 'repeat'),
      principal: ctx.createPattern(pixelAtlas.floorOfficeTile, 'repeat'),
      roof: ctx.createPattern(pixelAtlas.floorRoofTile, 'repeat'),
      gate: ctx.createPattern(pixelAtlas.floorYardTile, 'repeat'),
    };
    patternCache.set(ctx, cached);
  }
  return cached;
}

function drawGeometryWarnings(
  ctx: CanvasRenderingContext2D,
  warnings: GeometryWarning[],
  timeSec: number,
) {
  for (const w of warnings) {
    const isWarning = w.windupRemaining > 0;
    const progress = isWarning ? 1 - Math.max(0, w.windupRemaining / Math.max(0.05, w.windupTotal)) : 1;
    ctx.save();
    if (w.kind === 'line_laser') {
      ctx.lineCap = 'round';
      ctx.strokeStyle = isWarning ? `rgba(244, 63, 94, ${0.28 + progress * 0.45})` : '#fef08a';
      ctx.lineWidth = isWarning ? w.width * 0.85 : w.width * 1.15;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();

      if (isWarning) {
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(w.x1, w.y1);
        ctx.lineTo(w.x2, w.y2);
        ctx.stroke();
      }
    } else if (w.kind === 'ring_shock' || w.kind === 'acid_pool' || w.kind === 'void_ray_360') {
      const fillCol =
        w.kind === 'acid_pool'
          ? isWarning
            ? `rgba(132, 204, 22, ${0.14 + progress * 0.25})`
            : 'rgba(163, 230, 53, 0.55)'
          : w.kind === 'void_ray_360'
            ? isWarning
              ? `rgba(168, 85, 247, ${0.16 + progress * 0.35})`
              : 'rgba(244, 63, 94, 0.65)'
            : isWarning
              ? `rgba(244, 63, 94, ${0.15 + progress * 0.25})`
              : 'rgba(251, 146, 60, 0.55)';
      const strokeCol = w.kind === 'acid_pool' ? '#a3e635' : w.kind === 'void_ray_360' ? '#e879f9' : '#f43f5e';
      ctx.fillStyle = fillCol;
      ctx.beginPath();
      ctx.arc(w.x1, w.y1, w.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Inner expanding countdown ring
      if (isWarning) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(w.x1, w.y1, Math.max(4, w.radius * progress), 0, Math.PI * 2);
        ctx.stroke();
      }

      if (w.kind === 'void_ray_360' && !isWarning) {
        for (let r = 0; r < 12; r++) {
          const ang = (Math.PI * 2 * r) / 12 + timeSec * 4;
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(w.x1, w.y1);
          ctx.lineTo(w.x1 + Math.cos(ang) * w.radius, w.y1 + Math.sin(ang) * w.radius);
          ctx.stroke();
        }
      }
    } else if (w.kind === 'cone_sweep') {
      ctx.fillStyle = isWarning ? `rgba(249, 115, 22, ${0.18 + progress * 0.3})` : 'rgba(251, 191, 36, 0.6)';
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.arc(w.x1, w.y1, w.radius, w.angleStart, w.angleEnd);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function renderArena(
  ctx: CanvasRenderingContext2D,
  engine: GameEngine,
  transform: ViewportTransform,
  timeSec: number,
) {
  pixelAtlas.ensureBaked();

  const { canvasWidth, canvasHeight, scale, offsetX, offsetY } = transform;
  ctx.fillStyle = '#05070c';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  const shakeMag = engine.trauma * engine.trauma * 12;
  const shakeX = (Math.random() * 2 - 1) * shakeMag;
  const shakeY = (Math.random() * 2 - 1) * shakeMag;
  ctx.translate(offsetX + shakeX, offsetY + shakeY);
  ctx.scale(scale, scale);

  ctx.beginPath();
  ctx.rect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  ctx.clip();

  const camX = Math.round(engine.cameraX);
  const camY = Math.round(engine.cameraY);
  ctx.translate(-camX, -camY);

  const isVoidDuel = engine.currentFloor === 'VOID' || engine.finaleStage === 'void_duel';
  const geom = FLOOR_LAYOUTS[engine.currentFloor];

  if (isVoidDuel) {
    ctx.fillStyle = '#07070b';
    ctx.fillRect(camX, camY, ARENA_WIDTH, ARENA_HEIGHT);

    // Floating debris
    ctx.save();
    ctx.globalAlpha = 0.25;
    for (let i = 0; i < 6; i++) {
      const fx = i % 2 === 0 ? 75 + (i * 19) % 45 : VOID_ARENA.x + VOID_ARENA.w + 55;
      const fy = 120 + i * 95 + Math.sin(timeSec * 1.2 + i) * 14;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(Math.sin(timeSec * 0.8 + i) * 0.16);
      ctx.fillStyle = i % 2 === 0 ? '#18181b' : '#f4f4f5';
      ctx.fillRect(-32, -18, 64, 36);
      ctx.strokeStyle = i % 2 === 0 ? '#e4e4e7' : '#27272a';
      ctx.lineWidth = 2;
      ctx.strokeRect(-32, -18, 64, 36);
      ctx.restore();
    }
    ctx.restore();

    const tile = 60;
    for (let yy = VOID_ARENA.y; yy < VOID_ARENA.y + VOID_ARENA.h; yy += tile) {
      for (let xx = VOID_ARENA.x; xx < VOID_ARENA.x + VOID_ARENA.w; xx += tile) {
        const col = Math.floor((xx - VOID_ARENA.x) / tile);
        const row = Math.floor((yy - VOID_ARENA.y) / tile);
        ctx.fillStyle = (col + row) % 2 === 0 ? '#18181b' : '#e4e4e7';
        ctx.fillRect(xx, yy, Math.min(tile, VOID_ARENA.x + VOID_ARENA.w - xx), Math.min(tile, VOID_ARENA.y + VOID_ARENA.h - yy));
      }
    }
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 4;
    ctx.strokeRect(VOID_ARENA.x, VOID_ARENA.y, VOID_ARENA.w, VOID_ARENA.h);
  } else {
    // Base background
    ctx.fillStyle = '#080c15';
    ctx.fillRect(camX, camY, ARENA_WIDTH, ARENA_HEIGHT);

    const floorPatterns = getFloorPatterns(ctx);

    // Corridors (culled)
    for (const corr of geom.corridorRects) {
      if (
        corr.x + corr.w < camX ||
        corr.x > camX + ARENA_WIDTH ||
        corr.y + corr.h < camY ||
        corr.y > camY + ARENA_HEIGHT
      ) {
        continue;
      }
      ctx.fillStyle = floorPatterns.hall || '#0e1522';
      ctx.fillRect(corr.x, corr.y, corr.w, corr.h);
    }

    // Discrete rooms on active floor (Frustum culled 2D!)
    for (const room of geom.rooms) {
      if (
        room.x + room.w < camX - 30 ||
        room.x > camX + ARENA_WIDTH + 30 ||
        room.y + room.h < camY - 30 ||
        room.y > camY + ARENA_HEIGHT + 30
      ) {
        continue;
      }

      ctx.fillStyle = floorPatterns[room.floorKind] || '#0e1522';
      ctx.fillRect(room.x, room.y, room.w, room.h);

      // Room watermark label
      ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
      ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`${room.id} · ${room.name.toUpperCase()}`, room.x + 18, room.y + 26);

      if (room.floorKind === 'principal') {
        ctx.fillStyle = 'rgba(159, 18, 57, 0.30)';
        ctx.fillRect(room.x + 10, room.y + 10, room.w - 20, room.h - 20);
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(room.x + 10, room.y + 10, room.w - 20, room.h - 20);
      } else if (room.floorKind === 'med') {
        const cx = room.x + room.w / 2;
        const cy = room.y + room.h / 2;
        ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
        ctx.fillRect(cx - 28, cy - 9, 56, 18);
        ctx.fillRect(cx - 9, cy - 28, 18, 56);
      } else if (room.floorKind === 'sports') {
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.28)';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(room.x + 48, room.y + 42, room.w - 96, room.h - 84);
      } else if (room.bossRoom) {
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.24)';
        ctx.lineWidth = 2;
        ctx.strokeRect(room.x + 14, room.y + 14, room.w - 28, room.h - 28);
      }
    }

    // StairPortals
    for (const p of geom.portals) {
      if (p.x + p.w < camX || p.x > camX + ARENA_WIDTH || p.y + p.h < camY || p.y > camY + ARENA_HEIGHT) continue;
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.5);
      ctx.save();
      ctx.fillStyle = `rgba(56, 189, 248, ${0.14 + pulse * 0.14})`;
      ctx.fillRect(p.x, p.y, p.w, p.h);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(p.x, p.y, p.w, p.h);
      // Stair treads
      ctx.fillStyle = 'rgba(226, 232, 240, 0.25)';
      for (let s = 0; s < 5; s++) {
        ctx.fillRect(p.x + 8, p.y + 10 + s * 11, p.w - 16, 5);
      }
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p.label, p.x + p.w / 2, p.y - 6);
      ctx.restore();
    }

    // Doorways
    for (const d of geom.doorways) {
      if (d.x + d.w < camX || d.x > camX + ARENA_WIDTH || d.y + d.h < camY || d.y > camY + ARENA_HEIGHT) continue;
      const isSealed = Boolean(d.bossId && !engine.quickArenaMode && !engine.unlockedBossIds.includes(d.bossId));
      ctx.save();
      if (d.isPrincipal) {
        ctx.fillStyle = 'rgba(159, 18, 57, 0.45)';
        ctx.fillRect(d.x, d.y, d.w, d.h);
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2;
        ctx.strokeRect(d.x, d.y, d.w, d.h);
      } else if (isSealed) {
        ctx.fillStyle = 'rgba(245, 158, 11, 0.24)';
        ctx.fillRect(d.x, d.y, d.w, d.h);
      } else {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.fillRect(d.x, d.y, d.w, d.h);
      }
      ctx.restore();
    }
  }

  // Hazards on current floor
  for (const hz of engine.hazards) {
    if (hz.floor !== engine.currentFloor) continue;
    if (hz.x + hz.radius < camX || hz.x - hz.radius > camX + ARENA_WIDTH || hz.y + hz.radius < camY || hz.y - hz.radius > camY + ARENA_HEIGHT) continue;
    ctx.save();
    if (hz.kind === 'acid_puddle') {
      ctx.fillStyle = 'rgba(132, 204, 22, 0.34)';
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#a3e635';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (hz.kind === 'flora_acid_zone') {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.26)';
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (hz.kind === 'whisper_trap' && !hz.triggered) {
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.5)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    } else if (hz.kind === 'dark_fog' && !engine.hallwayPowerOn) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.beginPath();
      ctx.arc(hz.x, hz.y, hz.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Walls (Frustum culled)
  for (const w of engine.walls) {
    if (w.x + w.w < camX || w.x > camX + ARENA_WIDTH || w.y + w.h < camY || w.y > camY + ARENA_HEIGHT) continue;
    if (w.kind === 'desk') {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    } else if (w.kind === 'bookshelf') {
      ctx.fillStyle = '#451a03';
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    } else if (w.kind === 'sealed_door') {
      ctx.fillStyle = 'rgba(127, 29, 29, 0.72)';
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    } else if (w.kind === 'locker') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    } else {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    }
  }

  // Interactables on current floor
  for (const it of engine.interactables) {
    if (it.floor !== engine.currentFloor) continue;
    if (it.kind === 'void_rift_wall' && engine.finaleStage !== 'portal') continue;
    if (it.kind === 'escape_main_gate' && engine.finaleStage !== 'escape_run') continue;
    if (it.x + 40 < camX || it.x - 40 > camX + ARENA_WIDTH || it.y + 40 < camY || it.y - 40 > camY + ARENA_HEIGHT) continue;

    if (it.kind === 'void_rift_wall') {
      ctx.save();
      const pulse = 18 + Math.sin(timeSec * 5) * 4;
      ctx.fillStyle = 'rgba(168, 85, 247, 0.35)';
      ctx.beginPath();
      ctx.arc(it.x, it.y, pulse + 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.ellipse(it.x, it.y, 16, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e879f9';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
      continue;
    }

    if (it.kind === 'escape_main_gate') {
      ctx.save();
      ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
      ctx.beginPath();
      ctx.arc(it.x, it.y, 34 + Math.sin(timeSec * 6) * 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = '800 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LỐI THOÁT CỔNG CHÍNH', it.x, it.y - 42);
      ctx.restore();
      continue;
    }

    if (it.kind === 'principal_seal') {
      ctx.save();
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(it.x - 18, it.y - 12);
      ctx.lineTo(it.x + 18, it.y + 12);
      ctx.moveTo(it.x + 18, it.y - 12);
      ctx.lineTo(it.x - 18, it.y + 12);
      ctx.stroke();
      ctx.fillStyle = '#fecdd3';
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('NIÊM PHONG CHƯƠNG 2', it.x, it.y - 18);
      ctx.restore();
      continue;
    }

    let spr = pixelAtlas.chestLocked;
    if (it.kind === 'locker') spr = it.opened ? pixelAtlas.lockerOpen : pixelAtlas.lockerClosed;
    else if (it.kind === 'chest_mystic') spr = it.opened ? pixelAtlas.chestOpen : pixelAtlas.chestMystic;
    else if (it.kind === 'chest_locked' || it.kind === 'boss_seal_lock') spr = it.opened ? pixelAtlas.chestOpen : pixelAtlas.chestLocked;
    else if (it.kind === 'med_cabinet') spr = it.opened ? pixelAtlas.medCabinetOpen : pixelAtlas.medCabinet;
    else if (it.kind === 'clue_spot') spr = pixelAtlas.clueSpot;
    else if (it.kind === 'cage') spr = it.opened ? pixelAtlas.cageOpen : pixelAtlas.cageClosed;
    else if (it.kind === 'breaker_box') spr = it.opened || engine.hallwayPowerOn ? pixelAtlas.breakerOn : pixelAtlas.breakerOff;

    ctx.drawImage(spr, it.x - 14, it.y - 14, 28, 28);
  }

  // Finale Keys on current floor
  if (engine.finaleStage === 'chase') {
    for (const k of engine.finaleKeys) {
      if (k.collected || k.floor !== engine.currentFloor) continue;
      const bob = Math.sin(timeSec * 4) * 5;
      ctx.save();
      ctx.fillStyle = 'rgba(192, 132, 252, 0.35)';
      ctx.beginPath();
      ctx.arc(k.x, k.y + bob, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(k.x, k.y + bob, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#f3e8ff';
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(k.label, k.x, k.y - 20 + bob);
      ctx.restore();
    }
  }

  // Belina mirrors & Benev compass traps & Belina fan zones
  for (const m of engine.player.beliaMirrors) {
    ctx.save();
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 2.5;
    ctx.fillStyle = 'rgba(232, 121, 249, 0.22)';
    ctx.beginPath();
    ctx.arc(m.x, m.y, 20 + Math.sin(m.pulse) * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  for (const ct of engine.compassTraps) {
    ctx.save();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(ct.x, ct.y, ct.radius, timeSec * 4, timeSec * 4 + Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  for (const fz of engine.fanZones) {
    ctx.save();
    ctx.fillStyle = 'rgba(168, 85, 247, 0.15)';
    ctx.beginPath();
    ctx.arc(fz.x, fz.y, fz.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Boss warnings & Doppel warnings
  if (engine.activeBossId) {
    const ab = engine.bosses[engine.activeBossId];
    if (ab && !ab.defeated) drawGeometryWarnings(ctx, ab.warnings, timeSec);
  }
  if (engine.doppelWarnings.length > 0) {
    drawGeometryWarnings(ctx, engine.doppelWarnings, timeSec);
  }

  // Enemies on active floor
  const animFrame = Math.floor(timeSec * 5) % 2;
  for (const e of engine.enemies) {
    if (e.floor !== engine.currentFloor || e.hp <= 0 || e.koTimer > 0) continue;
    if (e.x + 40 < camX || e.x - 40 > camX + ARENA_WIDTH || e.y + 40 < camY || e.y - 40 > camY + ARENA_HEIGHT) continue;
    const spr = pixelAtlas.getEnemy(e.archetype, animFrame, e.hitFlash > 0);
    const sz = e.radius * 2.1;
    ctx.save();
    ctx.translate(e.x, e.y);
    if (e.facing < 0) ctx.scale(-1, 1);
    ctx.drawImage(spr, -sz / 2, -sz / 2, sz, sz);
    ctx.restore();

    // HP bar
    if (e.hp < e.maxHp || e.stunTimer > 0) {
      const bw = 32;
      ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
      ctx.fillRect(e.x - bw / 2, e.y - e.radius - 10, bw, 4);
      ctx.fillStyle = e.stunTimer > 0 ? '#38bdf8' : '#fb7185';
      ctx.fillRect(e.x - bw / 2, e.y - e.radius - 10, bw * (e.hp / e.maxHp), 4);
    }
  }

  // Active Regional Boss
  if (engine.activeBossId) {
    const b = engine.bosses[engine.activeBossId];
    if (b && !b.defeated && b.floor === engine.currentFloor) {
      const meta = BOSS_CATALOG[b.bossKind];
      const sprPair = pixelAtlas.getBossSprite(meta.style, b.phase);
      const spr = b.hitFlash > 0 ? sprPair.flash0 : animFrame === 0 ? sprPair.f0 : sprPair.f1;
      const sz = b.radius * 2.4;
      ctx.save();
      if (b.phase === 2) {
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.65)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius + 10 + Math.sin(timeSec * 8) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.drawImage(spr, b.x - sz / 2, b.y - sz / 2, sz, sz);
      ctx.restore();
    }
  }

  // CH1_FINAL / Dark Doppelganger
  if (engine.doppelganger.active && !engine.doppelganger.defeated) {
    const dg = engine.doppelganger;
    const pSpr = pixelAtlas.getCharacter(engine.characterId, animFrame);
    ctx.save();
    ctx.fillStyle = dg.invulnerable ? 'rgba(244, 63, 94, 0.25)' : 'rgba(168, 85, 247, 0.28)';
    ctx.beginPath();
    ctx.arc(dg.x, dg.y, dg.radius + 14 + Math.sin(timeSec * 6) * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.filter = 'brightness(0.35) contrast(1.4)';
    ctx.drawImage(pSpr, dg.x - 22, dg.y - 22, 44, 44);
    ctx.filter = 'none';
    // Glowing crimson eyes
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(dg.x - 5, dg.y - 6, 3, 3);
    ctx.fillRect(dg.x + 2, dg.y - 6, 3, 3);
    ctx.restore();
  }

  // Player & Active Pets
  const p = engine.player;
  const pFrame = p.walkDist > 0 ? Math.floor(p.walkDist / 20) % 2 : 0;
  const charSpr = pixelAtlas.getCharacter(engine.characterId, pFrame);
  ctx.save();
  if (p.felixInvisTimer > 0 || p.hidingInLocker) ctx.globalAlpha = 0.38;
  if (p.floraInvulnTimer > 0 || p.benevShieldTimer > 0 || p.tristanPhaseTimer > 0) {
    ctx.strokeStyle = p.benevShieldTimer > 0 ? '#eab308' : '#34d399';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.translate(p.x, p.y);
  if (p.facing < 0) ctx.scale(-1, 1);
  ctx.drawImage(charSpr, -18, -18, 36, 36);
  ctx.restore();

  // Active Pets orbiting near player
  let petSlotVisualIdx = 0;
  for (const pid of engine.petSlots) {
    if (!pid) continue;
    const ang = timeSec * 2.2 + petSlotVisualIdx * 2.1;
    const ox = p.x - p.facing * 22 + Math.cos(ang) * 18;
    const oy = p.y - 16 + Math.sin(ang) * 10;
    const petSpr = pixelAtlas.getPet(pid);
    ctx.drawImage(petSpr, ox - 10, oy - 10, 20, 20);
    petSlotVisualIdx++;
  }

  // Slashes, Projectiles, Particles
  for (const s of engine.slashes) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.radius * 0.85, s.angle - 0.75, s.angle + 0.75);
    ctx.stroke();
    ctx.restore();
  }

  for (const pr of engine.playerProjectiles) {
    ctx.fillStyle = pr.color;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const ep of engine.enemyProjectiles) {
    ctx.fillStyle = ep.color;
    ctx.beginPath();
    ctx.arc(ep.x, ep.y, ep.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  for (const pt of engine.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const ft of engine.floatingTexts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.fillStyle = ft.color;
    ctx.font = `700 ${Math.round(13 * ft.scale)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  // Raymarched 2D Vision Cone Darkness Mask
  if (engine.phase === 'playing' && !isVoidDuel && p.felixTimeStopTimer <= 0) {
    const nearLamp =
      engine.hallwayPowerOn &&
      geom.lamps.some((l) => Math.hypot(p.x - l.x, p.y - l.y) <= l.radius + 70);
    const visionRadius = engine.getVisionRadius() + (nearLamp ? 115 : 0);
    const coneRange = Math.max(240, visionRadius + 65);
    const poly = computeVisibilityPolygon(p.x, p.y, p.aimAngle, coneRange, engine.walls, Math.PI * 0.36, 54);

    const dCanvas = getDarknessCanvas();
    const dCtx = dCanvas?.getContext('2d');
    if (dCanvas && dCtx) {
      dCtx.save();
      dCtx.setTransform(DARKNESS_SCALE, 0, 0, DARKNESS_SCALE, 0, 0);
      dCtx.globalCompositeOperation = 'source-over';
      dCtx.clearRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
      dCtx.fillStyle = engine.hallwayPowerOn ? 'rgba(2, 4, 10, 0.78)' : 'rgba(2, 4, 10, 0.93)';
      dCtx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

      const pxScreen = p.x - camX;
      const pyScreen = p.y - camY;
      dCtx.globalCompositeOperation = 'destination-out';

      const bodyRadius = engine.activeBossId ? 120 : 58;
      const bodyGrad = dCtx.createRadialGradient(pxScreen, pyScreen, 10, pxScreen, pyScreen, bodyRadius);
      bodyGrad.addColorStop(0, 'rgba(0,0,0,1)');
      bodyGrad.addColorStop(0.7, 'rgba(0,0,0,0.85)');
      bodyGrad.addColorStop(1, 'rgba(0,0,0,0)');
      dCtx.fillStyle = bodyGrad;
      dCtx.beginPath();
      dCtx.arc(pxScreen, pyScreen, bodyRadius, 0, Math.PI * 2);
      dCtx.fill();

      if (poly.length >= 3) {
        const coneGrad = dCtx.createRadialGradient(pxScreen, pyScreen, 18, pxScreen, pyScreen, coneRange);
        coneGrad.addColorStop(0, 'rgba(0,0,0,1)');
        coneGrad.addColorStop(0.75, 'rgba(0,0,0,0.92)');
        coneGrad.addColorStop(1, 'rgba(0,0,0,0.12)');
        dCtx.fillStyle = coneGrad;
        dCtx.beginPath();
        dCtx.moveTo(poly[0].x - camX, poly[0].y - camY);
        for (let i = 1; i < poly.length; i++) dCtx.lineTo(poly[i].x - camX, poly[i].y - camY);
        dCtx.closePath();
        dCtx.fill();
      }

      if (engine.hallwayPowerOn) {
        for (const lamp of geom.lamps) {
          const lx = lamp.x - camX;
          const ly = lamp.y - camY;
          if (lx + lamp.radius < 0 || lx - lamp.radius > ARENA_WIDTH) continue;
          if (ly + lamp.radius < 0 || ly - lamp.radius > ARENA_HEIGHT) continue;
          const lGrad = dCtx.createRadialGradient(lx, ly, 24, lx, ly, lamp.radius);
          lGrad.addColorStop(0, 'rgba(0,0,0,0.88)');
          lGrad.addColorStop(1, 'rgba(0,0,0,0)');
          dCtx.fillStyle = lGrad;
          dCtx.beginPath();
          dCtx.arc(lx, ly, lamp.radius, 0, Math.PI * 2);
          dCtx.fill();
        }
      }

      dCtx.restore();
      ctx.drawImage(dCanvas, camX, camY, ARENA_WIDTH, ARENA_HEIGHT);
    }

    if (poly.length >= 3) {
      ctx.save();
      const grad = ctx.createRadialGradient(p.x, p.y, 14, p.x, p.y, coneRange);
      grad.addColorStop(0, 'rgba(254, 249, 195, 0.14)');
      grad.addColorStop(0.65, 'rgba(254, 240, 138, 0.05)');
      grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(poly[0].x, poly[0].y);
      for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Post-Fog Acoustic Waves
  for (const aw of engine.acousticWaves) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, aw.life / Math.max(0.01, aw.maxLife)) * 0.6;
    ctx.strokeStyle = aw.color;
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(aw.x, aw.y, aw.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Screen overlays: Felix TimeStop, Paint Blur, Hysteria, Inversion, Escape Run, Floor Fade
  if (p.felixTimeStopTimer > 0) {
    ctx.fillStyle = 'rgba(6, 182, 212, 0.12)';
    ctx.fillRect(camX, camY, ARENA_WIDTH, ARENA_HEIGHT);
  }

  if (engine.paintBlurTimer > 0) {
    ctx.fillStyle = 'rgba(217, 70, 239, 0.18)';
    ctx.fillRect(camX, camY, ARENA_WIDTH, ARENA_HEIGHT);
    ctx.strokeStyle = 'rgba(217, 70, 239, 0.7)';
    ctx.lineWidth = 24;
    ctx.strokeRect(camX + 12, camY + 12, ARENA_WIDTH - 24, ARENA_HEIGHT - 24);
  }

  if (engine.hysteriaActive) {
    const pulse = 0.22 + 0.12 * Math.sin(timeSec * 9);
    ctx.strokeStyle = `rgba(225, 29, 72, ${pulse + 0.45})`;
    ctx.lineWidth = 22;
    ctx.strokeRect(camX + 11, camY + 11, ARENA_WIDTH - 22, ARENA_HEIGHT - 22);
    ctx.fillStyle = `rgba(159, 18, 57, ${pulse * 0.45})`;
    ctx.fillRect(camX, camY, ARENA_WIDTH, ARENA_HEIGHT);
  }

  if (engine.finaleStage === 'chase' || engine.finaleStage === 'portal') {
    ctx.save();
    ctx.globalCompositeOperation = 'difference';
    ctx.fillStyle = Math.sin(timeSec * 7) > 0.35 ? 'rgba(255, 255, 255, 0.8)' : 'rgba(220, 38, 38, 0.25)';
    ctx.fillRect(camX, camY, ARENA_WIDTH, ARENA_HEIGHT);
    ctx.restore();

    ctx.fillStyle = 'rgba(190, 18, 60, 0.16)';
    ctx.fillRect(camX, camY, ARENA_WIDTH, ARENA_HEIGHT);
  }

  if (engine.finaleStage === 'escape_run') {
    const pulse = 0.25 + 0.2 * Math.sin(timeSec * 10);
    ctx.strokeStyle = `rgba(244, 63, 94, ${pulse + 0.35})`;
    ctx.lineWidth = 18;
    ctx.strokeRect(camX + 9, camY + 9, ARENA_WIDTH - 18, ARENA_HEIGHT - 18);
  }

  if (engine.floorFadeTimer > 0) {
    const alpha = Math.min(1, engine.floorFadeTimer / 0.3);
    ctx.fillStyle = `rgba(2, 6, 23, ${alpha})`;
    ctx.fillRect(camX, camY, ARENA_WIDTH, ARENA_HEIGHT);
  }

  void FLOOR_META;
  void CHARACTERS;
  void PETS;

  ctx.restore();
}
