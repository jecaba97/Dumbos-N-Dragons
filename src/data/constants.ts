import type { AbilityKey, SkillKey, WeaponMasteryId } from '../types/dnd';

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
