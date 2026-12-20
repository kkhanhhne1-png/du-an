import React from 'react';
import { PixelPortrait } from './GameHud';
import { CHARACTERS, CHARACTER_ORDER, VALORD_PET } from '../game/data';
import { computeEffectiveStats } from '../game/stats';
import type { CharacterId } from '../game/types';

interface TitleSelectScreenProps {
  selectedId: CharacterId;
  onSelect: (id: CharacterId) => void;
  onStartChapter: () => void;
  onQuickTestArena: () => void;
}

export const TitleSelectScreen: React.FC<TitleSelectScreenProps> = ({
  selectedId,
  onSelect,
  onStartChapter,
  onQuickTestArena,
}) => {
  const charDef = CHARACTERS[selectedId];
  const stats = computeEffectiveStats(selectedId, [VALORD_PET]);

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between bg-[#090d14] text-slate-100 p-4 md:p-5 overflow-y-auto thin-scroll">
      {/* Top Title Lockup */}
      <div className="max-w-6xl w-full mx-auto flex flex-col md:flex-row md:items-end justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#111827] border-2 border-amber-500 flex items-center justify-center shrink-0">
            <PixelPortrait charId={selectedId} size={40} />
          </div>
          <div>
            <p className="text-xs font-medium text-amber-400 tracking-wide">
              Official Beta Chapter 1 (V9) · 5 Tầng · Chu Kỳ Ngày–Đêm Không Giới Hạn
            </p>
            <h1 className="font-display text-2xl md:text-4xl font-extrabold tracking-tight text-white">
              Survival In Your School
            </h1>
          </div>
        </div>
        <div className="text-xs md:text-sm text-slate-400">
          5 Nhân vật · 168 Phòng (B1–RF) · 56 Đại Trùm (55 Khu vực + VOID_01) · Cứu 39 Bạn Học
        </div>
      </div>

      {/* Main Selection Grid */}
      <main className="max-w-6xl w-full mx-auto my-2 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left Column: 5 Playable Characters + Pet Slots */}
        <section className="lg:col-span-5 flex flex-col gap-4" aria-label="Danh sách nhân vật">
          <div>
            <h2 className="text-xs font-semibold text-slate-400 mb-2.5">
              Chọn 1 trong 5 nhân vật chính
            </h2>
            <div className="flex flex-col gap-2">
              {CHARACTER_ORDER.map((id) => {
                const c = CHARACTERS[id];
                const isSelected = id === selectedId;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onSelect(id)}
                    aria-pressed={isSelected}
                    className={`w-full text-left flex items-center gap-3.5 p-3 rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-slate-800/90 border-amber-400 text-white'
                        : 'bg-[#0f1623] border-slate-800 text-slate-300 hover:bg-slate-800/50 hover:border-slate-700'
                    }`}
                  >
                    <PixelPortrait charId={id} size={42} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display font-bold text-base text-white">{c.name}</span>
                        <span className="text-xs text-slate-400 truncate">{c.title}</span>
                      </div>
                      <p className="text-xs text-slate-400 truncate mt-0.5">{c.role}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pet Organization (Slots 1, 2, 3) */}
          <div className="bg-[#0f1623] border border-slate-800 rounded-lg p-3.5">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-xs font-semibold text-slate-300">Tổ đội Đồng đội / Pet (Tối đa 3 slot)</h2>
              <span className="text-xs text-sky-400 font-mono-num">Đêm 1</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="bg-slate-900 border border-sky-500/60 rounded-md p-2.5">
                <div className="text-[11px] font-mono-num text-sky-400 font-semibold">[1] Mặc định</div>
                <div className="text-sm font-bold text-white mt-0.5">{VALORD_PET.name}</div>
                <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{VALORD_PET.buffLabel}</div>
              </div>
              <div className="bg-slate-900/50 border border-slate-800 rounded-md p-2.5 flex flex-col justify-center">
                <div className="text-[11px] font-mono-num text-slate-500">[2] Trống</div>
                <div className="text-xs text-slate-500 mt-0.5">Cứu bạn học để mở</div>
              </div>
              <div className="bg-slate-900/50 border border-slate-800 rounded-md p-2.5 flex flex-col justify-center">
                <div className="text-[11px] font-mono-num text-slate-500">[3] Trống</div>
                <div className="text-xs text-slate-500 mt-0.5">Cứu bạn học để mở</div>
              </div>
            </div>
            <p className="text-xs text-slate-400 mt-2.5 leading-relaxed">
              <strong className="text-sky-300">{VALORD_PET.activeName}:</strong> {VALORD_PET.activeDesc}
            </p>
          </div>
        </section>

        {/* Right Column: Selected Character Stats & Full Skill Kit */}
        <section
          className="lg:col-span-7 bg-[#0f1623] border border-slate-800 rounded-lg p-5 flex flex-col justify-between gap-4"
          aria-label="Chi tiết nhân vật"
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
              <div className="flex items-center gap-3.5">
                <PixelPortrait charId={selectedId} size={48} />
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    {charDef.name} <span className="text-sm font-normal text-slate-400">· {charDef.title}</span>
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5">Vũ khí: {charDef.weapon}</p>
                </div>
              </div>
              <div className="text-xs text-slate-400">{charDef.petBuffDesc}</div>
            </div>

            {/* 6 Core Stats Grid */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-semibold text-slate-400">6 Chỉ số V9 (Đã cộng buff Pet Valord)</h3>
                <span className="text-xs text-slate-500">Giáp DEF {stats.def} · Trần CDR 45%</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                <div className="bg-slate-900 border border-slate-800 rounded-md p-2.5 flex flex-col justify-between">
                  <div className="text-[11px] text-emerald-400 font-semibold whitespace-nowrap">HP · DEF {stats.def}</div>
                  <div className="font-mono-num text-lg font-bold text-white mt-1">{stats.maxHP}</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-md p-2.5 flex flex-col justify-between">
                  <div className="text-[11px] text-violet-400 font-semibold whitespace-nowrap">INT (Mẫn)</div>
                  <div className="font-mono-num text-lg font-bold text-white mt-1">{stats.maxINT}</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-md p-2.5 flex flex-col justify-between">
                  <div className="text-[11px] text-rose-400 font-semibold whitespace-nowrap">ATK</div>
                  <div className="font-mono-num text-lg font-bold text-white mt-1">{stats.atk}</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-md p-2.5 flex flex-col justify-between">
                  <div className="text-[11px] text-amber-400 font-semibold whitespace-nowrap">SPD</div>
                  <div className="font-mono-num text-lg font-bold text-white mt-1">{stats.spd}</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-md p-2.5 flex flex-col justify-between">
                  <div className="text-[11px] text-cyan-400 font-semibold whitespace-nowrap">CDR</div>
                  <div className="font-mono-num text-lg font-bold text-white mt-1">{Math.round(stats.cdr * 100)}%</div>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-md p-2.5 flex flex-col justify-between">
                  <div className="text-[11px] text-sky-400 font-semibold whitespace-nowrap">TIME</div>
                  <div className="font-mono-num text-lg font-bold text-white mt-1">{stats.totalTimeSec}s</div>
                </div>
              </div>
            </div>

            <div className="bg-slate-900/70 border border-slate-800 rounded-md p-3">
              <div className="text-xs font-semibold text-amber-300">{charDef.passiveName}</div>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">{charDef.passiveDesc}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {charDef.skills.map((sk) => (
                <div key={sk.key} className="bg-slate-900/60 border border-slate-800 rounded-md p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">
                      <span className="font-mono-num text-amber-400 mr-1.5">[{sk.key}]</span>
                      {sk.name}
                    </span>
                    <span className="font-mono-num text-[11px] text-slate-400 shrink-0">
                      {sk.cooldown > 0 ? `CD ${sk.cooldown}s` : 'Thụ động'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">{sk.summary}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
            <div className="text-xs text-slate-400">
              Nhân vật: <strong className="text-white">{charDef.name}</strong> · Pet: <strong className="text-sky-300">Valord [1]</strong>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onQuickTestArena}
                className="px-4 py-2.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 font-semibold text-xs md:text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Test Nhanh Đấu Trường Đêm
              </button>
              <button
                type="button"
                data-start="true"
                onClick={onStartChapter}
                className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm md:text-base transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Bắt Đầu Chapter 1 ({charDef.name})
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="max-w-6xl w-full mx-auto text-center text-xs text-slate-400 pt-2">
        WASD Di chuyển · M1 Đánh · Q Lướt · Z/X/R Kỹ năng · 1/2/3 Pet · 4/5/6 Vật phẩm · F Tương tác · Tab Túi đồ
      </footer>
    </div>
  );
};
