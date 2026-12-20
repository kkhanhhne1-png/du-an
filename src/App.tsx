import { useCallback, useEffect, useRef, useState } from 'react';
import { BigMapModal, type BigMapMarker } from './components/BigMapModal';
import { DaySchoolScene } from './components/DaySchoolScene';
import { EveningHomeScene } from './components/EveningHomeScene';
import { GameHud } from './components/GameHud';
import { InventoryModal } from './components/InventoryModal';
import { MorningPrepScene } from './components/MorningPrepScene';
import { NightMinigameModal } from './components/NightMinigameModal';
import { PrologueScene } from './components/PrologueScene';
import { StatusModal } from './components/StatusModal';
import { TitleSelectScreen } from './components/TitleSelectScreen';
import { soundEngine } from './game/audio';
import { REGIONAL_BOSS_IDS } from './game/bosses';
import { CRAFT_RECIPES, GEAR_ITEMS } from './game/data';
import { GameEngine, loadSavedNightProgress, saveNightProgress } from './game/engine';
import { ALL_ROOM_CENTERS, FLOOR_LAYOUTS, STARTER_UNLOCKED_BOSSES } from './game/floors';
import { InputManager } from './game/input';
import { computeViewportTransform, renderArena } from './game/renderer';
import type {
  BossId,
  CharacterId,
  ClueId,
  ConsumableId,
  CraftingMaterialId,
  DayBonus,
  GamePhase,
  GearSlot,
  HudSnapshot,
  PetId,
} from './game/types';

function getInitialAutostart(): {
  autostart: 'night' | 'explore' | 'morning' | 'day' | 'finale' | 'void' | 'escape' | null;
  charId: CharacterId;
  night: number;
  unlockAllKeys: boolean;
} {
  if (typeof window === 'undefined') {
    return { autostart: null, charId: 'serena', night: 1, unlockAllKeys: false };
  }
  const params = new URLSearchParams(window.location.search);
  const rawAuto = params.get('autostart');
  const autostart =
    rawAuto === '1'
      ? 'night'
      : rawAuto === 'explore'
        ? 'explore'
        : rawAuto === 'morning'
          ? 'morning'
          : rawAuto === 'day'
            ? 'day'
            : rawAuto === 'finale'
              ? 'finale'
              : rawAuto === 'void'
                ? 'void'
                : rawAuto === 'escape'
                  ? 'escape'
                  : null;
  const charParam = params.get('char') as CharacterId | null;
  const validChars: CharacterId[] = ['serena', 'belia', 'flora', 'benev', 'felix'];
  const charId = charParam && validChars.includes(charParam) ? charParam : 'serena';
  const parsedNight = parseInt(params.get('night') ?? '1', 10);
  const night = Number.isFinite(parsedNight) && parsedNight >= 1 ? parsedNight : 1;
  const unlockAllKeys = params.get('keys') === 'all';
  return { autostart, charId, night, unlockAllKeys };
}

const EMPTY_MATERIALS: Record<CraftingMaterialId, number> = {
  ruler_shard: 0,
  compass_part: 0,
  wire_coil: 0,
  textbook_page: 0,
};

