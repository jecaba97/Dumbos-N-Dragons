import LZString from 'lz-string';
import {
  createBlankCharacter,
  createEmptyAbilities,
  createEmptySaves,
  createEmptySkills,
  generateId,
} from './rules';
import { SCHEMA_VERSION, type Character } from '../types/dnd';

export const IMPORT_HASH_PREFIX = '#import=';
export const QR_MAX_SAFE_LENGTH = 2900;

export interface SharePayloadResult {
  url: string;
  compressedLength: number;
  qrTooLarge: boolean;
  hadPortrait: boolean;
}

export function buildCharacterShareUrl(character: Character): SharePayloadResult {
  const { portrait, ...withoutPortrait } = character;
  const json = JSON.stringify(withoutPortrait);
  const compressed = LZString.compressToEncodedURIComponent(json);
  const base = `${window.location.origin}${import.meta.env.BASE_URL}`;
  const url = `${base}${IMPORT_HASH_PREFIX}${compressed}`;

  return {
    url,
    compressedLength: url.length,
    qrTooLarge: url.length > QR_MAX_SAFE_LENGTH,
    hadPortrait: Boolean(portrait),
  };
}

export type DecodeShareResult =
  | { ok: true; character: Character }
  | { ok: false; error: string };

export function parseImportHash(hash: string): DecodeShareResult | null {
  if (!hash || !hash.startsWith(IMPORT_HASH_PREFIX)) {
    return null;
  }

  const encoded = hash.slice(IMPORT_HASH_PREFIX.length).trim();
  if (!encoded) {
    return { ok: false, error: 'El enlace de importación está vacío.' };
  }

  try {
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    if (!json) {
      return {
        ok: false,
        error: 'No se pudieron descomprimir los datos del enlace. Puede estar incompleto o dañado.',
      };
    }

    const parsed = JSON.parse(json) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'El formato del personaje en el enlace no es válido.' };
    }

    const raw = parsed as Partial<Character>;
    if (
      typeof raw.name !== 'string' ||
      !raw.baseAbilities ||
      typeof raw.baseAbilities !== 'object'
    ) {
      return {
        ok: false,
        error: "El enlace no contiene una ficha de personaje válida de Dumbos N' Dragons.",
      };
    }

    const blank = createBlankCharacter();
    const level = Math.max(1, Math.min(20, Math.floor(Number(raw.level) || 1)));

    const sanitized: Character = {
      ...blank,
      ...raw,
      id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : generateId('pj'),
      schemaVersion: SCHEMA_VERSION,
      name: raw.name.trim() || 'Aventurero Importado',
      level,
      portrait:
        typeof raw.portrait === 'string' && raw.portrait.startsWith('data:image/')
          ? raw.portrait
          : undefined,
      baseAbilities: { ...createEmptyAbilities(10), ...raw.baseAbilities },
      backgroundBonuses: { ...createEmptyAbilities(0), ...(raw.backgroundBonuses ?? {}) },
      asiBonuses: { ...createEmptyAbilities(0), ...(raw.asiBonuses ?? {}) },
      miscAbilityBonuses: { ...createEmptyAbilities(0), ...(raw.miscAbilityBonuses ?? {}) },
      savingThrowProficiencies: { ...createEmptySaves(), ...(raw.savingThrowProficiencies ?? {}) },
      skillProficiencies: { ...createEmptySkills(), ...(raw.skillProficiencies ?? {}) },
      deathSaves: {
        successes: Math.max(0, Math.min(3, Number(raw.deathSaves?.successes) || 0)),
        failures: Math.max(0, Math.min(3, Number(raw.deathSaves?.failures) || 0)),
      },
      coins: {
        pc: Math.max(0, Number(raw.coins?.pc) || 0),
        pp: Math.max(0, Number(raw.coins?.pp) || 0),
        pe: Math.max(0, Number(raw.coins?.pe) || 0),
        po: Math.max(0, Number(raw.coins?.po) || 0),
        ppt: Math.max(0, Number(raw.coins?.ppt) || 0),
      },
      hpRolls: Array.isArray(raw.hpRolls) && raw.hpRolls.length > 0 ? raw.hpRolls : blank.hpRolls,
      weapons: Array.isArray(raw.weapons) ? raw.weapons : [],
      activeConditions: Array.isArray(raw.activeConditions) ? raw.activeConditions : [],
      exhaustionLevel: Math.max(0, Math.min(6, Math.floor(Number(raw.exhaustionLevel) || 0))),
      concentrationSpell:
        typeof raw.concentrationSpell === 'string' && raw.concentrationSpell.trim()
          ? raw.concentrationSpell.trim()
          : null,
      classResources: Array.isArray(raw.classResources) ? raw.classResources : [],
      spells: Array.isArray(raw.spells) ? raw.spells : [],
      inventory: Array.isArray(raw.inventory) ? raw.inventory : [],
      selectedFeats: Array.isArray(raw.selectedFeats) ? raw.selectedFeats : [],
      customFeatures: Array.isArray(raw.customFeatures) ? raw.customFeatures : [],
      armorProficiencies: Array.isArray(raw.armorProficiencies) ? raw.armorProficiencies : [],
      weaponProficiencies: Array.isArray(raw.weaponProficiencies) ? raw.weaponProficiencies : [],
      toolProficiencies: Array.isArray(raw.toolProficiencies) ? raw.toolProficiencies : [],
      languages: Array.isArray(raw.languages) && raw.languages.length > 0 ? raw.languages : ['Común'],
      updatedAt: new Date().toISOString(),
    };

    return { ok: true, character: sanitized };
  } catch {
    return {
      ok: false,
      error: 'Error al leer la ficha compartida. Asegúrate de haber copiado el enlace completo.',
    };
  }
}

export function clearImportHash(): void {
  if (typeof window === 'undefined') return;
  const cleanUrl = `${window.location.pathname}${window.location.search}`;
  window.history.replaceState(null, '', cleanUrl);
}
