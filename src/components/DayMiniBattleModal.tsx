import React, { useEffect, useRef, useState } from 'react';
import { Swords } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { CHARACTERS } from '../game/data';
import { pixelAtlas } from '../game/pixelArt';
import type { CharacterId } from '../game/types';

interface DayMiniBattleModalProps {
  open: boolean;
  characterId: CharacterId;
  enemyName: string;
  reason: string;
  onFinish: (won: boolean) => void;
}

const ARENA_W = 680;
const ARENA_H = 400;

export const DayMiniBattleModal: React.FC<DayMiniBattleModalProps> = ({
  open,
  characterId,
  enemyName,
  reason,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heldRef = useRef<Set<string>>(new Set());
  const justRef = useRef<Set<string>>(new Set());
  const mouseDownRef = useRef(false);
  const aimRef = useRef<{ x: number; y: number }>({ x: 500, y: 200 });

  const charDef = CHARACTERS[characterId];
  const [hudState, setHudState] = useState({
    playerHp: charDef.baseStats.maxHP,
    playerMaxHp: charDef.baseStats.maxHP,
    enemyHp: 220,
    enemyMaxHp: 220,
    qStacks: charDef.qMaxStacks,
    qMaxStacks: charDef.qMaxStacks,
    zCd: 0,
    xCd: 0,
    rCd: 0,
    banner: 'Phong cách "Khó Máu" thư giãn: Bấm M1 / Z / X / Q áp sát thoải mái — đòn giáo viên chậm và dễ né!',
  });

  useEffect(() => {
    if (!open) return;
    pixelAtlas.ensureBaked();

    const maxHp = CHARACTERS[characterId].baseStats.maxHP;
    const maxQ = CHARACTERS[characterId].qMaxStacks;
    const st = {
      px: 150,
      py: ARENA_H / 2,
      pHp: maxHp,
      pInvuln: 0,
      pFlash: 0,
      ex: 520,
      ey: ARENA_H / 2,
      eHp: 220,
      eFlash: 0,
      eStun: 0,
      qStacks: maxQ,
      qRecharge: 0,
      m1Cd: 0,
      zCd: 0,
      xCd: 0,
      rCd: 0,
      rBuffTimer: 0,
      warningTimer: 1.6,
      warningActive: false,
      warningCountdown: 0,
      wx: 520,
      wy: ARENA_H / 2,
      wRadius: 95,
      projectiles: [] as Array<{ x: number; y: number; vx: number; vy: number; color: string; r: number; dmg: number; life: number }>,
      eProj: [] as Array<{ x: number; y: number; vx: number; vy: number; r: number; dmg: number; life: number }>,
      slashes: [] as Array<{ x: number; y: number; a: number; r: number; life: number; color: string }>,
      finished: false,
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!heldRef.current.has(e.code)) justRef.current.add(e.code);
      heldRef.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      heldRef.current.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let raf = 0;
    let last = performance.now();
    let syncAcc = 0;

    const finishOnce = (won: boolean) => {
      if (st.finished) return;
      st.finished = true;
      window.setTimeout(() => onFinish(won), 350);
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (!st.finished) {
        if (st.pInvuln > 0) st.pInvuln = Math.max(0, st.pInvuln - dt);
        if (st.pFlash > 0) st.pFlash = Math.max(0, st.pFlash - dt);
        if (st.eFlash > 0) st.eFlash = Math.max(0, st.eFlash - dt);
        if (st.eStun > 0) st.eStun = Math.max(0, st.eStun - dt);
        if (st.m1Cd > 0) st.m1Cd = Math.max(0, st.m1Cd - dt);
        if (st.zCd > 0) st.zCd = Math.max(0, st.zCd - dt);
        if (st.xCd > 0) st.xCd = Math.max(0, st.xCd - dt);
        if (st.rCd > 0) st.rCd = Math.max(0, st.rCd - dt);
        if (st.rBuffTimer > 0) st.rBuffTimer = Math.max(0, st.rBuffTimer - dt);

        if (st.qStacks < maxQ) {
          st.qRecharge += dt;
          if (st.qRecharge >= 2.2) {
            st.qRecharge = 0;
            st.qStacks++;
          }
        }

        // Player Move
        let mx = 0;
        let my = 0;
        if (heldRef.current.has('KeyW') || heldRef.current.has('ArrowUp')) my -= 1;
        if (heldRef.current.has('KeyS') || heldRef.current.has('ArrowDown')) my += 1;
        if (heldRef.current.has('KeyA') || heldRef.current.has('ArrowLeft')) mx -= 1;
        if (heldRef.current.has('KeyD') || heldRef.current.has('ArrowRight')) mx += 1;
        const ml = Math.hypot(mx, my);
        if (ml > 0) {
          mx /= ml;
          my /= ml;
          st.px = Math.max(28, Math.min(ARENA_W - 28, st.px + mx * 240 * dt));
          st.py = Math.max(28, Math.min(ARENA_H - 28, st.py + my * 240 * dt));
        }

        const aimAngle = Math.atan2(aimRef.current.y - st.py, aimRef.current.x - st.px);

        // Q Dash (multi-stack)
        if (justRef.current.has('KeyQ') && st.qStacks > 0) {
          st.qStacks--;
          const dx = ml > 0 ? mx : Math.cos(aimAngle);
          const dy = ml > 0 ? my : Math.sin(aimAngle);
          st.px = Math.max(28, Math.min(ARENA_W - 28, st.px + dx * 115));
          st.py = Math.max(28, Math.min(ARENA_H - 28, st.py + dy * 115));
          st.pInvuln = 0.35;
          soundEngine.playDash();
        }

        // M1 Attack
        if ((mouseDownRef.current || justRef.current.has('Space')) && st.m1Cd <= 0) {
          st.m1Cd = 0.28;
          const a = Math.atan2(st.ey - st.py, st.ex - st.px);
          soundEngine.playHit(false);
          if (characterId === 'belia' || characterId === 'felix') {
            st.projectiles.push({
              x: st.px,
              y: st.py,
              vx: Math.cos(a) * 520,
              vy: Math.sin(a) * 520,
              color: CHARACTERS[characterId].color,
              r: 10,
              dmg: 22,
              life: 1.1,
            });
          } else {
            st.slashes.push({ x: st.px, y: st.py, a, r: 95, life: 0.16, color: CHARACTERS[characterId].color });
            if (Math.hypot(st.ex - st.px, st.ey - st.py) <= 115) {
              st.eHp = Math.max(0, st.eHp - 26);
              st.eFlash = 0.1;
            }
          }
        }

        // Z Skill (Heavy strike + heal)
        if (justRef.current.has('KeyZ') && st.zCd <= 0) {
          st.zCd = 4.0;
          const a = Math.atan2(st.ey - st.py, st.ex - st.px);
          st.slashes.push({ x: st.px, y: st.py, a, r: 135, life: 0.22, color: '#fbbf24' });
          soundEngine.playSkill('pen');
          if (Math.hypot(st.ex - st.px, st.ey - st.py) <= 155) {
            st.eHp = Math.max(0, st.eHp - 48);
            st.eFlash = 0.14;
            st.eStun = 0.9;
          }
          st.pHp = Math.min(maxHp, st.pHp + 18);
        }

        // X Skill (Shockwave / Fan / Cubes)
        if (justRef.current.has('KeyX') && st.xCd <= 0) {
          st.xCd = 5.0;
          const a = Math.atan2(st.ey - st.py, st.ex - st.px);
          soundEngine.playSkill('board');
          for (let i = -1; i <= 1; i++) {
            const ang = a + i * 0.18;
            st.projectiles.push({
              x: st.px,
              y: st.py,
              vx: Math.cos(ang) * 460,
              vy: Math.sin(ang) * 460,
              color: '#38bdf8',
              r: 11,
              dmg: 24,
              life: 1.2,
            });
          }
        }

        // R Passive Burst (Invuln + Counter)
        if (justRef.current.has('KeyR') && st.rCd <= 0) {
          st.rCd = 8.0;
          st.rBuffTimer = 2.5;
          st.pInvuln = 2.5;
          soundEngine.playTimeStop();
          st.pHp = Math.min(maxHp, st.pHp + 25);
        }

        justRef.current.clear();

        // Update projectiles
        for (let i = st.projectiles.length - 1; i >= 0; i--) {
          const p = st.projectiles[i];
          p.life -= dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (Math.hypot(p.x - st.ex, p.y - st.ey) <= p.r + 22) {
            st.eHp = Math.max(0, st.eHp - p.dmg);
            st.eFlash = 0.1;
            st.projectiles.splice(i, 1);
            continue;
          }
          if (p.life <= 0) st.projectiles.splice(i, 1);
        }

        // Relaxed Daytime Teacher AI (slow telegraphs & gentle damage)
        if (st.eHp > 0 && st.eStun <= 0) {
          const dx = st.px - st.ex;
          const dy = st.py - st.ey;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist > 110) {
            st.ex += (dx / dist) * 85 * dt;
            st.ey += (dy / dist) * 85 * dt;
          }

          if (st.warningActive) {
            st.warningCountdown -= dt;
            if (st.warningCountdown <= 0) {
              st.warningActive = false;
              soundEngine.playSkill('slam');
              if (Math.hypot(st.px - st.wx, st.py - st.wy) <= st.wRadius && st.pInvuln <= 0) {
                st.pHp = Math.max(0, st.pHp - 18);
                st.pFlash = 0.15;
              }
            }
          } else {
            st.warningTimer -= dt;
            if (st.warningTimer <= 0) {
              if (Math.random() < 0.55) {
                st.warningActive = true;
                st.warningCountdown = 1.25;
                st.wx = st.px;
                st.wy = st.py;
                st.warningTimer = 2.6;
              } else {
                const a = Math.atan2(dy, dx);
                st.eProj.push({
                  x: st.ex,
                  y: st.ey,
                  vx: Math.cos(a) * 230,
                  vy: Math.sin(a) * 230,
                  r: 10,
                  dmg: 12,
                  life: 2.5,
                });
                st.warningTimer = 2.2;
              }
            }
          }
        }

        for (let i = st.eProj.length - 1; i >= 0; i--) {
          const ep = st.eProj[i];
          ep.life -= dt;
          ep.x += ep.vx * dt;
          ep.y += ep.vy * dt;
          if (Math.hypot(ep.x - st.px, ep.y - st.py) <= ep.r + 16) {
            if (st.pInvuln <= 0) {
              st.pHp = Math.max(0, st.pHp - ep.dmg);
              st.pFlash = 0.15;
            }
            st.eProj.splice(i, 1);
            continue;
          }
          if (ep.life <= 0) st.eProj.splice(i, 1);
        }

        for (let i = st.slashes.length - 1; i >= 0; i--) {
          st.slashes[i].life -= dt;
          if (st.slashes[i].life <= 0) st.slashes.splice(i, 1);
        }

        if (st.eHp <= 0) finishOnce(true);
        else if (st.pHp <= 0) finishOnce(false);
      }

      // Draw Mini Battle Arena
      const c = canvasRef.current;
      const ctx = c?.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = '#172033';
        ctx.fillRect(0, 0, ARENA_W, ARENA_H);
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        for (let x = 40; x < ARENA_W; x += 40) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, ARENA_H);
          ctx.stroke();
        }
        for (let y = 40; y < ARENA_H; y += 40) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(ARENA_W, y);
          ctx.stroke();
        }

        if (st.warningActive) {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
          ctx.beginPath();
          ctx.arc(st.wx, st.wy, st.wRadius, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#f87171';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }

        // Enemy Supervisor
        ctx.drawImage(pixelAtlas.patrolSupervisor, st.ex - 24, st.ey - 24, 48, 48);
        if (st.eStun > 0) {
          ctx.fillStyle = '#38bdf8';
          ctx.font = '700 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('CHOÁNG!', st.ex, st.ey - 30);
        }

        // Player
        const plSpr = st.pFlash > 0 ? pixelAtlas.characters[characterId].flash0 : pixelAtlas.characters[characterId].f0;
        if (st.pInvuln > 0) {
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(st.px, st.py, 26, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.drawImage(plSpr, st.px - 20, st.py - 20, 40, 40);

        for (const sl of st.slashes) {
          ctx.strokeStyle = sl.color;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(sl.x, sl.y, sl.r * 0.7, sl.a - 0.8, sl.a + 0.8);
          ctx.stroke();
        }
        for (const p of st.projectiles) {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const ep of st.eProj) {
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(ep.x, ep.y, ep.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      syncAcc += dt;
      if (syncAcc >= 0.08) {
        syncAcc = 0;
        setHudState((prev) => ({
          ...prev,
          playerHp: Math.round(st.pHp),
          enemyHp: Math.round(st.eHp),
          qStacks: st.qStacks,
          zCd: Number(st.zCd.toFixed(1)),
          xCd: Number(st.xCd.toFixed(1)),
          rCd: Number(st.rCd.toFixed(1)),
        }));
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [characterId, onFinish, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Mini Battle Ban Ngày"
    >
      <div className="w-full max-w-3xl bg-[#0d1422] border border-amber-500/60 rounded-xl p-4 shadow-2xl text-slate-100 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <Swords className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Mini Battle Ban Ngày · {enemyName}
              </h2>
              <p className="text-xs text-slate-300">{reason}</p>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-emerald-300 bg-emerald-950/60 border border-emerald-500/40 rounded px-2 py-1">
            Thua chỉ bị phạt nhẹ về Lớp 10A1
          </span>
        </div>

        {/* HP Bars */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <div className="flex justify-between mb-1">
              <span className="font-bold text-emerald-400">{charDef.name} (HP)</span>
              <span className="font-mono-num">{hudState.playerHp}/{hudState.playerMaxHp}</span>
            </div>
            <div className="h-2.5 bg-slate-900 border border-slate-700 rounded overflow-hidden">
              <div className="h-full bg-emerald-500" style={{ width: `${(hudState.playerHp / hudState.playerMaxHp) * 100}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between mb-1">
              <span className="font-bold text-rose-400">{enemyName}</span>
              <span className="font-mono-num">{hudState.enemyHp}/{hudState.enemyMaxHp}</span>
            </div>
            <div className="h-2.5 bg-slate-900 border border-slate-700 rounded overflow-hidden">
              <div className="h-full bg-rose-500" style={{ width: `${(hudState.enemyHp / hudState.enemyMaxHp) * 100}%` }} />
            </div>
          </div>
        </div>

        {/* Canvas */}
        <canvas
          ref={canvasRef}
          width={ARENA_W}
          height={ARENA_H}
          onMouseDown={() => {
            mouseDownRef.current = true;
          }}
          onMouseUp={() => {
            mouseDownRef.current = false;
          }}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            aimRef.current = {
              x: ((e.clientX - rect.left) / rect.width) * ARENA_W,
              y: ((e.clientY - rect.top) / rect.height) * ARENA_H,
            };
          }}
          className="w-full aspect-[17/10] rounded-lg border border-slate-700 cursor-crosshair bg-[#172033]"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
          <div className="flex flex-wrap items-center gap-2 font-mono-num">
            <span className="px-2 py-1 rounded bg-slate-900 border border-slate-700">[WASD] Di chuyển</span>
            <span className="px-2 py-1 rounded bg-slate-900 border border-slate-700">[Chuột/Space] Đánh</span>
            <span className="px-2 py-1 rounded bg-slate-900 border border-sky-700 text-sky-300">
              [Q] Lướt ({hudState.qStacks}/{hudState.qMaxStacks})
            </span>
            <span className="px-2 py-1 rounded bg-slate-900 border border-amber-700 text-amber-300">
              [Z] {hudState.zCd > 0 ? `${hudState.zCd}s` : 'Sẵn'}
            </span>
            <span className="px-2 py-1 rounded bg-slate-900 border border-cyan-700 text-cyan-300">
              [X] {hudState.xCd > 0 ? `${hudState.xCd}s` : 'Sẵn'}
            </span>
            <span className="px-2 py-1 rounded bg-slate-900 border border-emerald-700 text-emerald-300">
              [R] {hudState.rCd > 0 ? `${hudState.rCd}s` : 'Hồi/Né'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onFinish(false)}
            className="text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            Nhận phạt về lớp
          </button>
        </div>
      </div>
    </div>
  );
};
