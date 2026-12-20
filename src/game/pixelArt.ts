import type { BossArchetypeStyle, CharacterId, EnemyArchetypeId, PetId } from './types';

type Palette = Record<string, string>;

function bakeGrid(rows: string[], palette: Palette): HTMLCanvasElement {
  const h = rows.length;
  const w = rows[0].length;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.' || !palette[ch]) continue;
      ctx.fillStyle = palette[ch];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return c;
}

function bakeWhiteMask(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

export interface SpritePair {
  f0: HTMLCanvasElement;
  f1: HTMLCanvasElement;
  flash0: HTMLCanvasElement;
}

class PixelSpriteAtlas {
  private baked = false;
  public characters: Record<CharacterId, SpritePair> = {} as Record<CharacterId, SpritePair>;
  public pets: Record<PetId, HTMLCanvasElement> = {} as Record<PetId, HTMLCanvasElement>;
  public enemies: Record<EnemyArchetypeId, SpritePair> = {} as Record<EnemyArchetypeId, SpritePair>;
  public bossP1!: SpritePair;
  public bossP2!: SpritePair;
  public bossPE!: SpritePair;
  public bossScience!: SpritePair;
  public bossArt!: SpritePair;
  public bossTech!: SpritePair;
  public bossHistory!: SpritePair;
  public bossLit!: SpritePair;
  public bossEng!: SpritePair;
  public bossIT!: SpritePair;
  public deskTile!: HTMLCanvasElement;
  public bookshelfTile!: HTMLCanvasElement;
  public lockerClosed!: HTMLCanvasElement;
  public lockerOpen!: HTMLCanvasElement;
  public chestLocked!: HTMLCanvasElement;
  public chestMystic!: HTMLCanvasElement;
  public chestOpen!: HTMLCanvasElement;
  public medCabinet!: HTMLCanvasElement;
  public medCabinetOpen!: HTMLCanvasElement;
  public clueSpot!: HTMLCanvasElement;
  public cageClosed!: HTMLCanvasElement;
  public cageOpen!: HTMLCanvasElement;
  public canteenFridge!: HTMLCanvasElement;
  public breakerOff!: HTMLCanvasElement;
  public breakerOn!: HTMLCanvasElement;
  public loungeTea!: HTMLCanvasElement;
  public techTerminal!: HTMLCanvasElement;
  public patrolRedStar!: HTMLCanvasElement;
  public patrolSupervisor!: HTMLCanvasElement;
  public dayNpc!: HTMLCanvasElement;
  public floorTile!: HTMLCanvasElement;
  public floorYardTile!: HTMLCanvasElement;
  public floorCanteenTile!: HTMLCanvasElement;
  public floorElectricTile!: HTMLCanvasElement;
  public floorOfficeTile!: HTMLCanvasElement;
  public floorLoungeTile!: HTMLCanvasElement;
  public floorLibraryTile!: HTMLCanvasElement;
  public floorTechTile!: HTMLCanvasElement;
  public floorWcTile!: HTMLCanvasElement;
  public floorMathTile!: HTMLCanvasElement;
  public floorPeTile!: HTMLCanvasElement;
  public floorScienceTile!: HTMLCanvasElement;
  public floorArtTile!: HTMLCanvasElement;
  public floorBasementTile!: HTMLCanvasElement;
  public floorRoofTile!: HTMLCanvasElement;
  public fogMask!: HTMLCanvasElement;

  public getBossSprite(style: BossArchetypeStyle, phase: 1 | 2): SpritePair {
    if (phase === 2 && style === 'mirror') return this.bossP2;
    switch (style) {
      case 'brute': return this.bossPE;
      case 'electric': return this.bossIT;
      case 'toxic': return this.bossScience;
      case 'trapper': return this.bossHistory;
      case 'caster': return this.bossLit;
      case 'acoustic': return this.bossArt;
      case 'mirror': return this.bossP2;
      case 'sentinel': return this.bossTech;
      default: return this.bossP1;
    }
  }

  public getCharacter(id: CharacterId, frame: 0 | 1 | number = 0): HTMLCanvasElement {
    this.ensureBaked();
    const pair = this.characters[id] ?? this.characters.serena;
    return frame % 2 === 1 ? pair.f1 : pair.f0;
  }

  public getPet(id: PetId): HTMLCanvasElement {
    this.ensureBaked();
    return this.pets[id] ?? this.pets.valord;
  }

  public getEnemy(id: EnemyArchetypeId, frame: 0 | 1 | number = 0, flash = false): HTMLCanvasElement {
    this.ensureBaked();
    const pair = this.enemies[id] ?? this.enemies.zombie;
    if (flash) return pair.flash0;
    return frame % 2 === 1 ? pair.f1 : pair.f0;
  }

  public ensureBaked() {
    if (this.baked || typeof document === 'undefined') return;
    this.baked = true;

    // 1. Playable Characters (16x16 detailed chibi pixel art)
    const serenaPal: Palette = {
      O: '#1e1b2e',
      H: '#ea580c',
      h: '#fdba74',
      S: '#fde68a',
      E: '#1e293b',
      U: '#f8fafc',
      J: '#f97316',
      W: '#ef4444',
      K: '#1e293b',
      B: '#9a3412',
    };
    const serena0 = [
      '....OOOOOO......',
      '...OHHHHHHO.....',
      '..OHhHHHHHHHO...',
      '..OHHSSSSSHHO...',
      '..OHSEESSESHO...',
      '...OSSSSSSSO....',
      '...OJJUUUJJO....',
      '..OWJUUUUUJWO...',
      '..OWJJUUUJJWO...',
      '...OKKKKKKKO....',
      '...OKKKKKKKO....',
      '....OO..OOO.....',
      '....OSS.SSO.....',
      '....OBB.OBB.....',
      '....OOO.OOO.....',
      '................',
    ];
    const serena1 = [
      '....OOOOOO......',
      '...OHhHHHHHO....',
      '..OHHHHHHHHHO...',
      '..OHHSSSSSHHO...',
      '..OHSEESSESHO...',
      '...OSSSSSSSO....',
      '..OWJJUUUJJWO...',
      '..OWJUUUUUJWO...',
      '...OJJUUUJJO....',
      '...OKKKKKKKO....',
      '....OKKKKKO.....',
      '...OSSO.OSSO....',
      '...OBBO.OBBO....',
      '...OOOO.OOOO....',
      '................',
      '................',
    ];
    const sf0 = bakeGrid(serena0, serenaPal);
    this.characters.serena = { f0: sf0, f1: bakeGrid(serena1, serenaPal), flash0: bakeWhiteMask(sf0) };

    const beliaPal: Palette = {
      O: '#1e1b2e',
      H: '#9333ea',
      h: '#e9d5ff',
      S: '#fef3c7',
      E: '#312e81',
      U: '#f5f3ff',
      J: '#7e22ce',
      F: '#f0abfc',
      K: '#3b0764',
      B: '#4c1d95',
    };
    const belia0 = [
      '...OOOOOOOO.....',
      '..OHhHHHHhHO....',
      '.OHHSSSSSSHHO...',
      '.OHHSEESSEHHO...',
      '.OH.OSSSSO.HO...',
      '.OO.OJJJJO.OO...',
      '...OJUUUUJO.OF..',
      '..OJJUUUUJJOFFO.',
      '...OKKKKKKO.OO..',
      '...OKKKKKKO.....',
      '....OSSSSO......',
      '....OB..BO......',
      '....OO..OO......',
      '................',
      '................',
      '................',
    ];
    const belia1 = [
      '...OOOOOOOO.....',
      '..OHHHHHHhHO....',
      '.OHHSSSSSSHHO...',
      '.OHHSEESSEHHO...',
      '.OH.OSSSSO.HO...',
      '.OO.OJJJJO.OO...',
      '..OJJUUUUJJOOF..',
      '...OJUUUUJOFFFO.',
      '...OKKKKKKO.OO..',
      '....OKKKKO......',
      '...OSS..SSO.....',
      '...OBO..OBO.....',
      '...OOO..OOO.....',
      '................',
      '................',
      '................',
    ];
    const bf0 = bakeGrid(belia0, beliaPal);
    this.characters.belia = { f0: bf0, f1: bakeGrid(belia1, beliaPal), flash0: bakeWhiteMask(bf0) };

    const floraPal: Palette = {
      O: '#0f172a',
      H: '#059669',
      h: '#6ee7b7',
      S: '#fde68a',
      E: '#064e3b',
      G: '#e2e8f0',
      U: '#ecfdf5',
      J: '#10b981',
      P: '#34d399',
      N: '#fbbf24',
      K: '#065f46',
      B: '#1e293b',
    };
    const flora0 = [
      '....OOOOOO......',
      '...OHhHHHHO.....',
      '..OHHHHHHHHO....',
      '..OHSSSSSSHO....',
      '..OHOGGOGGHO....',
      '...OSSSSSSSO..O.',
      '...OJJUUUJJO.ON.',
      '..OJJUUUUUJJOPO.',
      '..OJJUUUUUJJPO..',
      '...OKKKKKKKOO...',
      '...OKKKKKKKO....',
      '....OSS.SSO.....',
      '....OBB.OBB.....',
      '....OOO.OOO.....',
      '................',
      '................',
    ];
    const flora1 = [
      '....OOOOOO......',
      '...OHHHHHhO.....',
      '..OHHHHHHHHO....',
      '..OHSSSSSSHO....',
      '..OHOGGOGGHO....',
      '...OSSSSSSSO..O.',
      '..OJJUUUUUJJOON.',
      '..OJJUUUUUJJPO..',
      '...OJJUUUJJOO...',
      '...OKKKKKKKO....',
      '....OKKKKKO.....',
      '...OSS..SSO.....',
      '...OBO..OBO.....',
      '...OOO..OOO.....',
      '................',
      '................',
    ];
    const ff0 = bakeGrid(flora0, floraPal);
    this.characters.flora = { f0: ff0, f1: bakeGrid(flora1, floraPal), flash0: bakeWhiteMask(ff0) };

    const benevPal: Palette = {
      O: '#0f172a',
      H: '#475569',
      h: '#94a3b8',
      S: '#fed7aa',
      E: '#1e293b',
      U: '#fefce8',
      J: '#ca8a04',
      A: '#facc15',
      R: '#d97706',
      K: '#1e293b',
      B: '#0f172a',
    };
    const benev0 = [
      '....OOOOOO......',
      '...OHhHHHHO.....',
      '...OHHHHHHO.....',
      '...OSSSSSSO.....',
      '...OSEESESO.....',
      '...OSSSSSSO..OR.',
      '..OJJJUUJJJOORO.',
      '.OAAJJUUJJJJRO..',
      '.OJJJJUUJJJJO...',
      '..OKKKKKKKKO....',
      '..OKKKKKKKKO....',
      '...OSS..SSO.....',
      '...OBB..OBB.....',
      '...OOO..OOO.....',
      '................',
      '................',
    ];
    const benev1 = [
      '....OOOOOO......',
      '...OHHHHHhO.....',
      '...OHHHHHHO.....',
      '...OSSSSSSO.....',
      '...OSEESESO.....',
      '...OSSSSSSO..OR.',
      '.OAAJJUUJJJOORO.',
      '.OJJJJUUJJJJRO..',
      '..OJJJUUJJJJO...',
      '..OKKKKKKKKO....',
      '...OKKKKKKO.....',
      '..OSS....SSO....',
      '..OBO....OBO....',
      '..OOO....OOO....',
      '................',
      '................',
    ];
    const bnf0 = bakeGrid(benev0, benevPal);
    this.characters.benev = { f0: bnf0, f1: bakeGrid(benev1, benevPal), flash0: bakeWhiteMask(bnf0) };

    const felixPal: Palette = {
      O: '#0f172a',
      H: '#0891b2',
      h: '#67e8f9',
      S: '#fef3c7',
      E: '#0e7490',
      U: '#ecfeff',
      J: '#06b6d4',
      C: '#22d3ee',
      Y: '#fde047',
      K: '#164e63',
      B: '#0f172a',
    };
    const felix0 = [
      '...OOOOOOOO.....',
      '..OhHHHHHHHO....',
      '.OHHSSSSSSHHO...',
      '.OHHSEESSEHHO...',
      '.OHHOSSSSOHHO...',
      '..OOJUUUUJOO....',
      '...OJJUUUJJO.OC.',
      '..OJJUUUUUJJOYO.',
      '...OJJUUUJJO.OO.',
      '...OKKKKKKKO....',
      '....OKKKKKO.....',
      '....OSS.SSO.....',
      '....OBB.OBB.....',
      '....OOO.OOO.....',
      '................',
      '................',
    ];
    const felix1 = [
      '...OOOOOOOO.....',
      '..OHHHHHHhHO....',
      '.OHHSSSSSSHHO...',
      '.OHHSEESSEHHO...',
      '.OHHOSSSSOHHO...',
      '..OOJUUUUJOO.OC.',
      '...OJJUUUJJOOYO.',
      '..OJJUUUUUJJO.O.',
      '...OJJUUUJJO....',
      '...OKKKKKKKO....',
      '....OKKKKKO.....',
      '...OSS..SSO.....',
      '...OBO..OBO.....',
      '...OOO..OOO.....',
      '................',
      '................',
    ];
    const fxf0 = bakeGrid(felix0, felixPal);
    this.characters.felix = { f0: fxf0, f1: bakeGrid(felix1, felixPal), flash0: bakeWhiteMask(fxf0) };

    // 2. Pets (12x10 cute chibi pixel sprites)
    const petBaseRows = [
      '...OOOOOO...',
      '..OBBBBBBO..',
      '.OBSSSSSSBO.',
      '.OBSEESESBO.',
      '.OBSSSSSSBO.',
      '..OOCCCCOO..',
      '..OCCWWCCO..',
      '...OCCCCO...',
      '...OO..OO...',
      '............',
    ];
    const makePet = (main: string, hi: string, eye: string) =>
      bakeGrid(petBaseRows, { O: '#0f172a', B: main, C: hi, S: '#fef3c7', E: eye, W: '#ffffff' });
    this.pets.valord = makePet('#0284c7', '#38bdf8', '#0f172a');
    this.pets.esme = makePet('#e11d48', '#fb7185', '#4c0519');
    this.pets.tristan = makePet('#475569', '#cbd5e1', '#0f172a');
    this.pets.aurel = makePet('#9f1239', '#f43f5e', '#fde047');
    this.pets.skyla = makePet('#0d9488', '#2dd4bf', '#042f2e');

    // 3. Enemies (8 V9 Night Archetypes)
    const zombiePal: Palette = { O: '#090d14', H: '#334155', S: '#bbf7d0', E: '#ef4444', U: '#475569', B: '#1e293b' };
    const z0 = [
      '....OOOOOO......',
      '...OHHHHHHO.....',
      '..OHSSSSSSHO....',
      '..OHSEESESHO....',
      '...OSSSSSSO.....',
      '..OOUUUUUUOO....',
      '.OSSOOUUOOSSO...',
      '.OO.OUUUUO.OO...',
      '....OUUUUO......',
      '....OB..BO......',
      '....OB..BO......',
      '....OO..OO......',
    ];
    const z1 = [
      '....OOOOOO......',
      '...OHHHHHHO.....',
      '..OHSSSSSSHO....',
      '..OHSEESESHO....',
      '...OSSSSSSO.....',
      '..OOUUUUUUOO....',
      '..OSSOOUUOSSO...',
      '...OOOUUUUOO....',
      '....OUUUUO......',
      '...OBO..OBO.....',
      '...OBO..OBO.....',
      '...OOO..OOO.....',
    ];
    const zf0 = bakeGrid(z0, zombiePal);
    this.enemies.zombie = { f0: zf0, f1: bakeGrid(z1, zombiePal), flash0: bakeWhiteMask(zf0) };

    const prefectPal: Palette = { O: '#090d14', H: '#1e293b', S: '#fde68a', E: '#f43f5e', U: '#991b1b', B: '#450a0a', R: '#fb7185' };
    const pf0 = bakeGrid(z0, prefectPal);
    this.enemies.mutated_prefect = { f0: pf0, f1: bakeGrid(z1, prefectPal), flash0: bakeWhiteMask(pf0) };

    const supPal: Palette = { O: '#05070b', H: '#1e1b4b', S: '#fda4af', E: '#fb7185', U: '#4c0519', A: '#f43f5e' };
    const charger0 = [
      '...OOOOOOOO.....',
      '..OHHHHHHHHO....',
      '..OHSSSSSSHO....',
      '..OHSEESESHO....',
      '...OSSSSSSO.....',
      '.OOOUUUUUUOOO...',
      'OAAUUUUUUUUAAO..',
      'O..OUUUUUUO..O..',
      '...OUUUUUUO.....',
      '...OUU..UUO.....',
      '...OOO..OOO.....',
      '................',
    ];
    const dsf0 = bakeGrid(charger0, supPal);
    this.enemies.dark_supervisor = { f0: dsf0, f1: dsf0, flash0: bakeWhiteMask(dsf0) };

    const wraithPal: Palette = { O: '#090d14', H: '#475569', S: '#f8fafc', E: '#38bdf8', U: '#cbd5e1', B: '#64748b' };
    const wf0 = bakeGrid(z0, wraithPal);
    this.enemies.chalk_wraith = { f0: wf0, f1: bakeGrid(z1, wraithPal), flash0: bakeWhiteMask(wf0) };

    const autoPal: Palette = { O: '#0f172a', H: '#78350f', S: '#fb923c', E: '#facc15', U: '#475569', A: '#f97316' };
    const af0 = bakeGrid(charger0, autoPal);
    this.enemies.automaton = { f0: af0, f1: af0, flash0: bakeWhiteMask(af0) };

    const slimeRows = [
      '.....OOOOOO.....',
      '...OOGGGGGGOO...',
      '..OGGGGGGGGGGO..',
      '.OGGLLGGGGGGGO..',
      '.OGGEEGGGGEEGO..',
      '.OGGGGGGGGGGGGO.',
      '.OGGGGGGGGGGGGO.',
      '..OOGGGGGGGGOO..',
      '...OOOOOOOOOO...',
      '................',
    ];
    const slimePal: Palette = { O: '#052e16', G: '#84cc16', L: '#d9f99d', E: '#fef08a' };
    const slf0 = bakeGrid(slimeRows, slimePal);
    this.enemies.acid_slime = { f0: slf0, f1: slf0, flash0: bakeWhiteMask(slf0) };

    const grimPal: Palette = { O: '#090d14', H: '#4c1d95', S: '#e9d5ff', E: '#c084fc', U: '#7e22ce', B: '#3b0764' };
    const gf0 = bakeGrid(z0, grimPal);
    this.enemies.grimoire = { f0: gf0, f1: bakeGrid(z1, grimPal), flash0: bakeWhiteMask(gf0) };

    const sentPal: Palette = { O: '#090d14', H: '#0369a1', S: '#7dd3fc', E: '#38bdf8', U: '#0f172a', A: '#22d3ee' };
    const stf0 = bakeGrid(charger0, sentPal);
    this.enemies.stair_sentinel = { f0: stf0, f1: stf0, flash0: bakeWhiteMask(stf0) };

    // 4. Boss 1: Giáo Viên Toán Học (24x24)
    const bossP1Pal: Palette = {
      O: '#090d14',
      H: '#1e293b',
      h: '#64748b',
      S: '#fde68a',
      G: '#f8fafc',
      E: '#b45309',
      U: '#f8fafc',
      T: '#dc2626',
      J: '#78350f',
      j: '#b45309',
      R: '#fbbf24',
    };
    const bossP1Rows = [
      '.......OOOOOOOOOO.......',
      '......OHhHHHHHHHHO......',
      '.....OHHHHHHHHHHHHO.....',
      '.....OHSSSSSSSSSSHO.....',
      '.....OHOGGGOGGOGGHO.....',
      '.....OHOEEEOEEOEEHO.....',
      '......OSSSSSSSSSSO......',
      '.......OSSSSSSSSO.......',
      '.....OOJJJUUTUUJJJOO....',
      '....OJJJJJUTTUJJJJJJO...',
      '...OJJJJJJUUTUJJJJJJJO..',
      '...OJJ.JJJUUUUJJJ.JJJO..',
      '...OSS.JJJJJJJJJJ.SSOR..',
      '...OO..JJJJJJJJJJ..ORR..',
      '.......OJJJJJJJJO..OR...',
      '.......OJJJOOJJJO..OR...',
      '.......OJJJO.OJJJO.O....',
      '.......OJJJO.OJJJO......',
      '.......OJJJO.OJJJO......',
      '.......OJJJO.OJJJO......',
      '.......OOOOO.OOOOO......',
      '........................',
      '........................',
      '........................',
    ];
    const bp1 = bakeGrid(bossP1Rows, bossP1Pal);
    this.bossP1 = { f0: bp1, f1: bp1, flash0: bakeWhiteMask(bp1) };

    const bossP2Pal: Palette = {
      ...bossP1Pal,
      J: '#7f1d1d',
      j: '#dc2626',
      E: '#ef4444',
      G: '#fecaca',
      R: '#f87171',
    };
    const bp2 = bakeGrid(bossP1Rows, bossP2Pal);
    this.bossP2 = { f0: bp2, f1: bp2, flash0: bakeWhiteMask(bp2) };

    // 5. Boss 2: Giáo Viên Thể Dục (24x24)
    const bossPEPal: Palette = {
      O: '#090d14',
      H: '#1e293b',
      B: '#ef4444', // headband
      S: '#fdba74',
      E: '#fef08a', // glowing fierce eyes
      W: '#cbd5e1', // silver whistle
      J: '#991b1b', // red tracksuit
      T: '#f8fafc', // white stripes
      P: '#1e293b',
      R: '#f97316', // volleyball / whistle lanyard
    };
    const bossPERows = [
      '.......OOOOOOOOOO.......',
      '......OHHHHHHHHHHO......',
      '.....OBBBBBBBBBBBBO.....',
      '.....OHSSSSSSSSSSHO.....',
      '.....OHSEEEOSEEESHO.....',
      '.....OHOOOOOOOOOOHO.....',
      '......OSSSSWWSSSSO......',
      '.......OSSSSSSSSO.......',
      '....OOOJJJTTTTJJJOOO....',
      '...OJJJJJJTTTTJJJJJJO...',
      '..OJJJTTJJTTTTJJTTJJJO..',
      '..OJJ.JJJJTTTTJJJJ.JJO..',
      '..OSS.JJJJJJJJJJJJ.SSO..',
      '..OO..OJJJJJJJJJJO..OO..',
      '......OJJJJOOJJJJO......',
      '......OPPPPOOPPPPO......',
      '......OPPPPO.OPPPPO.....',
      '......OPPPPO.OPPPPO.....',
      '......OTTTTO.OTTTTO.....',
      '......OOOOOO.OOOOOO.....',
      '........................',
      '........................',
      '........................',
      '........................',
    ];
    const bpe = bakeGrid(bossPERows, bossPEPal);
    this.bossPE = { f0: bpe, f1: bpe, flash0: bakeWhiteMask(bpe) };

    // 5b. Boss 3: Tổ KHTN (Lab Coat + Beaker + Goggles, 24x24)
    const bossSciPal: Palette = {
      ...bossP1Pal,
      H: '#0f766e',
      h: '#5eead4',
      G: '#38bdf8',
      E: '#06b6d4',
      J: '#e2e8f0',
      j: '#cbd5e1',
      T: '#10b981',
      R: '#22c55e',
    };
    const bsc = bakeGrid(bossP1Rows, bossSciPal);
    this.bossScience = { f0: bsc, f1: bsc, flash0: bakeWhiteMask(bsc) };

    // 5c. Boss 4: Tổ Nghệ Thuật (Beret + Paintbrush / Musical Aura, 24x24)
    const bossArtPal: Palette = {
      ...bossP1Pal,
      H: '#be185d',
      h: '#f472b6',
      G: '#fef08a',
      E: '#ec4899',
      J: '#4c1d95',
      j: '#7c3aed',
      T: '#f59e0b',
      R: '#f43f5e',
    };
    const bar = bakeGrid(bossP1Rows, bossArtPal);
    this.bossArt = { f0: bar, f1: bar, flash0: bakeWhiteMask(bar) };

    // 5d. Boss Công Nghệ (Hardhat + Wrench/Electric Teal-Amber)
    const bossTechPal: Palette = {
      ...bossP1Pal,
      H: '#d97706',
      h: '#fde047',
      G: '#38bdf8',
      E: '#facc15',
      J: '#334155',
      j: '#64748b',
      T: '#f59e0b',
      R: '#fb923c',
    };
    const btech = bakeGrid(bossP1Rows, bossTechPal);
    this.bossTech = { f0: btech, f1: btech, flash0: bakeWhiteMask(btech) };

    // 5e. Boss Sử – Địa (Bronze Historian)
    const bossHistPal: Palette = {
      ...bossP1Pal,
      H: '#92400e',
      h: '#fcd34d',
      G: '#fde68a',
      E: '#f59e0b',
      J: '#451a03',
      j: '#78350f',
      T: '#d97706',
      R: '#facc15',
    };
    const bhist = bakeGrid(bossP1Rows, bossHistPal);
    this.bossHistory = { f0: bhist, f1: bhist, flash0: bakeWhiteMask(bhist) };

    // 5f. Boss Ngữ Văn (Violet Phantom Ink)
    const bossLitPal: Palette = {
      ...bossP1Pal,
      H: '#581c87',
      h: '#d8b4fe',
      G: '#f3e8ff',
      E: '#c084fc',
      J: '#1e1b4b',
      j: '#312e81',
      T: '#a855f7',
      R: '#e9d5ff',
    };
    const blit = bakeGrid(bossP1Rows, bossLitPal);
    this.bossLit = { f0: blit, f1: blit, flash0: bakeWhiteMask(blit) };

    // 5g. Boss Tiếng Anh (Command Navy & Cyan)
    const bossEngPal: Palette = {
      ...bossP1Pal,
      H: '#0369a1',
      h: '#7dd3fc',
      G: '#f0f9ff',
      E: '#38bdf8',
      J: '#0f172a',
      j: '#1e3a8a',
      T: '#0284c7',
      R: '#7dd3fc',
    };
    const beng = bakeGrid(bossP1Rows, bossEngPal);
    this.bossEng = { f0: beng, f1: beng, flash0: bakeWhiteMask(beng) };

    // 5h. Boss Tin Học (Glitch Matrix Emerald/Crimson)
    const bossITPal: Palette = {
      ...bossP1Pal,
      H: '#059669',
      h: '#6ee7b7',
      G: '#f43f5e',
      E: '#10b981',
      J: '#090d14',
      j: '#064e3b',
      T: '#22d3ee',
      R: '#f43f5e',
    };
    const bit = bakeGrid(bossP1Rows, bossITPal);
    this.bossIT = { f0: bit, f1: bit, flash0: bakeWhiteMask(bit) };

    // 6. Classroom Wooden Desk & Props (16x16 / 24x11)
    const deskPal: Palette = {
      O: '#0f172a',
      W: '#78350f',
      w: '#92400e',
      L: '#b45309',
      B: '#e2e8f0',
      I: '#38bdf8',
    };
    const deskRows = [
      'OOOOOOOOOOOOOOOOOOOOOOOO',
      'OLLLLLLLLLLLLLLLLLLLLLLO',
      'OLwwwwwwBBBBBBwwwwwwwILO',
      'OLwwwwwBBBBBBBBwwwwwIILO',
      'OLwwwwwwwwwwwwwwwwwwwwLO',
      'OWWWWWWWWWWWWWWWWWWWWWWO',
      'OWWWWWWWWWWWWWWWWWWWWWWO',
      'OOOWWOOOOOOOOOOOOOOWWOOO',
      '..OWWO............OWWO..',
      '..OWWO............OWWO..',
      '..OOOO............OOOO..',
    ];
    this.deskTile = bakeGrid(deskRows, deskPal);

    this.bookshelfTile = bakeGrid(
      [
        'OOOOOOOOOOOOOOOOOOOOOOOO',
        'OWWWWWWWWWWWWWWWWWWWWWWO',
        'OWRRBBGGYYWRRBBGGYYWWBWO',
        'OWRRBBGGYYWRRBBGGYYWWBWO',
        'OWWWWWWWWWWWWWWWWWWWWWWO',
        'OWBBYYRRGGWBBYYRRGGWWYWO',
        'OWBBYYRRGGWBBYYRRGGWWYWO',
        'OWWWWWWWWWWWWWWWWWWWWWWO',
        'OOOOOOOOOOOOOOOOOOOOOOOO',
      ],
      { O: '#0f172a', W: '#713f12', R: '#ef4444', B: '#38bdf8', G: '#22c55e', Y: '#facc15' },
    );

    const lockerPal: Palette = {
      O: '#0f172a',
      M: '#475569',
      m: '#64748b',
      D: '#1e293b',
      H: '#94a3b8',
    };
    this.lockerClosed = bakeGrid(
      [
        '..OOOOOOOOOOOO..',
        '.OMMMMMMMMMMMMO.',
        '.OMmmmmmOmmmmMO.',
        '.OMmDDDDOmDDDMO.',
        '.OMmmmmHOmmmHMO.',
        '.OMmmmmmOmmmmMO.',
        '.OMmmmmmOmmmmMO.',
        '.OMmmmmmOmmmmMO.',
        '.OMmDDDDOmDDDMO.',
        '.OMmmmmmmmmmmMO.',
        '.OOOOOOOOOOOOOO.',
      ],
      lockerPal,
    );
    this.lockerOpen = bakeGrid(
      [
        '..OOOOOOOOOOOO..',
        '.ODDDDDDDDDDDDO.',
        '.ODmmmmmmmmmmDO.',
        '.ODmmmmmmmmmmDO.',
        '.ODmmmmmmmmmmDO.',
        '.ODmmmmmmmmmmDO.',
        '.OOOOOOOOOOOOOO.',
        '................',
        '................',
        '................',
        '................',
      ],
      lockerPal,
    );

    this.chestLocked = bakeGrid(
      [
        '..OOOOOOOOOOOO..',
        '.OLLLLLLLLLLLLO.',
        '.OLwwwwwwwwwwLO.',
        '.OGGGGGGGGGGGGO.',
        '.OwwwwGGGGwwwwO.',
        '.OwwwwGYYGwwwwO.',
        '.OwwwwGGGGwwwwO.',
        '.OWWWWWWWWWWWWO.',
        '.OOOOOOOOOOOOOO.',
      ],
      { O: '#090d14', L: '#b45309', w: '#92400e', W: '#78350f', G: '#94a3b8', Y: '#facc15' },
    );

    this.chestMystic = bakeGrid(
      [
        '..OOOOOOOOOOOO..',
        '.OPPPPPPPPPPPPO.',
        '.OPmmmmmmmmmmPO.',
        '.OCCCCCCCCCCCCO.',
        '.OmmmmCCCCmmmmO.',
        '.OmmmmCRRCmmmmO.',
        '.OmmmmCCCCmmmmO.',
        '.OPPPPPPPPPPPPO.',
        '..OOOOOOOOOOOO..',
      ],
      { O: '#090d14', P: '#4c1d95', m: '#7e22ce', C: '#a855f7', R: '#f43f5e' },
    );

    this.chestOpen = bakeGrid(
      [
        '..OOOOOOOOOOOO..',
        '.ODDDDDDDDDDDDO.',
        '.ODDDDDDDDDDDDO.',
        '.OLLLLLLLLLLLLO.',
        '.OWWWWWWWWWWWWO.',
        '.OOOOOOOOOOOOOO.',
      ],
      { O: '#090d14', D: '#1e293b', L: '#64748b', W: '#475569' },
    );

    this.medCabinet = bakeGrid(
      [
        '..OOOOOOOOOOOO..',
        '.OWWWWWWWWWWWWO.',
        '.OWWWWWRRWWWWWO.',
        '.OWWWWRRRRWWWWO.',
        '.OWWRRRRRRRRWO..',
        '.OWWWWRRRRWWWWO.',
        '.OWWWWWRRWWWWWO.',
        '.OWWWWWWWWWWWWO.',
        '..OOOOOOOOOOOO..',
      ],
      { O: '#0f172a', W: '#f8fafc', R: '#ef4444' },
    );
    this.medCabinetOpen = bakeGrid(
      [
        '..OOOOOOOOOOOO..',
        '.OSSSSSSSSSSSSO.',
        '.OSSDDDDDDDDSSO.',
        '.OSSDDDDDDDDSSO.',
        '.OSSSSSSSSSSSSO.',
        '..OOOOOOOOOOOO..',
      ],
      { O: '#0f172a', S: '#94a3b8', D: '#334155' },
    );

    this.clueSpot = bakeGrid(
      [
        '..OOOOOOOOOO..',
        '.OYYYYYYYYYYO.',
        '.OYWWWWWWWWYO.',
        '.OYWBBBBBBWYO.',
        '.OYWWWWWWWWYO.',
        '.OYWBBBWWWWYO.',
        '.OYWWWWWWWWYO.',
        '..OOOOOOOOOO..',
      ],
      { O: '#0f172a', Y: '#fbbf24', W: '#fefce8', B: '#475569' },
    );

    this.cageClosed = bakeGrid(
      [
        '..OOOOOOOOOOOOOO..',
        '.OGGGGGGGGGGGGGGO.',
        '.OG.G.G.G.G.G.GGO.',
        '.OG.G.G.G.G.G.GGO.',
        '.OG.S.G.S.G.S.GGO.',
        '.OG.G.G.G.G.G.GGO.',
        '.OGGGGGGGGGGGGGGO.',
        '..OOOOOOOOOOOOOO..',
      ],
      { O: '#0f172a', G: '#fbbf24', S: '#fef08a' },
    );
    this.cageOpen = bakeGrid(
      [
        '..OOOOOOOOOOOOOO..',
        '.OSSSSSSSSSSSSSSO.',
        '.OS............SO.',
        '.OSSSSSSSSSSSSSSO.',
        '..OOOOOOOOOOOOOO..',
      ],
      { O: '#0f172a', S: '#64748b' },
    );

    this.canteenFridge = bakeGrid(
      [
        '..OOOOOOOOOOOO..',
        '.OBBBBBBBBBBBBO.',
        '.OBWWWWWWWBWWBO.',
        '.OBWCCCCCCBWWBO.',
        '.OBWCCCCCCBHHBO.',
        '.OBWWWWWWWBWWBO.',
        '.OBBBBBBBBBBBBO.',
        '.OBBBBBBBBBBBBO.',
        '..OOOOOOOOOOOO..',
      ],
      { O: '#0f172a', B: '#0284c7', W: '#e0f2fe', C: '#7dd3fc', H: '#94a3b8' },
    );

    this.breakerOff = bakeGrid(
      [
        '..OOOOOOOOOO..',
        '.OSSSSSSSSSSO.',
        '.OSRRRRRRRWSO.',
        '.OSRROORRRWSO.',
        '.OSDDDOODDDSO.',
        '.OSYYYYYYYYSO.',
        '.OSSSSSSSSSSO.',
        '..OOOOOOOOOO..',
      ],
      { O: '#0f172a', S: '#475569', R: '#ef4444', D: '#1e293b', Y: '#eab308', W: '#94a3b8' },
    );

    this.breakerOn = bakeGrid(
      [
        '..OOOOOOOOOO..',
        '.OSSSSSSSSSSO.',
        '.OSGGGGGGGWSO.',
        '.OSGGOOGGGWSO.',
        '.OSDDDOODDDSO.',
        '.OSGGGGGGGGSO.',
        '.OSSSSSSSSSSO.',
        '..OOOOOOOOOO..',
      ],
      { O: '#0f172a', S: '#64748b', G: '#22c55e', D: '#1e293b', W: '#e2e8f0' },
    );

    this.loungeTea = bakeGrid(
      [
        '..OOOOOOOOOO..',
        '.OWWWWWWWWWWO.',
        '.OWCCHHHCCWWO.',
        '.OWCCCHCCCWWO.',
        '.OWWWWWWWWWWO.',
        '.OBBBBBBBBBBO.',
        '..OOOOOOOOOO..',
      ],
      { O: '#0f172a', W: '#92400e', C: '#e0f2fe', H: '#34d399', B: '#78350f' },
    );

    this.techTerminal = bakeGrid(
      [
        '..OOOOOOOOOO..',
        '.OSSSSSSSSSSO.',
        '.OSCCCCCCCCSO.',
        '.OSCCWWWWCCSO.',
        '.OSCCCCCCCCSO.',
        '.OSSSSSSSSSSO.',
        '...OO....OO...',
        '..OOOOOOOOOO..',
      ],
      { O: '#0f172a', S: '#475569', C: '#0284c7', W: '#7dd3fc' },
    );

    // Patrol & Daytime NPCs (16x16)
    this.patrolRedStar = bakeGrid(
      [
        '....OOOOOO......',
        '...OHHHHHHO.....',
        '..OHSSSSSSHO....',
        '..OHSEESSESHO...',
        '...OSSSSSSSO....',
        '..OOUUUUUUUOO...',
        '..OUURRUUUUOO...',
        '..OOUUUUUUUOO...',
        '...OKKKKKKKO....',
        '....OKKKKKO.....',
        '....OSS.SSO.....',
        '....OBB.OBB.....',
        '....OOO.OOO.....',
      ],
      { O: '#0f172a', H: '#1e293b', S: '#fde68a', E: '#0f172a', U: '#f8fafc', R: '#ef4444', K: '#1e293b', B: '#0f172a' },
    );

    this.patrolSupervisor = bakeGrid(
      [
        '...OOOOOOOO.....',
        '..OHhHHHHHHHO...',
        '..OHSSSSSSSSHO..',
        '..OHOGGOGGOGHO..',
        '...OSSSSSSSSO...',
        '..OOJJJTTJJJOO..',
        '..OJJJJTTJJJJO..',
        '..OJJJJUUJJJJO..',
        '...OPPPPPPPO....',
        '...OPPPPPPPO....',
        '....OP..PPO.....',
        '....OB..BBO.....',
        '....OO..OOO.....',
      ],
      { O: '#0f172a', H: '#334155', h: '#94a3b8', S: '#fdba74', G: '#e2e8f0', J: '#1e293b', T: '#f59e0b', U: '#f8fafc', P: '#0f172a', B: '#020617' },
    );

    this.dayNpc = bakeGrid(
      [
        '....OOOOOO......',
        '...OHHHHHHO.....',
        '..OHSSSSSSHO....',
        '..OHSEESSESHO...',
        '...OSSSSSSSO....',
        '...OJJUUUJJO....',
        '..OJJUUUUUJJO...',
        '...OKKKKKKKO....',
        '....OSS.SSO.....',
        '....OBB.OBB.....',
        '....OOO.OOO.....',
      ],
      { O: '#0f172a', H: '#78350f', S: '#fde68a', E: '#1e293b', U: '#f8fafc', J: '#0ea5e9', K: '#334155', B: '#1e293b' },
    );

    // 7. Zone Floor Tiles (64x64 seamless pixel tiles)
    const makeFloor = (bg: string, alt: string, grid: string) => {
      const fc = document.createElement('canvas');
      fc.width = 64;
      fc.height = 64;
      const fctx = fc.getContext('2d')!;
      fctx.fillStyle = bg;
      fctx.fillRect(0, 0, 64, 64);
      fctx.fillStyle = alt;
      fctx.fillRect(0, 0, 31, 31);
      fctx.fillRect(32, 32, 31, 31);
      fctx.fillStyle = grid;
      fctx.fillRect(0, 31, 64, 1);
      fctx.fillRect(0, 63, 64, 1);
      fctx.fillRect(31, 0, 1, 64);
      fctx.fillRect(63, 0, 1, 64);
      return fc;
    };

    this.floorTile = makeFloor('#0e1522', '#121b2b', 'rgba(148, 163, 184, 0.06)');
    this.floorYardTile = makeFloor('#0c131d', '#101824', 'rgba(148, 163, 184, 0.08)');
    this.floorCanteenTile = makeFloor('#18131d', '#201828', 'rgba(244, 114, 182, 0.08)');
    this.floorElectricTile = makeFloor('#13191c', '#1a2326', 'rgba(250, 204, 21, 0.10)');
    this.floorOfficeTile = makeFloor('#1b1318', '#241820', 'rgba(251, 113, 133, 0.10)');
    this.floorLoungeTile = makeFloor('#1a1622', '#221c2e', 'rgba(192, 132, 252, 0.10)');
    this.floorLibraryTile = makeFloor('#181512', '#211c17', 'rgba(251, 191, 36, 0.08)');
    this.floorTechTile = makeFloor('#0d1924', '#112232', 'rgba(56, 189, 248, 0.10)');
    this.floorWcTile = makeFloor('#0b1b29', '#0e2436', 'rgba(56, 189, 248, 0.10)');
    this.floorMathTile = makeFloor('#111827', '#161f32', 'rgba(99, 102, 241, 0.14)');
    this.floorPeTile = makeFloor('#211711', '#291c14', 'rgba(251, 146, 60, 0.10)');
    this.floorScienceTile = makeFloor('#0b1e1c', '#0f2825', 'rgba(16, 185, 129, 0.12)');
    this.floorArtTile = makeFloor('#1f1224', '#2a1632', 'rgba(236, 72, 153, 0.12)');
    this.floorBasementTile = makeFloor('#11161f', '#171f2c', 'rgba(148, 163, 184, 0.10)');
    this.floorRoofTile = makeFloor('#161b26', '#1c2433', 'rgba(245, 158, 11, 0.10)');

    // 8. Pre-baked radial Fog of War darkness mask (512x512)
    const fog = document.createElement('canvas');
    fog.width = 512;
    fog.height = 512;
    const fctx = fog.getContext('2d')!;
    const grad = fctx.createRadialGradient(256, 256, 24, 256, 256, 256);
    grad.addColorStop(0, 'rgba(3, 5, 10, 0)');
    grad.addColorStop(0.5, 'rgba(3, 5, 10, 0.08)');
    grad.addColorStop(0.78, 'rgba(3, 5, 10, 0.68)');
    grad.addColorStop(1, 'rgba(3, 5, 10, 0.90)');
    fctx.fillStyle = grad;
    fctx.fillRect(0, 0, 512, 512);
    this.fogMask = fog;
  }
}

export const pixelAtlas = new PixelSpriteAtlas();
