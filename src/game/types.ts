export type HeroId = 'crusader' | 'rogue' | 'mage' | 'priestess';

export type PotionId =
  | 'fire'
  | 'frost'
  | 'poison'
  | 'healing'
  | 'holy'
  | 'perception';

export type AfflictionId = 'poison' | 'curse' | 'blindness';

export type ChamberType =
  | 'monster'
  | 'trap'
  | 'tomb'
  | 'treasure'
  | 'bonfire'
  | 'hermit'
  | 'shrine'
  | 'armory'
  | 'crow'
  | 'merchant'
  | 'hunter'
  | 'boss';

export type BossId =
  | 'ghoul'
  | 'kings_protector'
  | 'spider_queen'
  | 'cursed_dragon'
  | 'ogs_remains';

export type DieKind = 'character' | 'dungeon' | 'poison' | 'curse';

export interface HeroDefinition {
  id: HeroId;
  name: string;
  title: string;
  description: string;
  startHp: number;
  maxHp: number;
  startArmor: number;
  startFood: number;
  startGold: number;
  startPotion?: PotionId;
  combatSkill: {
    name: string;
    description: string;
  };
  explorationSkill: {
    name: string;
    description: string;
  };
}

export interface PotionDefinition {
  id: PotionId;
  name: string;
  category: 'offensive' | 'defensive';
  description: string;
  buyCost: number;
  sellValue: number;
  accent: string;
}

export interface ChamberTemplate {
  id: string;
  type: ChamberType;
  name: string;
  subtitle: string;
  variant?: string;
}

export interface ChamberCell {
  row: number;
  col: number;
  templateId: string;
  type: ChamberType;
  name: string;
  subtitle: string;
  variant?: string;
  revealed: boolean;
  visited: boolean;
  resolved: boolean;
  bossId?: BossId;
}

export interface BossDefinition {
  id: BossId;
  name: string;
  subtitle: string;
  abilityName: string;
  abilityDesc: string;
  isFinal?: boolean;
}

export interface ActiveEnemy {
  id: string;
  name: string;
  subtitle: string;
  hp: number;
  maxHp: number;
  damage: number;
  isBoss: boolean;
  bossId?: BossId;
  phase?: 1 | 2;
  abilityName?: string;
  abilityDesc?: string;
  poisonedTurns: boolean; // Poison potion active on monster
  frozenThisTurn: boolean; // Frost potion active
  rewardXp: number;
  rewardGold: number;
}

export interface RolledDie {
  id: string;
  kind: DieKind;
  face: number; // 1..6
  /** Effective value after curse modifier (-1) or Backstab doubling */
  effectiveValue: number;
  /** Accumulated value from previous exploding 6s on this die */
  critBank: number;
  /** True when the die rolled a 6 and can/must explode */
  pendingCrit: boolean;
  /** True if a crit chain rolled a 1 and fizzled the entire die */
  critFizzled: boolean;
  /** True if already rerolled once via Feat this phase */
  featUsed: boolean;
  /** True if Rogue Backstab doubled this die */
  backstabbed: boolean;
  /** For poison/curse dice: did the affliction icon trigger? */
  triggered?: boolean;
}

export type CombatSubPhase =
  | 'awaiting_player_roll'
  | 'rolling_player'
  | 'player_resolve' // player can trigger crit explodes, use Feats, use Backstab, then confirm damage
  | 'awaiting_enemy_roll'
  | 'rolling_enemy'
  | 'enemy_resolve'
  | 'victory_choice'; // boss reward choice

