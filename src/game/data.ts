import {
  BossDefinition,
  BossId,
  ChamberTemplate,
  HeroDefinition,
  HeroId,
  PotionDefinition,
  PotionId,
} from './types';

export const XP_RANK_THRESHOLDS: Record<1 | 2 | 3 | 4, number> = {
  1: 0,
  2: 6,
  3: 12,
  4: 18,
};

export function rankFromXp(xp: number): 1 | 2 | 3 | 4 {
  if (xp >= 18) return 4;
  if (xp >= 12) return 3;
  if (xp >= 6) return 2;
  return 1;
}

export interface FloorMeta {
  floor: 1 | 2 | 3 | 4;
  name: string;
  subtitle: string;
  areas: number[];
  bossArea: number;
  monsterNames: [string, string, string];
}

export const FLOORS: FloorMeta[] = [
  {
    floor: 1,
    name: 'Las Cloacas',
    subtitle: 'Pasadizos anegados bajo la ciudad vieja',
    areas: [1, 2, 3],
    bossArea: 3,
    monsterNames: ['Jauría de Ratas', 'Goblin Carroñero', 'Limonero Fétido'],
  },
  {
    floor: 2,
    name: 'La Mazmorra',
    subtitle: 'Celdas olvidadas y hierro oxidado',
    areas: [4, 5],
    bossArea: 5,
    monsterNames: ['Esqueleto Errante', 'Orco Carcelero', 'Gárgola Sombría'],
  },
  {
    floor: 3,
    name: 'Las Catacumbas',
    subtitle: 'Osarios donde murmuran los caídos',
    areas: [6, 7],
    bossArea: 7,
    monsterNames: ['Acólito Profano', 'Araña de Cripta', 'Caballero Hueco'],
  },
  {
    floor: 4,
    name: 'El Bastión Hundido',
    subtitle: 'El santuario sellado de la Sangre de Og',
    areas: [8, 9, 10],
    bossArea: 10,
    monsterNames: ['Centinela Abisal', 'Minotauro de Tinta', 'Espectro Carmesí'],
  },
];

export function floorForArea(area: number): FloorMeta {
  const found = FLOORS.find((f) => f.areas.includes(area));
  return found ?? FLOORS[3];
}

export const HEROES: Record<HeroId, HeroDefinition> = {
  crusader: {
    id: 'crusader',
    name: 'Cruzado',
    title: 'Escudo de Hierro',
    description:
      'Veterano acorazado capaz de soportar golpes brutales y devolverlos con su escudo.',
    startHp: 10,
    maxHp: 20,
    startArmor: 1,
    startFood: 4,
    startGold: 0,
    combatSkill: {
      name: 'Aturdir',
      description: 'Inflige daño directo igual al doble de tu Armadura (mín. 2).',
    },
    explorationSkill: {
      name: 'Escudo',
      description: '+1 de Armadura temporal en la siguiente cámara.',
    },
  },
  rogue: {
    id: 'rogue',
    name: 'Pícara',
    title: 'Sombra del Callejón',
    description:
      'Ágil y oportunista. Entra con bolsa llena de oro y evade peligros letales.',
    startHp: 10,
    maxHp: 20,
    startArmor: 0,
    startFood: 3,
    startGold: 5,
    combatSkill: {
      name: 'Puñalada',
      description: 'Duplica el valor de uno de tus dados de personaje en este ataque.',
    },
    explorationSkill: {
      name: 'Evasión',
      description: 'Cruza la siguiente cámara sin activar su encuentro.',
    },
  },
  mage: {
    id: 'mage',
    name: 'Mago',
    title: 'Escriba Arcano',
    description:
      'Domina conjuros elementales y visiones que revelan cámaras ocultas entre la tinta.',
    startHp: 11,
    maxHp: 20,
    startArmor: 0,
    startFood: 3,
    startGold: 3,
    startPotion: 'perception',
    combatSkill: {
      name: 'Conjuración',
      description: 'Aplica gratis el efecto de Fuego (7 daño), Escarcha o Veneno.',
    },
    explorationSkill: {
      name: 'Clarividencia',
      description: 'Revela hasta 3 cámaras ocultas del área actual.',
    },
  },
  priestess: {
    id: 'priestess',
    name: 'Sacerdotisa',
    title: 'Llama Consagrada',
    description:
      'Alta vitalidad y bendiciones purificadoras contra el veneno y la maldición.',
    startHp: 13,
    maxHp: 20,
    startArmor: 0,
    startFood: 3,
    startGold: 2,
    startPotion: 'holy',
    combatSkill: {
      name: 'Milagro',
      description: 'Recupera 4 HP al instante en medio del combate.',
    },
    explorationSkill: {
      name: 'Bendición',
      description: 'Recupera 2 HP y purifica todas tus aflicciones.',
    },
  },
};

