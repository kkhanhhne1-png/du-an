import React, { useEffect, useRef, useState } from 'react';
import {
  CHARACTERS,
  CHARACTER_ORDER,
  CLUES,
  CRAFTING_MATERIALS,
  CRAFT_RECIPES,
  GEAR_ITEMS,
  MAX_RESCUED_CLASSMATES,
  PETS,
  PET_ORDER,
} from '../game/data';
import { pixelAtlas } from '../game/pixelArt';
import { computeEffectiveStats } from '../game/stats';
import type {
  BossId,
  CharacterId,
  ClueId,
  CraftingMaterialId,
  GearItem,
  GearSlot,
  PetId,
} from '../game/types';

interface MorningPrepSceneProps {
  nightCleared: number;
  wasBossVictory: boolean;
  characterId: CharacterId;
  unlockedPets: PetId[];
  unlockedGearIds: string[];
  discoveredClues: ClueId[];
  petSlots: (PetId | null)[];
  equippedGearBySlot: Partial<Record<GearSlot, string>>;
  defeatedBossIds: BossId[];
  unlockedBossIds: BossId[];
  rescuedClassmates: number;
  craftingMaterials: Record<CraftingMaterialId, number>;
  onSelectCharacter?: (id: CharacterId) => void;
  onChangePetSlots: (slots: (PetId | null)[]) => void;
  onChangeGearSlot: (slot: GearSlot, gearId: string | undefined) => void;
  onCraftRecipe: (recipeId: string) => void;
  onProceedNextDay: () => void;
  onReplayNight: () => void;
}

const PetPixelIcon: React.FC<{ petId: PetId }> = ({ petId }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    pixelAtlas.ensureBaked();
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(pixelAtlas.pets[petId], 2, 2, c.width - 4, c.height - 4);
  }, [petId]);
  return <canvas ref={ref} width={28} height={28} className="rounded bg-slate-950 border border-slate-700 shrink-0" />;
};

