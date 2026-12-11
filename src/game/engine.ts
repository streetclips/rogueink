import {
  ALL_POTION_IDS,
  BOSSES,
  CHAMBER_POOL,
  FLOOR_BOSS_POOL,
  FLOORS,
  HEROES,
  POTIONS,
  SHRINE_TABLE,
  TOMB_TABLE,
  floorForArea,
  isCurseTrigger,
  isPoisonTrigger,
  rankFromXp,
} from './data';
import {
  ActiveEnemy,
  AfflictionId,
  BossId,
  ChamberCell,
  DieKind,
  EncounterState,
  GameState,
  HeroId,
  PotionId,
  RolledDie,
} from './types';

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function addLog(
  state: GameState,
  text: string,
  tone: 'info' | 'good' | 'danger' | 'crit' | 'lore' = 'info'
): GameState {
  const entry = {
    id: state.nextLogId,
    floor: state.floor,
    area: state.area,
    text,
    tone,
  };
  return {
    ...state,
    nextLogId: state.nextLogId + 1,
    log: [entry, ...state.log].slice(0, 40),
  };
}

function withBanner(
  state: GameState,
  text: string,
  tone: 'info' | 'good' | 'danger' | 'crit' = 'info'
): GameState {
  return { ...state, banner: { text, tone } };
}

function grantXp(state: GameState, amount: number): GameState {
  const xp = Math.max(0, state.xp + amount);
  const newRank = rankFromXp(xp);
  let next: GameState = { ...state, xp, rank: newRank };
  if (newRank > state.rank) {
    next = addLog(
      next,
      `¡Asciendes a Rango ${newRank}! Ahora lanzas ${newRank} dados de personaje.`,
      'crit'
    );
    next = withBanner(next, `¡Rango ${newRank}! +1 Dado Blanco`, 'crit');
  }
  return next;
}

function applyDamageToHero(state: GameState, amount: number, cause: string): GameState {
  if (amount <= 0) return state;
  const hp = Math.max(0, state.hp - amount);
  let next: GameState = { ...state, hp };
  if (hp <= 0) {
    next = {
      ...next,
      screen: 'gameover',
      deathCause: cause,
      encounter: null,
    };
    next = addLog(next, `Has caído en la oscuridad: ${cause}.`, 'danger');
  }
  return next;
}

function healHero(state: GameState, amount: number): GameState {
  if (amount <= 0) return state;
  return { ...state, hp: clamp(state.hp + amount, 0, state.maxHp) };
}

function addAffliction(state: GameState, aff: AfflictionId): GameState {
  if (state.afflictions.includes(aff)) return state;
  const label =
    aff === 'poison'
      ? 'Veneno (dado verde)'
      : aff === 'curse'
        ? 'Maldición (dado morado)'
        : 'Ceguera (cámaras ocultas)';
  return addLog(
    { ...state, afflictions: [...state.afflictions, aff] },
    `Sufres ${label}.`,
    'danger'
  );
}

function cureAllAfflictions(state: GameState): GameState {
  if (state.afflictions.length === 0) return state;
  return addLog(
    { ...state, afflictions: [] },
    'Tus aflicciones han sido purificadas.',
    'good'
  );
}

function grantRandomPotion(state: GameState): { state: GameState; granted: PotionId | null } {
  if (state.potions.length >= 2) {
    return { state, granted: null };
  }
  const available = ALL_POTION_IDS.filter((p) => !state.potions.includes(p));
  if (available.length === 0) return { state, granted: null };
  const picked = available[Math.floor(Math.random() * available.length)];
  const next = addLog(
    { ...state, potions: [...state.potions, picked] },
    `Consigues una ${POTIONS[picked].name}.`,
    'good'
  );
  return { state: next, granted: picked };
}

function createMonster(floor: 1 | 2 | 3 | 4, variantIndex: number): ActiveEnemy {
  const floorMeta = FLOORS[floor - 1];
  const name = floorMeta.monsterNames[variantIndex % 3];
  const d6Roll = Math.floor(Math.random() * 4); // 0..3 -> keeps Mini Rogue retail range tight
  const maxHp = floor * 2 + 2 + d6Roll; // F1: 4-7, F2: 6-9, F3: 8-11, F4: 10-13
  const damage = floor + 1 + (variantIndex === 2 ? 1 : 0); // F1: 2-3, F2: 3-4, F3: 4-5, F4: 5-6
  const rewardXp = floor <= 1 ? 1 : floor <= 3 ? 2 : 3;
  const rewardGold = floor <= 2 ? 1 : 2;
  return {
    id: `monster_${floor}_${variantIndex}_${Date.now()}`,
    name,
    subtitle: `Morador de ${floorMeta.name}`,
    hp: maxHp,
    maxHp,
    damage,
    isBoss: false,
    poisonedTurns: false,
    frozenThisTurn: false,
    rewardXp,
    rewardGold,
  };
}

function createGhost(floor: 1 | 2 | 3 | 4): ActiveEnemy {
  const maxHp = 5 + floor * 2;
  return {
    id: `ghost_${Date.now()}`,
    name: 'Fantasma Errante',
    subtitle: 'Espíritu de un aventurero caído',
    hp: maxHp,
    maxHp,
    damage: 2 + floor,
    isBoss: false,
    poisonedTurns: false,
    frozenThisTurn: false,
    rewardXp: 2,
    rewardGold: 2,
  };
}

function createBoss(bossId: BossId, floor: 1 | 2 | 3 | 4, phase: 1 | 2 = 1): ActiveEnemy {
  const def = BOSSES[bossId];
  if (bossId === 'ogs_remains') {
    const maxHp = phase === 1 ? 18 : 22;
    return {
      id: `boss_og_p${phase}`,
      name: phase === 1 ? 'Restos de Og (Fase I)' : 'Corazón de Og (Fase II)',
      subtitle: def.subtitle,
      hp: maxHp,
      maxHp,
      damage: phase === 1 ? 5 : 6,
      isBoss: true,
      bossId,
      phase,
      abilityName: def.abilityName,
      abilityDesc: def.abilityDesc,
      poisonedTurns: false,
      frozenThisTurn: false,
      rewardXp: 4,
      rewardGold: 5,
    };
  }
  const maxHp = 6 + floor * 4; // F1: 10, F2: 14, F3: 18
  const damage = 2 + floor; // F1: 3, F2: 4, F3: 5
  return {
    id: `boss_${bossId}_${floor}`,
    name: def.name,
    subtitle: def.subtitle,
    hp: maxHp,
    maxHp,
    damage,
    isBoss: true,
    bossId,
    abilityName: def.abilityName,
    abilityDesc: def.abilityDesc,
    poisonedTurns: false,
    frozenThisTurn: false,
    rewardXp: floor + 2,
    rewardGold: floor + 2,
  };
}

export function buildAreaGrid(
  area: number,
  remainingBosses: BossId[],
  isBlind: boolean
): { grid: ChamberCell[][]; nextRemainingBosses: BossId[] } {
  const floorMeta = floorForArea(area);
  const isBossArea = area === floorMeta.bossArea;
  const drawn = shuffle(CHAMBER_POOL).slice(0, 9);

  let nextRemainingBosses = [...remainingBosses];
  let areaBossId: BossId | undefined;
  if (isBossArea) {
    if (floorMeta.floor === 4) {
      areaBossId = 'ogs_remains';
    } else {
      const idx = Math.floor(Math.random() * nextRemainingBosses.length);
      areaBossId = nextRemainingBosses[idx] ?? 'ghoul';
      nextRemainingBosses = nextRemainingBosses.filter((b) => b !== areaBossId);
    }
  }

  const grid: ChamberCell[][] = [];
  let ptr = 0;
  for (let row = 0; row < 3; row++) {
    const line: ChamberCell[] = [];
    for (let col = 0; col < 3; col++) {
      const isStart = row === 0 && col === 0;
      const isExit = row === 2 && col === 2;
      if (isExit && isBossArea && areaBossId) {
        const bDef = BOSSES[areaBossId];
        line.push({
          row,
          col,
          templateId: `boss_${areaBossId}`,
          type: 'boss',
          name: bDef.name,
          subtitle: 'Jefe de Piso',
          revealed: true, // Boss chamber is always known at the bottom-right
          visited: false,
          resolved: false,
          bossId: areaBossId,
        });
      } else {
        const tmpl = drawn[ptr++];
        // Reveal start chamber; adjacent chambers revealed after start resolves (unless blind)
        const name =
          tmpl.type === 'monster'
            ? floorMeta.monsterNames[Number(tmpl.variant ?? 0) % 3]
            : tmpl.name;
        line.push({
          row,
          col,
          templateId: tmpl.id,
          type: tmpl.type,
          name,
          subtitle: tmpl.subtitle,
          variant: tmpl.variant,
          revealed: isStart,
          visited: isStart,
          resolved: false,
        });
      }
    }
    grid.push(line);
  }

  // Reveal neighbors of (0,0) right away unless blind
  if (!isBlind) {
    grid[0][1].revealed = true;
    grid[1][0].revealed = true;
  }

  return { grid, nextRemainingBosses };
}

