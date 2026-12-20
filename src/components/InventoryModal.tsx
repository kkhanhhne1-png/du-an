import React, { useState } from 'react';
import { Hammer, X } from 'lucide-react';
import { BOSS_CATALOG, REGIONAL_BOSS_IDS } from '../game/bosses';
import {
  CHARACTERS,
  CHARACTER_ORDER,
  CLUES,
  CONSUMABLES,
  CRAFTING_MATERIALS,
  CRAFT_RECIPES,
  GEAR_ITEMS,
  MAX_RESCUED_CLASSMATES,
  PETS,
} from '../game/data';
import type {
  CharacterId,
  ClueId,
  ConsumableId,
  CraftingMaterialId,
  GearSlot,
  HudSnapshot,
} from '../game/types';

interface InventoryModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onEquipGear: (slot: GearSlot, gearId: string | undefined) => void;
  onUseConsumable: (id: ConsumableId) => void;
  onCraftRecipe: (recipeId: string) => void;
  onSwitchCharacter: (charId: CharacterId) => void;
}

const ALL_CLUE_IDS = Object.keys(CLUES) as ClueId[];

export const InventoryModal: React.FC<InventoryModalProps> = ({
  hud,
  onClose,
  onEquipGear,
  onUseConsumable,
  onCraftRecipe,
  onSwitchCharacter,
}) => {
  const [tab, setTab] = useState<'gear' | 'craft' | 'clues' | 'pets'>('gear');

  if (!hud.inventoryOpen) return null;

  const slotNames: Record<GearSlot, string> = {
    head: 'Mũ / Kính',
    armor: 'Áo Giáp',
    shoes: 'Giày',
    accessory: 'Phụ Kiện',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Túi đồ, Chế tạo & Sổ tay manh mối"
    >
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col bg-[#0d1421] border border-slate-700 rounded-xl shadow-2xl text-slate-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Túi Đồ, Chế Tạo & Đội Hình · {hud.characterName}
            </h2>
            <p className="text-xs text-slate-400">
              Boss: <strong className="text-rose-300">{hud.bossesDefeatedCount}/55</strong> · Bạn học:{' '}
              <strong className="text-sky-300">{hud.rescuedClassmates}/{MAX_RESCUED_CLASSMATES}</strong> · Giáp DEF:{' '}
              <strong className="text-emerald-300">{hud.defenseStat}</strong> · Phím [Tab] để đóng/mở · [C] Đi rón rén
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng túi đồ"
            className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap border-b border-slate-800 px-5 gap-2 bg-[#0a101a]">
          <button
            type="button"
            onClick={() => setTab('gear')}
            className={`px-3.5 py-2.5 text-xs font-bold border-b-2 cursor-pointer ${
              tab === 'gear' ? 'border-amber-400 text-amber-300' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Trang Bị (4 Ô) & Vật Phẩm
          </button>
          <button
            type="button"
            onClick={() => setTab('craft')}
            className={`px-3.5 py-2.5 text-xs font-bold border-b-2 cursor-pointer flex items-center gap-1.5 ${
              tab === 'craft' ? 'border-amber-400 text-amber-300' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            <Hammer className="w-3.5 h-3.5" />
            Chế Tạo Học Đường ({CRAFT_RECIPES.filter((r) => hud.unlockedGearIds.includes(r.gearId)).length}/{CRAFT_RECIPES.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('clues')}
            className={`px-3.5 py-2.5 text-xs font-bold border-b-2 cursor-pointer ${
              tab === 'clues' ? 'border-amber-400 text-amber-300' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Manh Mối ({hud.discoveredClues.length}/{ALL_CLUE_IDS.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('pets')}
            className={`px-3.5 py-2.5 text-xs font-bold border-b-2 cursor-pointer ${
              tab === 'pets' ? 'border-amber-400 text-amber-300' : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Tổ Đội ({hud.petSlots.filter(Boolean).length}/3) & Đổi Nhân Vật
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto thin-scroll flex-1">
          {tab === 'gear' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* 4 Equipped Slots + Consumables */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                <div>
                  <h3 className="text-xs font-bold text-slate-400 mb-2">4 Ô Trang Bị Đang Mặc</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {(['head', 'armor', 'shoes', 'accessory'] as GearSlot[]).map((slot) => {
                      const eqId = hud.equippedGearBySlot[slot];
                      const item = eqId ? GEAR_ITEMS[eqId] : null;
                      return (
                        <div key={slot} className="bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                          <div className="text-[10px] font-semibold text-amber-400">{slotNames[slot]}</div>
                          <div className="text-xs font-bold text-white mt-0.5 truncate">
                            {item ? item.name : 'Trống'}
                          </div>
                          {item && (
                            <button
                              type="button"
                              onClick={() => onEquipGear(slot, undefined)}
                              className="text-[11px] text-rose-400 hover:text-rose-300 mt-1 cursor-pointer"
                            >
                              Tháo ra
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-slate-400 mb-2">Vật Phẩm Tiêu Hao (Phím [4][5][6])</h3>
                  <div className="flex flex-col gap-2">
                    {(['milk_box', 'mint_candy', 'peace_charm', 'broken_hourglass'] as ConsumableId[]).map((cid) => {
                      const def = CONSUMABLES[cid];
                      const qty = hud.consumables[cid] ?? 0;
                      const keyHint = cid === 'milk_box' ? '[4]' : cid === 'mint_candy' ? '[5]' : cid === 'broken_hourglass' ? '[6]' : 'Tự động';
                      return (
                        <div
                          key={cid}
                          className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-lg p-2.5"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white flex items-center gap-1.5">
                              <span style={{ color: def.color }}>{def.name}</span>
                              <span className="font-mono-num text-slate-400">x{qty}</span>
                            </div>
                            <div className="text-[11px] text-slate-400">{def.desc}</div>
                          </div>
                          {!def.autoTrigger ? (
                            <button
                              type="button"
                              disabled={qty <= 0}
                              onClick={() => onUseConsumable(cid)}
                              className={`px-2.5 py-1.5 rounded text-xs font-bold shrink-0 cursor-pointer ${
                                qty > 0
                                  ? 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              Dùng {keyHint}
                            </button>
                          ) : (
                            <span className="text-[11px] font-mono-num text-amber-300 shrink-0">{keyHint}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Unlocked Gear List */}
              <div className="lg:col-span-7">
                <h3 className="text-xs font-bold text-slate-400 mb-2">
                  Kho Trang Bị Đã Mở ({hud.unlockedGearIds.length} món — Bấm để mặc ngay)
                </h3>
                {hud.unlockedGearIds.length === 0 ? (
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 text-xs text-slate-400">
                    Chưa nhặt được trang bị nào trong đêm. Hãy mở Tủ đồ, Rương khóa số hoặc chế tạo từ vật liệu học đường!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {hud.unlockedGearIds.map((gid) => {
                      const item = GEAR_ITEMS[gid];
                      if (!item) return null;
                      const equipped = hud.equippedGearBySlot[item.slot] === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onEquipGear(item.slot, equipped ? undefined : item.id)}
                          className={`text-left p-3 rounded-lg border cursor-pointer transition-colors ${
                            equipped
                              ? 'bg-emerald-950/40 border-emerald-500 text-white'
                              : 'bg-slate-900 border-slate-800 hover:border-slate-600 text-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold">{item.name}</span>
                            <span className="text-[10px] font-mono-num text-amber-300 shrink-0">
                              {slotNames[item.slot]}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1 leading-snug">{item.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'craft' && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-lg p-3">
                <div className="text-xs text-slate-300">
                  Nguyên liệu hiện có (Nhặt từ tủ đồ, chiến thắng Boss & Thủ cửa lớp):
                </div>
                <div className="flex flex-wrap gap-2 text-xs font-mono-num">
                  {(Object.keys(CRAFTING_MATERIALS) as CraftingMaterialId[]).map((mid) => (
                    <span key={mid} className="px-2.5 py-1 rounded bg-slate-950 border border-slate-800">
                      <span style={{ color: CRAFTING_MATERIALS[mid].color }}>{CRAFTING_MATERIALS[mid].name}:</span>{' '}
                      <strong className="text-white">{hud.craftingMaterials[mid] ?? 0}</strong>
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CRAFT_RECIPES.map((rec) => {
                  const item = GEAR_ITEMS[rec.gearId];
                  if (!item) return null;
                  const alreadyOwned = hud.unlockedGearIds.includes(rec.gearId);
                  const enoughClassmates = hud.rescuedClassmates >= rec.requiredRescued;
                  const enoughMats = (Object.entries(rec.materials) as [CraftingMaterialId, number][]).every(
                    ([m, q]) => (hud.craftingMaterials[m] ?? 0) >= q,
                  );
                  const canCraft = !alreadyOwned && enoughClassmates && enoughMats;
                  return (
                    <div
                      key={rec.id}
                      className="bg-slate-900 border border-slate-800 rounded-lg p-3.5 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-amber-300">{item.name}</span>
                          <span className="text-[11px] font-mono-num text-slate-400">{slotNames[item.slot]}</span>
                        </div>
                        <p className="text-xs text-slate-300 mt-1">{item.desc}</p>
                        <div className="flex flex-wrap gap-2 mt-2 text-[11px] font-mono-num">
                          {(Object.entries(rec.materials) as [CraftingMaterialId, number][]).map(([m, req]) => {
                            const have = hud.craftingMaterials[m] ?? 0;
                            return (
                              <span
                                key={m}
                                className={`px-2 py-0.5 rounded bg-slate-950 border ${
                                  have >= req ? 'border-emerald-500/40 text-emerald-300' : 'border-slate-800 text-slate-400'
                                }`}
                              >
                                {CRAFTING_MATERIALS[m].shortName}: {have}/{req}
                              </span>
                            );
                          })}
                          {rec.requiredRescued > 0 && (
                            <span
                              className={`px-2 py-0.5 rounded bg-slate-950 border ${
                                enoughClassmates ? 'border-sky-500/40 text-sky-300' : 'border-rose-500/40 text-rose-300'
                              }`}
                            >
                              Bạn học: {hud.rescuedClassmates}/{rec.requiredRescued}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canCraft}
                        onClick={() => onCraftRecipe(rec.id)}
                        className={`w-full py-2 rounded-lg text-xs font-bold cursor-pointer ${
                          alreadyOwned
                            ? 'bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 cursor-default'
                            : canCraft
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {alreadyOwned
                          ? 'Đã Chế Tạo & Mở Khóa'
                          : !enoughClassmates
                            ? `Cần cứu ${rec.requiredRescued} bạn học để mở công thức`
                            : !enoughMats
                              ? 'Thiếu nguyên liệu chế tạo'
                              : 'Chế Tạo & Trang Bị Ngay'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'clues' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ALL_CLUE_IDS.map((cid) => {
                const found = hud.discoveredClues.includes(cid);
                const clue = CLUES[cid];
                return (
                  <div
                    key={cid}
                    className={`p-3.5 rounded-lg border ${
                      found
                        ? 'bg-slate-900 border-amber-500/40 text-slate-100'
                        : 'bg-slate-900/40 border-slate-800/70 text-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <span className={found ? 'text-amber-300' : 'text-slate-500'}>
                        {found ? clue.title : '??? · Manh mối chưa khám phá'}
                      </span>
                      <span className="text-[10px] font-mono-num text-slate-400">
                        {found ? clue.hintTag : clue.source}
                      </span>
                    </div>
                    <p className="text-xs mt-1.5 leading-relaxed">
                      {found ? clue.text : 'Hãy kiểm tra các điểm phát sáng [F/M2] trong sân trường và các phòng học.'}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'pets' && (
            <div className="flex flex-col gap-4">
              {/* Safe-zone character switch & Day Unlock Keys */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-3.5">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold text-amber-300">Đổi Nhân Vật Trong Khu An Toàn</h3>
                    <span className="text-[10px] text-slate-400">
                      {hud.canSwitchCharInSafeZone ? 'Sẵn sàng (F1_03 / F1_31 / F1_14)' : 'Chỉ đổi tại F1_03 / Lớp 10A1 / Y Tế'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {CHARACTER_ORDER.map((cid) => {
                      const active = hud.characterId === cid;
                      return (
                        <button
                          key={cid}
                          type="button"
                          disabled={!hud.canSwitchCharInSafeZone || active}
                          onClick={() => onSwitchCharacter(cid)}
                          className={`px-2.5 py-1.5 rounded text-xs font-bold border ${
                            active
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : hud.canSwitchCharInSafeZone
                                ? 'bg-slate-800 border-slate-700 hover:border-slate-500 text-white cursor-pointer'
                                : 'bg-slate-950 border-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {CHARACTERS[cid].name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-lg p-3.5">
                  <h3 className="text-xs font-bold text-sky-300 mb-2">
                    Phòng Boss Đã Mở Khóa ({hud.unlockedBossIds.length}/55)
                  </h3>
                  <div className="flex flex-col gap-1 text-[11px] max-h-28 overflow-y-auto thin-scroll pr-1">
                    {REGIONAL_BOSS_IDS.slice(0, 12).map((bid) => {
                      const unlocked = hud.unlockedBossIds.includes(bid);
                      const def = BOSS_CATALOG[bid];
                      return (
                        <div key={bid} className="flex items-center justify-between gap-2">
                          <span className={unlocked ? 'text-emerald-300 font-semibold truncate' : 'text-slate-500 truncate'}>
                            {unlocked ? '✓' : '○'} {def.id} · {def.name}
                          </span>
                          <span className="text-[10px] text-slate-400 shrink-0">{def.roomId}</span>
                        </div>
                      );
                    })}
                    {REGIONAL_BOSS_IDS.length > 12 && (
                      <div className="text-[10px] text-slate-400 pt-1">
                        Và {REGIONAL_BOSS_IDS.length - 12} phòng Boss khác (xem chi tiết tại Bản Đồ Lớn [M]).
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {([0, 1, 2] as const).map((idx) => {
                  const pid = hud.petSlots[idx];
                  const p = pid ? PETS[pid] : null;
                  return (
                    <div key={idx} className="bg-slate-900 border border-slate-800 rounded-lg p-3.5">
                      <div className="text-xs font-mono-num text-amber-300 font-bold">Slot [{idx + 1}]</div>
                      {p ? (
                        <>
                          <div className="text-base font-bold mt-1" style={{ color: p.color }}>
                            {p.name}
                          </div>
                          <div className="text-[11px] text-sky-300 mt-1">{p.buffLabel}</div>
                          <p className="text-xs text-slate-300 mt-2">{p.passiveDesc}</p>
                          <p className="text-xs text-slate-400 mt-1.5">
                            <strong className="text-white">{p.activeName}:</strong> {p.activeDesc}
                          </p>
                        </>
                      ) : (
                        <div className="text-xs text-slate-500 mt-2">
                          Trống — Giải cứu bạn học & hạ Boss các tầng để mở thêm đồng đội lắp vào buổi sáng.
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
