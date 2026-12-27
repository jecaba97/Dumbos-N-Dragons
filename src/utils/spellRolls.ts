import { formatSigned, normalizeSearchText } from '../engine/rules';
import type { DerivedCharacterStats } from '../types/dnd';

export type NormalizedDamageType =
  | 'fuego'
  | 'frio'
  | 'relampago'
  | 'trueno'
  | 'acido'
  | 'veneno'
  | 'radiante'
  | 'necrotico'
  | 'psiquico'
  | 'fuerza'
  | 'cortante'
  | 'perforante'
  | 'contundente';

export interface SpellLike {
  name: string;
  level: number;
  description: string;
  damageOrEffect?: string;
  higherLevels?: string;
}

export interface SpellRollConfig {
  hasAttackRoll: boolean;
  attackBonus: number | null;
  rollFormula: string | null;
  damageType: NormalizedDamageType | null;
  damageTypeLabel: string | null;
  isHealing: boolean;
  canUpcast: boolean;
  baseLevel: number;
  castLevel: number;
  upcastBonusLabel: string | null;
}

const DAMAGE_TYPE_LABELS: Record<NormalizedDamageType, string> = {
  fuego: 'Fuego',
  frio: 'Frío',
  relampago: 'Relámpago',
  trueno: 'Trueno',
  acido: 'Ácido',
  veneno: 'Veneno',
  radiante: 'Radiante',
  necrotico: 'Necrótico',
  psiquico: 'Psíquico',
  fuerza: 'Fuerza',
  cortante: 'Cortante',
  perforante: 'Perforante',
  contundente: 'Contundente',
};

const DAMAGE_TYPE_PATTERNS: Array<{ type: NormalizedDamageType; regex: RegExp }> = [
  { type: 'fuego', regex: /\bfuego\b/ },
  { type: 'frio', regex: /\bfrio\b/ },
  { type: 'relampago', regex: /\brelampago\b/ },
  { type: 'trueno', regex: /\btrueno\b/ },
  { type: 'acido', regex: /\bacido\b/ },
  { type: 'veneno', regex: /\bveneno\b/ },
  { type: 'radiante', regex: /\bradiante\b/ },
  { type: 'necrotico', regex: /\bnecrotico\b/ },
  { type: 'psiquico', regex: /\bpsiquico\b/ },
  { type: 'fuerza', regex: /\bfuerza\b/ },
  { type: 'cortante', regex: /\bcortante\b/ },
  { type: 'perforante', regex: /\bperforante\b/ },
  { type: 'contundente', regex: /\bcontundente\b/ },
];

function detectAttackRoll(damageOrEffect: string, description: string): boolean {
  const combined = normalizeSearchText(`${damageOrEffect} ${description}`);
  return (
    combined.includes('ataque de conjuro') ||
    combined.includes('ataque cuerpo a cuerpo') ||
    combined.includes('ataque a distancia') ||
    /\(ataque\)/.test(combined)
  );
}

function detectHealing(damageOrEffect: string, description: string): boolean {
  const effNorm = normalizeSearchText(damageOrEffect);
  const descNorm = normalizeSearchText(description);
  if (effNorm.startsWith('cura') || effNorm.startsWith('curacion')) return true;
  if (effNorm.includes('impide curacion') || descNorm.includes('impide que recupere')) return false;
  if (effNorm.includes('pg temporales')) return false;
  return /\brecupera\s+\d+d\d+/.test(descNorm) || /\bcuracion\b/.test(effNorm);
}

function detectDamageType(damageOrEffect: string, description: string): NormalizedDamageType | null {
  const effNorm = normalizeSearchText(damageOrEffect);
  for (const entry of DAMAGE_TYPE_PATTERNS) {
    if (entry.regex.test(effNorm)) return entry.type;
  }
  const descNorm = normalizeSearchText(description);
  for (const entry of DAMAGE_TYPE_PATTERNS) {
    if (entry.regex.test(descNorm)) return entry.type;
  }
  return null;
}

function usesSpellcastingMod(damageOrEffect: string, description: string): boolean {
  const combined = normalizeSearchText(`${damageOrEffect} ${description}`);
  return (
    combined.includes('mod. aptitud magica') ||
    combined.includes('mod aptitud magica') ||
    combined.includes('mod. magico') ||
    combined.includes('modificador de lanzamiento')
  );
}

function getCantripMultiplier(characterLevel: number): number {
  if (characterLevel >= 17) return 4;
  if (characterLevel >= 11) return 3;
  if (characterLevel >= 5) return 2;
  return 1;
}

function hasCantripScaling(spell: SpellLike): boolean {
  const combined = normalizeSearchText(`${spell.higherLevels ?? ''} ${spell.description}`);
  if (spell.higherLevels && /\d+d\d+/.test(spell.higherLevels)) return true;
  return /niveles?\s+5\s*,\s*11\s+y\s+17/.test(combined) || combined.includes('escala a niveles');
}

interface ParsedUpcast {
  diceCount: number;
  diceSides: number;
  perLevels: number;
}