export const MorningPrepScene: React.FC<MorningPrepSceneProps> = ({
  nightCleared,
  wasBossVictory,
  characterId,
  unlockedPets,
  unlockedGearIds,
  discoveredClues,
  petSlots,
  equippedGearBySlot,
  defeatedBossIds,
  unlockedBossIds,
  rescuedClassmates,
  craftingMaterials,
  onSelectCharacter,
  onChangePetSlots,
  onChangeGearSlot,
  onCraftRecipe,
  onProceedNextDay,
  onReplayNight,
}) => {
  const [activeSlotIdx, setActiveSlotIdx] = useState<0 | 1 | 2>(1);

  const activePets = petSlots.filter((id): id is PetId => Boolean(id)).map((id) => PETS[id]);
  const equippedGear: GearItem[] = Object.values(equippedGearBySlot)
    .filter((id): id is string => Boolean(id))
    .map((id) => GEAR_ITEMS[id])
    .filter(Boolean);

  const previewStats = computeEffectiveStats(characterId, activePets, equippedGear);
  const hasTristan = petSlots.includes('tristan');

  const handleAssignPet = (petId: PetId) => {
    const next = [...petSlots] as (PetId | null)[];
    const existingIdx = next.indexOf(petId);
    if (existingIdx !== -1 && existingIdx !== activeSlotIdx) {
      next[existingIdx] = next[activeSlotIdx];
    }
    next[activeSlotIdx] = petId;
    onChangePetSlots(next);
  };

  const handleClearSlot = (idx: 0 | 1 | 2) => {
    if (idx === 0 && petSlots.filter(Boolean).length <= 1) return;
    const next = [...petSlots] as (PetId | null)[];
    next[idx] = null;
    onChangePetSlots(next);
  };

  const slotNames: Record<GearSlot, string> = {
    head: 'Mũ / Kính',
    armor: 'Áo Giáp',
    shoes: 'Giày',
    accessory: 'Phụ Kiện',
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between bg-[#0a101b] text-slate-100 p-4 md:p-7 overflow-y-auto thin-scroll">
      <div className="max-w-6xl w-full mx-auto flex flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <p className="text-xs font-semibold text-amber-400">
              06:00 AM · Nghỉ Sáng Sau Đêm {nightCleared} · Chu Kỳ Ngày-Đêm Không Giới Hạn
            </p>
            <h1 className="font-display text-2xl md:text-3xl font-bold text-white mt-0.5">
              {wasBossVictory
                ? `Chiến Thắng Đêm ${nightCleared}! Chuẩn Bị Cho Ngày ${nightCleared + 1}`
                : `Sống Sót Tới 06:00 AM · Chuẩn Bị Ngày ${nightCleared + 1}`}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span>
              Boss hạ: <strong className="text-rose-300">{defeatedBossIds.filter((id) => id !== 'CH1_FINAL').length}/55</strong>
            </span>
            <span>
              Bạn học cứu: <strong className="text-sky-300">{rescuedClassmates}/{MAX_RESCUED_CLASSMATES}</strong>
            </span>
            <span>
              Phòng Boss đã mở: <strong className="text-amber-300">{unlockedBossIds.length}/55</strong>
            </span>
            <span>
              Manh mối: <strong className="text-emerald-300">{discoveredClues.length}/{Object.keys(CLUES).length}</strong>
            </span>
          </div>
        </header>

        {/* Character Switcher + Live 6 Stats Preview */}
        {onSelectCharacter && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-400 mr-1">Nhân vật điều khiển:</span>
            {CHARACTER_ORDER.map((cid) => (
              <button
                key={cid}
                type="button"
                onClick={() => onSelectCharacter(cid)}
                className={`px-3 py-1 rounded-md border text-xs font-bold cursor-pointer transition-colors ${
                  characterId === cid
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {CHARACTERS[cid].name}
              </button>
            ))}
          </div>
        )}

        <section className="grid grid-cols-3 sm:grid-cols-6 gap-2.5" aria-label="Chỉ số sau trang bị và Pet">
          <div className="bg-[#0f172a] border border-slate-800 rounded-lg p-3">
            <div className="text-[11px] text-emerald-400 font-semibold">HP · Giáp {previewStats.def}</div>
            <div className="font-mono-num text-xl font-bold text-white">{previewStats.maxHP}</div>
          </div>
          <div className="bg-[#0f172a] border border-slate-800 rounded-lg p-3">
            <div className="text-[11px] text-violet-400 font-semibold">INT (Mẫn)</div>
            <div className="font-mono-num text-xl font-bold text-white">{previewStats.maxINT}</div>
          </div>
          <div className="bg-[#0f172a] border border-slate-800 rounded-lg p-3">
            <div className="text-[11px] text-rose-400 font-semibold">ATK</div>
            <div className="font-mono-num text-xl font-bold text-white">{previewStats.atk}</div>
          </div>
          <div className="bg-[#0f172a] border border-slate-800 rounded-lg p-3">
            <div className="text-[11px] text-amber-400 font-semibold">SPD</div>
            <div className="font-mono-num text-xl font-bold text-white">{previewStats.spd}</div>
          </div>
          <div className="bg-[#0f172a] border border-slate-800 rounded-lg p-3">
            <div className="text-[11px] text-cyan-400 font-semibold">CDR (Trần 45%)</div>
            <div className="font-mono-num text-xl font-bold text-white">{Math.round(previewStats.cdr * 100)}%</div>
          </div>
          <div className="bg-[#0f172a] border border-slate-800 rounded-lg p-3">
            <div className="text-[11px] text-sky-400 font-semibold">TIME</div>
            <div className="font-mono-num text-xl font-bold text-white">{previewStats.totalTimeSec}s</div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: 3 Pet Slots + Unlocked Classmates + Crafting Bench */}
          <section className="lg:col-span-7 bg-[#0f1623] border border-slate-800 rounded-xl p-4 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">Đội Hình Đồng Đội / Pet (Tối đa 3 ô [1] [2] [3])</h2>
              {hasTristan && (
                <span className="text-xs text-emerald-400 font-medium">Tristan đang xóa mọi nerf từ Pet khác</span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {([0, 1, 2] as const).map((idx) => {
                const pid = petSlots[idx];
                const pDef = pid ? PETS[pid] : null;
                const isActive = activeSlotIdx === idx;
                return (
                  <div
                    key={idx}
                    className={`rounded-lg border p-3 flex flex-col justify-between gap-2 ${
                      isActive ? 'bg-slate-800/90 border-amber-400' : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <button type="button" onClick={() => setActiveSlotIdx(idx)} className="text-left cursor-pointer">
                      <div className="text-[11px] font-mono-num text-amber-300 font-bold">
                        Slot [{idx + 1}] {isActive ? '· Đang chọn' : ''}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        {pDef && <PetPixelIcon petId={pDef.id} />}
                        <span className="text-sm font-bold text-white">{pDef ? pDef.name : 'Trống'}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 leading-snug">
                        {pDef ? pDef.buffLabel : 'Bấm bạn học bên dưới để lắp'}
                      </div>
                    </button>
                    {pDef && !(idx === 0 && petSlots.filter(Boolean).length <= 1) && (
                      <button
                        type="button"
                        onClick={() => handleClearSlot(idx)}
                        className="text-[11px] text-rose-400 hover:text-rose-300 text-left cursor-pointer"
                      >
                        Tháo khỏi slot [{idx + 1}]
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-400 mb-2">
                Đồng đội đặc biệt đã mở (Bấm để gán vào Slot [{activeSlotIdx + 1}])
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PET_ORDER.map((pid) => {
                  const p = PETS[pid];
                  const unlocked = unlockedPets.includes(pid);
                  const equippedAt = petSlots.indexOf(pid);
                  return (
                    <button
                      key={pid}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => handleAssignPet(pid)}
                      className={`text-left p-2.5 rounded-lg border transition-colors ${
                        !unlocked
                          ? 'bg-slate-900/40 border-slate-800/60 text-slate-500 cursor-not-allowed'
                          : equippedAt !== -1
                            ? 'bg-sky-950/40 border-sky-500/60 text-white cursor-pointer hover:bg-sky-950/60'
                            : 'bg-slate-900 border-slate-800 text-slate-200 hover:border-slate-600 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <PetPixelIcon petId={pid} />
                          <span className="font-bold text-sm" style={{ color: unlocked ? p.color : undefined }}>
                            {p.name}
                          </span>
                        </div>
                        <span className="font-mono-num text-[11px] text-slate-400">
                          {!unlocked ? 'Chưa cứu' : equippedAt !== -1 ? `Đang ở [${equippedAt + 1}]` : 'Sẵn sàng'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-300 mt-1">{p.buffLabel}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* V7 §5.3: Crafting Bench */}
            <div className="border-t border-slate-800 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h3 className="text-xs font-bold text-amber-300">Bàn Chế Tạo Bảo Vật Học Đường</h3>
                <div className="flex flex-wrap gap-2 text-[11px] font-mono-num">
                  {(Object.keys(CRAFTING_MATERIALS) as CraftingMaterialId[]).map((mid) => (
                    <span key={mid} className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                      <span style={{ color: CRAFTING_MATERIALS[mid].color }}>{CRAFTING_MATERIALS[mid].shortName}:</span>{' '}
                      <strong className="text-white">{craftingMaterials[mid] ?? 0}</strong>
                    </span>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CRAFT_RECIPES.map((rec) => {
                  const item = GEAR_ITEMS[rec.gearId];
                  if (!item) return null;
                  const alreadyOwned = unlockedGearIds.includes(rec.gearId);
                  const enoughClassmates = rescuedClassmates >= rec.requiredRescued;
                  const enoughMats = (Object.entries(rec.materials) as [CraftingMaterialId, number][]).every(
                    ([m, q]) => (craftingMaterials[m] ?? 0) >= q,
                  );
                  const canCraft = !alreadyOwned && enoughClassmates && enoughMats;
                  return (
                    <div
                      key={rec.id}
                      className="bg-slate-900/90 border border-slate-800 rounded-lg p-2.5 flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-white">{item.name}</span>
                          {rec.requiredRescued > 0 && (
                            <span
                              className={`text-[10px] font-mono-num ${
                                enoughClassmates ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              Cần {rec.requiredRescued} bạn học
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
                        <div className="flex flex-wrap gap-1.5 mt-1 text-[10px] font-mono-num text-slate-300">
                          {(Object.entries(rec.materials) as [CraftingMaterialId, number][]).map(([m, req]) => (
                            <span key={m} style={{ color: CRAFTING_MATERIALS[m].color }}>
                              {CRAFTING_MATERIALS[m].shortName} {craftingMaterials[m] ?? 0}/{req}
                            </span>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canCraft}
                        onClick={() => onCraftRecipe(rec.id)}
                        className={`w-full py-1.5 rounded text-xs font-bold cursor-pointer ${
                          alreadyOwned
                            ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 cursor-default'
                            : canCraft
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {alreadyOwned ? 'Đã Chế Tạo' : enoughClassmates ? 'Chế Tạo & Mặc' : `Thiếu ${rec.requiredRescued} bạn học`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Right: 4-Slot Equipment Gear */}
          <section className="lg:col-span-5 bg-[#0f1623] border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-4">
            <div className="flex flex-col gap-3">
              <h2 className="text-sm font-bold text-white">Trang Bị 4 Ô ({unlockedGearIds.length} món đã mở)</h2>
              <div className="grid grid-cols-2 gap-2">
                {(['head', 'armor', 'shoes', 'accessory'] as GearSlot[]).map((slot) => {
                  const item = equippedGearBySlot[slot] ? GEAR_ITEMS[equippedGearBySlot[slot]!] : null;
                  return (
                    <div key={slot} className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                      <div className="text-[10px] font-semibold text-amber-400">{slotNames[slot]}</div>
                      <div className="text-xs font-bold text-white truncate mt-0.5">{item ? item.name : 'Trống'}</div>
                    </div>
                  );
                })}
              </div>

              {unlockedGearIds.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 text-xs text-slate-400">
                  Chưa có trang bị nào. Hãy khám phá tủ đồ trong trường, chế tạo bảo vật hoặc hạ gục Boss!
                </div>
              ) : (
                <div className="flex flex-col gap-2 max-h-72 overflow-y-auto thin-scroll pr-1">
                  {unlockedGearIds.map((gid) => {
                    const item = GEAR_ITEMS[gid];
                    if (!item) return null;
                    const isEquipped = equippedGearBySlot[item.slot] === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onChangeGearSlot(item.slot, isEquipped ? undefined : item.id)}
                        className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                          isEquipped
                            ? 'bg-emerald-950/40 border-emerald-500 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold">{item.name}</span>
                          <span className="text-[10px] font-mono-num text-emerald-400">
                            {slotNames[item.slot]} · {isEquipped ? 'Đang mặc' : 'Mặc'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={onReplayNight}
                className="px-4 py-2.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Test Đêm Ngay (Đội hình này)
              </button>
              <button
                type="button"
                data-start="true"
                onClick={onProceedNextDay}
                className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
              >
                Sang Ngày {nightCleared + 1} (Vào Lớp)
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
