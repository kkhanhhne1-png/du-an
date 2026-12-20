import React, { useEffect, useRef, useState } from 'react';
import { MapPin, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { FLOOR_META, FLOOR_ORDER } from '../game/data';
import { FLOOR_LAYOUTS } from '../game/floors';
import type { FloorId } from '../game/types';

export interface BigMapMarker {
  id: string;
  floor: FloorId;
  label: string;
  x: number;
  y: number;
  kind: 'boss' | 'objective' | 'guard' | 'chest' | 'threat' | 'key';
  defeated?: boolean;
  sealedByDay?: boolean;
  sealHint?: string;
}

interface BigMapModalProps {
  open: boolean;
  isDaytime: boolean;
  currentFloor: FloorId;
  playerX: number;
  playerY: number;
  currentRoomName: string;
  markers: BigMapMarker[];
  onClose: () => void;
}

const ROOM_KIND_COLORS: Record<string, { bg: string; border: string }> = {
  basement: { bg: 'bg-slate-800/90', border: 'border-slate-500/60' },
  hall: { bg: 'bg-slate-800/80', border: 'border-slate-600/50' },
  admin: { bg: 'bg-rose-950/75', border: 'border-rose-400/50' },
  canteen: { bg: 'bg-amber-900/65', border: 'border-amber-500/50' },
  class: { bg: 'bg-stone-800/85', border: 'border-stone-500/60' },
  wc: { bg: 'bg-sky-950/75', border: 'border-sky-400/50' },
  med: { bg: 'bg-teal-950/80', border: 'border-teal-400/60' },
  sports: { bg: 'bg-orange-950/80', border: 'border-orange-400/60' },
  library: { bg: 'bg-amber-950/75', border: 'border-amber-500/55' },
  lab: { bg: 'bg-emerald-950/80', border: 'border-emerald-400/60' },
  art: { bg: 'bg-fuchsia-950/80', border: 'border-fuchsia-400/60' },
  tech: { bg: 'bg-orange-950/75', border: 'border-orange-400/55' },
  it: { bg: 'bg-cyan-950/80', border: 'border-cyan-400/60' },
  principal: { bg: 'bg-purple-950/90', border: 'border-amber-400/80' },
  roof: { bg: 'bg-sky-900/75', border: 'border-amber-400/55' },
  gate: { bg: 'bg-emerald-950/70', border: 'border-emerald-500/60' },
};

export const BigMapModal: React.FC<BigMapModalProps> = ({
  open,
  isDaytime,
  currentFloor,
  playerX,
  playerY,
  currentRoomName,
  markers,
  onClose,
}) => {
  const [activeFloor, setActiveFloor] = useState<FloorId>(currentFloor);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  useEffect(() => {
    if (open) {
      setActiveFloor(currentFloor);
      setZoom(1);
      setPan({ x: 0, y: 0 });
    }
  }, [open, currentFloor]);

  if (!open) return null;

  const floorGeom = FLOOR_LAYOUTS[activeFloor] ?? FLOOR_LAYOUTS.F1;
  const floorMarkers = markers.filter((m) => m.floor === activeFloor);
  const allBossMarkers = markers.filter((m) => m.kind === 'boss');
  const floorTabs: FloorId[] = currentFloor === 'VOID' ? [...FLOOR_ORDER, 'VOID'] : FLOOR_ORDER;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Đại bản đồ toàn trường 5 tầng"
    >
      <div className="w-full max-w-6xl bg-[#0b111c] border border-slate-700 rounded-xl p-4 md:p-5 shadow-2xl text-slate-100 flex flex-col gap-3 max-h-[94vh]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2.5">
            <MapPin className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-base md:text-lg font-bold text-white">
                Đại Bản Đồ 168 Phòng · 5 Tầng ({isDaytime ? 'Ban Ngày' : 'Ban Đêm'})
              </h2>
              <p className="text-xs text-slate-400">
                Đang ở <strong className="text-sky-300">{FLOOR_META[currentFloor].label}</strong> ·{' '}
                <strong className="text-emerald-400">{currentRoomName}</strong> · Kéo thả để cuộn · Lăn chuột để phóng to ({zoom.toFixed(1)}x)
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Thu nhỏ bản đồ"
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.3).toFixed(1))))}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-300 cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Phóng to bản đồ"
              onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.3).toFixed(1))))}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-300 cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Đặt lại góc nhìn"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-300 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bản đồ lớn"
              className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-900 border border-slate-700 hover:border-slate-500 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 5-Floor Selector Tabs */}
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Chọn tầng bản đồ">
          {floorTabs.map((fid) => {
            const meta = FLOOR_META[fid];
            const isSelected = activeFloor === fid;
            const isPlayerHere = currentFloor === fid;
            const bossLeftOnFloor = allBossMarkers.filter((b) => b.floor === fid && !b.defeated).length;
            return (
              <button
                key={fid}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setActiveFloor(fid);
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer flex items-center gap-2 transition-colors ${
                  isSelected
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <span>{meta.shortLabel}</span>
                <span className="font-mono-num text-[10px] text-slate-400">{meta.roomCount}p</span>
                {isPlayerHere && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400" title="Bạn đang ở tầng này" />
                )}
                {bossLeftOnFloor > 0 && (
                  <span className="font-mono-num text-[10px] text-rose-300">{bossLeftOnFloor}B</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Interactive Pan & Zoom Schematic Grid proportional to active floor */}
        <div
          className="relative w-full aspect-[48/28] max-h-[52vh] mx-auto bg-[#060a12] border border-slate-700 rounded-lg overflow-hidden cursor-grab active:cursor-grabbing select-none"
          onWheel={(e) => {
            e.preventDefault();
            const delta = e.deltaY < 0 ? 0.2 : -0.2;
            setZoom((z) => Math.max(1, Math.min(2.6, Number((z + delta).toFixed(1)))));
          }}
          onMouseDown={(e) => {
            dragRef.current = {
              active: true,
              startX: e.clientX,
              startY: e.clientY,
              origX: pan.x,
              origY: pan.y,
            };
          }}
          onMouseMove={(e) => {
            if (!dragRef.current.active) return;
            const dx = e.clientX - dragRef.current.startX;
            const dy = e.clientY - dragRef.current.startY;
            setPan({
              x: Math.max(-420, Math.min(420, dragRef.current.origX + dx)),
              y: Math.max(-260, Math.min(260, dragRef.current.origY + dy)),
            });
          }}
          onMouseUp={() => {
            dragRef.current.active = false;
          }}
          onMouseLeave={() => {
            dragRef.current.active = false;
          }}
        >
          <div
            className="absolute inset-0 origin-center transition-transform duration-75"
            style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
          >
            {/* Corridors */}
            {floorGeom.corridorRects.map((c) => (
              <div
                key={c.id}
                className="absolute bg-slate-800/35 border border-slate-700/20"
                style={{
                  left: `${(c.x / floorGeom.width) * 100}%`,
                  top: `${(c.y / floorGeom.height) * 100}%`,
                  width: `${(c.w / floorGeom.width) * 100}%`,
                  height: `${(c.h / floorGeom.height) * 100}%`,
                }}
              />
            ))}

            {/* Rooms on Active Floor */}
            {floorGeom.rooms.map((room) => {
              const st = ROOM_KIND_COLORS[room.floorKind] || ROOM_KIND_COLORS.hall;
              return (
                <div
                  key={room.id}
                  title={`${room.id} · ${room.name}`}
                  className={`absolute border ${st.bg} ${st.border} flex items-center justify-center p-0.5 text-center overflow-hidden`}
                  style={{
                    left: `${(room.x / floorGeom.width) * 100}%`,
                    top: `${(room.y / floorGeom.height) * 100}%`,
                    width: `${(room.w / floorGeom.width) * 100}%`,
                    height: `${(room.h / floorGeom.height) * 100}%`,
                  }}
                >
                  <span className="font-bold text-slate-100/90 text-[7px] md:text-[8px] leading-tight truncate">
                    {room.id}
                  </span>
                </div>
              );
            })}

            {/* Stair Portals */}
            {floorGeom.portals.map((p) => (
              <div
                key={p.id}
                title={p.label}
                className="absolute border-2 border-cyan-300 bg-cyan-500/35 flex items-center justify-center pointer-events-none"
                style={{
                  left: `${(p.x / floorGeom.width) * 100}%`,
                  top: `${(p.y / floorGeom.height) * 100}%`,
                  width: `${(p.w / floorGeom.width) * 100}%`,
                  height: `${(p.h / floorGeom.height) * 100}%`,
                }}
              >
                <span className="text-[7px] font-bold text-white bg-slate-950/90 px-1 rounded whitespace-nowrap">
                  ⇅ {p.toFloor}
                </span>
              </div>
            ))}

            {/* Markers on Active Floor */}
            {floorMarkers.map((mk) => (
              <div
                key={mk.id}
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center z-10"
                style={{
                  left: `${(mk.x / floorGeom.width) * 100}%`,
                  top: `${(mk.y / floorGeom.height) * 100}%`,
                }}
                title={mk.sealHint ? `${mk.label} — ${mk.sealHint}` : mk.label}
              >
                <div
                  className={`w-2.5 h-2.5 rounded-full border ${
                    mk.kind === 'boss'
                      ? mk.defeated
                        ? 'bg-emerald-500 border-white'
                        : mk.sealedByDay
                          ? 'bg-amber-500 border-yellow-200'
                          : 'bg-rose-500 border-amber-200'
                      : mk.kind === 'objective'
                        ? 'bg-amber-400 border-white'
                        : mk.kind === 'key'
                          ? 'bg-violet-400 border-yellow-200'
                          : mk.kind === 'threat'
                            ? 'bg-fuchsia-500 border-white'
                            : mk.kind === 'guard'
                              ? 'bg-yellow-400 border-rose-700'
                              : 'bg-sky-400 border-white'
                  }`}
                />
                {(mk.kind === 'objective' || mk.kind === 'key' || mk.kind === 'threat') && (
                  <span className="absolute bottom-full mb-1 px-1.5 py-0.5 rounded text-[8px] font-bold whitespace-nowrap max-w-[140px] truncate bg-slate-950/95 border border-amber-400/60 text-amber-200 shadow">
                    {mk.label}
                  </span>
                )}
              </div>
            ))}

            {/* Player Arrow (only when viewing player's current floor) */}
            {activeFloor === currentFloor && (
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center z-20"
                style={{
                  left: `${(playerX / floorGeom.width) * 100}%`,
                  top: `${(playerY / floorGeom.height) * 100}%`,
                }}
              >
                <div className="w-4 h-4 rounded-full bg-emerald-400 border-2 border-white shadow-lg" />
                <span className="mt-0.5 px-1.5 rounded bg-emerald-950/95 border border-emerald-400 text-[9px] font-bold text-emerald-300">
                  Bạn
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 5-Floor Directory Summary */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-2 text-[10px]">
          {FLOOR_ORDER.map((fid) => {
            const meta = FLOOR_META[fid];
            const isSel = activeFloor === fid;
            return (
              <button
                key={fid}
                type="button"
                onClick={() => setActiveFloor(fid)}
                className={`text-left bg-slate-900/90 border rounded-md p-2 cursor-pointer transition-colors ${
                  isSel ? 'border-amber-400' : 'border-slate-800 hover:border-slate-600'
                }`}
              >
                <div className="font-bold flex items-center justify-between gap-1" style={{ color: meta.color }}>
                  <span className="truncate">{meta.shortLabel}</span>
                  <span className="font-mono-num text-white shrink-0">{meta.roomCount}p</span>
                </div>
                <p className="text-slate-400 mt-0.5 leading-snug line-clamp-2">{meta.desc}</p>
              </button>
            );
          })}
        </div>

        {/* Legend & Seal Hints */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 border border-white inline-block" /> Bạn
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 border border-amber-200 inline-block" /> Boss mở ({allBossMarkers.filter((b) => !b.defeated && !b.sealedByDay).length})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border border-yellow-200 inline-block" /> Bị niêm phong ({allBossMarkers.filter((b) => !b.defeated && b.sealedByDay).length})
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border border-white inline-block" /> Đã hạ ({allBossMarkers.filter((b) => b.defeated).length}/55)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="px-1 rounded bg-cyan-500/35 border border-cyan-300 text-[9px] font-bold text-white">⇅</span> Cầu thang chuyển tầng
            </span>
          </div>
          <span className="text-slate-400 text-[10px]">
            Mẹo: Đi vào ô Cầu Thang ⇅ hoặc hoàn thành nhiệm vụ ban ngày để mở phòng Boss từng tầng!
          </span>
        </div>
      </div>
    </div>
  );
};
