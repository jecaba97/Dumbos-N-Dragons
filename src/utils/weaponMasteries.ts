import { getWeaponCombatStats, normalizeSearchText } from '../engine/rules';
import type {
  Character,
  CharacterWeapon,
  DerivedCharacterStats,
  WeaponMasteryId,
} from '../types/dnd';

export type CanonicalWeaponMasteryId = Exclude<WeaponMasteryId, ''>;

export interface ComputedWeaponMastery {
  id: CanonicalWeaponMasteryId;
  name: string;
  badgeText: string;
  shortSummary: string;
  trigger: string;
  computedEffect: string;
  toppleDc?: number;
  grazeDamage?: number;
}

const MASTERY_ALIASES: Record<string, CanonicalWeaponMasteryId> = {
  derribar: 'derribar',
  drenar: 'drenar',
  debilitar: 'drenar',
  empujar: 'empujar',
  hender: 'hender',
  ralentizar: 'ralentizar',
  rozar: 'rozar',
  tajar: 'tajar',
  mellar: 'tajar',
  vexar: 'vexar',
  hostigar: 'vexar',
};

/**
 * Normaliza un identificador de maestría de arma D&D 2024,
 * soportando tanto los IDs canónicos de `WeaponMasteryId` como alias de compendio:
 * - `debilitar` -> `drenar`
 * - `mellar` -> `tajar`
 * - `hostigar` -> `vexar`
 */
export function normalizeMasteryId(raw?: string | null): CanonicalWeaponMasteryId | null {
  if (!raw) return null;
  const key = normalizeSearchText(raw);
  return MASTERY_ALIASES[key] ?? null;
}

/**
 * Calcula en vivo el efecto táctico de la maestría de un arma según las reglas D&D 2024
 * y las estadísticas derivadas del personaje.
 */
export function getComputedWeaponMastery(
  rawMastery: string | undefined | null,
  weapon: CharacterWeapon,
  character: Character,
  stats: DerivedCharacterStats
): ComputedWeaponMastery | null {
  const id = normalizeMasteryId(rawMastery);
  if (!id) return null;

  const combat = getWeaponCombatStats(weapon, stats);
  const abilityMod = stats.abilities[combat.resolvedAbility].mod;
  const profBonus = stats.proficiencyBonus;
  const damageType = weapon.damageType || 'del arma';

  switch (id) {
    case 'derribar': {
      const dc = 8 + abilityMod + profBonus;
      return {
        id,
        name: 'Derribar',
        badgeText: `Derribar · CD ${dc}`,
        shortSummary: `Salvación de CON CD ${dc} o queda Derribado.`,
        trigger: 'Al impactar',
        computedEffect: `El objetivo debe superar una salvación de Constitución (CD ${dc} = 8 + ${combat.abilityLabel} + BC) o caer Derribado.`,
        toppleDc: dc,
      };
    }

    case 'rozar': {
      const grazeDamage = Math.max(0, abilityMod);
      return {
        id,
        name: 'Rozar',
        badgeText: `Rozar · ${grazeDamage} ${damageType}`,
        shortSummary: `Fallo = ${grazeDamage} daño ${damageType}.`,
        trigger: 'Al fallar el ataque',
        computedEffect: `Si fallas la tirada de ataque con ${weapon.name} (Nv.${character.level}), infliges ${grazeDamage} punto${grazeDamage === 1 ? '' : 's'} de daño ${damageType} garantizado.`,
        grazeDamage,
      };
    }

    case 'empujar':
      return {
        id,
        name: 'Empujar',
        badgeText: 'Empujar · 10 pies',
        shortSummary: 'Empuja hasta 10 pies (Grande o menor).',
        trigger: 'Al impactar',
        computedEffect:
          'Puedes empujar al objetivo hasta 10 pies en línea recta alejándolo de ti si es de tamaño Grande o menor.',
      };

    case 'hender':
      return {
        id,
        name: 'Hender',
        badgeText: 'Hender · Ataque extra',
        shortSummary: '1/turno: ataque extra a otro objetivo a 5 pies.',
        trigger: 'Al impactar cuerpo a cuerpo',
        computedEffect:
          'Una vez por turno, puedes hacer un ataque cuerpo a cuerpo adicional contra otra criatura a 5 pies del objetivo (sin sumar tu mod. de característica al daño si es positivo).',
      };

    case 'ralentizar':
      return {
        id,
        name: 'Ralentizar',
        badgeText: 'Ralentizar · -10 pies',
        shortSummary: 'Velocidad del objetivo -10 pies.',
        trigger: 'Al impactar e infligir daño',
        computedEffect:
          'Reduces la velocidad del objetivo en 10 pies hasta el inicio de tu siguiente turno.',
      };

    case 'drenar':
      return {
        id,
        name: 'Drenar',
        badgeText: 'Drenar · Desventaja',
        shortSummary: 'Objetivo con Desventaja en su próximo ataque.',
        trigger: 'Al impactar',
        computedEffect:
          'El objetivo tiene Desventaja en su próxima tirada de ataque antes del inicio de tu siguiente turno.',
      };

    case 'tajar':
      return {
        id,
        name: 'Tajar',
        badgeText: 'Tajar · Sin Acción Adic.',
        shortSummary: 'Ataque de arma Ligera incluido en Atacar.',
        trigger: 'Al usar arma Ligera (1/turno)',
        computedEffect:
          'Puedes realizar el ataque adicional de la propiedad Ligera como parte de la acción de Atacar en lugar de gastar tu Acción Adicional (1 vez por turno).',
      };

    case 'vexar':
      return {
        id,
        name: 'Vexar',
        badgeText: 'Vexar · Ventaja',
        shortSummary: 'Ventaja en tu próximo ataque contra ese objetivo.',
        trigger: 'Al impactar e infligir daño',
        computedEffect:
          'Tienes Ventaja en tu próxima tirada de ataque contra esa criatura antes del final de tu siguiente turno.',
      };
  }
}
