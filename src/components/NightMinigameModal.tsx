import React, { useEffect, useMemo, useState } from 'react';
import type { NightMinigameState } from '../game/types';

interface NightMinigameModalProps {
  minigame: NightMinigameState | null;
  onResolve: (success: boolean, note?: string) => void;
}

const SEAL_SYMBOLS = ['◈', '△', '✦', '❂'];

const MED_BOTTLES = [
  { id: 'gauze', name: 'Băng Gạc Vô Trùng', safe: true, desc: 'Hạn dùng còn mới, gói kín' },
  { id: 'saline', name: 'Nước Muối Sinh Lý', safe: true, desc: 'Trong suốt, tem niêm phong nguyên vẹn' },
  { id: 'eyedrop', name: 'Thuốc Nhỏ Mắt Thảo Dược', safe: true, desc: 'Giúp tỉnh táo giảm mỏi mắt' },
  { id: 'rusty', name: 'Ống Tiêm Rỉ Sét', safe: false, desc: 'Có vết ố vàng bất thường' },
  { id: 'faded', name: 'Lọ Thuốc Mờ Nhãn', safe: false, desc: 'Không rõ thành phần, đóng cặn' },
  { id: 'cloudy', name: 'Dung Dịch Đục Màu', safe: false, desc: 'Mùi hăng nồng khó chịu' },
];

