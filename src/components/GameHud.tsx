import React, { memo, useEffect, useRef } from 'react';
import { Backpack, Map as MapIcon, Pause, RotateCcw, Sunrise, Volume2, VolumeX } from 'lucide-react';
import { CHARACTERS, CLUES, CONSUMABLES, PETS } from '../game/data';
import { FLOOR_LAYOUTS } from '../game/floors';
import { pixelAtlas } from '../game/pixelArt';
import type { CharacterId, FloorId, HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onToggleInventory: () => void;
  onToggleBigMap: () => void;
  onFinishNightEarly: () => void;
}

const TOTAL_CLUES = Object.keys(CLUES).length;

const MinimapRooms = memo(function MinimapRooms({ floor }: { floor: FloorId }) {
  const geom = FLOOR_LAYOUTS[floor] ?? FLOOR_LAYOUTS.F1;
  return (
    <>
      {geom.rooms.map((r) => (
        <div
          key={r.id}
          className={`absolute border ${
            r.bossRoom
              ? 'bg-rose-950/75 border-rose-400/50'
              : r.floorKind === 'principal'
                ? 'bg-purple-900/85 border-amber-400/75'
                : r.floorKind === 'library'
                  ? 'bg-amber-950/60 border-amber-500/40'
                  : r.floorKind === 'admin'
                    ? 'bg-rose-950/55 border-rose-500/40'
                    : r.floorKind === 'med'
                      ? 'bg-teal-950/65 border-teal-500/40'
                      : 'bg-slate-800/65 border-slate-700/50'
          }`}
          style={{
            left: `${(r.x / geom.width) * 100}%`,
            top: `${(r.y / geom.height) * 100}%`,
            width: `${(r.w / geom.width) * 100}%`,
            height: `${(r.h / geom.height) * 100}%`,
          }}
        />
      ))}
      {geom.portals.map((p) => (
        <div
          key={p.id}
          className="absolute bg-cyan-400/80 border border-white/70"
          style={{
            left: `${(p.x / geom.width) * 100}%`,
            top: `${(p.y / geom.height) * 100}%`,
            width: `${Math.max(3, (p.w / geom.width) * 100)}%`,
            height: `${Math.max(3, (p.h / geom.height) * 100)}%`,
          }}
        />
      ))}
    </>
  );
});

