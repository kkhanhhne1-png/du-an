import React, { useState } from 'react';
import { MAX_RESCUED_CLASSMATES, PETS } from '../game/data';
import type { BossId, DayBonus, PetId } from '../game/types';

interface EveningHomeSceneProps {
  nightNumber: number;
  characterName: string;
  petSlots: (PetId | null)[];
  dayBonus: DayBonus;
  defeatedBossIds: BossId[];
  unlockedBossIds: BossId[];
  rescuedClassmates: number;
  onEnterNight: () => void;
}

export const EveningHomeScene: React.FC<EveningHomeSceneProps> = ({
  nightNumber,
  characterName,
  petSlots,
  dayBonus,
  defeatedBossIds,
  unlockedBossIds,
  rescuedClassmates,
  onEnterNight,
}) => {
  const [step, setStep] = useState(0);

  const regionalDefeated = defeatedBossIds.filter((id) => id !== 'CH1_FINAL').length;
  const bonusParts: string[] = [];
  if (dayBonus.powerRestored) bonusParts.push('Bật Cầu Dao Tổng F1');
  if (dayBonus.defFlat) bonusParts.push(`${dayBonus.defFlat > 0 ? '+' : ''}${dayBonus.defFlat} Giáp DEF`);
  if (dayBonus.hpFlat) bonusParts.push(`+${dayBonus.hpFlat} maxHP`);
  if (dayBonus.intFlat) bonusParts.push(`+${dayBonus.intFlat} maxINT`);
  if (dayBonus.atkPct) bonusParts.push(`+${Math.round(dayBonus.atkPct * 100)}% ATK`);
  if (dayBonus.spdPct) bonusParts.push(`+${Math.round(dayBonus.spdPct * 100)}% SPD`);
  if (dayBonus.cdrAdd) bonusParts.push(`+${Math.round(dayBonus.cdrAdd * 100)}% CDR`);
  if (dayBonus.craftedGearId) bonusParts.push('Giáp Giấy Kiểm Điểm');
  if (dayBonus.unlockedBossIds && dayBonus.unlockedBossIds.length > 0) {
    bonusParts.push(`Mở khóa ${dayBonus.unlockedBossIds.length}/55 phòng Boss`);
  }
  if (dayBonus.startIntPenalty) bonusParts.push(`-${dayBonus.startIntPenalty} INT khởi đầu`);
  if (dayBonus.nightTimePenaltySec) bonusParts.push(`-${dayBonus.nightTimePenaltySec}s TIME (3 lỗi trốn tiết)`);
  const bonusSummary = bonusParts.length > 0 ? bonusParts.join(' · ') : 'Ổn định (Không đổi)';

  const steps =
    nightNumber === 1
      ? [
          {
            title: 'Tối Ngày 1 ở nhà · Im ắng bất thường',
            text: `${characterName} ăn tối và tắm rửa xong. Ngoài cửa sổ, mọi âm thanh đường phố bỗng tắt ngấm. Không một tiếng xe cộ hay tiếng người.`,
            cta: 'Ngồi vào bàn làm bài tập',
          },
          {
            title: 'Nét mực đỏ trên trang giấy bài tập',
            text: '"Ngôi trường 5 tầng (B1–RF, 168 phòng) chỉ là cái vỏ ban ngày. Khi đêm xuống, 39 bạn học Lớp 10A1 (F1_31) bị cô lập khắp các tầng. Hãy đánh bại toàn bộ 55 Đại Trùm khu vực để kích hoạt khe nứt VOID_01 trước khi Chapter 1 khép lại."',
            cta: 'Gục xuống bàn thiếp đi...',
          },
          {
            title: '00:00 AM · Gặp Valord tại Sảnh Đón (F1_03)',
            text: 'Valord xuất hiện ngay hành lang Tầng 1: "Đừng lo, tôi là Valord! Đêm nay chúng ta có thể leo cầu thang qua B1, F1, F2, F3 và Sân Thượng RF để thăm dò 55 phòng Boss — phòng nào bị niêm phong nhớ ban ngày quay lại giải nhiệm vụ mở khóa nhé!"',
            cta: 'Bước vào Đêm 1',
          },
        ]
      : [
          {
            title: `Buổi tối Ngày ${nightNumber} · Chuẩn bị trước nửa đêm`,
            text: `${characterName} kiểm tra lại trang bị, vật liệu chế tạo và tổ đội (${petSlots
              .filter(Boolean)
              .map((id) => PETS[id!].name)
              .join(', ')}) trước khi bước vào màn đêm thứ ${nightNumber}.`,
            cta: 'Chờ tới nửa đêm (00:00 AM)',
          },
          {
            title: `00:00 AM · Tiến độ ${regionalDefeated}/55 Boss · ${rescuedClassmates}/${MAX_RESCUED_CLASSMATES} Bạn học`,
            text: `Đã mở khóa ${unlockedBossIds.length}/55 phòng Boss trải dài từ Tầng Hầm B1 đến Sân Thượng RF. Khi toàn bộ 55 Đại Trùm khu vực ngã xuống, biến dị Căn Phòng Không Tồn Tại (VOID_01) sẽ mở ra!`,
            cta: `Bước vào Đêm ${nightNumber}`,
          },
        ];

  const current = steps[step];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#06080f] text-slate-100 p-4 md:p-8">
      <div className="max-w-2xl w-full bg-[#0f1623] border border-slate-800 rounded-xl p-6 md:p-8 shadow-2xl flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <span className="text-xs font-semibold text-indigo-400">Chuyển giao Đêm {nightNumber}</span>
          <span className="font-mono-num text-xs text-emerald-400">Hiệu ứng ban ngày: {bonusSummary}</span>
        </div>

        <h1 className="font-display text-2xl font-bold text-white">{current.title}</h1>
        <p className="text-sm md:text-base text-slate-300 leading-relaxed">{current.text}</p>

        <div className="flex items-center justify-between pt-4 border-t border-slate-800">
          <div className="font-mono-num text-xs text-slate-500">
            Bước {step + 1} / {steps.length}
          </div>
          <button
            type="button"
            data-start="true"
            onClick={() => {
              if (step < steps.length - 1) setStep((s) => s + 1);
              else onEnterNight();
            }}
            className="px-6 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
          >
            {current.cta}
          </button>
        </div>
      </div>
    </div>
  );
};
