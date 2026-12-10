import type {
  AbilityKey,
  ConditionId,
  ResourceRecharge,
  SkillKey,
  WeaponMasteryId,
} from '../types/dnd';

export const ABILITY_KEYS: AbilityKey[] = ['fue', 'des', 'con', 'int', 'sab', 'car'];

export const ABILITY_LABELS: Record<AbilityKey, { name: string; short: string }> = {
  fue: { name: 'Fuerza', short: 'FUE' },
  des: { name: 'Destreza', short: 'DES' },
  con: { name: 'Constitución', short: 'CON' },
  int: { name: 'Inteligencia', short: 'INT' },
  sab: { name: 'Sabiduría', short: 'SAB' },
  car: { name: 'Carisma', short: 'CAR' },
};

export interface SkillMeta {
  key: SkillKey;
  name: string;
  ability: AbilityKey;
}

export const SKILLS_LIST: SkillMeta[] = [
  { key: 'acrobacias', name: 'Acrobacias', ability: 'des' },
  { key: 'arcanos', name: 'Arcanos', ability: 'int' },
  { key: 'atletismo', name: 'Atletismo', ability: 'fue' },
  { key: 'engano', name: 'Engaño', ability: 'car' },
  { key: 'historia', name: 'Historia', ability: 'int' },
  { key: 'interpretacion', name: 'Interpretación', ability: 'car' },
  { key: 'intimidacion', name: 'Intimidación', ability: 'car' },
  { key: 'investigacion', name: 'Investigación', ability: 'int' },
  { key: 'juegoDeManos', name: 'Juego de Manos', ability: 'des' },
  { key: 'medicina', name: 'Medicina', ability: 'sab' },
  { key: 'naturaleza', name: 'Naturaleza', ability: 'int' },
  { key: 'percepcion', name: 'Percepción', ability: 'sab' },
  { key: 'perspicacia', name: 'Perspicacia', ability: 'sab' },
  { key: 'persuasion', name: 'Persuasión', ability: 'car' },
  { key: 'religion', name: 'Religión', ability: 'int' },
  { key: 'sigilo', name: 'Sigilo', ability: 'des' },
  { key: 'supervivencia', name: 'Supervivencia', ability: 'sab' },
  { key: 'tratoConAnimales', name: 'Trato con Animales', ability: 'sab' },
];

export const SKILL_MAP: Record<SkillKey, SkillMeta> = SKILLS_LIST.reduce(
  (acc, item) => {
    acc[item.key] = item;
    return acc;
  },
  {} as Record<SkillKey, SkillMeta>
);

export const WEAPON_MASTERIES: Record<
  Exclude<WeaponMasteryId, ''>,
  { name: string; summary: string }
> = {
  derribar: {
    name: 'Derribar',
    summary: 'Al impactar, el objetivo hace una salvación de CON (CD 8 + BC + mod. ataque) o cae Derribado.',
  },
  drenar: {
    name: 'Drenar',
    summary: 'Al impactar, el objetivo tiene Desventaja en su próxima tirada de ataque antes del inicio de tu siguiente turno.',
  },
  empujar: {
    name: 'Empujar',
    summary: 'Al impactar a una criatura Grande o menor, puedes empujarla hasta 10 pies en línea recta.',
  },
  hender: {
    name: 'Hender',
    summary: 'Al impactar, puedes hacer un ataque cuerpo a cuerpo adicional a otra criatura a 5 pies del objetivo (sin sumar mod. al daño si es positivo, 1/turno).',
  },
  ralentizar: {
    name: 'Ralentizar',
    summary: 'Al impactar e infligir daño, reduces la velocidad del objetivo en 10 pies hasta el inicio de tu siguiente turno.',
  },
  rozar: {
    name: 'Rozar',
    summary: 'Si fallas la tirada de ataque, infliges daño igual a tu modificador de atributo de ataque (del mismo tipo que el arma).',
  },
  tajar: {
    name: 'Tajar',
    summary: 'Al hacer el ataque adicional de la propiedad Ligera, puedes realizarlo como parte de la acción de Atacar en lugar de usar tu acción adicional (1/turno).',
  },
  vexar: {
    name: 'Vexar',
    summary: 'Al impactar e infligir daño, obtienes Ventaja en tu próxima tirada de ataque contra esa criatura antes del final de tu siguiente turno.',
  },
};

export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8] as const;

export const POINT_BUY_MAX = 27;
export const POINT_BUY_COSTS: Record<number, number> = {
  8: 0,
  9: 1,
  10: 2,
  11: 3,
  12: 4,
  13: 5,
  14: 7,
  15: 9,
};

