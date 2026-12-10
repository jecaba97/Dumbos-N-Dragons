import type { DiceRollEntry, DiceRollFollowUpDamage, RollMode } from '../types/dnd';
import { formatSigned, generateId } from './rules';

function randomDie(sides: number): number {
  return Math.floor(Math.random() * sides) + 1;
}

/**
 * Duplica la cantidad de dados de una fórmula de daño para golpes críticos (20 natural),
 * manteniendo los modificadores fijos sin duplicar.
 * Ejemplo: "1d8+4" -> "2d8+4", "2d6+1d4+3" -> "4d6+2d4+3", "d12-1" -> "2d12-1".
 */
export function buildCriticalDamageFormula(rawFormula: string): string {
  const cleaned = rawFormula.trim().toLowerCase().replace(/\s+/g, '');
  if (!cleaned) return rawFormula;

  const tokenRegex = /([+-]?)(\d*d\d+(?:k[hl]\d+)?|\d+)/g;
  const matches = [...cleaned.matchAll(tokenRegex)];
  if (matches.length === 0 || matches.map((m) => m[0]).join('') !== cleaned) {
    return rawFormula;
  }

  return matches
    .map((m) => {
      const sign = m[1] || '';
      const term = m[2];
      const diceMatch = /^(\d*)d(\d+)(k[hl]\d+)?$/.exec(term);
      if (!diceMatch) {
        return `${sign}${term}`;
      }
      const count = diceMatch[1] ? parseInt(diceMatch[1], 10) : 1;
      const sides = diceMatch[2];
      const keep = diceMatch[3] ?? '';
      const doubled = Math.min(50, Math.max(1, count) * 2);
      return `${sign}${doubled}d${sides}${keep}`;
    })
    .join('');
}

/**
 * Tirada d20 estándar con soporte para Desventaja / Normal / Ventaja.
 */
export function rollD20Check(
  label: string,
  modifier: number,
  mode: RollMode = 'normal',
  followUpDamage?: Omit<DiceRollFollowUpDamage, 'isCrit'>
): DiceRollEntry {
  const d1 = randomDie(20);
  const d2 = mode === 'normal' ? null : randomDie(20);

  let kept = d1;
  let rolls = [d1];
  let formula = `1d20${modifier !== 0 ? formatSigned(modifier) : ''}`;
  let dicePart = `1d20 (${d1})`;

  if (mode === 'ventaja' && d2 !== null) {
    rolls = [d1, d2];
    kept = Math.max(d1, d2);
    formula = `2d20kh1${modifier !== 0 ? formatSigned(modifier) : ''}`;
    dicePart = `2d20kh1 (${d1}, ${d2})`;
  } else if (mode === 'desventaja' && d2 !== null) {
    rolls = [d1, d2];
    kept = Math.min(d1, d2);
    formula = `2d20kl1${modifier !== 0 ? formatSigned(modifier) : ''}`;
    dicePart = `2d20kl1 (${d1}, ${d2})`;
  }

  const total = kept + modifier;
  const modPart = modifier !== 0 ? ` ${modifier > 0 ? '+' : '-'} ${Math.abs(modifier)}` : '';
  const breakdown = `${dicePart}${modPart} = ${total}`;
  const isCrit = kept === 20;

  return {
    id: generateId('roll'),
    timestamp: Date.now(),
    label,
    formula,
    mode,
    rolls,
    keptRolls: [kept],
    modifier,
    total,
    isCrit,
    isFumble: kept === 1,
    followUpDamage: followUpDamage
      ? {
          ...followUpDamage,
          formula: isCrit
            ? buildCriticalDamageFormula(followUpDamage.formula)
            : followUpDamage.formula,
          isCrit,
        }
      : undefined,
    breakdown,
  };
}

/**
 * Evaluador de fórmulas de dados flexibles:
 * Soporta expresiones como "1d8+4", "2d6+1d4+3", "4d6kh3", "2d20kl1+5", "d100", "1d12-1".
 */
export function rollFormula(
  rawFormula: string,
  label = 'Tirada libre',
  mode: RollMode = 'normal',
  isCriticalDamage = false
): DiceRollEntry {
  const cleaned = rawFormula.trim().toLowerCase().replace(/\s+/g, '');

  // Atajo para tirada d20 simple cuando el usuario eligió Ventaja/Desventaja
  const simpleD20 = /^1?d20([+-]\d+)?$/.exec(cleaned);
  if (simpleD20 && mode !== 'normal') {
    const mod = simpleD20[1] ? parseInt(simpleD20[1], 10) : 0;
    return rollD20Check(label, mod, mode);
  }

  const tokenRegex = /([+-]?)(\d*d\d+(?:k[hl]\d+)?|\d+)/g;
  const matches = [...cleaned.matchAll(tokenRegex)];

  if (matches.length === 0 || matches.map((m) => m[0]).join('') !== cleaned) {
    throw new Error('Fórmula no válida. Ejemplos: 1d20+5, 2d6+3, 4d6kh3');
  }

  let total = 0;
  let flatModifier = 0;
  const allRolls: number[] = [];
  const allKept: number[] = [];
  const parts: string[] = [];
  let isCrit = false;
  let isFumble = false;

  matches.forEach((m, idx) => {
    const signStr = m[1] || '+';
    const sign = signStr === '-' ? -1 : 1;
    const term = m[2];
    const prefix = idx === 0 ? (sign < 0 ? '-' : '') : sign < 0 ? ' - ' : ' + ';

    const diceMatch = /^(\d*)d(\d+)(?:k([hl])(\d+))?$/.exec(term);
    if (diceMatch) {
      const count = Math.min(50, Math.max(1, diceMatch[1] ? parseInt(diceMatch[1], 10) : 1));
      const sides = Math.min(1000, Math.max(2, parseInt(diceMatch[2], 10)));
      const keepDir = diceMatch[3] as 'h' | 'l' | undefined;
      const keepCount = diceMatch[4] ? Math.min(count, Math.max(1, parseInt(diceMatch[4], 10))) : count;

      const rolled: number[] = [];
      for (let i = 0; i < count; i++) {
        rolled.push(randomDie(sides));
      }

      let kept = [...rolled];
      if (keepDir) {
        const sorted = [...rolled].sort((a, b) => (keepDir === 'h' ? b - a : a - b));
        kept = sorted.slice(0, keepCount);
      }

      const subSum = kept.reduce((a, b) => a + b, 0);
      total += sign * subSum;
      allRolls.push(...rolled);
      allKept.push(...kept);

      if (sides === 20 && keepCount === 1) {
        if (kept[0] === 20) isCrit = true;
        if (kept[0] === 1) isFumble = true;
      }

      parts.push(`${prefix}${term} (${rolled.join(', ')})`);
    } else {
      const num = parseInt(term, 10);
      total += sign * num;
      flatModifier += sign * num;
      parts.push(`${prefix}${num}`);
    }
  });

  return {
    id: generateId('roll'),
    timestamp: Date.now(),
    label,
    formula: cleaned,
    mode,
    rolls: allRolls,
    keptRolls: allKept,
    modifier: flatModifier,
    total,
    isCrit,
    isFumble,
    isCriticalDamage: isCriticalDamage || undefined,
    breakdown: `${parts.join('')} = ${total}`,
  };
}