export const POTIONS: Record<PotionId, PotionDefinition> = {
  fire: {
    id: 'fire',
    name: 'Poción de Fuego',
    category: 'offensive',
    description: 'Inflige 7 de daño directo al enemigo (ignora defensas).',
    buyCost: 5,
    sellValue: 3,
    accent: '#b83227',
  },
  frost: {
    id: 'frost',
    name: 'Poción de Escarcha',
    category: 'offensive',
    description: 'Congela al enemigo: no contraataca en este turno.',
    buyCost: 5,
    sellValue: 3,
    accent: '#2c6e8a',
  },
  poison: {
    id: 'poison',
    name: 'Poción de Veneno',
    category: 'offensive',
    description: 'El enemigo sufre 4 de daño inmediato y 4 al inicio de cada turno.',
    buyCost: 5,
    sellValue: 3,
    accent: '#2f6e3e',
  },
  healing: {
    id: 'healing',
    name: 'Poción Curativa',
    category: 'defensive',
    description: 'Recupera 6 HP en cualquier momento.',
    buyCost: 5,
    sellValue: 3,
    accent: '#9c1f2e',
  },
  holy: {
    id: 'holy',
    name: 'Poción Sagrada',
    category: 'defensive',
    description: 'Cura al instante Veneno, Maldición y Ceguera.',
    buyCost: 5,
    sellValue: 3,
    accent: '#9b7422',
  },
  perception: {
    id: 'perception',
    name: 'Poción de Percepción',
    category: 'defensive',
    description: 'Supera automáticamente una Prueba de Habilidad o cura la Ceguera.',
    buyCost: 5,
    sellValue: 3,
    accent: '#5a3a7a',
  },
};

export const ALL_POTION_IDS: PotionId[] = [
  'fire',
  'frost',
  'poison',
  'healing',
  'holy',
  'perception',
];

/**
 * Exact 20-Chamber Base Pool from Mini Rogue Retail Edition (2021):
 * Monster x3, Trap x4, Tomb x4, Treasure x2,
 * Bonfire x1, Hermit x1, Shrine x1, Armory x1, Crow x1, Merchant x1, Hunter x1
 */
