import React from 'react';
import { CLUES, MAX_RESCUED_CLASSMATES } from '../game/data';
import type { HudSnapshot } from '../game/types';

interface StatusModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  onEnterMorningPrep: (wonBoss: boolean) => void;
}

export const StatusModal: React.FC<StatusModalProps> = ({
  hud,
  onResume,
  onRestart,
  onReturnTitle,
  onEnterMorningPrep,
}) => {
  if (hud.phase !== 'paused' && hud.phase !== 'gameover') return null;

  const isVictory = hud.phase === 'gameover' && hud.outcome === 'victory';
  const isDawn = hud.phase === 'gameover' && hud.outcome === 'dawn_survived';
  const isChapterClear = hud.phase === 'gameover' && hud.outcome === 'chapter_clear';
  const isDefeat =
    hud.phase === 'gameover' && (hud.outcome === 'defeat_def' || hud.outcome === 'defeat_int');
  const isPaused = hud.phase === 'paused';

  let title = 'Tạm Dừng';
  let subtitle = 'Khám phá & chiến đấu ban đêm đang tạm ngưng.';
  if (isChapterClear) {
    title = 'CHƯƠNG 1 KẾT THÚC — Vượt Thoát Cổng Trường!';
    subtitle =
      'Cánh cổng sắt F1_03 khép lại sau lưng. Từ tầng 3, một sợi xiềng xích của Văn Phòng Hiệu Trưởng (F3_01) đứt gãy...';
  } else if (isVictory) {
    title = `Chiến Thắng Đêm ${hud.nightNumber}!`;
    subtitle = `Đã hạ ${hud.bossesDefeatedCount}/55 Giáo Viên Bộ Môn và giải cứu ${hud.rescuedClassmates}/${MAX_RESCUED_CLASSMATES} bạn học.`;
  } else if (isDawn) {
    title = '06:00 AM — Trời Đã Sáng!';
    subtitle = `Bạn đã sống sót qua Đêm ${hud.nightNumber} và bảo toàn tiến độ 55 Boss & vật phẩm.`;
  } else if (hud.outcome === 'defeat_def') {
    title = 'Gục Ngã Trong Đêm — Tỉnh Dậy Tại Phòng Y Tế (F1_14)';
    subtitle =
      'HP đã chạm 0! Trong Chapter 1, bạn có thể thức dậy vào sáng hôm sau (Phòng Y Tế F1_14) mà vẫn giữ nguyên các phòng Boss đã mở & đã hạ.';
  } else if (hud.outcome === 'defeat_int') {
    title = 'Không Gian Sụp Đổ — Hết Giờ Sinh Tồn';
    subtitle = 'Độ minh mẫn và áp lực không gian đạt giới hạn. Bạn có thể tỉnh dậy vào sáng hôm sau hoặc thử lại ngay.';
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-xl bg-[#0f1623] border border-slate-700 rounded-xl p-6 shadow-2xl text-slate-100">
        <h2
          className={`font-display text-2xl font-bold ${
            isVictory || isChapterClear
              ? 'text-emerald-400'
              : isDawn || isPaused
                ? 'text-amber-300'
                : 'text-rose-400'
          }`}
        >
          {title}
        </h2>
        <p className="text-sm text-slate-300 mt-1 leading-relaxed">{subtitle}</p>

        {/* V9 Chapter 2 Cinematic Teaser */}
        {isChapterClear && (
          <div
            data-testid="chapter2-teaser"
            className="mt-4 rounded-xl overflow-hidden border border-rose-500/60 bg-[#05070d]"
          >
            <svg viewBox="0 0 560 170" className="w-full h-40 block" aria-label="Phòng Hiệu Trưởng F3_01 Chapter 2 Teaser">
              <defs>
                <radialGradient id="crimsonGlow" cx="50%" cy="52%" r="45%">
                  <stop offset="0%" stopColor="#991b1b" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#05070d" stopOpacity="1" />
                </radialGradient>
              </defs>
              <rect width="560" height="170" fill="url(#crimsonGlow)" />
              {/* F3_01 tall window frame */}
              <rect x="200" y="16" width="160" height="138" rx="4" fill="#111827" stroke="#b91c1c" strokeWidth="2" />
              {/* Crimson parted curtains */}
              <path d="M200 16 L246 16 Q234 90 212 154 L200 154 Z" fill="#7f1d1d" />
              <path d="M360 16 L314 16 Q326 90 348 154 L360 154 Z" fill="#7f1d1d" />
              {/* Broken chain link */}
              <line x1="205" y1="24" x2="256" y2="58" stroke="#9ca3af" strokeWidth="3" strokeDasharray="6 4" />
              <line x1="355" y1="24" x2="306" y2="54" stroke="#9ca3af" strokeWidth="3" strokeDasharray="6 4" />
              {/* Pipe-smoking Headmaster silhouette */}
              <circle cx="280" cy="64" r="18" fill="#030712" />
              <path d="M242 152 Q248 92 280 92 Q312 92 318 152 Z" fill="#030712" />
              {/* Glowing eyes + pipe */}
              <rect x="271" y="60" width="4" height="3" fill="#f43f5e" />
              <rect x="285" y="60" width="4" height="3" fill="#f43f5e" />
              <path d="M286 73 L308 79 L314 73" stroke="#d97706" strokeWidth="2.5" fill="none" />
              <circle cx="315" cy="72" r="2.5" fill="#fb923c" />
              <path d="M316 67 Q324 54 316 42 Q325 32 320 22" stroke="#cbd5e1" strokeWidth="1.5" strokeOpacity="0.45" fill="none" />
              <text x="16" y="26" fill="#fca5a5" fontSize="11" fontFamily="monospace" fontWeight="bold">
                CAMERA → F3_01 · VĂN PHÒNG HIỆU TRƯỞNG
              </text>
            </svg>
            <div className="px-4 py-3 bg-rose-950/50 border-t border-rose-500/40 text-xs font-bold text-amber-200 tracking-wide text-center">
              CHƯƠNG 1 KẾT THÚC. CHƯƠNG 2: PHÒNG HIỆU TRƯỞNG &amp; BÍ MẬT NHÀ SÁNG LẬP SẼ SỚM RA MẮT.
            </div>
          </div>
        )}

        <div className="grid grid-cols-4 gap-2 my-5">
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
            <div className="text-[10px] text-slate-400">Boss hạ</div>
            <div className="font-mono-num text-base font-bold text-rose-300">
              {hud.bossesDefeatedCount}/55
            </div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
            <div className="text-[10px] text-slate-400">Bạn học cứu</div>
            <div className="font-mono-num text-base font-bold text-sky-300">
              {hud.rescuedClassmates}/{MAX_RESCUED_CLASSMATES}
            </div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
            <div className="text-[10px] text-slate-400">Sát thương</div>
            <div className="font-mono-num text-base font-bold text-white">{hud.stats.damageDealt}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
            <div className="text-[10px] text-slate-400">Manh mối</div>
            <div className="font-mono-num text-base font-bold text-amber-300">
              {hud.discoveredClues.length}/{Object.keys(CLUES).length}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onReturnTitle}
            className="px-4 py-2.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-sm font-medium text-slate-200 cursor-pointer"
          >
            Về màn chính
          </button>

          {isPaused && (
            <button
              type="button"
              onClick={onResume}
              className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              Tiếp tục
            </button>
          )}

          {(isVictory || isDawn || isDefeat) && (
            <button
              type="button"
              data-start="true"
              onClick={() => onEnterMorningPrep(isVictory)}
              className="px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              {isDefeat ? 'Tỉnh Dậy Sáng Hôm Sau (Phòng Y Tế F1_14)' : 'Sang Buổi Sáng (Trang bị & Pet)'}
            </button>
          )}

          {!isVictory && !isDawn && (
            <button
              type="button"
              onClick={onRestart}
              className={`px-5 py-2.5 rounded-lg font-display font-bold text-sm cursor-pointer ${
                isPaused || isDefeat
                  ? 'border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white'
                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
              }`}
            >
              {isChapterClear ? 'Chơi lại từ đầu' : 'Thử lại đêm'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