// Espacios de conjuro por nivel (1..20) - Lanzadores completos (Bardo, Clérigo, Druida, Hechicero, Mago)
export const FULL_CASTER_SLOTS: Record<number, number[]> = {
  1: [2],
  2: [3],
  3: [4, 2],
  4: [4, 3],
  5: [4, 3, 2],
  6: [4, 3, 3],
  7: [4, 3, 3, 1],
  8: [4, 3, 3, 2],
  9: [4, 3, 3, 3, 1],
  10: [4, 3, 3, 3, 2],
  11: [4, 3, 3, 3, 2, 1],
  12: [4, 3, 3, 3, 2, 1],
  13: [4, 3, 3, 3, 2, 1, 1],
  14: [4, 3, 3, 3, 2, 1, 1],
  15: [4, 3, 3, 3, 2, 1, 1, 1],
  16: [4, 3, 3, 3, 2, 1, 1, 1],
  17: [4, 3, 3, 3, 2, 1, 1, 1, 1],
  18: [4, 3, 3, 3, 3, 1, 1, 1, 1],
  19: [4, 3, 3, 3, 3, 2, 1, 1, 1],
  20: [4, 3, 3, 3, 3, 2, 2, 1, 1],
};

// Espacios de conjuro 2024 - Semilanzadores (Paladín y Explorador comienzan en nivel 1 en D&D 2024)
export const HALF_CASTER_SLOTS_2024: Record<number, number[]> = {
  1: [2],
  2: [2],
  3: [3],
  4: [3],
  5: [4, 2],
  6: [4, 2],
  7: [4, 3],
  8: [4, 3],
  9: [4, 3, 2],
  10: [4, 3, 2],
  11: [4, 3, 3],
  12: [4, 3, 3],
  13: [4, 3, 3, 1],
  14: [4, 3, 3, 1],
  15: [4, 3, 3, 2],
  16: [4, 3, 3, 2],
  17: [4, 3, 3, 3, 1],
  18: [4, 3, 3, 3, 1],
  19: [4, 3, 3, 3, 2],
  20: [4, 3, 3, 3, 2],
};

// Magia de Pacto (Brujo) - { slots, slotLevel }
export const PACT_MAGIC_SLOTS: Record<number, { slots: number; level: number }> = {
  1: { slots: 1, level: 1 },
  2: { slots: 2, level: 1 },
  3: { slots: 2, level: 2 },
  4: { slots: 2, level: 2 },
  5: { slots: 2, level: 3 },
  6: { slots: 2, level: 3 },
  7: { slots: 2, level: 4 },
  8: { slots: 2, level: 4 },
  9: { slots: 2, level: 5 },
  10: { slots: 2, level: 5 },
  11: { slots: 3, level: 5 },
  12: { slots: 3, level: 5 },
  13: { slots: 3, level: 5 },
  14: { slots: 3, level: 5 },
  15: { slots: 3, level: 5 },
  16: { slots: 3, level: 5 },
  17: { slots: 4, level: 5 },
  18: { slots: 4, level: 5 },
  19: { slots: 4, level: 5 },
  20: { slots: 4, level: 5 },
};

export const ALIGNMENTS = [
  'Legal Bueno',
  'Neutral Bueno',
  'Caótico Bueno',
  'Legal Neutral',
  'Neutral',
  'Caótico Neutral',
  'Legal Malvado',
  'Neutral Malvado',
  'Caótico Malvado',
];

export const DAMAGE_TYPES = [
  'Cortante',
  'Perforante',
  'Contundente',
  'Fuego',
  'Frío',
  'Relámpago',
  'Trueno',
  'Ácido',
  'Veneno',
  'Radiante',
  'Necrótico',
  'Psíquico',
  'Fuerza',
];

export const COMMON_LANGUAGES = [
  'Común',
  'Élfico',
  'Enano',
  'Gigante',
  'Gnomo',
  'Goblin',
  'Mediano',
  'Orco',
  'Dracónico',
  'Infernal',
  'Celestial',
  'Abisal',
  'Silvano',
  'Infracomún',
  'Primordial',
];

export interface ConditionMeta {
  id: ConditionId;
  name: string;
  summary: string;
}