function createEncounterForCell(state: GameState, cell: ChamberCell): EncounterState {
  switch (cell.type) {
    case 'monster': {
      const enemy = createMonster(state.floor, Number(cell.variant ?? 0));
      return {
        kind: 'combat',
        enemy,
        subPhase: 'awaiting_player_roll',
        playerDice: [],
        dungeonDie: null,
        poisonDie: null,
        curseDie: null,
        lastSummary: `¡${enemy.name} te cierra el paso! Lanza tus dados para atacar.`,
        turnNumber: 1,
        damageDealtThisTurn: 0,
        enemyRolledDamage: 0,
        enemyPierced: false,
        enemyMissed: false,
        rerollingDieId: null,
        rerollMode: null,
      };
    }
    case 'boss': {
      const bossId = cell.bossId ?? 'ghoul';
      const enemy = createBoss(bossId, state.floor, 1);
      return {
        kind: 'combat',
        enemy,
        subPhase: 'awaiting_player_roll',
        playerDice: [],
        dungeonDie: null,
        poisonDie: null,
        curseDie: null,
        lastSummary: `¡${enemy.name} ruge desde las sombras! ${enemy.abilityName}: ${enemy.abilityDesc}`,
        turnNumber: 1,
        damageDealtThisTurn: 0,
        enemyRolledDamage: 0,
        enemyPierced: false,
        enemyMissed: false,
        rerollingDieId: null,
        rerollMode: null,
      };
    }
    case 'trap':
    case 'tomb':
    case 'treasure':
    case 'armory': {
      return {
        kind: 'skill_room',
        chamberType: cell.type,
        title: cell.name,
        subtitle: cell.subtitle,
        variant: cell.variant,
        step: 'ready',
        characterDice: [],
        dungeonDie: null,
        poisonDie: null,
        curseDie: null,
        checkPassed: false,
        outcomeText: '',
        outcomeTone: 'neutral',
      };
    }
    case 'shrine':
      return {
        kind: 'shrine',
        step: 'offer',
        paidGold: false,
        dungeonDie: null,
        outcomeText: '',
        outcomeTone: 'neutral',
      };
    case 'bonfire':
      return { kind: 'bonfire', resolved: false };
    case 'hermit':
      return { kind: 'hermit', step: 'choose', selectedSwapFirst: null };
    case 'crow':
      return { kind: 'crow', step: 'choose' };
    case 'merchant':
      return { kind: 'merchant', boughtItems: [] };
    case 'hunter':
      return { kind: 'hunter', boughtItems: [] };
  }
}

export function createInitialGame(heroId: HeroId): GameState {
  const hero = HEROES[heroId];
  const { grid, nextRemainingBosses } = buildAreaGrid(1, FLOOR_BOSS_POOL, false);
  const startCell = grid[0][0];

  const baseState: GameState = {
    screen: 'playing',
    heroId,
    hp: hero.startHp,
    maxHp: hero.maxHp,
    armor: hero.startArmor,
    maxArmor: 5,
    food: hero.startFood,
    maxFood: 6,
    gold: hero.startGold,
    xp: 0,
    rank: 1,
    potions: hero.startPotion ? [hero.startPotion] : [],
    afflictions: [],
    heroSkillsReady: true,
    tempArmor: 0,
    evasionActive: false,
    mapActionMode: null,
    mapActionRemaining: 0,
    swapSelection: null,
    weaponCharges: 0,
    hasCrow: false,
    crowUsedThisFloor: false,
    floor: 1,
    area: 1,
    grid,
    playerPos: { row: 0, col: 0 },
    dangersClearedInArea: 0,
    remainingFloorBosses: nextRemainingBosses,
    encounter: null,
    log: [],
    nextLogId: 1,
    stats: {
      monstersSlain: 0,
      bossesSlain: 0,
      critsRolled: 0,
      chambersExplored: 1,
      turnsTaken: 0,
    },
    banner: null,
    pendingAreaTransition: false,
  };

  const firstEncounter = createEncounterForCell(baseState, startCell);
  let state: GameState = {
    ...baseState,
    encounter: firstEncounter,
  };
  state = addLog(
    state,
    `${hero.name} desciende a Las Cloacas en busca de la Sangre de Og.`,
    'lore'
  );
  state = addLog(state, `Entras en: ${startCell.name} (${startCell.subtitle}).`, 'info');
  return state;
}

export function getReachableChambers(state: GameState): Array<{ row: number; col: number }> {
  const { row, col } = state.playerPos;
  const cells: Array<{ row: number; col: number }> = [];
  if (col + 1 < 3) cells.push({ row, col: col + 1 });
  if (row + 1 < 3) cells.push({ row: row + 1, col });
  return cells;
}

export function revealAdjacent(grid: ChamberCell[][], row: number, col: number, isBlind: boolean): ChamberCell[][] {
  if (isBlind) return grid;
  return grid.map((r, rIdx) =>
    r.map((cell, cIdx) => {
      if ((rIdx === row && cIdx === col + 1) || (rIdx === row + 1 && cIdx === col)) {
        return { ...cell, revealed: true };
      }
      return cell;
    })
  );
}

/** Move to an adjacent chamber (right or down) */
export function enterChamber(state: GameState, row: number, col: number): GameState {
  if (state.encounter !== null || state.pendingAreaTransition) return state;
  const reachable = getReachableChambers(state);
  if (!reachable.some((c) => c.row === row && c.col === col)) return state;

  const isBlind = state.afflictions.includes('blindness');
  let nextGrid = state.grid.map((r, rIdx) =>
    r.map((cell, cIdx) =>
      rIdx === row && cIdx === col
        ? { ...cell, revealed: true, visited: true }
        : cell
    )
  );
  nextGrid = revealAdjacent(nextGrid, row, col, isBlind);

  const targetCell = nextGrid[row][col];

  // Check Rogue Evasion (skip room except Boss)
  if (state.evasionActive && targetCell.type !== 'boss') {
    nextGrid = nextGrid.map((r, rIdx) =>
      r.map((cell, cIdx) =>
        rIdx === row && cIdx === col ? { ...cell, resolved: true } : cell
      )
    );
    let next: GameState = {
      ...state,
      grid: nextGrid,
      playerPos: { row, col },
      evasionActive: false,
      tempArmor: 0,
      stats: { ...state.stats, chambersExplored: state.stats.chambersExplored + 1 },
      pendingAreaTransition: row === 2 && col === 2,
    };
    next = addLog(next, `Evasión activa: cruzas ${targetCell.name} sin ser detectado.`, 'good');
    next = withBanner(next, `Sala evitada: ${targetCell.name}`, 'good');
    return next;
  }

  let next: GameState = {
    ...state,
    grid: nextGrid,
    playerPos: { row, col },
    stats: { ...state.stats, chambersExplored: state.stats.chambersExplored + 1 },
    banner: null,
  };

  // Bonfire immediately refreshes Hero skills on entry
  if (targetCell.type === 'bonfire' && !next.heroSkillsReady) {
    next = { ...next, heroSkillsReady: true };
    next = addLog(next, 'El calor de la Hoguera recarga tus habilidades de clase.', 'good');
  }

  const enc = createEncounterForCell(next, targetCell);
  next = { ...next, encounter: enc };
  next = addLog(next, `Entras en: ${targetCell.name} (${targetCell.subtitle}).`, 'info');
  return next;
}

/** Complete the current chamber and return to the 3x3 map (or trigger area exit) */
export function finishCurrentChamber(state: GameState): GameState {
  const { row, col } = state.playerPos;
  const isBlind = state.afflictions.includes('blindness');
  let nextGrid = state.grid.map((r, rIdx) =>
    r.map((cell, cIdx) =>
      rIdx === row && cIdx === col ? { ...cell, resolved: true } : cell
    )
  );
  nextGrid = revealAdjacent(nextGrid, row, col, isBlind);

  const atExit = row === 2 && col === 2;
  return {
    ...state,
    grid: nextGrid,
    encounter: null,
    tempArmor: 0,
    pendingAreaTransition: atExit,
  };
}

/** Descend to the next Area (consuming 1 Food or 3 HP if starving) */
export function advanceToNextArea(state: GameState): GameState {
  if (!state.pendingAreaTransition) return state;
  if (state.area >= 10) {
    return { ...state, screen: 'victory', pendingAreaTransition: false };
  }

  let next = { ...state, pendingAreaTransition: false };

  // Survival rule: eat 1 Food or take 3 HP damage
  if (next.food > 0) {
    next = { ...next, food: next.food - 1 };
    next = addLog(next, 'Consumes 1 ración de Comida al avanzar a la siguiente Área.', 'info');
  } else {
    next = addLog(next, '¡Sin Comida! El hambre te arrebata 3 HP.', 'danger');
    next = withBanner(next, 'Hambre: −3 HP', 'danger');
    next = applyDamageToHero(next, 3, 'Inanición entre áreas');
    if (next.screen === 'gameover') return next;
  }

  const nextArea = next.area + 1;
  const nextFloorMeta = floorForArea(nextArea);
  const changedFloor = nextFloorMeta.floor !== next.floor;
  const isBlind = next.afflictions.includes('blindness');

  const { grid, nextRemainingBosses } = buildAreaGrid(
    nextArea,
    next.remainingFloorBosses,
    isBlind
  );

  next = {
    ...next,
    area: nextArea,
    floor: nextFloorMeta.floor,
    grid,
    playerPos: { row: 0, col: 0 },
    dangersClearedInArea: 0,
    remainingFloorBosses: nextRemainingBosses,
    crowUsedThisFloor: changedFloor ? false : next.crowUsedThisFloor,
    stats: { ...next.stats, chambersExplored: next.stats.chambersExplored + 1 },
  };

  if (changedFloor) {
    next = addLog(
      next,
      `Desciendes al Piso ${nextFloorMeta.floor}: ${nextFloorMeta.name}.`,
      'lore'
    );
    next = withBanner(next, `Piso ${nextFloorMeta.floor}: ${nextFloorMeta.name}`, 'info');
  }

  const startCell = grid[0][0];
  if (startCell.type === 'bonfire' && !next.heroSkillsReady) {
    next = { ...next, heroSkillsReady: true };
  }
  next = {
    ...next,
    encounter: createEncounterForCell(next, startCell),
  };
  next = addLog(next, `Área ${nextArea}: entras en ${startCell.name}.`, 'info');
  return next;
}