function parseUpcastSpec(spell: SpellLike): ParsedUpcast | null {
  if (spell.level < 1) return null;

  const sources = [spell.higherLevels ?? '', spell.description].filter(Boolean);
  for (const source of sources) {
    const norm = normalizeSearchText(source);

    // Ej: "aumenta en 1d6 por cada dos niveles" / "1d6 por cada 2 niveles"
    const everyTwoMatch = /(\d+)d(\d+)\s+(?:de\s+dano\s+)?por\s+cada\s+(?:dos|2)\s+nivel/.exec(norm);
    if (everyTwoMatch) {
      return {
        diceCount: parseInt(everyTwoMatch[1], 10),
        diceSides: parseInt(everyTwoMatch[2], 10),
        perLevels: 2,
      };
    }

    // Ej: "aumenta en 1d6 por cada nivel" / "(+2d8 por nivel superior)"
    const everyOneMatch = /(\d+)d(\d+)\s+(?:de\s+dano\s+)?por\s+(?:cada\s+)?nivel/.exec(norm);
    if (everyOneMatch) {
      return {
        diceCount: parseInt(everyOneMatch[1], 10),
        diceSides: parseInt(everyOneMatch[2], 10),
        perLevels: 1,
      };
    }
  }

  return null;
}

function extractBaseDice(damageOrEffect: string): {
  count: number;
  sides: number;
  flatMod: number;
} | null {
  if (!damageOrEffect) return null;
  const match = /(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?/i.exec(damageOrEffect);
  if (!match) return null;

  const count = parseInt(match[1], 10);
  const sides = parseInt(match[2], 10);
  const flatMod =
    match[3] && match[4] ? (match[3] === '-' ? -1 : 1) * parseInt(match[4], 10) : 0;

  if (!Number.isFinite(count) || !Number.isFinite(sides) || count <= 0 || sides < 2) {
    return null;
  }

  return { count, sides, flatMod };
}

/**
 * Analiza un conjuro y devuelve su configuración de ataque, daño/curación y escalado (upcasting).
 */
export function getSpellRollConfig(
  spell: SpellLike,
  characterLevel: number,
  stats: DerivedCharacterStats,
  castLevel?: number
): SpellRollConfig {
  const damageOrEffect = spell.damageOrEffect ?? '';
  const description = spell.description ?? '';

  const baseLevel = Math.max(0, Math.min(9, Math.floor(spell.level) || 0));
  const effectiveCastLevel =
    baseLevel === 0 ? 0 : Math.max(baseLevel, Math.min(9, Math.floor(castLevel ?? baseLevel)));

  const hasAttackRoll = detectAttackRoll(damageOrEffect, description);
  const isHealing = detectHealing(damageOrEffect, description);
  const damageType = isHealing ? null : detectDamageType(damageOrEffect, description);
  const damageTypeLabel = damageType ? DAMAGE_TYPE_LABELS[damageType] : null;

  const baseDice = extractBaseDice(damageOrEffect);
  const upcastSpec = parseUpcastSpec(spell);
  const canUpcast = Boolean(baseLevel >= 1 && baseDice && upcastSpec);

  let rollFormula: string | null = null;
  let upcastBonusLabel: string | null = null;

  if (baseDice) {
    let mainCount = baseDice.count;
    const mainSides = baseDice.sides;
    let extraDiceTerm = '';
    let flatMod = baseDice.flatMod;

    // Escalado automático de trucos (nivel 0)
    if (baseLevel === 0 && !isHealing && hasCantripScaling(spell)) {
      const mult = getCantripMultiplier(characterLevel);
      mainCount *= mult;
    }

    // Escalado por nivel de espacio (upcasting)
    if (canUpcast && upcastSpec) {
      const levelDiff = Math.max(0, effectiveCastLevel - baseLevel);
      const steps = Math.floor(levelDiff / upcastSpec.perLevels);
      if (steps > 0) {
        const extraCount = upcastSpec.diceCount * steps;
        if (upcastSpec.diceSides === mainSides) {
          mainCount += extraCount;
        } else {
          extraDiceTerm = ` + ${extraCount}d${upcastSpec.diceSides}`;
        }
        upcastBonusLabel = `+${extraCount}d${upcastSpec.diceSides}`;
      }
    }

    // Modificador de aptitud mágica solo cuando el conjuro lo indica explícitamente
    if (usesSpellcastingMod(damageOrEffect, description) && stats.spellcastingAbility) {
      flatMod += stats.abilities[stats.spellcastingAbility].mod;
    }

    const modSuffix = flatMod !== 0 ? ` ${formatSigned(flatMod).replace(/([+-])/, '$1 ')}` : '';
    rollFormula = `${mainCount}d${mainSides}${extraDiceTerm}${modSuffix}`;
  }

  return {
    hasAttackRoll,
    attackBonus: hasAttackRoll ? stats.spellAttackBonus : null,
    rollFormula,
    damageType,
    damageTypeLabel,
    isHealing,
    canUpcast,
    baseLevel,
    castLevel: effectiveCastLevel,
    upcastBonusLabel,
  };
}