export const CHAMBER_POOL: ChamberTemplate[] = [
  { id: 'monster_1', type: 'monster', name: 'Guardia de la Cámara', subtitle: 'Combate', variant: '0' },
  { id: 'monster_2', type: 'monster', name: 'Acechador Oscuro', subtitle: 'Combate', variant: '1' },
  { id: 'monster_3', type: 'monster', name: 'Bestia de la Profundidad', subtitle: 'Combate', variant: '2' },

  { id: 'trap_1', type: 'trap', name: 'Pasarela de Púas', subtitle: 'Trampa', variant: 'spikes' },
  { id: 'trap_2', type: 'trap', name: 'Nido de Murciélagos', subtitle: 'Trampa', variant: 'bats' },
  { id: 'trap_3', type: 'trap', name: 'Niebla Ácida', subtitle: 'Trampa', variant: 'acid' },
  { id: 'trap_4', type: 'trap', name: 'Bóveda Inestable', subtitle: 'Trampa', variant: 'collapse' },

  { id: 'tomb_1', type: 'tomb', name: 'Corredor Olvidado', subtitle: 'Tumba', variant: 'corridor' },
  { id: 'tomb_2', type: 'tomb', name: 'Cueva Húmeda', subtitle: 'Tumba', variant: 'damp_cave' },
  { id: 'tomb_3', type: 'tomb', name: 'Refugio Vacío', subtitle: 'Tumba', variant: 'empty_shelter' },
  { id: 'tomb_4', type: 'tomb', name: 'Sarcófago Sellado', subtitle: 'Tumba', variant: 'ancient_tomb' },

  { id: 'treasure_1', type: 'treasure', name: 'Cofre Herrumbroso', subtitle: 'Tesoro', variant: 'chest' },
  { id: 'treasure_2', type: 'treasure', name: 'Relicario Oculto', subtitle: 'Tesoro', variant: 'reliquary' },

  { id: 'bonfire', type: 'bonfire', name: 'Hoguera', subtitle: 'Descanso' },
  { id: 'hermit', type: 'hermit', name: 'El Ermitaño', subtitle: 'Refugio' },
  { id: 'shrine', type: 'shrine', name: 'Santuario Corrupto', subtitle: 'Altar' },
  { id: 'armory', type: 'armory', name: 'Armería', subtitle: 'Equipo' },
  { id: 'crow', type: 'crow', name: 'El Cuervo', subtitle: 'Compañero' },
  { id: 'merchant', type: 'merchant', name: 'Mercader Errante', subtitle: 'Comercio' },
  { id: 'hunter', type: 'hunter', name: 'El Cazador', subtitle: 'Provisiones' },
];

export const BOSSES: Record<BossId, BossDefinition> = {
  ghoul: {
    id: 'ghoul',
    name: 'El Necrófago',
    subtitle: 'Devorador de Recuerdos',
    abilityName: 'Debilitar',
    abilityDesc: 'Cuando te hiere, drenas 1 XP (o 1 HP adicional si no tienes XP).',
  },
  kings_protector: {
    id: 'kings_protector',
    name: 'Protector del Rey',
    subtitle: 'Armadura Juramentada',
    abilityName: 'Maldición',
    abilityDesc: 'Cuando te hiere, te inflige Maldición (añade el dado morado).',
  },
  spider_queen: {
    id: 'spider_queen',
    name: 'Reina Araña',
    subtitle: 'Tejedora del Abismo',
    abilityName: 'Veneno',
    abilityDesc: 'Cuando te hiere, te inflige Veneno (añade el dado verde).',
  },
  cursed_dragon: {
    id: 'cursed_dragon',
    name: 'Dragón Maldito',
    subtitle: 'Ceniza y Tiniebla',
    abilityName: 'Aliento Umbrío',
    abilityDesc: 'Cuando te hiere, te inflige Ceguera (o Maldición si ya estás ciego).',
  },
  ogs_remains: {
    id: 'ogs_remains',
    name: 'Restos de Og',
    subtitle: 'Guardián de la Sangre de Og',
    abilityName: 'Dos Fases · Legado Maldito',
    abilityDesc:
      'Combate en 2 fases consecutivas. Sus golpes infligen Veneno o Maldición.',
    isFinal: true,
  },
};

export const FLOOR_BOSS_POOL: BossId[] = [
  'ghoul',
  'kings_protector',
  'spider_queen',
  'cursed_dragon',
];

/**
 * Custom affliction dice faces:
 * Poison die (green): faces 1, 2, 3 = Poison Drop trigger (50%); 4, 5, 6 = Blank
 * Curse die (purple): faces 1, 2, 3 = Curse Skull trigger (50%); 4, 5, 6 = Blank
 */
