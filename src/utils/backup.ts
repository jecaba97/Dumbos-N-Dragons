import type { Character, ExportBundle, HomebrewCatalog } from '../types/dnd';

export const LAST_BACKUP_STORAGE_KEY = 'dumbos_n_dragons_last_backup_v1';
export const BACKUP_REMINDER_DAYS = 14;

export interface BackupStatus {
  label: string;
  isOverdue: boolean;
  daysSince: number | null;
}

export type BackupValidationResult =
  | {
      ok: true;
      characters: Character[];
      homebrew: Partial<HomebrewCatalog> | null;
      characterCount: number;
      homebrewCount: number;
      hasCharactersField: boolean;
      exportedAt?: string;
    }
  | {
      ok: false;
      error: string;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function isValidCharacterLike(value: unknown): value is Character {
  if (!isRecord(value)) return false;
  return typeof value.name === 'string' && isRecord(value.baseAbilities);
}

function countHomebrewItems(homebrew: Partial<HomebrewCatalog> | null): number {
  if (!homebrew) return 0;
  return (
    (Array.isArray(homebrew.classes) ? homebrew.classes.length : 0) +
    (Array.isArray(homebrew.subclasses) ? homebrew.subclasses.length : 0) +
    (Array.isArray(homebrew.species) ? homebrew.species.length : 0) +
    (Array.isArray(homebrew.feats) ? homebrew.feats.length : 0) +
    (Array.isArray(homebrew.weapons) ? homebrew.weapons.length : 0)
  );
}

export function validateBackupJson(rawJson: string): BackupValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      ok: false,
      error: 'El archivo no es un JSON válido. Comprueba que no esté corrupto.',
    };
  }

  if (!isRecord(parsed)) {
    return {
      ok: false,
      error: 'La estructura de la copia no es válida (se esperaba un objeto JSON).',
    };
  }

  let characters: Character[] = [];
  let hasCharactersField = false;

  if (parsed.characters !== undefined) {
    if (!Array.isArray(parsed.characters)) {
      return {
        ok: false,
        error: 'El campo "characters" de la copia no tiene un formato válido.',
      };
    }
    const invalidChar = parsed.characters.find((item) => !isValidCharacterLike(item));
    if (invalidChar !== undefined) {
      return {
        ok: false,
        error: 'Uno o más personajes del archivo no tienen una estructura válida.',
      };
    }
    characters = parsed.characters as Character[];
    hasCharactersField = true;
  } else if (isValidCharacterLike(parsed)) {
    characters = [parsed as unknown as Character];
    hasCharactersField = true;
  }

  let homebrew: Partial<HomebrewCatalog> | null = null;
  if (parsed.homebrew !== undefined) {
    if (!isRecord(parsed.homebrew)) {
      return {
        ok: false,
        error: 'El campo "homebrew" de la copia no tiene un formato válido.',
      };
    }
    homebrew = parsed.homebrew as Partial<HomebrewCatalog>;
  }

  const homebrewCount = countHomebrewItems(homebrew);

  if (!hasCharactersField && homebrewCount === 0) {
    return {
      ok: false,
      error: 'El archivo no contiene personajes ni contenido válido de Dumbos N\' Dragons.',
    };
  }

  return {
    ok: true,
    characters,
    homebrew,
    characterCount: characters.length,
    homebrewCount,
    hasCharactersField,
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : undefined,
  };
}

export function loadLastBackupTimestamp(): string | null {
  try {
    const raw = window.localStorage.getItem(LAST_BACKUP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Date.parse(raw);
    return Number.isNaN(parsed) ? null : raw;
  } catch {
    return null;
  }
}

export function saveLastBackupTimestamp(iso: string = new Date().toISOString()): string {
  try {
    window.localStorage.setItem(LAST_BACKUP_STORAGE_KEY, iso);
  } catch {
    // Ignorar errores de cuota o modo privado
  }
  return iso;
}

export function getBackupFilename(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `dumbos-n-dragons-backup-${year}-${month}-${day}.json`;
}

export function getBackupStatus(iso: string | null, hasCharacters: boolean): BackupStatus {
  if (!iso) {
    return {
      label: 'Sin copias todavía',
      isOverdue: hasCharacters,
      daysSince: null,
    };
  }

  const timestamp = Date.parse(iso);
  if (Number.isNaN(timestamp)) {
    return {
      label: 'Sin copias todavía',
      isOverdue: hasCharacters,
      daysSince: null,
    };
  }

  const now = Date.now();
  const diffMs = Math.max(0, now - timestamp);
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (days === 0) {
    return {
      label: 'Última copia: Hoy',
      isOverdue: false,
      daysSince: 0,
    };
  }

  if (days === 1) {
    return {
      label: 'Última copia: hace 1 día',
      isOverdue: false,
      daysSince: 1,
    };
  }

  return {
    label: `Última copia: hace ${days} días`,
    isOverdue: hasCharacters && days > BACKUP_REMINDER_DAYS,
    daysSince: days,
  };
}

export function createBackupFile(bundle: ExportBundle, date: Date = new Date()): File {
  const json = JSON.stringify(bundle, null, 2);
  return new File([json], getBackupFilename(date), { type: 'application/json' });
}

export function canShareBackupFiles(): boolean {
  if (
    typeof navigator === 'undefined' ||
    typeof File === 'undefined' ||
    typeof navigator.share !== 'function' ||
    typeof navigator.canShare !== 'function'
  ) {
    return false;
  }
  try {
    const testFile = new File(['{}'], 'test.json', { type: 'application/json' });
    return navigator.canShare({ files: [testFile] });
  } catch {
    return false;
  }
}

export async function shareBackupBundle(
  bundle: ExportBundle
): Promise<'shared' | 'cancelled' | 'unsupported' | 'error'> {
  if (!canShareBackupFiles()) return 'unsupported';
  try {
    const file = createBackupFile(bundle);
    const charCount = bundle.characters?.length ?? 0;
    await navigator.share({
      files: [file],
      title: "Copia de seguridad — Dumbos N' Dragons",
      text:
        charCount > 0
          ? `Copia de seguridad con ${charCount} personaje${charCount > 1 ? 's' : ''} de Dumbos N' Dragons.`
          : "Copia de seguridad de Dumbos N' Dragons.",
    });
    return 'shared';
  } catch (err) {
    if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') {
      return 'cancelled';
    }
    return 'error';
  }
}