/** Build the dice spec needed for the current roll action */
export function getDicePoolForRoll(state: GameState): Array<{ id: string; kind: DieKind }> {
  const enc = state.encounter;
  if (!enc) return [];

  const pool: Array<{ id: string; kind: DieKind }> = [];

  if (enc.kind === 'combat') {
    if (enc.rerollingDieId) {
      return [{ id: enc.rerollingDieId, kind: 'character' }];
    }
    if (enc.subPhase === 'awaiting_player_roll' || enc.subPhase === 'rolling_player') {
      for (let i = 0; i < state.rank; i++) {
        pool.push({ id: `char_${i}`, kind: 'character' });
      }
      if (state.afflictions.includes('poison')) pool.push({ id: 'poison', kind: 'poison' });
      if (state.afflictions.includes('curse')) pool.push({ id: 'curse', kind: 'curse' });
      return pool;
    }
    if (enc.subPhase === 'awaiting_enemy_roll' || enc.subPhase === 'rolling_enemy') {
      return [{ id: 'dungeon', kind: 'dungeon' }];
    }
  }

  if (enc.kind === 'skill_room') {
    for (let i = 0; i < state.rank; i++) {
      pool.push({ id: `char_${i}`, kind: 'character' });
    }
    pool.push({ id: 'dungeon', kind: 'dungeon' });
    if (state.afflictions.includes('poison')) pool.push({ id: 'poison', kind: 'poison' });
    if (state.afflictions.includes('curse')) pool.push({ id: 'curse', kind: 'curse' });
    return pool;
  }

  if (enc.kind === 'shrine') {
    return [{ id: 'dungeon', kind: 'dungeon' }];
  }

  return pool;
}

function buildRolledCharacterDie(
  id: string,
  face: number,
  curseActive: boolean,
  prev?: RolledDie
): RolledDie {
  const adjusted = Math.max(0, face - (curseActive ? 1 : 0));
  const isMiss = face === 1 || adjusted === 0;
  const isCrit = face === 6; // natural 6 triggers crit explode!

  if (prev && prev.pendingCrit) {
    // Resolving an exploding crit reroll!
    if (face === 1) {
      // Mini Rogue rule: rolling 1 during crit chain cancels the entire die!
      return {
        ...prev,
        face,
        effectiveValue: 0,
        critBank: 0,
        pendingCrit: false,
        critFizzled: true,
      };
    }
    const added = Math.max(0, face - (curseActive ? 1 : 0));
    const newBank = prev.critBank + prev.effectiveValue;
    return {
      ...prev,
      face,
      effectiveValue: added,
      critBank: newBank,
      pendingCrit: face === 6,
      critFizzled: false,
    };
  }

  return {
    id,
    kind: 'character',
    face,
    effectiveValue: isMiss ? 0 : adjusted,
    critBank: 0,
    pendingCrit: isCrit,
    critFizzled: false,
    featUsed: prev?.featUsed ?? false,
    backstabbed: false,
  };
}

export function getDieTotalDamage(die: RolledDie): number {
  if (die.critFizzled) return 0;
  const base = die.critBank + die.effectiveValue;
  return die.backstabbed ? base * 2 : base;
}

export function getTotalCombatDamage(dice: RolledDie[]): number {
  return dice.reduce((sum, d) => sum + getDieTotalDamage(d), 0);
}

/**
 * Determines whether the player has a meaningful tactical decision in `player_resolve`
 * (exploding a 6, Rogue Backstab, free Armory reroll, or a useful Feat reroll).
 * Returns false if the enemy is already defeated by current dice or no useful action exists.
 */
export function hasPlayerCombatDecision(state: GameState): boolean {
  const enc = state.encounter;
  if (!enc || enc.kind !== 'combat' || enc.subPhase !== 'player_resolve') return false;
  if (enc.rerollingDieId) return false;

  const rawDmg = getTotalCombatDamage(enc.playerDice);
  const poisonBonus = enc.enemy.poisonedTurns ? 4 : 0;
  const totalDmg = rawDmg + poisonBonus;

  // Already lethal: never pause (even a pending 6 would only add fizzle risk!)
  if (totalDmg >= enc.enemy.hp) return false;

  // Exploding critical (6) ready
  if (enc.playerDice.some((d) => d.pendingCrit)) return true;

  // Rogue Backstab x2 available on any non-zero die
  if (
    state.heroId === 'rogue' &&
    state.heroSkillsReady &&
    enc.playerDice.some((d) => !d.backstabbed && getDieTotalDamage(d) > 0)
  ) {
    return true;
  }

  // Free Armory weapon reroll on any die scoring < 5
  if (
    state.weaponCharges > 0 &&
    enc.playerDice.some((d) => !d.featUsed && !d.pendingCrit && getDieTotalDamage(d) < 5)
  ) {
    return true;
  }

  // Paid Feat reroll (1 XP or 2 HP) if a die is weak (<= 2 / miss) or could secure a kill this turn
  const canPayFeat = state.xp >= 1 || state.hp > 2;
  if (canPayFeat) {
    const hasUsefulTarget = enc.playerDice.some((d) => {
      if (d.featUsed || d.pendingCrit) return false;
      const dmg = getDieTotalDamage(d);
      if (dmg <= 2) return true;
      return dmg < 5 && totalDmg - dmg + 6 >= enc.enemy.hp;
    });
    if (hasUsefulTarget) return true;
  }

  return false;
}