export function isPoisonTrigger(face: number): boolean {
  return face <= 3;
}

export function isCurseTrigger(face: number): boolean {
  return face <= 3;
}

export const TOMB_TABLE: Record<number, { label: string; tone: 'good' | 'bad' | 'neutral' }> = {
  1: { label: '¡Emboscada de un Fantasma!', tone: 'bad' },
  2: { label: 'Polvo maldito: −2 HP', tone: 'bad' },
  3: { label: 'Alijo olvidado: +1 Comida y +1 Oro', tone: 'good' },
  4: { label: 'Bolsa de monedas: +3 Oro', tone: 'good' },
  5: { label: 'Diario de un héroe: +2 XP y +2 HP', tone: 'good' },
  6: { label: 'Reliquia intacta: +1 Poción aleatoria y +1 XP', tone: 'good' },
};

export const SHRINE_TABLE: Record<number, { label: string; tone: 'good' | 'bad' | 'neutral' }> = {
  1: { label: 'Ira del altar: Maldición y −1 HP', tone: 'bad' },
  2: { label: 'Ofrenda rechazada: −2 HP', tone: 'bad' },
  3: { label: 'Alivio tenue: +2 HP', tone: 'good' },
  4: { label: 'Gracia purificadora: cura aflicciones y +1 XP', tone: 'good' },
  5: { label: 'Forja sagrada: +1 Armadura (o +4 HP si está al máx.)', tone: 'good' },
  6: { label: 'Bendición de Og: cura todo, +4 HP y +2 XP', tone: 'good' },
};

export interface OutcomeRow {
  roll: string;
  effect: string;
  tone: 'good' | 'bad' | 'neutral';
  matches?: (val: number) => boolean;
}

export const TRAP_SUCCESS_TABLE: OutcomeRow[] = [
  { roll: '1–2', effect: '+1 XP', tone: 'good', matches: (v) => v <= 2 },
  { roll: '3–4', effect: '+2 Oro', tone: 'good', matches: (v) => v >= 3 && v <= 4 },
  { roll: '5–6', effect: '+1 XP y +1 Comida', tone: 'good', matches: (v) => v >= 5 },
];

export function getTrapFailDescription(
  variant: string | undefined,
  floor: number,
  totalArmor: number
): string {
  if (variant === 'acid') {
    return '−1 Armadura (o −2 HP si no tienes Armadura)';
  }
  if (variant === 'bats') {
    return '−1 HP y sufres Ceguera (salas ocultas)';
  }
  if (variant === 'collapse') {
    return '−1 Comida y −1 HP (o −2 HP sin Comida)';
  }
  const dmg = Math.max(1, 2 + Math.floor(floor / 2) - (totalArmor > 0 ? 1 : 0));
  return `−${dmg} HP (y Veneno si Dado Negro sale 5–6)`;
}

export const TREASURE_SUCCESS_TABLE: OutcomeRow[] = [
  { roll: '1–2', effect: '+2 Oro extra', tone: 'good', matches: (v) => v <= 2 },
  {
    roll: '3–4',
    effect: '+1 Armadura (o +3 Oro si está al máx.)',
    tone: 'good',
    matches: (v) => v >= 3 && v <= 4,
  },
  {
    roll: '5–6',
    effect: '+1 Poción aleatoria y +1 XP',
    tone: 'good',
    matches: (v) => v >= 5,
  },
];

export const ARMORY_SUCCESS_TABLE: OutcomeRow[] = [
  {
    roll: '1–4',
    effect: 'Arma forjada: +2 cargas de Proeza gratis',
    tone: 'good',
    matches: (v) => v <= 4,
  },
  {
    roll: '5–6',
    effect: 'Arma maestra: +3 cargas de Proeza gratis',
    tone: 'good',
    matches: (v) => v >= 5,
  },
];