export const PixelPortrait: React.FC<{ charId: CharacterId; size?: number }> = ({ charId, size = 36 }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    pixelAtlas.ensureBaked();
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pixelAtlas.characters[charId].f0, 2, 2, c.width - 4, c.height - 4);
  }, [charId]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      className="rounded bg-slate-950 border border-slate-700 shrink-0"
    />
  );
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  onToggleMute,
  onPause,
  onRestart,
  onToggleInventory,
  onToggleBigMap,
  onFinishNightEarly,
}) => {
  const charDef = CHARACTERS[hud.characterId];
  const defPct = Math.max(0, Math.min(100, (hud.currentDEF / Math.max(1, hud.maxDEF)) * 100));
  const ghostPct = Math.max(0, Math.min(100, (hud.ghostDEF / Math.max(1, hud.maxDEF)) * 100));
  const intPct = Math.max(0, Math.min(100, (hud.currentINT / Math.max(1, hud.maxINT)) * 100));
  const bossPct = Math.max(0, Math.min(100, (hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100));
  const valordReady = hud.currentDEF < hud.maxDEF * 0.3 || hud.currentINT < hud.maxINT * 0.3;
  const edgeDimClass = hud.hudDimmed
    ? 'opacity-20 hover:opacity-100 focus-within:opacity-100 transition-all duration-300'
    : 'opacity-100 transition-all duration-200';
  const isGlitchFinale = hud.finaleStage === 'chase' || hud.finaleStage === 'portal';
  const isVoidDuel = hud.finaleStage === 'void_duel';
  const isEscapeRun = hud.finaleStage === 'escape_run';
  const doppelPct = Math.max(0, Math.min(100, (hud.doppelganger.hp / Math.max(1, hud.doppelganger.maxHp)) * 100));

  const getCdValue = (key: string) => {
    if (key === 'Q') return hud.cooldowns.Q;
    if (key === 'Z') return hud.cooldowns.Z;
    if (key === 'X') return hud.cooldowns.X;
    if (key === 'R') return hud.cooldowns.R;
    return 0;
  };

  const compactSkills = charDef.skills.filter((s) => s.key === 'Q' || s.key === 'Z' || s.key === 'X' || s.key === 'R');
  const floorBossMarkers = hud.bossMarkers.filter((bm) => bm.floor === hud.currentFloor);

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 md:p-3.5">
      {/* Ultra-thin 2px edge indicator bars along bottom corner */}
      <div className="fixed bottom-0 left-0 right-0 h-[2px] flex pointer-events-none z-20">
        <div className="h-full bg-emerald-400 transition-all duration-100" style={{ width: `${defPct * 0.35}%` }} />
        <div className="h-full bg-violet-400 transition-all duration-100" style={{ width: `${intPct * 0.35}%` }} />
      </div>

      <div className="flex items-start justify-between gap-2.5">
        {/* Top-Left: Minimal Edge HUD (Avatar + HP + Armor DEF + INT + Passive Indicator) */}
        <div
          data-testid="hud-edge-stats"
          className={`w-52 md:w-64 bg-[#0b1019]/88 border border-slate-700/80 border-b-2 border-b-emerald-400/70 rounded-lg p-2 shadow-lg pointer-events-auto ${edgeDimClass}`}
        >
          <div className="flex items-center gap-2 mb-1.5">
            <PixelPortrait charId={hud.characterId} size={30} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-xs gap-1">
                <span className="font-display font-bold text-white truncate">{hud.characterName}</span>
                <span className="font-mono-num text-[10px] text-amber-300 shrink-0">
                  Q {hud.cooldowns.qStacks}/{hud.cooldowns.qMaxStacks}
                </span>
              </div>
              <div className="text-[10px] font-mono-num text-slate-400 truncate">
                {hud.characterId === 'serena' &&
                  (hud.specialState.serenaCritReady ? 'Đấm Thần: CRIT +40%' : `Đấm Thần: ${hud.specialState.serenaHits}/5`)}
                {hud.characterId === 'belia' &&
                  `Gương: ${hud.specialState.beliaMirrors}/2${hud.specialState.beliaMirrorEmpower ? ' · Laser M1+' : ''}`}
                {hud.characterId === 'flora' &&
                  (hud.specialState.floraInvulnTimer > 0
                    ? `Miễn nhiễm (${hud.specialState.floraInvulnTimer.toFixed(1)}s)`
                    : hud.specialState.floraPenTimer > 0
                      ? `Bút Lông (${hud.specialState.floraPenTimer.toFixed(1)}s)`
                      : 'Nổ mực +20% AoE')}
                {hud.characterId === 'benev' &&
                  (hud.specialState.benevAdaptiveTimer > 0
                    ? `Thích nghi -90% (${hud.specialState.benevAdaptiveTimer.toFixed(1)}s)`
                    : `Thích nghi: ${hud.specialState.benevMaxStacks}/5`)}
                {hud.characterId === 'felix' &&
                  (hud.specialState.felixTimeStopTimer > 0
                    ? `NGƯNG ĐỌNG ${hud.specialState.felixTimeStopTimer.toFixed(1)}s`
                    : hud.specialState.felixCrit10xReady
                      ? 'ĐÒN KẾ x10!'
                      : 'Toàn Tri [R] sẵn sàng')}
              </div>
            </div>
          </div>

          <div className="mb-1">
            <div className="flex items-center justify-between text-[10px] mb-0.5">
              <span className="font-semibold text-emerald-400">
                HP · <span className={hud.defenseStat <= 0 ? 'text-rose-400' : 'text-sky-300'}>DEF {hud.defenseStat}</span>
              </span>
              <span className="font-mono-num font-bold text-white" data-testid="hud-def">
                {hud.currentDEF}/{hud.maxDEF}
              </span>
            </div>
            <div className="relative h-2 bg-slate-900 rounded-sm overflow-hidden border border-slate-700">
              <div
                className="absolute inset-y-0 left-0 bg-amber-400/60 transition-all duration-150"
                style={{ width: `${ghostPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 bg-emerald-500 transition-all duration-75"
                style={{ width: `${defPct}%` }}
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-[10px] mb-0.5">
              <span className={`font-semibold ${hud.hysteriaActive ? 'text-rose-400 animate-pulse' : 'text-violet-400'}`}>
                {hud.hysteriaActive ? 'ĐIÊN LOẠN (INT=0)' : 'INT'}
              </span>
              <span className="font-mono-num font-bold text-white" data-testid="hud-int">
                {hud.currentINT}/{hud.maxINT}
              </span>
            </div>
            <div className="relative h-1.5 bg-slate-900 rounded-sm overflow-hidden border border-slate-700">
              <div
                className={`absolute inset-y-0 left-0 transition-all duration-75 ${hud.hysteriaActive ? 'bg-rose-500' : 'bg-violet-500'}`}
                style={{ width: `${intPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Top-Center: TIME Clock + Floor/Room + Boss HP / Finale / Prompts */}
        <div className="flex-1 max-w-md flex flex-col items-center gap-1.5">
          <div className="bg-[#0b1019]/90 border border-slate-700/80 rounded-lg px-3.5 py-1 text-center shadow-lg">
            <div className="flex items-center justify-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold text-cyan-300">{hud.currentFloor}</span>
              <span className="text-[10px] font-semibold text-sky-400">ĐÊM {hud.nightNumber}</span>
              <span className="font-mono-num text-sm font-bold text-white" data-testid="hud-time">
                {hud.clockText} <span className="text-[11px] text-slate-400">({hud.timeRemaining}s)</span>
              </span>
              <span className="text-[10px] font-mono-num text-rose-300">
                · Boss {hud.bossesDefeatedCount}/55
              </span>
              <span className="text-[10px] font-mono-num text-emerald-300">
                · Cứu {hud.rescuedClassmates}/39
              </span>
              {hud.hallwayPowerOn && <span className="text-[10px] font-bold text-amber-300">· Đèn Sáng</span>}
            </div>
            <div className="text-[11px] font-semibold text-slate-300 truncate max-w-sm mx-auto">
              {hud.currentFloor === 'VOID' ? 'Không Gian Trắng · VOID_01 (Căn Phòng Không Tồn Tại)' : `${hud.floorLabel} · ${hud.currentRoomName}`}
            </div>
          </div>

          {hud.boss.active && !hud.boss.defeated && (
            <div className="w-full bg-[#0b1019]/92 border border-rose-500/50 rounded-lg px-3 py-1.5 shadow-lg">
              <div className="flex items-center justify-between text-xs mb-1 gap-2">
                <span className="font-display font-bold text-amber-300 truncate">
                  {hud.boss.name} · {hud.boss.tierLabel} · GĐ {hud.boss.phase}
                </span>
                <span className="font-mono-num text-white font-bold shrink-0" data-testid="hud-boss-hp">
                  {hud.boss.hp}/{hud.boss.maxHp}
                </span>
              </div>
              <div className="relative h-2 bg-slate-900 rounded-sm overflow-hidden border border-slate-700">
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-100 ${
                    hud.boss.phase === 2 ? 'bg-red-500' : 'bg-amber-500'
                  }`}
                  style={{ width: `${bossPct}%` }}
                />
              </div>
            </div>
          )}

          {isVoidDuel && hud.doppelganger.active && (
            <div className="w-full bg-[#09090b]/95 border border-rose-500/80 rounded-lg px-3 py-1.5 shadow-lg">
              <div className="flex items-center justify-between text-xs mb-1 gap-2">
                <span className="font-display font-bold text-rose-300 truncate">
                  CH1_FINAL · Bản Thân Hắc Hóa (DEF {hud.doppelganger.phase === 2 ? '90' : '75'})
                </span>
                <span className="font-mono-num text-white font-bold shrink-0" data-testid="hud-doppel-hp">
                  {hud.doppelganger.hp}/{hud.doppelganger.maxHp}
                </span>
              </div>
              <div className="relative h-2 bg-zinc-900 rounded-sm overflow-hidden border border-zinc-600">
                <div
                  className="absolute inset-y-0 left-0 bg-rose-500 transition-all duration-100"
                  style={{ width: `${doppelPct}%` }}
                />
              </div>
            </div>
          )}

          {isGlitchFinale && (
            <div
              data-testid="hud-finale-keys"
              className="bg-rose-950/92 border border-rose-400/80 rounded-lg px-3.5 py-1 text-xs font-bold text-rose-100 shadow-lg text-center"
            >
              {hud.finaleStage === 'chase'
                ? `BIẾN DỊ CHAPTER 1 · Chìa Khóa Không Tồn Tại: ${hud.finaleKeysCollected}/${hud.finaleKeysTotal}`
                : 'ĐÃ ĐỦ 5/5 CHÌA KHÓA! Tới Khe Nứt VOID_01 giữa F3_01 & F3_02 [F/M2]'}
            </div>
          )}

          {isEscapeRun && (
            <div
              data-testid="hud-escape-timer"
              className="w-full bg-rose-950/95 border-2 border-rose-400 rounded-lg px-3.5 py-1.5 text-center shadow-xl"
            >
              <div className="flex items-center justify-between text-xs font-extrabold text-rose-100">
                <span>SỤP ĐỔ TOÀN TRƯỜNG · CHẠY RA CỔNG CHÍNH (F1_03)!</span>
                <span className="font-mono-num text-amber-300 text-sm">{hud.escapeTimerSec.toFixed(1)}s</span>
              </div>
              <div className="h-1.5 bg-slate-950 rounded-sm overflow-hidden border border-rose-500/50 mt-1">
                <div
                  className="h-full bg-rose-400 transition-all duration-100"
                  style={{ width: `${Math.max(0, Math.min(100, (hud.escapeTimerSec / 90) * 100))}%` }}
                />
              </div>
            </div>
          )}

          {hud.valordAlertActive && (
            <div
              data-testid="hud-valord-alert"
              className="bg-sky-950/95 border border-sky-400 rounded-lg px-3 py-1 text-[11px] font-bold text-sky-200 shadow-lg"
            >
              Valord Radar (10m): Nguy hiểm cận kề cách {hud.valordAlertDistM?.toFixed(1) ?? '0.0'}m!
            </div>
          )}

          {(hud.hysteriaActive ||
            hud.dashLockedTimer > 0 ||
            hud.skillsLockedTimer > 0 ||
            hud.curseMarkTimer > 0 ||
            hud.glitchInvertTimer > 0 ||
            hud.paintSlowTimer > 0) && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold">
              {hud.hysteriaActive && (
                <span className="px-2 py-0.5 rounded bg-rose-950/95 border border-rose-500 text-rose-200">
                  ĐIÊN LOẠN (INT=0): ĐẢO WASD · KHÓA Z/X
                </span>
              )}
              {hud.glitchInvertTimer > 0 && (
                <span className="px-2 py-0.5 rounded bg-cyan-950/95 border border-cyan-400 text-cyan-200">
                  MÃ ĐỘC GLITCH: ĐẢO PHÍM WASD ({hud.glitchInvertTimer.toFixed(1)}s)
                </span>
              )}
              {hud.paintSlowTimer > 0 && (
                <span className="px-2 py-0.5 rounded bg-fuchsia-950/95 border border-fuchsia-400 text-fuchsia-200">
                  Làm Chậm SPD ({hud.paintSlowTimer.toFixed(1)}s)
                </span>
              )}
              {hud.dashLockedTimer > 0 && (
                <span className="px-2 py-0.5 rounded bg-amber-950/95 border border-amber-400 text-amber-200">
                  Tê Liệt [Q]: {hud.dashLockedTimer.toFixed(1)}s
                </span>
              )}
              {hud.skillsLockedTimer > 0 && (
                <span className="px-2 py-0.5 rounded bg-rose-950/95 border border-rose-400 text-rose-200">
                  Câm Lặng [Z/X]: {hud.skillsLockedTimer.toFixed(1)}s
                </span>
              )}
              {hud.curseMarkTimer > 0 && (
                <span className="px-2 py-0.5 rounded bg-rose-950/95 border border-rose-400 text-rose-200">
                  Ấn Chú +30% DMG: {hud.curseMarkTimer.toFixed(1)}s
                </span>
              )}
            </div>
          )}

          {hud.bossesDefeatedCount >= 1 && !hud.boss.active && hud.finaleStage === 'none' && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onFinishNightEarly();
              }}
              className="pointer-events-auto flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-bold shadow cursor-pointer"
            >
              <Sunrise className="w-3.5 h-3.5" />
              Đã hạ {hud.bossesDefeatedCount} Boss · Kết Thúc Đêm Sớm
            </button>
          )}

          {hud.interactPrompt && (
            <div className="bg-amber-950/95 border border-amber-400 rounded-md px-3 py-1 text-xs font-bold text-amber-200 shadow-lg">
              {hud.interactPrompt}
            </div>
          )}

          {!hud.interactPrompt && hud.bannerMessage && (
            <div className="bg-[#0b1019]/92 border border-amber-400/70 rounded-md px-3 py-1 text-xs font-semibold text-amber-200 text-center">
              {hud.bannerMessage}
            </div>
          )}
        </div>

        {/* Top-Right: Collapsible Controls + Per-Floor 168-Room Minimap */}
        <div className={`flex flex-col items-end gap-1.5 pointer-events-auto ${edgeDimClass}`}>
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              aria-label="Mở bản đồ lớn (M)"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleBigMap();
              }}
              className="h-8 px-2 flex items-center gap-1 rounded-lg bg-[#0b1019]/90 border border-slate-700 text-sky-300 hover:border-sky-400 text-[11px] font-bold cursor-pointer"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">[M] {hud.currentFloor}</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Mở bảng Nhân vật, Đội hình & Túi đồ (Tab)"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleInventory();
              }}
              className="h-8 px-2.5 flex items-center gap-1 rounded-lg bg-[#0b1019]/90 border border-slate-700 text-amber-300 hover:border-amber-400 text-[11px] font-bold cursor-pointer"
            >
              <Backpack className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                [Tab] {hud.discoveredClues.length}/{TOTAL_CLUES}
              </span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label={hud.muted ? 'Bật âm thanh (U)' : 'Tắt âm thanh (U)'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#0b1019]/90 border border-slate-700 text-slate-200 hover:border-slate-500 cursor-pointer"
            >
              {hud.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Tạm dừng (Esc / P)"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#0b1019]/90 border border-slate-700 text-slate-200 hover:border-slate-500 cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Chơi lại màn đấu"
              onClick={(e) => {
                e.currentTarget.blur();
                onRestart();
              }}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-[#0b1019]/90 border border-slate-700 text-slate-200 hover:border-slate-500 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Minimap proportional to currentFloor */}
          <div
            className={`relative w-44 h-28 rounded-md overflow-hidden shadow-lg border ${
              isGlitchFinale || isEscapeRun
                ? 'bg-rose-950/85 border-rose-500/80'
                : 'bg-[#090e17]/90 border-slate-700/80'
            }`}
            aria-label={`Bản đồ nhỏ tầng ${hud.currentFloor}`}
          >
            {(isGlitchFinale || isEscapeRun) && (
              <div
                className="absolute inset-0 z-10 pointer-events-none opacity-45"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(0deg, rgba(244,63,94,0.45) 0px, rgba(244,63,94,0.45) 2px, transparent 2px, transparent 6px)',
                }}
              />
            )}
            <MinimapRooms floor={hud.currentFloor} />

            {hud.nearbyChests.map((c, idx) =>
              c.opened ? null : (
                <div
                  key={idx}
                  className={`absolute w-1 h-1 rounded-full -translate-x-1/2 -translate-y-1/2 ${
                    c.kind === 'clue_spot'
                      ? 'bg-amber-300'
                      : c.kind === 'chest_mystic'
                        ? 'bg-purple-400'
                        : c.kind === 'breaker_box'
                          ? 'bg-yellow-300'
                          : 'bg-sky-300'
                  }`}
                  style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%` }}
                />
              ),
            )}

            {/* Boss markers on current floor */}
            {floorBossMarkers.map((bm) =>
              bm.defeated ? null : (
                <div
                  key={bm.id}
                  className={`absolute w-2 h-2 rounded-full border -translate-x-1/2 -translate-y-1/2 ${
                    bm.sealedByDay ? 'bg-amber-500 border-yellow-200' : 'bg-rose-500 border-white'
                  }`}
                  style={{
                    left: `${(bm.x / Math.max(1, hud.floorW)) * 100}%`,
                    top: `${(bm.y / Math.max(1, hud.floorH)) * 100}%`,
                  }}
                  title={`${bm.name} (${bm.tierLabel})${bm.sealedByDay ? ' · Khóa Cấm Thuật' : ''}`}
                />
              ),
            )}

            {/* Player marker */}
            <div
              className="absolute w-2.5 h-2.5 rounded-full bg-emerald-400 border border-slate-950 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${hud.playerNormX * 100}%`, top: `${hud.playerNormY * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Bottom Edge Bar: Compact 3 Pet Icons + 4 Skills [Q/Z/X/R] + Quick Items */}
      <div className="flex flex-col md:flex-row items-center md:items-end justify-between gap-2">
        {/* Bottom-Left: Compact 3 Pet Icons [1] [2] [3] */}
        <div className={`flex items-center gap-1 bg-[#0b1019]/88 border border-slate-700/80 rounded-lg px-2 py-1 shadow-lg pointer-events-auto ${edgeDimClass}`}>
          {([0, 1, 2] as const).map((slotIdx) => {
            const pid = hud.petSlots[slotIdx];
            const pDef = pid ? PETS[pid] : null;
            const cd = hud.cooldowns.pets[slotIdx];
            const onCd = cd > 0.05;
            const lockedValord = pid === 'valord' && !valordReady;
            if (!pDef) {
              return (
                <div
                  key={slotIdx}
                  className="hidden sm:flex items-center gap-1 px-2 py-1 rounded border border-slate-800 bg-slate-900/50 text-[10px] text-slate-500 font-mono-num"
                >
                  [{slotIdx + 1}]
                </div>
              );
            }
            return (
              <div
                key={slotIdx}
                className={`flex items-center gap-1.5 px-2 py-1 rounded border text-[11px] ${
                  onCd || lockedValord
                    ? 'bg-slate-900/90 border-slate-700 text-slate-400'
                    : 'bg-sky-950/60 border-sky-500/70 text-sky-100'
                }`}
              >
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: pDef.color }} />
                <span className="font-mono-num font-bold text-[10px]">[{slotIdx + 1}]</span>
                <span className="font-medium max-w-14 truncate">{pDef.name}</span>
                <span className="font-mono-num text-[10px] text-slate-300">
                  {onCd ? `${cd.toFixed(0)}s` : lockedValord ? '<30%' : '✓'}
                </span>
              </div>
            );
          })}
        </div>

        {/* Bottom-Center: Compact 4 Skill Keys [Q/Z/X/R] + M1 + M2 + [4/5/6] */}
        <div className={`flex flex-wrap items-center justify-center gap-1 bg-[#0b1019]/88 border border-slate-700/80 rounded-lg px-2 py-1 shadow-lg pointer-events-auto ${edgeDimClass}`}>
          <div className="px-2 py-1 rounded border border-slate-700 bg-slate-900/80 text-center text-[10px] font-mono-num text-slate-300">
            <span className="font-bold text-white">M1</span> Đánh · <span className="font-bold text-amber-300">M2/F</span> Mở
          </div>
          {compactSkills.map((sk) => {
            const cd = getCdValue(sk.key);
            const onCd = cd > 0.05;
            const isQ = sk.key === 'Q';
            const isZX = sk.key === 'Z' || sk.key === 'X';
            const qLocked = isQ && hud.dashLockedTimer > 0;
            const zxLocked = isZX && (hud.hysteriaActive || hud.skillsLockedTimer > 0);
            const isLocked = qLocked || zxLocked;
            return (
              <div
                key={sk.key}
                className={`min-w-[84px] md:min-w-[106px] px-2 py-0.5 rounded border text-center ${
                  isLocked
                    ? 'bg-rose-950/90 border-rose-500 text-rose-200'
                    : isQ && hud.cooldowns.qStacks > 0
                      ? 'bg-sky-950/60 border-sky-500/70 text-slate-100'
                      : onCd
                        ? 'bg-slate-900/90 border-slate-700 text-slate-500'
                        : 'bg-slate-800/80 border-slate-600 text-slate-100'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono-num">
                  <span className="font-bold text-amber-400">
                    {isQ ? `Q(${hud.cooldowns.qStacks}/${hud.cooldowns.qMaxStacks})` : sk.key}
                  </span>
                  <span>
                    {isLocked
                      ? 'KHÓA'
                      : isQ
                        ? hud.cooldowns.qStacks < hud.cooldowns.qMaxStacks
                          ? `${cd.toFixed(1)}s`
                          : 'Đầy'
                        : onCd
                          ? `${cd.toFixed(1)}s`
                          : 'Sẵn'}
                  </span>
                </div>
                <div className="text-[10px] font-medium truncate">{sk.name}</div>
              </div>
            );
          })}

          <div className="hidden lg:flex items-center gap-1 pl-1 border-l border-slate-700">
            {(
              [
                ['milk_box', '4'],
                ['mint_candy', '5'],
                ['broken_hourglass', '6'],
              ] as const
            ).map(([cid, k]) => (
              <div
                key={cid}
                className={`px-1.5 py-1 rounded border text-[10px] font-mono-num ${
                  hud.consumables[cid] > 0
                    ? 'bg-slate-800/80 border-slate-600 text-slate-100'
                    : 'bg-slate-900/50 border-slate-800 text-slate-600'
                }`}
              >
                <span style={{ color: CONSUMABLES[cid].color }}>[{k}]</span> x{hud.consumables[cid]}
              </div>
            ))}
          </div>
        </div>

        <div className="hidden md:block w-28" aria-hidden="true" />
      </div>
    </div>
  );
};