export const NightMinigameModal: React.FC<NightMinigameModalProps> = ({ minigame, onResolve }) => {
  // NMG-01 Lock
  const [digits, setDigits] = useState<[number, number, number]>([0, 0, 0]);
  const [attemptsLeft, setAttemptsLeft] = useState(3);
  const [lockMsg, setLockMsg] = useState('Xoay 3 vòng số theo gợi ý bên dưới rồi bấm Mở Khóa.');

  // NMG-02 Seal Memory
  const [showingSeq, setShowingSeq] = useState(true);
  const [seqStep, setSeqStep] = useState(0);

  // NMG-03 Calm Timing Ring
  const [cursorVal, setCursorVal] = useState(10);

  // NMG-04 Med Cabinet
  const [pickedMeds, setPickedMeds] = useState<string[]>([]);

  const shuffledBottles = useMemo(() => {
    const arr = [...MED_BOTTLES];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minigame?.kind === 'nmg4_med' ? minigame.interactableId : 'none']);

  useEffect(() => {
    if (!minigame) return;
    if (minigame.kind === 'nmg1_lock') {
      setDigits([0, 0, 0]);
      setAttemptsLeft(minigame.attemptsLeft);
      setLockMsg('Xoay 3 vòng số theo gợi ý rồi bấm Mở Khóa.');
    } else if (minigame.kind === 'nmg2_seal') {
      setShowingSeq(true);
      setSeqStep(0);
      const t = window.setTimeout(() => setShowingSeq(false), 2400);
      return () => window.clearTimeout(t);
    } else if (minigame.kind === 'nmg3_calm') {
      let dir = 1;
      let val = 10;
      const iv = window.setInterval(() => {
        val += dir * 3.4;
        if (val >= 96) {
          val = 96;
          dir = -1;
        } else if (val <= 4) {
          val = 4;
          dir = 1;
        }
        setCursorVal(val);
      }, 28);
      return () => window.clearInterval(iv);
    } else if (minigame.kind === 'nmg4_med') {
      setPickedMeds([]);
    }
  }, [minigame]);

  useEffect(() => {
    if (!minigame || minigame.kind !== 'nmg3_calm') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        const ok = cursorVal >= 36 && cursorVal <= 64;
        onResolve(ok, ok ? undefined : 'Lệch nhịp thở!');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cursorVal, minigame, onResolve]);

  if (!minigame) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Tương tác ban đêm"
    >
      <div className="w-full max-w-md bg-[#0e1522] border border-slate-700 rounded-xl p-5 shadow-2xl text-slate-100">
        {/* V9 Real-Time Clock Warning Banner (isTimePaused = false) */}
        <div className="mb-3 px-2.5 py-1.5 rounded bg-rose-950/75 border border-rose-500/50 text-[11px] font-bold text-rose-200 text-center">
          ⚠ ĐỒNG HỒ ĐÊM &amp; QUÁI VẪN DI CHUYỂN THỜI GIAN THỰC (KHÔNG PAUSE)
        </div>

        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5 mb-4">
          <span className="text-xs font-bold text-amber-400">
            {minigame.kind === 'nmg1_lock' && (minigame.bossId ? `Phá Khóa Phòng Boss ${minigame.bossId}` : 'Mở Khóa Số Rương')}
            {minigame.kind === 'nmg2_seal' && 'Giải Mã Bùa Chú Rương Bí Ẩn'}
            {minigame.kind === 'nmg3_calm' && 'Trấn Tĩnh Tinh Thần (NMG-03)'}
            {minigame.kind === 'nmg4_med' && 'Tủ Thuốc Phòng Y Tế Cũ'}
            {minigame.kind === 'void_keys_lock' && minigame.title}
          </span>
          <span className="font-mono-num text-xs font-bold text-rose-300">
            Còn {Math.max(0, minigame.timeLeft).toFixed(1)}s
          </span>
        </div>

        {minigame.kind === 'nmg1_lock' && (
          <div className="flex flex-col gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 text-xs text-slate-300 flex flex-col gap-1">
              {minigame.hints.map((h, i) => (
                <div key={i}>• {h}</div>
              ))}
            </div>

            <div className="flex items-center justify-center gap-3">
              {digits.map((d, idx) => (
                <div key={idx} className="flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setDigits((prev) =>
                        prev.map((v, i) => (i === idx ? (v + 1) % 10 : v)) as [number, number, number],
                      )
                    }
                    className="w-12 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer"
                  >
                    +
                  </button>
                  <div className="w-14 h-14 flex items-center justify-center rounded-lg bg-slate-950 border-2 border-amber-400/60 font-mono-num text-2xl font-extrabold text-white">
                    {d}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setDigits((prev) =>
                        prev.map((v, i) => (i === idx ? (v + 9) % 10 : v)) as [number, number, number],
                      )
                    }
                    className="w-12 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer"
                  >
                    -
                  </button>
                </div>
              ))}
            </div>

            <div className="text-xs text-center text-sky-300">
              {lockMsg} <span className="font-bold text-amber-300">(Còn {attemptsLeft}/3 lần · Sai hết: khóa 60s, còi 25m &amp; -15 INT)</span>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => onResolve(false, 'Bỏ qua khóa')}
                className="px-3.5 py-2 rounded-lg border border-slate-700 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Rút lui
              </button>
              <button
                type="button"
                onClick={() => {
                  const match =
                    digits[0] === minigame.code[0] &&
                    digits[1] === minigame.code[1] &&
                    digits[2] === minigame.code[2];
                  if (match) {
                    onResolve(true);
                  } else {
                    const left = attemptsLeft - 1;
                    setAttemptsLeft(left);
                    if (left <= 0) onResolve(false, 'Sai quá 3 lần!');
                    else setLockMsg('Chưa đúng mật mã, kiểm tra lại gợi ý!');
                  }
                }}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
              >
                Mở Khóa
              </button>
            </div>
          </div>
        )}

        {minigame.kind === 'nmg2_seal' && (
          <div className="flex flex-col gap-4">
            <p className="text-xs text-slate-300">
              {showingSeq
                ? 'Hãy ghi nhớ thứ tự 4 ký tự cổ đang phát sáng!'
                : `Bấm lại đúng thứ tự 4 ký tự (${seqStep}/4) — sai sẽ kích hoạt còi 25m & -15 INT:`}
            </p>

            {showingSeq ? (
              <div className="grid grid-cols-4 gap-2 py-3">
                {minigame.sequence.map((symIdx, idx) => (
                  <div
                    key={idx}
                    className="h-16 flex flex-col items-center justify-center rounded-lg bg-purple-950/60 border border-purple-400 text-purple-200"
                  >
                    <span className="text-2xl">{SEAL_SYMBOLS[symIdx]}</span>
                    <span className="text-[10px] font-mono-num text-purple-300">#{idx + 1}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2 py-3">
                {SEAL_SYMBOLS.map((sym, symIdx) => (
                  <button
                    key={symIdx}
                    type="button"
                    onClick={() => {
                      if (minigame.sequence[seqStep] === symIdx) {
                        const next = seqStep + 1;
                        setSeqStep(next);
                        if (next >= minigame.sequence.length) onResolve(true);
                      } else {
                        onResolve(false, 'Sai ký tự bùa chú!');
                      }
                    }}
                    className="h-16 rounded-lg bg-slate-900 hover:bg-purple-900/60 border border-slate-700 hover:border-purple-400 text-2xl text-purple-200 cursor-pointer"
                  >
                    {sym}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {minigame.kind === 'nmg3_calm' && (
          <div className="flex flex-col gap-4">
            <p className="text-xs text-slate-300">
              Bẫy tiếng thì thầm đang bủa vây! Hãy bấm <strong>Hít Thở Sâu</strong> (hoặc phím Space) đúng lúc vạch trắng nằm trong vùng xanh.
            </p>
            <div className="relative h-8 bg-slate-950 border border-slate-700 rounded-md overflow-hidden">
              <div
                className="absolute inset-y-0 bg-emerald-500/35 border-x border-emerald-400"
                style={{ left: '36%', width: '28%' }}
              />
              <div
                className="absolute inset-y-0 w-1.5 bg-white shadow"
                style={{ left: `calc(${cursorVal}% - 3px)` }}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const ok = cursorVal >= 36 && cursorVal <= 64;
                onResolve(ok, ok ? undefined : 'Lệch nhịp thở!');
              }}
              className="w-full py-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              Hít Thở Sâu! [Space]
            </button>
          </div>
        )}

        {minigame.kind === 'nmg4_med' && (
          <div className="flex flex-col gap-3">
            <p className="text-xs text-slate-300">
              Chọn đúng <strong>2 vật dụng y tế an toàn</strong> để hồi phục +40% HP và +30 INT. Tránh thuốc quá hạn!
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {shuffledBottles.map((b) => {
                const picked = pickedMeds.includes(b.id);
                return (
                  <button
                    key={b.id}
                    type="button"
                    disabled={picked}
                    onClick={() => {
                      if (!b.safe) {
                        onResolve(false, `Dính phải ${b.name}!`);
                        return;
                      }
                      const next = [...pickedMeds, b.id];
                      setPickedMeds(next);
                      if (next.length >= 2) {
                        onResolve(true);
                      }
                    }}
                    className={`text-left p-2.5 rounded-lg border cursor-pointer ${
                      picked
                        ? 'bg-emerald-950/50 border-emerald-500 text-emerald-200'
                        : 'bg-slate-900 border-slate-700 hover:border-sky-400 text-slate-200'
                    }`}
                  >
                    <div className="text-xs font-bold">{b.name}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{b.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {minigame.kind === 'void_keys_lock' && (
          <div className="flex flex-col gap-4">
            <p className="text-xs text-slate-300 leading-relaxed">
              Khe nứt thực tại nằm ngay giữa Phòng Hiệu Trưởng (F3_01) và Phòng Bí Thư (F3_02). Đã tập hợp{' '}
              <strong className="text-amber-300">{minigame.keysCollected}/5 Chìa Khóa Không Tồn Tại</strong>.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => onResolve(false, 'Chưa bước vào VOID_01')}
                className="px-3.5 py-2 rounded-lg border border-slate-700 text-xs text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Rút lui
              </button>
              <button
                type="button"
                disabled={minigame.keysCollected < 5}
                onClick={() => onResolve(true)}
                className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold text-xs cursor-pointer"
              >
                Tra 5 Chìa Khóa — Bước vào VOID_01
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
