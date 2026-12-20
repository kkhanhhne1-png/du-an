import React, { useEffect, useRef, useState } from 'react';
import { CHARACTERS } from '../game/data';
import { pixelAtlas } from '../game/pixelArt';
import type { CharacterId } from '../game/types';

interface PrologueSceneProps {
  characterId: CharacterId;
  onComplete: () => void;
}

const DIALOGUES = [
  {
    speaker: 'Độc thoại · Hành Lang Tầng 1',
    text: 'Màn sương xám lạnh bao phủ hành lang tĩnh mịch, chỉ có tiếng kim đồng hồ tích tắc. Nhìn vào Lớp 10A1 (F1_31): 40 chiếc bàn xếp ngay ngắn, nhưng 39 chỗ đều trống trơn.',
  },
  {
    speaker: 'Kẻ Bí Ẩn (Áo choàng đen)',
    text: '"Tỉnh rồi à? Nhìn những dãy phòng kia đi... ngươi biết rõ nơi này là đâu mà, đúng không?"',
  },
  {
    speaker: 'Nhân vật chính',
    text: '"Đây là trường của mình... Nhưng sao chẳng có ai cả? Anh là ai, sao tôi lại ở đây?"',
  },
  {
    speaker: 'Kẻ Bí Ẩn',
    text: '"Tên tuổi không còn nghĩa lý gì nữa. Bức màn của thế giới sắp hạ xuống hoàn toàn rồi. Ngươi cần phải nhanh lên trước khi mọi thứ bị nuốt chửng!" — Kẻ lạ mặt quay lưng tan biến vào bóng tối.',
  },
  {
    speaker: 'Sáng Ngày 1 · Lớp 10A1 (F1_31)',
    text: 'Tiếng trống trường rộn rã vang lên! Bạn chớp mắt ngồi trong Lớp 10A1 cùng bạn bè. "Chỉ là mơ thôi sao?... Trường hôm nay mất điện rồi, mình phải lén ra ngoài tới Trạm Điện F1_08 bật cầu dao!"',
  },
];

export const PrologueScene: React.FC<PrologueSceneProps> = ({ characterId, onComplete }) => {
  const [step, setStep] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const charDef = CHARACTERS[characterId];

  useEffect(() => {
    pixelAtlas.ensureBaked();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;
    const isMorning = step === 4;
    ctx.fillStyle = isMorning ? '#1e293b' : '#090d16';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Floor
    ctx.fillStyle = isMorning ? '#2c4230' : '#141c2b';
    ctx.fillRect(0, 150, canvas.width, 90);
    ctx.strokeStyle = isMorning ? '#3f6212' : '#1e293b';
    for (let x = 0; x < canvas.width; x += 48) {
      ctx.strokeRect(x, 150, 48, 90);
    }

    // Windows / Sunlight
    for (let wx = 70; wx < 520; wx += 140) {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(wx, 34, 72, 82);
      ctx.fillStyle = isMorning ? '#38bdf8' : '#1e3a5f';
      ctx.fillRect(wx + 6, 40, 28, 32);
      ctx.fillRect(wx + 38, 40, 28, 32);
      ctx.fillRect(wx + 6, 76, 28, 32);
      ctx.fillRect(wx + 38, 76, 28, 32);
    }

    // Player pixel sprite on left
    const playerSprite = pixelAtlas.characters[characterId].f0;
    ctx.drawImage(playerSprite, 120, 134, 64, 64);

    // Mysterious figure silhouette on right (steps 1..3)
    if (step >= 1 && step <= 3) {
      ctx.globalAlpha = step === 3 ? 0.45 : 0.95;
      ctx.fillStyle = '#05070c';
      ctx.fillRect(420, 118, 36, 74);
      ctx.beginPath();
      ctx.arc(438, 112, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(431, 108, 4, 4);
      ctx.fillRect(441, 108, 4, 4);
      ctx.globalAlpha = 1;
    } else if (isMorning) {
      // Daylight NPCs by gate
      ctx.drawImage(pixelAtlas.dayNpc, 410, 140, 44, 44);
      ctx.drawImage(pixelAtlas.dayNpc, 470, 144, 42, 42);
    }
  }, [characterId, step]);

  const handleNext = () => {
    if (step < DIALOGUES.length - 1) {
      setStep((s) => s + 1);
    } else {
      onComplete();
    }
  };

  const current = DIALOGUES[step];

  return (
    <div className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-[#070a11] text-slate-100 p-4 md:p-8">
      <div className="max-w-3xl w-full bg-[#0f1623] border border-slate-800 rounded-xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800">
          <span className="text-xs font-semibold text-amber-400">Mở Màn (Prologue) · {charDef.name}</span>
          <span className="font-mono-num text-xs text-slate-400">
            Cảnh {step + 1} / {DIALOGUES.length}
          </span>
        </div>

        <canvas
          ref={canvasRef}
          width={600}
          height={230}
          className="w-full h-56 md:h-64 block bg-[#090d16]"
        />

        <div className="p-5 md:p-6 flex flex-col gap-4 border-t border-slate-800">
          <div>
            <div className="text-xs font-bold text-rose-400 mb-1">{current.speaker}</div>
            <p className="text-sm md:text-base text-slate-100 leading-relaxed min-h-[3.2rem]">
              {current.text}
            </p>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={onComplete}
              className="text-xs text-slate-400 hover:text-slate-200 underline cursor-pointer"
            >
              Bỏ qua mở màn
            </button>
            <button
              type="button"
              data-start="true"
              onClick={handleNext}
              className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
            >
              {step < DIALOGUES.length - 1 ? 'Tiếp tục' : 'Vào Ngày 1 (Khám phá trường)'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