/** Resolve physics dice results into the game state */
export function applyDiceResults(
  state: GameState,
  results: Array<{ id: string; kind: DieKind; face: number }>
): GameState {
  const enc = state.encounter;
  if (!enc) return state;

  // 1. COMBAT ROLLS
  if (enc.kind === 'combat') {
    // A. Single-die reroll (Crit explode or Feat reroll)
    if (enc.rerollingDieId && enc.rerollMode) {
      const rolled = results[0];
      if (!rolled) return state;
      const curseActive = Boolean(enc.curseDie?.triggered);
      let next = state;
      let critIncreased = false;

      const updatedDice = enc.playerDice.map((d) => {
        if (d.id !== enc.rerollingDieId) return d;
        if (enc.rerollMode === 'crit') {
          const res = buildRolledCharacterDie(d.id, rolled.face, curseActive, d);
          if (rolled.face === 6) critIncreased = true;
          return res;
        } else {
          // Feat reroll replaces the die cleanly (and marks featUsed = true)
          const fresh = buildRolledCharacterDie(d.id, rolled.face, curseActive, {
            ...d,
            pendingCrit: false,
            critBank: 0,
            critFizzled: false,
            featUsed: true,
          });
          if (rolled.face === 6) critIncreased = true;
          return { ...fresh, featUsed: true };
        }
      });

      const targetDie = updatedDice.find((d) => d.id === enc.rerollingDieId);
      let summary = '';
      if (enc.rerollMode === 'crit') {
        if (targetDie?.critFizzled) {
          summary = '¡Pifia en crítico (1)! Esa cadena de daño se desvanece en tinta.';
          next = addLog(next, summary, 'danger');
          next = withBanner(next, '¡Crítico fallido (1)!', 'danger');
        } else if (targetDie?.pendingCrit) {
          summary = `¡OTRO 6! Cadena explosiva (${getDieTotalDamage(targetDie)} acumulados). Toca el dado para seguir.`;
          next = addLog(next, summary, 'crit');
          next = withBanner(next, '¡CRÍTICO EN CADENA!', 'crit');
        } else {
          summary = `¡Crítico confirmado! El dado suma ${getDieTotalDamage(targetDie!)} de daño.`;
          next = addLog(next, summary, 'crit');
          next = withBanner(next, `Crítico: ${getDieTotalDamage(targetDie!)} daño`, 'crit');
        }
      } else {
        summary = `Proeza: el dado cae en ${rolled.face}${rolled.face === 6 ? ' (¡Crítico!)' : rolled.face === 1 ? ' (Fallo)' : ''}.`;
        next = addLog(next, summary, rolled.face === 6 ? 'crit' : 'info');
      }

      return {
        ...next,
        stats: {
          ...next.stats,
          critsRolled: next.stats.critsRolled + (critIncreased ? 1 : 0),
        },
        encounter: {
          ...enc,
          subPhase: 'player_resolve',
          playerDice: updatedDice,
          rerollingDieId: null,
          rerollMode: null,
          lastSummary: summary,
        },
      };
    }

    // B. Initial Player Attack Pool Roll
    if (enc.subPhase === 'rolling_player' || enc.subPhase === 'awaiting_player_roll') {
      const poisonRaw = results.find((r) => r.kind === 'poison');
      const curseRaw = results.find((r) => r.kind === 'curse');
      const poisonTriggered = poisonRaw ? isPoisonTrigger(poisonRaw.face) : false;
      const curseTriggered = curseRaw ? isCurseTrigger(curseRaw.face) : false;

      const poisonDie: RolledDie | null = poisonRaw
        ? {
            id: 'poison',
            kind: 'poison',
            face: poisonRaw.face,
            effectiveValue: poisonTriggered ? 1 : 0,
            critBank: 0,
            pendingCrit: false,
            critFizzled: false,
            featUsed: false,
            backstabbed: false,
            triggered: poisonTriggered,
          }
        : null;

      const curseDie: RolledDie | null = curseRaw
        ? {
            id: 'curse',
            kind: 'curse',
            face: curseRaw.face,
            effectiveValue: curseTriggered ? 1 : 0,
            critBank: 0,
            pendingCrit: false,
            critFizzled: false,
            featUsed: false,
            backstabbed: false,
            triggered: curseTriggered,
          }
        : null;

      let next = state;
      if (poisonTriggered) {
        next = addLog(next, 'El Dado de Veneno gotea: pierdes 1 HP.', 'danger');
        next = applyDamageToHero(next, 1, 'Envenenado durante el combate');
        if (next.screen === 'gameover') return next;
      }

      const charRaw = results.filter((r) => r.kind === 'character');
      const playerDice = charRaw.map((r) =>
        buildRolledCharacterDie(r.id, r.face, curseTriggered)
      );
      const critCount = playerDice.filter((d) => d.pendingCrit).length;

      let summary = `Tirada de ataque: ${getTotalCombatDamage(playerDice)} de daño potencial.`;
      if (curseTriggered) summary = `¡Maldición activa (−1 a cada dado)! ${summary}`;
      if (critCount > 0) {
        summary = `¡CRÍTICO! Toca el dado con 6 para explotarlo (riesgo: un 1 lo anula).`;
        next = withBanner(next, '¡CRÍTICO! Toca el 6 para explotar', 'crit');
      }

      return {
        ...next,
        stats: {
          ...next.stats,
          critsRolled: next.stats.critsRolled + critCount,
          turnsTaken: next.stats.turnsTaken + 1,
        },
        encounter: {
          ...enc,
          subPhase: 'player_resolve',
          playerDice,
          poisonDie,
          curseDie,
          lastSummary: summary,
        },
      };
    }

    // C. Enemy Counterattack Roll (Black Dungeon Die)
    if (enc.subPhase === 'rolling_enemy' || enc.subPhase === 'awaiting_enemy_roll') {
      const dungeonRaw = results.find((r) => r.kind === 'dungeon');
      const face = dungeonRaw?.face ?? 3;
      const dungeonDie: RolledDie = {
        id: 'dungeon',
        kind: 'dungeon',
        face,
        effectiveValue: face,
        critBank: 0,
        pendingCrit: false,
        critFizzled: false,
        featUsed: false,
        backstabbed: false,
      };

      const totalArmor = state.armor + state.tempArmor;
      let next = state;
      let taken = 0;
      let missed = false;
      let pierced = false;
      let summary = '';

      if (face === 1) {
        missed = true;
        summary = `Dado negro [1]: ¡${enc.enemy.name} falla su golpe!`;
        next = addLog(next, summary, 'good');
        next = withBanner(next, '¡Ataque fallido!', 'good');
      } else if (face === 6) {
        pierced = true;
        taken = enc.enemy.damage;
        summary = `Dado negro [6]: ¡Golpe perforante! Ignora armadura y sufres ${taken} de daño.`;
        next = addLog(next, summary, 'danger');
        next = withBanner(next, `¡Perforante! −${taken} HP`, 'danger');
      } else {
        taken = Math.max(0, enc.enemy.damage - totalArmor);
        summary = `Dado negro [${face}]: ${enc.enemy.name} golpea por ${enc.enemy.damage} (${totalArmor} Armadura) → −${taken} HP.`;
        next = addLog(next, summary, taken > 0 ? 'danger' : 'good');
      }

      if (taken > 0) {
        next = applyDamageToHero(next, taken, `Derrotado por ${enc.enemy.name}`);
        if (next.screen === 'gameover') return next;

        // Boss special ability triggers when boss deals HP damage
        if (enc.enemy.isBoss && enc.enemy.bossId) {
          switch (enc.enemy.bossId) {
            case 'ghoul':
              if (next.xp > 0) {
                next = grantXp(next, -1);
                next = addLog(next, 'Debilitar del Necrófago: pierdes 1 XP.', 'danger');
              } else {
                next = addLog(next, 'Debilitar del Necrófago (sin XP): −1 HP adicional.', 'danger');
                next = applyDamageToHero(next, 1, 'Debilitado por El Necrófago');
                if (next.screen === 'gameover') return next;
              }
              break;
            case 'kings_protector':
              next = addAffliction(next, 'curse');
              break;
            case 'spider_queen':
              next = addAffliction(next, 'poison');
              break;
            case 'cursed_dragon':
              next = addAffliction(
                next,
                next.afflictions.includes('blindness') ? 'curse' : 'blindness'
              );
              break;
            case 'ogs_remains':
              next = addAffliction(
                next,
                enc.enemy.phase === 1 ? 'poison' : 'curse'
              );
              break;
          }
        }
      }

      return {
        ...next,
        encounter: {
          ...enc,
          // Go straight to awaiting_player_roll so the player can throw their next attack
          // immediately without an extra "Next Turn" button click.
          subPhase: 'awaiting_player_roll',
          playerDice: [],
          dungeonDie,
          poisonDie: null,
          curseDie: null,
          turnNumber: enc.turnNumber + 1,
          enemyRolledDamage: taken,
          enemyMissed: missed,
          enemyPierced: pierced,
          lastSummary: summary,
        },
      };
    }
  }

  // 2. SKILL CHECK ROOMS (Trap, Tomb, Treasure, Armory)
  if (enc.kind === 'skill_room') {
    const poisonRaw = results.find((r) => r.kind === 'poison');
    const curseRaw = results.find((r) => r.kind === 'curse');
    const dungeonRaw = results.find((r) => r.kind === 'dungeon');
    const charRaw = results.filter((r) => r.kind === 'character');

    const poisonTriggered = poisonRaw ? isPoisonTrigger(poisonRaw.face) : false;
    const curseTriggered = curseRaw ? isCurseTrigger(curseRaw.face) : false;

    let next = state;
    if (poisonTriggered) {
      next = addLog(next, 'El Dado de Veneno gotea durante la prueba: −1 HP.', 'danger');
      next = applyDamageToHero(next, 1, 'Envenenado en una prueba de habilidad');
      if (next.screen === 'gameover') return next;
    }

    const characterDice = charRaw.map((r) =>
      buildRolledCharacterDie(r.id, r.face, curseTriggered)
    );
    const dungeonFace = dungeonRaw?.face ?? 3;
    const dungeonDie: RolledDie = {
      id: 'dungeon',
      kind: 'dungeon',
      face: dungeonFace,
      effectiveValue: dungeonFace,
      critBank: 0,
      pendingCrit: false,
      critFizzled: false,
      featUsed: false,
      backstabbed: false,
    };

    // Skill check succeeds if any character die has effective value >= 5 (after curse)
    const passed =
      enc.autoPassedByPotion ||
      characterDice.some((d) => d.effectiveValue >= 5);

    const poisonDie: RolledDie | null = poisonRaw
      ? {
          id: 'poison',
          kind: 'poison',
          face: poisonRaw.face,
          effectiveValue: poisonTriggered ? 1 : 0,
          critBank: 0,
          pendingCrit: false,
          critFizzled: false,
          featUsed: false,
          backstabbed: false,
          triggered: poisonTriggered,
        }
      : null;

    const curseDie: RolledDie | null = curseRaw
      ? {
          id: 'curse',
          kind: 'curse',
          face: curseRaw.face,
          effectiveValue: curseTriggered ? 1 : 0,
          critBank: 0,
          pendingCrit: false,
          critFizzled: false,
          featUsed: false,
          backstabbed: false,
          triggered: curseTriggered,
        }
      : null;

    // If Tomb and passed, let the player choose -1 / 0 / +1 on Dungeon Die!
    if (enc.chamberType === 'tomb' && passed) {
      return {
        ...next,
        encounter: {
          ...enc,
          step: 'tomb_shift',
          characterDice,
          dungeonDie,
          poisonDie,
          curseDie,
          checkPassed: true,
        },
      };
    }

    return resolveSkillRoomOutcome(next, {
      ...enc,
      characterDice,
      dungeonDie,
      poisonDie,
      curseDie,
      checkPassed: passed,
    }, dungeonFace);
  }

  // 3. SHRINE ROLL
  if (enc.kind === 'shrine') {
    const dungeonRaw = results.find((r) => r.kind === 'dungeon');
    const rawFace = dungeonRaw?.face ?? 3;
    const finalVal = clamp(rawFace + (enc.paidGold ? 1 : 0), 1, 6);
    const dungeonDie: RolledDie = {
      id: 'dungeon',
      kind: 'dungeon',
      face: rawFace,
      effectiveValue: finalVal,
      critBank: 0,
      pendingCrit: false,
      critFizzled: false,
      featUsed: false,
      backstabbed: false,
    };
    return resolveShrineOutcome(state, enc, dungeonDie, finalVal);
  }

  return state;
}

export function resolveTombShift(state: GameState, delta: -1 | 0 | 1): GameState {
  const enc = state.encounter;
  if (!enc || enc.kind !== 'skill_room' || enc.step !== 'tomb_shift' || !enc.dungeonDie) {
    return state;
  }
  const shifted = clamp(enc.dungeonDie.face + delta, 1, 6);
  return resolveSkillRoomOutcome(state, enc, shifted);
}