export type EncounterState =
  | {
      kind: 'combat';
      enemy: ActiveEnemy;
      subPhase: CombatSubPhase;
      playerDice: RolledDie[];
      dungeonDie: RolledDie | null;
      poisonDie: RolledDie | null;
      curseDie: RolledDie | null;
      lastSummary: string;
      turnNumber: number;
      damageDealtThisTurn: number;
      enemyRolledDamage: number;
      enemyPierced: boolean;
      enemyMissed: boolean;
      /** Which single die is currently being rerolled (crit or feat) */
      rerollingDieId: string | null;
      rerollMode: 'crit' | 'feat' | null;
    }
  | {
      kind: 'skill_room';
      chamberType: 'trap' | 'tomb' | 'treasure' | 'armory';
      title: string;
      subtitle: string;
      variant?: string;
      step:
        | 'ready'
        | 'rolling'
        | 'tomb_shift' // Tomb success lets player pick -1 / 0 / +1 on dungeon die
        | 'resolved';
      characterDice: RolledDie[];
      dungeonDie: RolledDie | null;
      poisonDie: RolledDie | null;
      curseDie: RolledDie | null;
      checkPassed: boolean;
      autoPassedByPotion?: boolean;
      shiftedDungeonValue?: number;
      outcomeText: string;
      outcomeTone: 'good' | 'bad' | 'neutral';
      guaranteedGoldAwarded?: number;
    }
  | {
      kind: 'shrine';
      step: 'offer' | 'rolling' | 'resolved';
      paidGold: boolean;
      dungeonDie: RolledDie | null;
      outcomeText: string;
      outcomeTone: 'good' | 'bad' | 'neutral';
    }
  | {
      kind: 'bonfire';
      resolved: boolean;
      chosenText?: string;
    }
  | {
      kind: 'hermit';
      step: 'choose' | 'pick_potion' | 'swap_rooms' | 'resolved';
      selectedSwapFirst?: { row: number; col: number } | null;
      chosenText?: string;
    }
  | {
      kind: 'crow';
      step: 'choose' | 'resolved';
      outcomeText?: string;
    }
  | {
      kind: 'merchant';
      boughtItems: string[];
    }
  | {
      kind: 'hunter';
      boughtItems: string[];
    };

export interface LogEntry {
  id: number;
  floor: number;
  area: number;
  text: string;
  tone: 'info' | 'good' | 'danger' | 'crit' | 'lore';
}

export interface GameState {
  screen: 'title' | 'playing' | 'victory' | 'gameover';
  heroId: HeroId;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  food: number;
  maxFood: number;
  gold: number;
  xp: number;
  /** 1..4 based on XP thresholds 0, 6, 12, 18 */
  rank: 1 | 2 | 3 | 4;
  potions: PotionId[];
  afflictions: AfflictionId[];
  /** Hero skill availability (both share the Hero card flip in Mini Rogue, refreshed on Bonfire/Boss) */
  heroSkillsReady: boolean;
  /** Temporary +1 Armor from Crusader Shield for next room */
  tempArmor: number;
  /** Skip next room from Rogue Evasion */
  evasionActive: boolean;
  /** Mage Foresight or Crow peek mode active on map */
  mapActionMode: null | 'foresight' | 'crow_swap' | 'hermit_swap';
  mapActionRemaining: number;
  swapSelection: { row: number; col: number } | null;
  /** Armory salvaged weapon charges for free Combat Feats */
  weaponCharges: number;
  /** Crow companion recruited */
  hasCrow: boolean;
  crowUsedThisFloor: boolean;
  /** Current progression */
  floor: 1 | 2 | 3 | 4;
  area: number; // 1..10
  grid: ChamberCell[][];
  playerPos: { row: number; col: number };
  /** Tracks monsters/traps cleared in current area for Treasure bonus */
  dangersClearedInArea: number;
  /** Pool of floor bosses not yet fought (for floors 1..3) */
  remainingFloorBosses: BossId[];
  /** Current active room encounter, or null when choosing next chamber on the 3x3 map */
  encounter: EncounterState | null;
  /** Narrative chronicle */
  log: LogEntry[];
  nextLogId: number;
  /** Stats for end screen */
  stats: {
    monstersSlain: number;
    bossesSlain: number;
    critsRolled: number;
    chambersExplored: number;
    turnsTaken: number;
  };
  /** Visual toast banner */
  banner: { text: string; tone: 'info' | 'good' | 'danger' | 'crit' } | null;
  /** Whether we're awaiting area transition (eating food) */
  pendingAreaTransition: boolean;
  /** Cause of death on gameover */
  deathCause?: string;
}

export interface DiceRollRequest {
  id: number;
  dice: Array<{ id: string; kind: DieKind }>;
  impulse?: { x: number; y: number };
}

export interface DiceRollResult {
  requestId: number;
  results: Array<{ id: string; kind: DieKind; face: number }>;
}