export default function App() {
  const initCfg = useRef(getInitialAutostart()).current;
  const savedProgress = useRef(loadSavedNightProgress()).current;
  const [selectedChar, setSelectedChar] = useState<CharacterId>(initCfg.charId);

  const [dayNumber, setDayNumber] = useState<number>(initCfg.night);
  const [nightCleared, setNightCleared] = useState<number>(initCfg.night);
  const [wasBossVictory, setWasBossVictory] = useState(initCfg.autostart === 'morning');
  const [unlockedPets, setUnlockedPets] = useState<PetId[]>(
    initCfg.autostart === 'morning' ? ['valord', 'esme', 'tristan'] : ['valord'],
  );
  const [unlockedGearIds, setUnlockedGearIds] = useState<string[]>(
    initCfg.autostart === 'morning'
      ? ['giap_ban_kiem_diem', 'giay_the_duc_rach', 'mu_khan_quang_do']
      : [],
  );
  const [petSlots, setPetSlots] = useState<(PetId | null)[]>(['valord', null, null]);
  const [equippedGearBySlot, setEquippedGearBySlot] = useState<Partial<Record<GearSlot, string>>>({});
  const [consumables, setConsumables] = useState<Record<ConsumableId, number>>({
    milk_box: 1,
    mint_candy: 1,
    peace_charm: 0,
    broken_hourglass: 0,
  });
  const [discoveredClues, setDiscoveredClues] = useState<ClueId[]>(['prologue_veil']);
  const [dayBonus, setDayBonus] = useState<DayBonus>({});
  const [defeatedBossIds, setDefeatedBossIds] = useState<BossId[]>(savedProgress.defeatedBossIds);
  const [unlockedBossIds, setUnlockedBossIds] = useState<BossId[]>(
    initCfg.unlockAllKeys ? [...REGIONAL_BOSS_IDS] : savedProgress.unlockedBossIds,
  );
  const [rescuedClassmates, setRescuedClassmates] = useState<number>(initCfg.autostart === 'morning' ? 4 : 0);
  const [craftingMaterials, setCraftingMaterials] = useState<Record<CraftingMaterialId, number>>(
    initCfg.autostart === 'morning'
      ? { ruler_shard: 2, compass_part: 1, wire_coil: 1, textbook_page: 1 }
      : { ...EMPTY_MATERIALS },
  );
  const [lastQuickArena, setLastQuickArena] = useState(initCfg.autostart === 'night');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine>(new GameEngine());
  const inputRef = useRef<InputManager>(new InputManager());

  const [hud, setHud] = useState<HudSnapshot>(() => {
    const engine = engineRef.current;
    const initUnlocked = initCfg.unlockAllKeys ? [...REGIONAL_BOSS_IDS] : savedProgress.unlockedBossIds;
    if (initCfg.autostart === 'night') {
      engine.startRun(initCfg.charId, { nightNumber: initCfg.night, quickArena: true });
    } else if (initCfg.autostart === 'explore') {
      engine.startRun(initCfg.charId, {
        nightNumber: initCfg.night,
        quickArena: false,
        unlockedBossIds: initUnlocked,
        defeatedBossIds: savedProgress.defeatedBossIds,
      });
    } else if (initCfg.autostart === 'finale') {
      engine.startQuickFinaleShowcase(initCfg.charId, 'chase');
    } else if (initCfg.autostart === 'void') {
      engine.startQuickFinaleShowcase(initCfg.charId, 'void_duel');
    } else if (initCfg.autostart === 'escape') {
      engine.startQuickFinaleShowcase(initCfg.charId, 'escape_run');
    } else if (initCfg.autostart === 'morning') {
      engine.initArena(initCfg.charId, {
        unlockedGearIds: ['giap_ban_kiem_diem', 'giay_the_duc_rach', 'mu_khan_quang_do'],
        rescuedClassmates: 4,
        craftingMaterials: { ruler_shard: 2, compass_part: 1, wire_coil: 1, textbook_page: 1 },
      });
      engine.phase = 'morning_prep';
    } else if (initCfg.autostart === 'day') {
      engine.initArena(initCfg.charId);
      engine.phase = 'day';
    } else {
      engine.initArena(initCfg.charId);
      engine.phase = 'title';
    }
    return engine.getHudSnapshot();
  });

  const syncBodyState = useCallback((phase: GamePhase) => {
    document.body.dataset.state = phase;
  }, []);

  const setScenePhase = useCallback(
    (phase: GamePhase) => {
      engineRef.current.phase = phase;
      syncBodyState(phase);
      setHud(engineRef.current.getHudSnapshot());
    },
    [syncBodyState],
  );

  const handleSelectChar = useCallback((id: CharacterId) => {
    setSelectedChar(id);
    if (engineRef.current.phase === 'title') {
      engineRef.current.initArena(id);
      setHud(engineRef.current.getHudSnapshot());
    }
  }, []);

  const launchNightCombat = useCallback(
    (nightNum: number, options?: { quickArena?: boolean; customSlots?: (PetId | null)[] }) => {
      soundEngine.unlock();
      const active = document.activeElement;
      if (active instanceof HTMLElement) active.blur();
      inputRef.current.clearAll();

      const quickArena = options?.quickArena ?? false;
      setLastQuickArena(quickArena);

      engineRef.current.startRun(selectedChar, {
        nightNumber: nightNum,
        quickArena,
        petSlots: options?.customSlots ?? petSlots,
        equippedGearBySlot,
        unlockedGearIds,
        consumables,
        discoveredClues,
        dayBonus,
        defeatedBossIds,
        unlockedBossIds,
        rescuedClassmates,
        craftingMaterials,
      });
      syncBodyState('playing');
      setHud(engineRef.current.getHudSnapshot());
      canvasRef.current?.focus();
    },
    [
      consumables,
      craftingMaterials,
      dayBonus,
      defeatedBossIds,
      discoveredClues,
      equippedGearBySlot,
      petSlots,
      rescuedClassmates,
      selectedChar,
      syncBodyState,
      unlockedBossIds,
      unlockedGearIds,
    ],
  );

  const handleStartChapter = useCallback(() => {
    soundEngine.unlock();
    setDayNumber(1);
    setNightCleared(1);
    setUnlockedPets(['valord']);
    setUnlockedGearIds([]);
    setPetSlots(['valord', null, null]);
    setEquippedGearBySlot({});
    setConsumables({ milk_box: 1, mint_candy: 1, peace_charm: 0, broken_hourglass: 0 });
    setDiscoveredClues(['prologue_veil']);
    setDayBonus({});
    setDefeatedBossIds([]);
    setUnlockedBossIds([...STARTER_UNLOCKED_BOSSES]);
    setRescuedClassmates(0);
    setCraftingMaterials({ ...EMPTY_MATERIALS });
    saveNightProgress([], [...STARTER_UNLOCKED_BOSSES]);
    setLastQuickArena(false);
    setScenePhase('prologue');
  }, [setScenePhase]);

  const handleQuickTestArena = useCallback(() => {
    setDayNumber(1);
    launchNightCombat(1, { quickArena: true, customSlots: ['valord', null, null] });
  }, [launchNightCombat]);

  const handlePause = useCallback(() => {
    const engine = engineRef.current;
    if (engine.phase === 'playing') {
      if (engine.bigMapOpen) {
        engine.bigMapOpen = false;
        setHud(engine.getHudSnapshot());
        canvasRef.current?.focus();
        return;
      }
      if (engine.inventoryOpen) {
        engine.inventoryOpen = false;
        setHud(engine.getHudSnapshot());
        canvasRef.current?.focus();
        return;
      }
      engine.phase = 'paused';
      inputRef.current.clearAll();
      syncBodyState('paused');
      setHud(engine.getHudSnapshot());
    } else if (engine.phase === 'paused') {
      engine.phase = 'playing';
      inputRef.current.clearAll();
      syncBodyState('playing');
      setHud(engine.getHudSnapshot());
      canvasRef.current?.focus();
    }
  }, [syncBodyState]);

  const handleRestartNight = useCallback(() => {
    if (engineRef.current.outcome === 'chapter_clear') {
      handleStartChapter();
      return;
    }
    launchNightCombat(dayNumber, { quickArena: lastQuickArena });
  }, [dayNumber, handleStartChapter, lastQuickArena, launchNightCombat]);

  const handleReturnTitle = useCallback(() => {
    inputRef.current.clearAll();
    engineRef.current.initArena(selectedChar);
    engineRef.current.phase = 'title';
    syncBodyState('title');
    setHud(engineRef.current.getHudSnapshot());
  }, [selectedChar, syncBodyState]);

  const handleEnterMorningPrep = useCallback(
    (wonBoss: boolean) => {
      const engine = engineRef.current;
      setUnlockedGearIds([...engine.unlockedGearIds]);
      setEquippedGearBySlot({ ...engine.equippedGearBySlot });
      setConsumables({ ...engine.consumables });
      setDiscoveredClues([...engine.discoveredClues]);
      setCraftingMaterials({ ...engine.craftingMaterials });
      setRescuedClassmates(engine.rescuedClassmates);
      setUnlockedBossIds([...engine.unlockedBossIds]);

      const nextDefeated = REGIONAL_BOSS_IDS.filter((id) => engine.bosses[id]?.defeated);
      setDefeatedBossIds(nextDefeated);
      saveNightProgress(nextDefeated, engine.unlockedBossIds);

      setNightCleared(dayNumber);
      setWasBossVictory(wonBoss);

      const openedCages = new Set<PetId>(['valord']);
      for (const it of engine.interactables) {
        if (it.kind === 'cage' && it.opened && it.cagePets) {
          for (const p of it.cagePets) openedCages.add(p);
        }
      }
      if (nextDefeated.length >= 1) openedCages.add('esme');
      if (nextDefeated.length >= 3) openedCages.add('tristan');
      if (nextDefeated.length >= 5) openedCages.add('aurel');
      if (nextDefeated.length >= 8) openedCages.add('skyla');

      setUnlockedPets((prev) => Array.from(new Set([...prev, ...openedCages])));
      setScenePhase('morning_prep');
    },
    [dayNumber, setScenePhase],
  );

  // V9 Unlimited Day-Night cycles in Chapter 1
  const handleProceedFromMorning = useCallback(() => {
    setDayNumber(nightCleared + 1);
    setScenePhase('day');
  }, [nightCleared, setScenePhase]);

  const handleMorningCraft = useCallback(
    (recipeId: string) => {
      const recipe = CRAFT_RECIPES.find((r) => r.id === recipeId);
      if (!recipe) return;
      if (unlockedGearIds.includes(recipe.gearId)) return;
      if (rescuedClassmates < recipe.requiredRescued) return;
      for (const [mat, req] of Object.entries(recipe.materials) as [CraftingMaterialId, number][]) {
        if ((craftingMaterials[mat] ?? 0) < req) return;
      }
      const nextMats = { ...craftingMaterials };
      for (const [mat, req] of Object.entries(recipe.materials) as [CraftingMaterialId, number][]) {
        nextMats[mat] = (nextMats[mat] ?? 0) - req;
      }
      setCraftingMaterials(nextMats);
      setUnlockedGearIds((prev) => [...prev, recipe.gearId]);
      const item = GEAR_ITEMS[recipe.gearId];
      if (item) {
        setEquippedGearBySlot((prev) => ({ ...prev, [item.slot]: item.id }));
      }
      soundEngine.playHeal();
    },
    [craftingMaterials, rescuedClassmates, unlockedGearIds],
  );

  const handleToggleMute = useCallback(() => {
    soundEngine.muted = !soundEngine.muted;
    setHud(engineRef.current.getHudSnapshot());
  }, []);

  const handleToggleInventory = useCallback(() => {
    const engine = engineRef.current;
    if (engine.phase !== 'playing') return;
    engine.inventoryOpen = !engine.inventoryOpen;
    if (engine.inventoryOpen) engine.bigMapOpen = false;
    inputRef.current.clearAll();
    setHud(engine.getHudSnapshot());
    if (!engine.inventoryOpen) canvasRef.current?.focus();
  }, []);

  const handleToggleBigMap = useCallback(() => {
    const engine = engineRef.current;
    if (engine.phase !== 'playing' && engine.phase !== 'paused') return;
    engine.bigMapOpen = !engine.bigMapOpen;
    if (engine.bigMapOpen) engine.inventoryOpen = false;
    inputRef.current.clearAll();
    setHud(engine.getHudSnapshot());
    if (!engine.bigMapOpen && engine.phase === 'playing') canvasRef.current?.focus();
  }, []);

  const handleFinishNightEarly = useCallback(() => {
    const engine = engineRef.current;
    if (engine.phase !== 'playing' && engine.phase !== 'paused') return;
    engine.finishNightEarly();
    inputRef.current.clearAll();
    syncBodyState(engine.phase);
    setHud(engine.getHudSnapshot());
  }, [syncBodyState]);

  const handlersRef = useRef({ handleStartChapter, handlePause, handleToggleMute, handleToggleBigMap });
  handlersRef.current = { handleStartChapter, handlePause, handleToggleMute, handleToggleBigMap };

  useEffect(() => {
    syncBodyState(engineRef.current.phase);
  }, [syncBodyState]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const phase = engineRef.current.phase;
      if (phase === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handlersRef.current.handleStartChapter();
        return;
      }
      if ((phase === 'playing' || phase === 'paused') && (e.code === 'Escape' || e.code === 'KeyP')) {
        e.preventDefault();
        handlersRef.current.handlePause();
        return;
      }
      if (phase === 'paused' && e.code === 'KeyM') {
        e.preventDefault();
        handlersRef.current.handleToggleBigMap();
        return;
      }
      if (e.code === 'KeyU' && (phase === 'playing' || phase === 'paused')) {
        handlersRef.current.handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const input = inputRef.current;
    input.attach(canvas);

    let transform = computeViewportTransform(container.clientWidth || 1280, container.clientHeight || 760);

    const resize = () => {
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(240, container.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      transform = computeViewportTransform(w, h);
      input.setTransform(transform);
      renderArena(ctx, engineRef.current, transform, performance.now() / 1000);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    let lastTs = performance.now();
    let hudTimer = 0;
    let renderTimer = 0;
    let lastPhase = engineRef.current.phase;
    let wasModalBlocking = false;
    let dirtyRender = true;

    const loop = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;

      const engine = engineRef.current;
      const modalBlocking = engine.inventoryOpen || engine.bigMapOpen;
      if (engine.phase === 'playing') {
        engine.step(rawDt, input);
        if (!modalBlocking) {
          dirtyRender = true;
        }
      }

      if (engine.phase !== lastPhase || modalBlocking !== wasModalBlocking) {
        lastPhase = engine.phase;
        wasModalBlocking = modalBlocking;
        document.body.dataset.state = engine.phase;
        setHud(engine.getHudSnapshot());
        dirtyRender = engine.phase !== 'day';
      } else if (engine.phase === 'playing' && !modalBlocking) {
        hudTimer += Math.min(rawDt, 0.05);
        if (hudTimer >= 0.1) {
          hudTimer = 0;
          setHud(engine.getHudSnapshot());
        }
      }

      renderTimer += Math.min(rawDt, 0.05);
      if (dirtyRender && engine.phase !== 'day' && (engine.phase !== 'playing' || modalBlocking || renderTimer >= 0.028)) {
        renderTimer = 0;
        renderArena(ctx, engine, transform, now / 1000);
        if (engine.phase !== 'playing' || modalBlocking) {
          dirtyRender = false;
        }
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      input.detach();
    };
  }, []);

  const currentFloorGeom = FLOOR_LAYOUTS[hud.currentFloor] ?? FLOOR_LAYOUTS.F1;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#07090e]">
      <div ref={containerRef} className="absolute inset-0">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          data-testid="arena-canvas"
          data-floor={hud.currentFloor}
          data-room={hud.currentRoomName}
          data-player-x={Math.round(hud.playerNormX * currentFloorGeom.width)}
          data-player-y={Math.round(hud.playerNormY * currentFloorGeom.height)}
          className="block w-full h-full outline-none cursor-crosshair"
        />
      </div>

      {hud.phase === 'title' && (
        <TitleSelectScreen
          selectedId={selectedChar}
          onSelect={handleSelectChar}
          onStartChapter={handleStartChapter}
          onQuickTestArena={handleQuickTestArena}
        />
      )}

      {hud.phase === 'prologue' && (
        <PrologueScene
          characterId={selectedChar}
          onComplete={() => {
            setDayNumber(1);
            setScenePhase('day');
          }}
        />
      )}

      {hud.phase === 'day' && (
        <DaySchoolScene
          key={dayNumber}
          dayNumber={dayNumber}
          initialUnlockedBossIds={unlockedBossIds}
          rescuedClassmates={rescuedClassmates}
          characterId={selectedChar}
          characterName={hud.characterName}
          unlockedPets={unlockedPets}
          onDiscoverClue={(cid) =>
            setDiscoveredClues((prev) => (prev.includes(cid) ? prev : [...prev, cid]))
          }
          onFinishDay={(bonus) => {
            if (bonus.craftedGearId) {
              const gid = bonus.craftedGearId;
              setUnlockedGearIds((prev) => (prev.includes(gid) ? prev : [...prev, gid]));
              setEquippedGearBySlot((prev) => (prev.armor ? prev : { ...prev, armor: gid }));
            }
            if (bonus.bonusConsumables) {
              setConsumables((prev) => ({
                milk_box: prev.milk_box + (bonus.bonusConsumables?.milk_box ?? 0),
                mint_candy: prev.mint_candy + (bonus.bonusConsumables?.mint_candy ?? 0),
                peace_charm: prev.peace_charm + (bonus.bonusConsumables?.peace_charm ?? 0),
                broken_hourglass: prev.broken_hourglass + (bonus.bonusConsumables?.broken_hourglass ?? 0),
              }));
            }
            if (bonus.unlockedBossIds && bonus.unlockedBossIds.length > 0) {
              setUnlockedBossIds((prev) => {
                const next = Array.from(new Set([...prev, ...bonus.unlockedBossIds!]));
                saveNightProgress(defeatedBossIds, next);
                return next;
              });
            }
            if (bonus.bonusMaterials) {
              setCraftingMaterials((prev) => ({
                ruler_shard: prev.ruler_shard + (bonus.bonusMaterials?.ruler_shard ?? 0),
                compass_part: prev.compass_part + (bonus.bonusMaterials?.compass_part ?? 0),
                wire_coil: prev.wire_coil + (bonus.bonusMaterials?.wire_coil ?? 0),
                textbook_page: prev.textbook_page + (bonus.bonusMaterials?.textbook_page ?? 0),
              }));
            }
            setDayBonus(bonus);
            setScenePhase('evening');
          }}
        />
      )}

      {hud.phase === 'evening' && (
        <EveningHomeScene
          nightNumber={dayNumber}
          characterName={hud.characterName}
          petSlots={petSlots}
          dayBonus={dayBonus}
          defeatedBossIds={defeatedBossIds}
          unlockedBossIds={unlockedBossIds}
          rescuedClassmates={rescuedClassmates}
          onEnterNight={() => launchNightCombat(dayNumber, { quickArena: false })}
        />
      )}

      {hud.phase === 'morning_prep' && (
        <MorningPrepScene
          nightCleared={nightCleared}
          wasBossVictory={wasBossVictory}
          characterId={selectedChar}
          unlockedPets={unlockedPets}
          unlockedGearIds={unlockedGearIds}
          discoveredClues={discoveredClues}
          petSlots={petSlots}
          equippedGearBySlot={equippedGearBySlot}
          defeatedBossIds={defeatedBossIds}
          unlockedBossIds={unlockedBossIds}
          rescuedClassmates={rescuedClassmates}
          craftingMaterials={craftingMaterials}
          onSelectCharacter={setSelectedChar}
          onChangePetSlots={setPetSlots}
          onChangeGearSlot={(slot, gid) =>
            setEquippedGearBySlot((prev) => ({ ...prev, [slot]: gid }))
          }
          onCraftRecipe={handleMorningCraft}
          onProceedNextDay={handleProceedFromMorning}
          onReplayNight={() => launchNightCombat(nightCleared, { quickArena: true })}
        />
      )}

      {(hud.phase === 'playing' || hud.phase === 'paused') && (
        <GameHud
          hud={hud}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onRestart={handleRestartNight}
          onToggleInventory={handleToggleInventory}
          onToggleBigMap={handleToggleBigMap}
          onFinishNightEarly={handleFinishNightEarly}
        />
      )}

      {(hud.phase === 'playing' || hud.phase === 'paused') && hud.bigMapOpen && (() => {
        const px = hud.playerNormX * hud.floorW;
        const py = hud.playerNormY * hud.floorH;
        const bossList: BigMapMarker[] = hud.bossMarkers.map((bm) => ({
          id: `boss_${bm.id}`,
          floor: bm.floor,
          label: bm.name,
          x: bm.x,
          y: bm.y,
          kind: 'boss',
          defeated: bm.defeated,
          sealedByDay: bm.sealedByDay,
          sealHint: `${bm.tierLabel}${bm.sealHint ? ` · ${bm.sealHint}` : ''}`,
        }));
        const chestList: BigMapMarker[] = engineRef.current.interactables
          .filter(
            (it) =>
              !it.opened &&
              (it.kind === 'chest_locked' ||
                it.kind === 'chest_mystic' ||
                it.kind === 'cage' ||
                it.kind === 'breaker_box' ||
                it.kind === 'boss_seal_lock' ||
                it.kind === 'principal_seal'),
          )
          .map((it) => ({
            id: it.id,
            floor: it.floor,
            label: it.label,
            x: it.x,
            y: it.y,
            kind: 'chest',
          }));
        const threatList: BigMapMarker[] = engineRef.current.enemies
          .filter((e) => e.hp > 0 && (e.archetype === 'dark_supervisor' || e.archetype === 'stair_sentinel'))
          .map((e) => ({
            id: `threat_${e.id}`,
            floor: e.floor,
            label: e.name,
            x: e.x,
            y: e.y,
            kind: 'threat',
          }));
        const keyList: BigMapMarker[] =
          hud.finaleStage === 'chase'
            ? engineRef.current.finaleKeys
                .filter((k) => !k.collected)
                .map((k) => ({ id: k.id, floor: k.floor, label: k.label, x: k.x, y: k.y, kind: 'key' }))
            : [];
        const openBosses = hud.bossMarkers.filter((b) => !b.defeated && !b.sealedByDay);
        let objectiveMarker: BigMapMarker | null = null;
        if (hud.finaleStage === 'escape_run') {
          const gate = ALL_ROOM_CENTERS.F1_03;
          objectiveMarker = {
            id: 'obj_escape_gate',
            floor: 'F1',
            label: 'Cổng Chính F1_03 (Thoát Trường)',
            x: gate.x,
            y: gate.y,
            kind: 'objective',
          };
        } else if (hud.finaleStage === 'portal') {
          const f3_02 = ALL_ROOM_CENTERS.F3_02;
          objectiveMarker = {
            id: 'obj_void_portal',
            floor: 'F3',
            label: 'Khe Nứt VOID_01 (F3_01–F3_02)',
            x: f3_02.x - 160,
            y: f3_02.y,
            kind: 'objective',
          };
        } else if (hud.finaleStage === 'chase') {
          const firstKey = engineRef.current.finaleKeys.find((k) => !k.collected);
          if (firstKey) {
            objectiveMarker = {
              id: 'obj_key',
              floor: firstKey.floor,
              label: firstKey.label,
              x: firstKey.x,
              y: firstKey.y,
              kind: 'objective',
            };
          }
        } else if (!hud.hallwayPowerOn) {
          const f1_08 = ALL_ROOM_CENTERS.F1_08;
          objectiveMarker = {
            id: 'obj_breaker',
            floor: 'F1',
            label: 'Bật Cầu Dao Tổng (F1_08)',
            x: f1_08.x,
            y: f1_08.y,
            kind: 'objective',
          };
        } else if (openBosses.length > 0) {
          const onSameFloor = openBosses.filter((b) => b.floor === hud.currentFloor);
          const pool = onSameFloor.length > 0 ? onSameFloor : openBosses;
          const nearest = [...pool].sort(
            (a, b) => Math.hypot(a.x - px, a.y - py) - Math.hypot(b.x - px, b.y - py),
          )[0];
          objectiveMarker = {
            id: 'obj_boss',
            floor: nearest.floor,
            label: `Mục tiêu: ${nearest.name}`,
            x: nearest.x,
            y: nearest.y,
            kind: 'objective',
          };
        }
        const markers: BigMapMarker[] = [
          ...chestList,
          ...threatList,
          ...keyList,
          ...bossList,
          ...(objectiveMarker ? [objectiveMarker] : []),
        ];
        return (
          <BigMapModal
            open={hud.bigMapOpen}
            isDaytime={false}
            currentFloor={hud.currentFloor}
            playerX={px}
            playerY={py}
            currentRoomName={hud.currentRoomName}
            markers={markers}
            onClose={handleToggleBigMap}
          />
        );
      })()}

      <NightMinigameModal
        minigame={hud.activeNightMinigame}
        onResolve={(success, note) => {
          engineRef.current.resolveNightMinigame(success, note);
          setHud(engineRef.current.getHudSnapshot());
          canvasRef.current?.focus();
        }}
      />

      <InventoryModal
        hud={hud}
        onClose={handleToggleInventory}
        onEquipGear={(slot, gid) => {
          engineRef.current.equipGear(slot, gid);
          setEquippedGearBySlot({ ...engineRef.current.equippedGearBySlot });
          setHud(engineRef.current.getHudSnapshot());
        }}
        onUseConsumable={(cid) => {
          engineRef.current.useConsumable(cid);
          setConsumables({ ...engineRef.current.consumables });
          setHud(engineRef.current.getHudSnapshot());
        }}
        onCraftRecipe={(recipeId) => {
          if (engineRef.current.craftRecipe(recipeId)) {
            setUnlockedGearIds([...engineRef.current.unlockedGearIds]);
            setEquippedGearBySlot({ ...engineRef.current.equippedGearBySlot });
            setCraftingMaterials({ ...engineRef.current.craftingMaterials });
            setHud(engineRef.current.getHudSnapshot());
          }
        }}
        onSwitchCharacter={(charId) => {
          if (engineRef.current.switchCharacterInSafeZone(charId)) {
            setSelectedChar(charId);
            setHud(engineRef.current.getHudSnapshot());
          }
        }}
      />

      <StatusModal
        hud={hud}
        onResume={handlePause}
        onRestart={handleRestartNight}
        onReturnTitle={handleReturnTitle}
        onEnterMorningPrep={handleEnterMorningPrep}
      />
    </div>
  );
}