function resolveSkillRoomOutcome(
  state: GameState,
  enc: Extract<EncounterState, { kind: 'skill_room' }>,
  dungeonVal: number
): GameState {
  let next = state;
  let outcomeText = '';
  let outcomeTone: 'good' | 'bad' | 'neutral' = 'neutral';
  let guaranteedGoldAwarded = 0;

  if (enc.chamberType === 'trap') {
    next = { ...next, dangersClearedInArea: next.dangersClearedInArea + 1 };
    if (enc.checkPassed) {
      outcomeTone = 'good';
      if (dungeonVal <= 2) {
        next = grantXp(next, 1);
        outcomeText = `¡Trampa desactivada! Dado negro [${dungeonVal}]: +1 XP.`;
      } else if (dungeonVal <= 4) {
        next = { ...next, gold: next.gold + 2 };
        outcomeText = `¡Trampa esquivada! Dado negro [${dungeonVal}]: encuentras +2 Oro.`;
      } else {
        next = grantXp(next, 1);
        next = { ...next, food: clamp(next.food + 1, 0, next.maxFood) };
        outcomeText = `¡Desarme magistral! Dado negro [${dungeonVal}]: +1 XP y +1 Comida.`;
      }
      next = addLog(next, outcomeText, 'good');
    } else {
      outcomeTone = 'bad';
      if (enc.variant === 'acid') {
        if (next.armor > 0) {
          next = { ...next, armor: next.armor - 1 };
          outcomeText = 'Fallas la prueba: la niebla ácida corroe 1 de tu Armadura.';
        } else {
          next = applyDamageToHero(next, 2, 'Disuelto por la Niebla Ácida');
          outcomeText = 'Fallas la prueba (sin armadura): la niebla ácida te quita 2 HP.';
        }
      } else if (enc.variant === 'bats') {
        next = addAffliction(next, 'blindness');
        next = applyDamageToHero(next, 1, 'Atacado por el Nido de Murciélagos');
        outcomeText = 'Fallas la prueba: los murciélagos te hieren (−1 HP) y sufres Ceguera.';
      } else if (enc.variant === 'collapse') {
        if (next.food > 0) {
          next = { ...next, food: next.food - 1 };
          next = applyDamageToHero(next, 1, 'Aplastado por la Bóveda Inestable');
          outcomeText = 'Fallas la prueba: derrumbe parcial (−1 Comida y −1 HP).';
        } else {
          next = applyDamageToHero(next, 2, 'Aplastado por la Bóveda Inestable');
          outcomeText = 'Fallas la prueba: derrumbe parcial (−2 HP).';
        }
      } else {
        const dmg = Math.max(1, 2 + Math.floor(next.floor / 2) - (next.armor + next.tempArmor > 0 ? 1 : 0));
        next = applyDamageToHero(next, dmg, 'Atravesado en la Pasarela de Púas');
        if (dungeonVal >= 5) {
          next = addAffliction(next, 'poison');
          outcomeText = `Fallas la prueba: púas envenenadas (−${dmg} HP y Veneno).`;
        } else {
          outcomeText = `Fallas la prueba: las púas te hieren (−${dmg} HP).`;
        }
      }
      next = addLog(next, outcomeText, 'danger');
      if (next.screen === 'gameover') return next;
    }
  } else if (enc.chamberType === 'tomb') {
    const entry = TOMB_TABLE[dungeonVal] ?? TOMB_TABLE[3];
    outcomeTone = entry.tone;
    if (dungeonVal === 1) {
      // Ghost ambush transitions straight into combat!
      const ghost = createGhost(next.floor);
      next = addLog(next, '¡Perturbas la tumba! Un Fantasma emerge de las losas.', 'danger');
      next = withBanner(next, '¡Emboscada de Fantasma!', 'danger');
      return {
        ...next,
        encounter: {
          kind: 'combat',
          enemy: ghost,
          subPhase: 'awaiting_player_roll',
          playerDice: [],
          dungeonDie: null,
          poisonDie: null,
          curseDie: null,
          lastSummary: '¡Un Fantasma Errante te ataca desde el sarcófago!',
          turnNumber: 1,
          damageDealtThisTurn: 0,
          enemyRolledDamage: 0,
          enemyPierced: false,
          enemyMissed: false,
          rerollingDieId: null,
          rerollMode: null,
        },
      };
    } else if (dungeonVal === 2) {
      next = applyDamageToHero(next, 2, 'Maldición de la tumba');
      outcomeText = `Resultado [${dungeonVal}]: ${entry.label}.`;
      next = addLog(next, outcomeText, 'danger');
      if (next.screen === 'gameover') return next;
    } else if (dungeonVal === 3) {
      next = {
        ...next,
        food: clamp(next.food + 1, 0, next.maxFood),
        gold: next.gold + 1,
      };
      outcomeText = `Resultado [${dungeonVal}]: ${entry.label}.`;
      next = addLog(next, outcomeText, 'good');
    } else if (dungeonVal === 4) {
      next = { ...next, gold: next.gold + 3 };
      outcomeText = `Resultado [${dungeonVal}]: ${entry.label}.`;
      next = addLog(next, outcomeText, 'good');
    } else if (dungeonVal === 5) {
      next = healHero(next, 2);
      next = grantXp(next, 2);
      outcomeText = `Resultado [${dungeonVal}]: ${entry.label}.`;
      next = addLog(next, outcomeText, 'good');
    } else {
      next = grantXp(next, 1);
      const res = grantRandomPotion(next);
      next = res.state;
      outcomeText = res.granted
        ? `Resultado [${dungeonVal}]: +1 XP y consigues ${POTIONS[res.granted].name}.`
        : `Resultado [${dungeonVal}]: bolsa llena de pociones → recibes +1 XP y +3 Oro.`;
      if (!res.granted) {
        next = { ...next, gold: next.gold + 3 };
      }
      next = addLog(next, outcomeText, 'good');
    }
  } else if (enc.chamberType === 'treasure') {
    guaranteedGoldAwarded = next.dangersClearedInArea > 0 ? 2 : 1;
    next = { ...next, gold: next.gold + guaranteedGoldAwarded };
    if (enc.checkPassed) {
      outcomeTone = 'good';
      if (dungeonVal <= 2) {
        next = { ...next, gold: next.gold + 2 };
        outcomeText = `Obtienes +${guaranteedGoldAwarded} Oro y abres el cofre [${dungeonVal}]: +2 Oro extra.`;
      } else if (dungeonVal <= 4) {
        if (next.armor < next.maxArmor) {
          next = { ...next, armor: next.armor + 1 };
          outcomeText = `Obtienes +${guaranteedGoldAwarded} Oro y abres el cofre [${dungeonVal}]: +1 Armadura.`;
        } else {
          next = { ...next, gold: next.gold + 3 };
          outcomeText = `Obtienes +${guaranteedGoldAwarded} Oro y abres el cofre [${dungeonVal}]: +3 Oro extra.`;
        }
      } else {
        const res = grantRandomPotion(next);
        next = res.state;
        next = grantXp(next, 1);
        outcomeText = res.granted
          ? `Obtienes +${guaranteedGoldAwarded} Oro y el cofre [${dungeonVal}] revela ${POTIONS[res.granted].name} + 1 XP.`
          : `Obtienes +${guaranteedGoldAwarded} Oro y el cofre [${dungeonVal}] otorga +3 Oro y +1 XP.`;
        if (!res.granted) next = { ...next, gold: next.gold + 3 };
      }
      next = addLog(next, outcomeText, 'good');
    } else {
      outcomeTone = 'neutral';
      outcomeText = `Recoges +${guaranteedGoldAwarded} Oro suelto, pero la cerradura del cofre se resiste.`;
      next = addLog(next, outcomeText, 'info');
    }
  } else if (enc.chamberType === 'armory') {
    if (enc.checkPassed) {
      const charges = dungeonVal >= 5 ? 3 : 2;
      next = { ...next, weaponCharges: next.weaponCharges + charges };
      outcomeTone = 'good';
      outcomeText = `¡Recuperas un arma forjada! Ganas ${charges} cargas de Proeza gratuita para relanzar dados en combate.`;
      next = addLog(next, outcomeText, 'good');
    } else {
      outcomeTone = 'neutral';
      outcomeText = 'Las armas están demasiado oxidadas; solo encuentras chatarra inservible.';
      next = addLog(next, outcomeText, 'info');
    }
  }

  return {
    ...next,
    encounter: {
      ...enc,
      step: 'resolved',
      shiftedDungeonValue: dungeonVal,
      outcomeText,
      outcomeTone,
      guaranteedGoldAwarded,
    },
  };
}

function resolveShrineOutcome(
  state: GameState,
  enc: Extract<EncounterState, { kind: 'shrine' }>,
  dungeonDie: RolledDie,
  finalVal: number
): GameState {
  let next = state;
  const entry = SHRINE_TABLE[finalVal] ?? SHRINE_TABLE[3];
  const outcomeTone = entry.tone;
  let outcomeText = `Altar [${finalVal}${enc.paidGold ? ' con +1 por ofrenda' : ''}]: ${entry.label}.`;

  if (finalVal === 1) {
    next = addAffliction(next, 'curse');
    next = applyDamageToHero(next, 1, 'Ira del Santuario Corrupto');
    next = addLog(next, outcomeText, 'danger');
    if (next.screen === 'gameover') return next;
  } else if (finalVal === 2) {
    next = applyDamageToHero(next, 2, 'Ofrenda rechazada en el Santuario');
    next = addLog(next, outcomeText, 'danger');
    if (next.screen === 'gameover') return next;
  } else if (finalVal === 3) {
    next = healHero(next, 2);
    next = addLog(next, outcomeText, 'good');
  } else if (finalVal === 4) {
    next = cureAllAfflictions(next);
    next = grantXp(next, 1);
    next = addLog(next, outcomeText, 'good');
  } else if (finalVal === 5) {
    if (next.armor < next.maxArmor) {
      next = { ...next, armor: next.armor + 1 };
    } else {
      next = healHero(next, 4);
    }
    next = addLog(next, outcomeText, 'good');
  } else {
    next = cureAllAfflictions(next);
    next = healHero(next, 4);
    next = grantXp(next, 2);
    next = addLog(next, outcomeText, 'crit');
  }

  return {
    ...next,
    encounter: {
      ...enc,
      step: 'resolved',
      dungeonDie,
      outcomeText,
      outcomeTone,
    },
  };
}