export const CONDITIONS_2024: ConditionMeta[] = [
  {
    id: 'agarrado',
    name: 'Agarrado',
    summary:
      'Tu velocidad es 0 y no puedes beneficiarte de bonos a la velocidad. Tienes Desventaja en ataques contra cualquier objetivo que no sea quien te agarra. Quien te agarra puede arrastrarte (a mitad de velocidad salvo que sea dos tamaños mayor).',
  },
  {
    id: 'apresado',
    name: 'Apresado',
    summary:
      'Tu velocidad es 0. Los ataques contra ti tienen Ventaja y tus tiradas de ataque tienen Desventaja. Tienes Desventaja en tiradas de salvación de Destreza.',
  },
  {
    id: 'asustado',
    name: 'Asustado',
    summary:
      'Tienes Desventaja en pruebas de característica y tiradas de ataque mientras la fuente de tu miedo esté en tu línea de visión. No puedes acercarte voluntariamente a ella.',
  },
  {
    id: 'aturdido',
    name: 'Aturdido',
    summary:
      'Estás Incapacitado (sin acciones, acciones adicionales ni reacciones y pierdes Concentración). Fallas automáticamente salvaciones de FUE y DES. Los ataques contra ti tienen Ventaja.',
  },
  {
    id: 'cegado',
    name: 'Cegado',
    summary:
      'No puedes ver y fallas automáticamente cualquier prueba que requiera vista. Los ataques contra ti tienen Ventaja y tus tiradas de ataque tienen Desventaja.',
  },
  {
    id: 'derribado',
    name: 'Derribado',
    summary:
      'Solo puedes arrastrarte (coste doble de movimiento) hasta levantarte (cuesta la mitad de tu velocidad). Tus ataques tienen Desventaja. Ataques a 5 pies contra ti tienen Ventaja; a más de 5 pies, Desventaja.',
  },
  {
    id: 'encantado',
    name: 'Encantado',
    summary:
      'No puedes atacar a quien te encantó ni elegirlo como objetivo de efectos dañinos. Quien te encantó tiene Ventaja en pruebas de característica para interactuar socialmente contigo.',
  },
  {
    id: 'ensordecido',
    name: 'Ensordecido',
    summary:
      'No puedes oír y fallas automáticamente cualquier prueba de característica que requiera audición.',
  },
  {
    id: 'envenenado',
    name: 'Envenenado',
    summary:
      'Tienes Desventaja en tiradas de ataque y pruebas de característica.',
  },
  {
    id: 'invisible',
    name: 'Invisible',
    summary:
      'Tienes Ventaja en tiradas de Iniciativa. No puedes ser visto sin sentidos especiales (oculto a la vista). Tus ataques tienen Ventaja y los ataques contra ti tienen Desventaja (salvo si el enemigo te ve).',
  },
  {
    id: 'paralizado',
    name: 'Paralizado',
    summary:
      'Estás Incapacitado y no puedes moverte ni hablar (pierdes Concentración). Fallas automáticamente salvaciones de FUE y DES. Los ataques contra ti tienen Ventaja y los impactos a 5 pies son críticos automáticos.',
  },
  {
    id: 'petrificado',
    name: 'Petrificado',
    summary:
      'Te conviertes en piedra (peso x10), quedas Incapacitado y no puedes moverte ni hablar. Fallas salvaciones de FUE y DES; ataques contra ti tienen Ventaja. Resistencia a todo daño e inmunidad a veneno.',
  },
  {
    id: 'restringido',
    name: 'Restringido',
    summary:
      'Tu velocidad es 0 y no puedes beneficiarte de bonos de velocidad. Los ataques contra ti tienen Ventaja, tus ataques tienen Desventaja y tienes Desventaja en salvaciones de DES.',
  },
  {
    id: 'inconsciente',
    name: 'Inconsciente',
    summary:
      'Incapacitado y Derribado; sueltas lo que sostienes y pierdes Concentración. No puedes moverte ni hablar. Fallas salvaciones de FUE y DES. Ataques contra ti tienen Ventaja y los impactos a 5 pies son críticos.',
  },
];

export const EXHAUSTION_MAX_LEVEL = 6;

export function getExhaustionSummary(level: number): string {
  if (level <= 0) {
    return 'Sin agotamiento. En D&D 2024, cada nivel aplica -2 a todas las pruebas d20 y -5 pies de velocidad (nivel 6: muerte).';
  }
  if (level >= EXHAUSTION_MAX_LEVEL) {
    return 'Nivel 6 (Muerte): El personaje muere por agotamiento extremo.';
  }
  return `Penalizador de -${level * 2} a todas las pruebas d20 (ataques, salvaciones y pruebas de característica) y -${level * 5} pies a tu velocidad. Un Descanso Largo reduce 1 nivel.`;
}

export const RESOURCE_RECHARGE_LABELS: Record<ResourceRecharge, string> = {
  short: 'Descanso Corto',
  long: 'Descanso Largo',
  manual: 'Manual',
};

export interface ClassResourcePreset {
  name: string;
  defaultMax: number;
  recharge: ResourceRecharge;
}

export const CLASS_RESOURCE_PRESETS: ClassResourcePreset[] = [
  { name: 'Furia', defaultMax: 2, recharge: 'long' },
  { name: 'Inspiración Bárdica', defaultMax: 3, recharge: 'long' },
  { name: 'Puntos de Concentración', defaultMax: 2, recharge: 'short' },
  { name: 'Canalizar Divinidad', defaultMax: 2, recharge: 'short' },
  { name: 'Imposición de Manos', defaultMax: 5, recharge: 'long' },
  { name: 'Acción Súbita', defaultMax: 1, recharge: 'short' },
  { name: 'Tomar Aliento', defaultMax: 2, recharge: 'short' },
  { name: 'Forma Salvaje', defaultMax: 2, recharge: 'short' },
  { name: 'Puntos de Hechicería', defaultMax: 2, recharge: 'long' },
];