/** Combat: confirm player attack damage and transition to victory or enemy attack */
export function confirmPlayerAttack(state: GameState): GameState {
  const enc = state.encounter;
  if (!enc || enc.kind !== 'combat' || enc.subPhase !== 'player_resolve') return state;

  // Do not confirm if there are still unresolved exploding crits (user can click them or click resolve)
  const rawDmg = getTotalCombatDamage(enc.playerDice);
  const poisonBonus = enc.enemy.poisonedTurns ? 4 : 0;
  const totalDmg = rawDmg + poisonBonus;

  const newEnemyHp = Math.max(0, enc.enemy.hp - totalDmg);
  let next: GameState = {
    ...state,
    encounter: {
      ...enc,
      enemy: { ...enc.enemy, hp: newEnemyHp },
      damageDealtThisTurn: totalDmg,
    },
  };

  next = addLog(
    next,
    `Infliges ${totalDmg} de daño a ${enc.enemy.name}${poisonBonus > 0 ? ' (incluye 4 de veneno)' : ''}.`,
    totalDmg > 0 ? 'good' : 'info'
  );

  // Check if enemy died!
  if (newEnemyHp <= 0) {
    return handleEnemyDefeated(next);
  }

  // Enemy survived: check Frost Potion
  if (enc.enemy.frozenThisTurn) {
    next = addLog(next, `${enc.enemy.name} está congelado y pierde su contraataque.`, 'good');
    return {
      ...next,
      encounter: {
        ...(next.encounter as Extract<EncounterState, { kind: 'combat' }>),
        enemy: { ...enc.enemy, hp: newEnemyHp, frozenThisTurn: false },
        subPhase: 'awaiting_player_roll',
        playerDice: [],
        dungeonDie: null,
        poisonDie: null,
        curseDie: null,
        turnNumber: enc.turnNumber + 1,
        lastSummary: `${enc.enemy.name} estaba congelado. ¡Vuelve a atacar!`,
      },
    };
  }

  return {
    ...next,
    encounter: {
      ...(next.encounter as Extract<EncounterState, { kind: 'combat' }>),
      subPhase: 'awaiting_enemy_roll',
      lastSummary: `${enc.enemy.name} resiste con ${newEnemyHp} HP y prepara su contraataque.`,
    },
  };
}

function handleEnemyDefeated(state: GameState): GameState {
  const enc = state.encounter;
  if (!enc || enc.kind !== 'combat') return state;

  // Og's Remains Phase 1 -> Phase 2!
  if (enc.enemy.bossId === 'ogs_remains' && enc.enemy.phase === 1) {
    const phase2 = createBoss('ogs_remains', 4, 2);
    let next = addLog(
      state,
      '¡Los Restos de Og se quiebran... pero el Corazón Carmesí despierta (Fase II)!',
      'crit'
    );
    next = withBanner(next, '¡FASE II: Corazón de Og!', 'danger');
    return {
      ...next,
      encounter: {
        ...enc,
        enemy: phase2,
        subPhase: 'awaiting_player_roll',
        playerDice: [],
        dungeonDie: null,
        poisonDie: null,
        curseDie: null,
        turnNumber: enc.turnNumber + 1,
        lastSummary: '¡El Corazón de Og late con furia! Última batalla por la Sangre de Og.',
      },
    };
  }

  // Og's Remains Phase 2 -> VICTORY!
  if (enc.enemy.bossId === 'ogs_remains' && enc.enemy.phase === 2) {
    let next = addLog(
      state,
      '¡HAS DERROTADO A OG Y RECLAMADO LA SANGRE DE OG! Victoria absoluta.',
      'crit'
    );
    return {
      ...next,
      screen: 'victory',
      encounter: null,
      stats: {
        ...next.stats,
        bossesSlain: next.stats.bossesSlain + 1,
      },
    };
  }

  // Floor Boss defeated -> reward choice + recharge Hero skills
  if (enc.enemy.isBoss) {
    let next = grantXp(state, enc.enemy.rewardXp);
    next = {
      ...next,
      gold: next.gold + enc.enemy.rewardGold,
      heroSkillsReady: true,
      dangersClearedInArea: next.dangersClearedInArea + 1,
      stats: { ...next.stats, bossesSlain: next.stats.bossesSlain + 1 },
    };
    next = addLog(
      next,
      `¡${enc.enemy.name} derrotado! +${enc.enemy.rewardXp} XP, +${enc.enemy.rewardGold} Oro y habilidades recargadas.`,
      'crit'
    );
    next = withBanner(next, `¡Jefe derrotado!`, 'crit');
    return {
      ...next,
      encounter: {
        ...enc,
        subPhase: 'victory_choice',
        lastSummary: 'Elige tu trofeo antes de descender al siguiente piso.',
      },
    };
  }

  // Standard Monster or Ghost defeated
  let next = grantXp(state, enc.enemy.rewardXp);
  next = {
    ...next,
    gold: next.gold + enc.enemy.rewardGold,
    dangersClearedInArea: next.dangersClearedInArea + 1,
    stats: { ...next.stats, monstersSlain: next.stats.monstersSlain + 1 },
  };
  next = addLog(
    next,
    `¡${enc.enemy.name} derrotado! Ganas +${enc.enemy.rewardXp} XP y +${enc.enemy.rewardGold} Oro.`,
    'good'
  );
  next = withBanner(next, `+${enc.enemy.rewardXp} XP · +${enc.enemy.rewardGold} Oro`, 'good');
  return finishCurrentChamber(next);
}

export function chooseBossTrophy(state: GameState, trophy: 'armor' | 'heal' | 'potion'): GameState {
  const enc = state.encounter;
  if (!enc || enc.kind !== 'combat' || enc.subPhase !== 'victory_choice') return state;
  let next = state;
  if (trophy === 'armor') {
    if (next.armor < next.maxArmor) {
      next = { ...next, armor: next.armor + 1 };
      next = addLog(next, 'Trofeo de Jefe: +1 Armadura.', 'good');
    } else {
      next = healHero(next, 5);
      next = addLog(next, 'Armadura al máximo: recuperas +5 HP.', 'good');
    }
  } else if (trophy === 'heal') {
    next = healHero(next, 5);
    next = { ...next, food: clamp(next.food + 1, 0, next.maxFood) };
    next = addLog(next, 'Trofeo de Jefe: +5 HP y +1 Comida.', 'good');
  } else {
    const res = grantRandomPotion(next);
    next = res.state;
    if (!res.granted) {
      next = { ...next, gold: next.gold + 4 };
      next = addLog(next, 'Bolsa llena: recibes +4 Oro.', 'good');
    }
  }
  return finishCurrentChamber(next);
}

export function nextCombatTurn(state: GameState): GameState {
  const enc = state.encounter;
  if (!enc || enc.kind !== 'combat' || enc.subPhase !== 'enemy_resolve') return state;
  return {
    ...state,
    encounter: {
      ...enc,
      subPhase: 'awaiting_player_roll',
      playerDice: [],
      dungeonDie: null,
      poisonDie: null,
      curseDie: null,
      turnNumber: enc.turnNumber + 1,
      lastSummary: `Turno ${enc.turnNumber + 1}: lanza tus dados de ataque.`,
    },
  };
}

/** Pay Feat cost (weapon charge, 1 XP, or 2 HP) to prepare rerolling a single die */
export function startFeatReroll(
  state: GameState,
  dieId: string,
  payment: 'weapon' | 'xp' | 'hp'
): GameState {
  const enc = state.encounter;
  if (!enc || enc.kind !== 'combat' || enc.subPhase !== 'player_resolve') return state;
  const target = enc.playerDice.find((d) => d.id === dieId);
  if (!target || target.featUsed || target.pendingCrit) return state;

  let next = state;
  if (payment === 'weapon') {
    if (next.weaponCharges <= 0) return state;
    next = { ...next, weaponCharges: next.weaponCharges - 1 };
    next = addLog(next, 'Usas 1 carga de arma de la Armería para relanzar gratis.', 'info');
  } else if (payment === 'xp') {
    if (next.xp < 1) return state;
    next = grantXp(next, -1);
    next = addLog(next, 'Proeza (−1 XP): relanzas un dado.', 'info');
  } else {
    if (next.hp <= 2) return state;
    next = { ...next, hp: next.hp - 2 };
    next = addLog(next, 'Proeza (−2 HP): relanzas un dado.', 'danger');
  }

  return {
    ...next,
    encounter: {
      ...enc,
      rerollingDieId: dieId,
      rerollMode: 'feat',
    },
  };
}

export function startCritExplode(state: GameState, dieId: string): GameState {
  const enc = state.encounter;
  if (!enc || enc.kind !== 'combat' || enc.subPhase !== 'player_resolve') return state;
  const target = enc.playerDice.find((d) => d.id === dieId);
  if (!target || !target.pendingCrit) return state;

  return {
    ...state,
    encounter: {
      ...enc,
      rerollingDieId: dieId,
      rerollMode: 'crit',
    },
  };
}

/** Use a potion from inventory */
export function usePotion(state: GameState, potionId: PotionId): GameState {
  if (!state.potions.includes(potionId)) return state;
  const def = POTIONS[potionId];
  const enc = state.encounter;

  const consume = (s: GameState): GameState => ({
    ...s,
    potions: s.potions.filter((p) => p !== potionId),
  });

  if (def.category === 'offensive') {
    if (!enc || enc.kind !== 'combat' || enc.subPhase === 'victory_choice') return state;
    let next = consume(state);
    if (potionId === 'fire') {
      const newHp = Math.max(0, enc.enemy.hp - 7);
      next = {
        ...next,
        encounter: { ...enc, enemy: { ...enc.enemy, hp: newHp } },
      };
      next = addLog(next, `¡Poción de Fuego! Infliges 7 de daño directo a ${enc.enemy.name}.`, 'crit');
      next = withBanner(next, '¡Fuego: 7 daño directo!', 'crit');
      if (newHp <= 0) return handleEnemyDefeated(next);
      return next;
    }
    if (potionId === 'frost') {
      next = {
        ...next,
        encounter: { ...enc, enemy: { ...enc.enemy, frozenThisTurn: true } },
      };
      next = addLog(next, `¡Poción de Escarcha! ${enc.enemy.name} no contraatacará este turno.`, 'good');
      next = withBanner(next, 'Enemigo congelado', 'good');
      return next;
    }
    if (potionId === 'poison') {
      const newHp = Math.max(0, enc.enemy.hp - 4);
      next = {
        ...next,
        encounter: {
          ...enc,
          enemy: { ...enc.enemy, hp: newHp, poisonedTurns: true },
        },
      };
      next = addLog(next, `¡Poción de Veneno! 4 de daño inmediato y 4 cada turno.`, 'good');
      next = withBanner(next, 'Enemigo envenenado (−4/turno)', 'good');
      if (newHp <= 0) return handleEnemyDefeated(next);
      return next;
    }
  }

  // Defensive potions
  if (potionId === 'healing') {
    let next = consume(state);
    next = healHero(next, 6);
    next = addLog(next, 'Bebes Poción Curativa: recuperas +6 HP.', 'good');
    next = withBanner(next, '+6 HP', 'good');
    return next;
  }

  if (potionId === 'holy') {
    let next = consume(state);
    next = cureAllAfflictions(next);
    next = withBanner(next, 'Aflicciones curadas', 'good');
    return next;
  }

  if (potionId === 'perception') {
    // Auto-pass skill check if inside ready skill_room, or cure Blindness
    if (enc && enc.kind === 'skill_room' && enc.step === 'ready') {
      let next = consume(state);
      next = addLog(next, 'Poción de Percepción: ¡éxito automático en la Prueba de Habilidad!', 'good');
      return {
        ...next,
        encounter: { ...enc, autoPassedByPotion: true },
      };
    }
    if (state.afflictions.includes('blindness')) {
      let next = consume(state);
      next = {
        ...next,
        afflictions: next.afflictions.filter((a) => a !== 'blindness'),
      };
      next = addLog(next, 'Poción de Percepción: recuperas la vista (Ceguera curada).', 'good');
      next = withBanner(next, 'Ceguera curada', 'good');
      return next;
    }
  }

  return state;
}

/** Hero Combat / Exploration Skills */
export function useHeroSkill(
  state: GameState,
  opts?: { mageSpell?: 'fire' | 'frost' | 'poison'; backstabDieId?: string }
): GameState {
  if (!state.heroSkillsReady) return state;
  const enc = state.encounter;

  // COMBAT SKILLS
  if (enc && enc.kind === 'combat' && enc.subPhase !== 'victory_choice') {
    if (state.heroId === 'crusader') {
      const dmg = Math.max(2, (state.armor + state.tempArmor) * 2);
      const newHp = Math.max(0, enc.enemy.hp - dmg);
      let next: GameState = {
        ...state,
        heroSkillsReady: false,
        encounter: { ...enc, enemy: { ...enc.enemy, hp: newHp } },
      };
      next = addLog(next, `Habilidad Aturdir: infliges ${dmg} de daño directo.`, 'crit');
      next = withBanner(next, `¡Aturdir: ${dmg} daño!`, 'crit');
      if (newHp <= 0) return handleEnemyDefeated(next);
      return next;
    }

    if (state.heroId === 'rogue' && enc.subPhase === 'player_resolve' && opts?.backstabDieId) {
      const updated = enc.playerDice.map((d) =>
        d.id === opts.backstabDieId ? { ...d, backstabbed: true } : d
      );
      let next: GameState = {
        ...state,
        heroSkillsReady: false,
        encounter: { ...enc, playerDice: updated },
      };
      next = addLog(next, 'Habilidad Puñalada: ¡duplicas el daño de ese dado!', 'crit');
      next = withBanner(next, '¡Puñalada ×2!', 'crit');
      return next;
    }

    if (state.heroId === 'mage' && opts?.mageSpell) {
      let next: GameState = { ...state, heroSkillsReady: false };
      if (opts.mageSpell === 'fire') {
        const newHp = Math.max(0, enc.enemy.hp - 7);
        next = { ...next, encounter: { ...enc, enemy: { ...enc.enemy, hp: newHp } } };
        next = addLog(next, 'Conjuración (Fuego): 7 de daño directo.', 'crit');
        if (newHp <= 0) return handleEnemyDefeated(next);
        return next;
      }
      if (opts.mageSpell === 'frost') {
        next = {
          ...next,
          encounter: { ...enc, enemy: { ...enc.enemy, frozenThisTurn: true } },
        };
        next = addLog(next, 'Conjuración (Escarcha): enemigo congelado este turno.', 'good');
        return next;
      }
      const newHp = Math.max(0, enc.enemy.hp - 4);
      next = {
        ...next,
        encounter: { ...enc, enemy: { ...enc.enemy, hp: newHp, poisonedTurns: true } },
      };
      next = addLog(next, 'Conjuración (Veneno): 4 daño ahora y cada turno.', 'good');
      if (newHp <= 0) return handleEnemyDefeated(next);
      return next;
    }

    if (state.heroId === 'priestess') {
      let next = healHero({ ...state, heroSkillsReady: false }, 4);
      next = addLog(next, 'Habilidad Milagro: recuperas +4 HP en combate.', 'good');
      next = withBanner(next, 'Milagro: +4 HP', 'good');
      return next;
    }
    return state;
  }

  // EXPLORATION SKILLS (when on the 3x3 map)
  if (!enc && !state.pendingAreaTransition) {
    if (state.heroId === 'crusader') {
      let next: GameState = { ...state, heroSkillsReady: false, tempArmor: state.tempArmor + 1 };
      next = addLog(next, 'Habilidad Escudo: +1 Armadura temporal para la siguiente cámara.', 'good');
      next = withBanner(next, 'Escudo: +1 Armadura', 'good');
      return next;
    }
    if (state.heroId === 'rogue') {
      let next: GameState = { ...state, heroSkillsReady: false, evasionActive: true };
      next = addLog(next, 'Habilidad Evasión: saltarás el encuentro de la siguiente cámara.', 'good');
      next = withBanner(next, 'Evasión lista', 'good');
      return next;
    }
    if (state.heroId === 'mage') {
      // Reveal up to 3 unrevealed rooms immediately
      let revealedCount = 0;
      const nextGrid = state.grid.map((r) =>
        r.map((cell) => {
          if (!cell.revealed && revealedCount < 3) {
            revealedCount++;
            return { ...cell, revealed: true };
          }
          return cell;
        })
      );
      if (revealedCount === 0) return state;
      let next: GameState = { ...state, heroSkillsReady: false, grid: nextGrid };
      next = addLog(next, `Clarividencia revela ${revealedCount} cámaras ocultas del área.`, 'good');
      next = withBanner(next, `${revealedCount} cámaras reveladas`, 'good');
      return next;
    }
    if (state.heroId === 'priestess') {
      let next = healHero({ ...state, heroSkillsReady: false }, 2);
      next = cureAllAfflictions(next);
      next = addLog(next, 'Bendición: +2 HP y aflicciones purificadas.', 'good');
      next = withBanner(next, 'Bendición: +2 HP', 'good');
      return next;
    }
  }

  return state;
}

/** Room actions: Bonfire, Hermit, Crow, Merchant, Hunter, Shrine */
export function chooseBonfireOption(
  state: GameState,
  choice: 'sharpen' | 'forage' | 'rest'
): GameState {
  const enc = state.encounter;
  if (!enc || enc.kind !== 'bonfire' || enc.resolved) return state;

  let next = state;
  let chosenText = '';
  if (choice === 'sharpen') {
    next = grantXp(next, 1);
    chosenText = 'Afilas tu hoja junto a las brasas: +1 XP.';
  } else if (choice === 'forage') {
    next = { ...next, food: clamp(next.food + 1, 0, next.maxFood) };
    chosenText = 'Encuentras provisiones secas cerca del fuego: +1 Comida.';
  } else {
    next = healHero(next, 2);
    chosenText = 'Descansas al calor de la hoguera: +2 HP.';
  }
  next = addLog(next, chosenText, 'good');
  return {
    ...next,
    encounter: { kind: 'bonfire', resolved: true, chosenText },
  };
}

export function chooseHermitOption(
  state: GameState,
  choice: 'brew' | 'pray' | 'rest' | 'tunnel',
  potionId?: PotionId
): GameState {
  const enc = state.encounter;
  if (!enc || enc.kind !== 'hermit') return state;

  if (choice === 'brew') {
    if (!potionId) {
      return { ...state, encounter: { ...enc, step: 'pick_potion' } };
    }
    if (state.potions.length >= 2 || state.potions.includes(potionId)) return state;
    const text = `El Ermitaño destila una ${POTIONS[potionId].name} para ti.`;
    const next = addLog({ ...state, potions: [...state.potions, potionId] }, text, 'good');
    return { ...next, encounter: { kind: 'hermit', step: 'resolved', chosenText: text } };
  }

  if (choice === 'pray') {
    let next = cureAllAfflictions(state);
    next = healHero(next, 2);
    const text = 'Oración del Ermitaño: purifica tus aflicciones y recuperas +2 HP.';
    next = addLog(next, text, 'good');
    return { ...next, encounter: { kind: 'hermit', step: 'resolved', chosenText: text } };
  }

  if (choice === 'rest') {
    let next = healHero(state, 3);
    const text = 'Reposas en la gruta del Ermitaño: recuperas +3 HP.';
    next = addLog(next, text, 'good');
    return { ...next, encounter: { kind: 'hermit', step: 'resolved', chosenText: text } };
  }

  // Tunnel: swap two unvisited non-boss chambers on the map
  const swappable: ChamberCell[] = [];
  for (const row of state.grid) {
    for (const c of row) {
      if (!c.visited && c.type !== 'boss') swappable.push(c);
    }
  }
  if (swappable.length >= 2) {
    const a = swappable[0];
    const b = swappable[swappable.length - 1];
    const nextGrid = state.grid.map((r) =>
      r.map((cell) => {
        if (cell.row === a.row && cell.col === a.col) {
          return { ...b, row: a.row, col: a.col, revealed: true };
        }
        if (cell.row === b.row && cell.col === b.col) {
          return { ...a, row: b.row, col: b.col, revealed: true };
        }
        return cell;
      })
    );
    const text = `Túnel del Ermitaño: intercambia y revela ${a.name} ↔ ${b.name}.`;
    const next = addLog({ ...state, grid: nextGrid }, text, 'good');
    return { ...next, encounter: { kind: 'hermit', step: 'resolved', chosenText: text } };
  }

  return {
    ...state,
    encounter: {
      kind: 'hermit',
      step: 'resolved',
      chosenText: 'No quedan suficientes cámaras sin visitar para abrir un túnel.',
    },
  };
}

export function chooseCrowOption(state: GameState, feed: boolean): GameState {
  const enc = state.encounter;
  if (!enc || enc.kind !== 'crow' || enc.step !== 'choose') return state;

  if (feed && state.food > 0) {
    const text =
      'Compartes 1 Comida con el Cuervo. Ahora te acompaña y puede revelar 2 cámaras ocultas una vez por piso.';
    const next = addLog(
      { ...state, food: state.food - 1, hasCrow: true, crowUsedThisFloor: false },
      text,
      'good'
    );
    return { ...next, encounter: { kind: 'crow', step: 'resolved', outcomeText: text } };
  }

  if (state.gold > 0) {
    const text = 'Ignoras al Cuervo; desciende en picado, te roba 1 Oro y desaparece.';
    const next = addLog({ ...state, gold: state.gold - 1 }, text, 'danger');
    return { ...next, encounter: { kind: 'crow', step: 'resolved', outcomeText: text } };
  }

  const text = 'No tienes oro ni comida: el Cuervo grazna furioso y te araña (−1 HP).';
  let next = addLog(state, text, 'danger');
  next = applyDamageToHero(next, 1, 'Arañado por El Cuervo');
  if (next.screen === 'gameover') return next;
  return { ...next, encounter: { kind: 'crow', step: 'resolved', outcomeText: text } };
}

export function useCrowCompanion(state: GameState): GameState {
  if (!state.hasCrow || state.crowUsedThisFloor || state.encounter !== null) return state;
  let revealed = 0;
  const nextGrid = state.grid.map((r) =>
    r.map((cell) => {
      if (!cell.revealed && revealed < 2) {
        revealed++;
        return { ...cell, revealed: true };
      }
      return cell;
    })
  );
  if (revealed === 0) return state;
  let next: GameState = { ...state, grid: nextGrid, crowUsedThisFloor: true };
  next = addLog(next, `Ojo de Cuervo: tu compañero sobrevuela el área y revela ${revealed} cámaras.`, 'good');
  next = withBanner(next, `Cuervo: ${revealed} cámaras reveladas`, 'good');
  return next;
}

export function merchantTrade(
  state: GameState,
  action:
    | { kind: 'buy_food' }
    | { kind: 'buy_bandage' }
    | { kind: 'buy_elixir' }
    | { kind: 'buy_armor' }
    | { kind: 'buy_potion'; potionId: PotionId }
    | { kind: 'sell_potion'; potionId: PotionId }
    | { kind: 'sell_armor' }
): GameState {
  const enc = state.encounter;
  if (!enc || enc.kind !== 'merchant') return state;

  let next = state;
  if (action.kind === 'buy_food') {
    if (next.gold < 1 || next.food >= next.maxFood) return state;
    next = { ...next, gold: next.gold - 1, food: next.food + 1 };
    next = addLog(next, 'Compras 1 Ración por 1 Oro.', 'good');
  } else if (action.kind === 'buy_bandage') {
    if (next.gold < 2 || next.hp >= next.maxHp) return state;
    next = healHero({ ...next, gold: next.gold - 2 }, 2);
    next = addLog(next, 'Compras vendas por 2 Oro (+2 HP).', 'good');
  } else if (action.kind === 'buy_elixir') {
    if (next.gold < 4 || next.hp >= next.maxHp) return state;
    next = healHero({ ...next, gold: next.gold - 4 }, 5);
    next = addLog(next, 'Compras elixir del mercader por 4 Oro (+5 HP).', 'good');
  } else if (action.kind === 'buy_armor') {
    if (next.gold < 5 || next.armor >= next.maxArmor) return state;
    next = { ...next, gold: next.gold - 5, armor: next.armor + 1 };
    next = addLog(next, 'Compras placa de Armadura por 5 Oro (+1 Armadura).', 'good');
  } else if (action.kind === 'buy_potion') {
    const cost = POTIONS[action.potionId].buyCost;
    if (
      next.gold < cost ||
      next.potions.length >= 2 ||
      next.potions.includes(action.potionId)
    ) {
      return state;
    }
    next = {
      ...next,
      gold: next.gold - cost,
      potions: [...next.potions, action.potionId],
    };
    next = addLog(next, `Compras ${POTIONS[action.potionId].name} por ${cost} Oro.`, 'good');
  } else if (action.kind === 'sell_potion') {
    if (!next.potions.includes(action.potionId)) return state;
    const val = POTIONS[action.potionId].sellValue;
    next = {
      ...next,
      gold: next.gold + val,
      potions: next.potions.filter((p) => p !== action.potionId),
    };
    next = addLog(next, `Vendes ${POTIONS[action.potionId].name} por +${val} Oro.`, 'info');
  } else if (action.kind === 'sell_armor') {
    if (next.armor <= 0) return state;
    next = { ...next, armor: next.armor - 1, gold: next.gold + 3 };
    next = addLog(next, 'Vendes 1 pieza de Armadura por +3 Oro.', 'info');
  }

  return next;
}

export function hunterTrade(
  state: GameState,
  action: 'buy_ration' | 'buy_camp_meal' | 'buy_poison_potion' | 'buy_fire_potion'
): GameState {
  const enc = state.encounter;
  if (!enc || enc.kind !== 'hunter') return state;
  const rationCost = state.floor; // Official rule: Hunter ration costs current Floor in Gold!

  let next = state;
  if (action === 'buy_ration') {
    if (next.gold < rationCost || next.food >= next.maxFood) return state;
    next = { ...next, gold: next.gold - rationCost, food: next.food + 1 };
    next = addLog(next, `El Cazador te vende 1 Comida por ${rationCost} Oro.`, 'good');
  } else if (action === 'buy_camp_meal') {
    const cost = Math.max(2, state.floor + 1);
    if (next.gold < cost) return state;
    next = healHero({ ...next, gold: next.gold - cost, food: clamp(next.food + 1, 0, next.maxFood) }, 2);
    next = addLog(next, `Carne asada del Cazador (${cost} Oro): +1 Comida y +2 HP.`, 'good');
  } else if (action === 'buy_poison_potion' || action === 'buy_fire_potion') {
    const pid: PotionId = action === 'buy_poison_potion' ? 'poison' : 'fire';
    if (next.gold < 4 || next.potions.length >= 2 || next.potions.includes(pid)) return state;
    next = { ...next, gold: next.gold - 4, potions: [...next.potions, pid] };
    next = addLog(next, `Compras ${POTIONS[pid].name} al Cazador por 4 Oro.`, 'good');
  }
  return next;
}

export function prepareShrineRoll(state: GameState, payGold: boolean): GameState {
  const enc = state.encounter;
  if (!enc || enc.kind !== 'shrine' || enc.step !== 'offer') return state;
  if (payGold && state.gold < 1) return state;
  return {
    ...state,
    gold: payGold ? state.gold - 1 : state.gold,
    encounter: {
      ...enc,
      paidGold: payGold,
      step: 'rolling',
    },
  };
}
