import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { SRD_BACKGROUNDS } from '../data/backgrounds';
import { SRD_CLASSES } from '../data/classes';
import { SRD_WEAPONS } from '../data/equipment';
import { SRD_FEATS } from '../data/feats';
import { SRD_SPECIES } from '../data/species';
import { SRD_SPELLS } from '../data/spells';
import { SRD_SUBCLASSES } from '../data/subclasses';
import {
  buildUnifiedCompendiumPack,
  loadCompendiumPacks,
  saveCompendiumPacks,
  triggerCompendiumDownload,
} from '../engine/compendiumDb';
import { rollD20Check, rollFormula } from '../engine/dice';
import { createBlankCharacter, generateId } from '../engine/rules';
import { playDiceRollSound } from '../utils/soundEffects';
import {
  getBackupFilename,
  loadLastBackupTimestamp,
  saveLastBackupTimestamp,
  shareBackupBundle,
  validateBackupJson,
} from '../utils/backup';
import {
  MAX_CHARACTERS,
  SCHEMA_VERSION,
  type AppStorageData,
  type BackgroundDefinition,
  type Character,
  type ClassDefinition,
  type CompendiumPack,
  type DiceRollEntry,
  type DiceRollFollowUpDamage,
  type ExportBundle,
  type FeatDefinition,
  type HomebrewCatalog,
  type RollMode,
  type SpeciesDefinition,
  type SpellDefinition,
  type SubclassDefinition,
  type WeaponDefinition,
} from '../types/dnd';

const STORAGE_KEY = 'dumbos_n_dragons_data_v1';
const SOUND_MUTED_STORAGE_KEY = 'dumbos_n_dragons_sound_muted_v1';

function loadInitialSoundMuted(): boolean {
  try {
    return localStorage.getItem(SOUND_MUTED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

const EMPTY_HOMEBREW: HomebrewCatalog = {
  classes: [],
  subclasses: [],
  species: [],
  feats: [],
  weapons: [],
};

const DEFAULT_DATA: AppStorageData = {
  schemaVersion: SCHEMA_VERSION,
  characters: [],
  homebrew: EMPTY_HOMEBREW,
};

function loadInitialData(): AppStorageData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DATA;
    const parsed = JSON.parse(raw) as Partial<AppStorageData>;
    const characters = Array.isArray(parsed.characters)
      ? parsed.characters.slice(0, MAX_CHARACTERS).map((c) => ({
          ...createBlankCharacter(),
          ...c,
          activeConditions: Array.isArray(c.activeConditions) ? c.activeConditions : [],
          exhaustionLevel: Math.max(0, Math.min(6, Math.floor(Number(c.exhaustionLevel) || 0))),
          concentrationSpell:
            typeof c.concentrationSpell === 'string' && c.concentrationSpell.trim()
              ? c.concentrationSpell
              : null,
          classResources: Array.isArray(c.classResources) ? c.classResources : [],
          schemaVersion: SCHEMA_VERSION,
        }))
      : [];
    const hb = parsed.homebrew;
    const homebrew: HomebrewCatalog = {
      classes: Array.isArray(hb?.classes) ? hb.classes.map((x) => ({ ...x, isHomebrew: true })) : [],
      subclasses: Array.isArray(hb?.subclasses)
        ? hb.subclasses.map((x) => ({ ...x, isHomebrew: true }))
        : [],
      species: Array.isArray(hb?.species) ? hb.species.map((x) => ({ ...x, isHomebrew: true })) : [],
      feats: Array.isArray(hb?.feats) ? hb.feats.map((x) => ({ ...x, isHomebrew: true })) : [],
      weapons: Array.isArray(hb?.weapons) ? hb.weapons.map((x) => ({ ...x, isHomebrew: true })) : [],
    };
    return {
      schemaVersion: SCHEMA_VERSION,
      characters,
      homebrew,
    };
  } catch {
    return DEFAULT_DATA;
  }
}

export interface ImportResult {
  ok: boolean;
  message: string;
}

interface AppStoreValue {
  characters: Character[];
  homebrew: HomebrewCatalog;
  compendiumPacks: CompendiumPack[];
  compendiumsLoaded: boolean;
  allClasses: ClassDefinition[];
  allSubclasses: SubclassDefinition[];
  allSpecies: SpeciesDefinition[];
  allBackgrounds: BackgroundDefinition[];
  allFeats: FeatDefinition[];
  allWeapons: WeaponDefinition[];
  allSpells: SpellDefinition[];
  canCreateCharacter: boolean;

  addCharacter: (character: Character) => { ok: boolean; error?: string };
  updateCharacter: (character: Character) => void;
  replaceCharacter: (targetId: string, incoming: Character) => Character;
  deleteCharacter: (id: string) => void;

  upsertHomebrewClass: (item: ClassDefinition) => void;
  deleteHomebrewClass: (id: string) => void;
  upsertHomebrewSubclass: (item: SubclassDefinition) => void;
  deleteHomebrewSubclass: (id: string) => void;
  upsertHomebrewSpecies: (item: SpeciesDefinition) => void;
  deleteHomebrewSpecies: (id: string) => void;
  upsertHomebrewFeat: (item: FeatDefinition) => void;
  deleteHomebrewFeat: (id: string) => void;
  upsertHomebrewWeapon: (item: WeaponDefinition) => void;
  deleteHomebrewWeapon: (id: string) => void;

  importCompendiumPack: (pack: CompendiumPack) => Promise<void>;
  importCompendiumPacks: (packs: CompendiumPack[]) => Promise<void>;
  toggleCompendiumPack: (packId: string) => Promise<void>;
  deleteCompendiumPack: (packId: string) => Promise<void>;
  exportCompendiumPack: (packId: string) => void;
  exportUnifiedCompendium: () => boolean;

  exportCharacterJson: (id: string) => void;
  exportFullBackupJson: () => void;
  shareFullBackupJson: () => Promise<'shared' | 'cancelled' | 'unsupported' | 'error'>;
  restoreFullBackupJson: (rawJson: string) => ImportResult;
  lastBackupAt: string | null;
  exportHomebrewJson: () => void;
  importFromJson: (rawJson: string) => ImportResult;

  // Lanzador de dados de sesión
  rollMode: RollMode;
  setRollMode: (mode: RollMode) => void;
  rollHistory: DiceRollEntry[];
  lastRoll: DiceRollEntry | null;
  clearLastRoll: () => void;
  clearRollHistory: () => void;
  performD20Roll: (
    label: string,
    modifier: number,
    overrideMode?: RollMode,
    followUpDamage?: Omit<DiceRollFollowUpDamage, 'isCrit'>
  ) => DiceRollEntry;
  performFormulaRoll: (
    formula: string,
    label?: string,
    overrideMode?: RollMode,
    isCriticalDamage?: boolean,
    options?: { sound?: 'dice' | 'none' }
  ) => DiceRollEntry;
  soundMuted: boolean;
  setSoundMuted: (muted: boolean) => void;
  toggleSoundMuted: () => void;
  rollerOpen: boolean;
  setRollerOpen: (open: boolean) => void;
}

const AppStoreContext = createContext<AppStoreValue | null>(null);

function triggerJsonDownload(filename: string, data: ExportBundle) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function mergeById<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  const map = new Map<string, T>();
  existing.forEach((item) => map.set(item.id, item));
  incoming.forEach((item) => map.set(item.id, item));
  return Array.from(map.values());
}

function mergeCatalogLayers<T extends { id: string }>(...layers: Array<T[] | undefined>): T[] {
  const map = new Map<string, T>();
  for (const layer of layers) {
    if (!layer) continue;
    for (const item of layer) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values());
}

export const AppStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<AppStorageData>(loadInitialData);
  const [compendiumPacks, setCompendiumPacks] = useState<CompendiumPack[]>([]);
  const [compendiumsLoaded, setCompendiumsLoaded] = useState(false);
  const [rollMode, setRollMode] = useState<RollMode>('normal');
  const [rollHistory, setRollHistory] = useState<DiceRollEntry[]>([]);
  const [lastRoll, setLastRoll] = useState<DiceRollEntry | null>(null);
  const [rollerOpen, setRollerOpen] = useState(false);
  const [soundMuted, setSoundMuted] = useState<boolean>(loadInitialSoundMuted);
  const [lastBackupAt, setLastBackupAt] = useState<string | null>(loadLastBackupTimestamp);

  useEffect(() => {
    try {
      localStorage.setItem(SOUND_MUTED_STORAGE_KEY, String(soundMuted));
    } catch {
      // Silencioso si localStorage está lleno o restringido
    }
  }, [soundMuted]);

  const toggleSoundMuted = useCallback(() => {
    setSoundMuted((prev) => !prev);
  }, []);

  // Carga no bloqueante de compendios desde IndexedDB
  useEffect(() => {
    let active = true;
    loadCompendiumPacks()
      .then((packs) => {
        if (!active) return;
        setCompendiumPacks(packs);
        setCompendiumsLoaded(true);
      })
      .catch(() => {
        if (!active) return;
        setCompendiumsLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Silencioso si localStorage está lleno o restringido
    }
  }, [data]);

  const activePacks = useMemo(
    () => compendiumPacks.filter((p) => p.enabled),
    [compendiumPacks]
  );

  // Catálogo unificado: 1. SRD 2024 -> 2. Compendios activos (IndexedDB) -> 3. Forja (Homebrew)
  const allClasses = useMemo(
    () =>
      mergeCatalogLayers(
        SRD_CLASSES,
        ...activePacks.map((p) => p.classes),
        data.homebrew.classes
      ),
    [activePacks, data.homebrew.classes]
  );

  const allSubclasses = useMemo(
    () =>
      mergeCatalogLayers(
        SRD_SUBCLASSES,
        ...activePacks.map((p) => p.subclasses),
        data.homebrew.subclasses
      ),
    [activePacks, data.homebrew.subclasses]
  );

  const allSpecies = useMemo(
    () =>
      mergeCatalogLayers(
        SRD_SPECIES,
        ...activePacks.map((p) => p.species),
        data.homebrew.species
      ),
    [activePacks, data.homebrew.species]
  );

  const allBackgrounds = useMemo(
    () => mergeCatalogLayers(SRD_BACKGROUNDS, ...activePacks.map((p) => p.backgrounds)),
    [activePacks]
  );

  const allFeats = useMemo(
    () =>
      mergeCatalogLayers(
        SRD_FEATS,
        ...activePacks.map((p) => p.feats),
        data.homebrew.feats
      ),
    [activePacks, data.homebrew.feats]
  );

  const allWeapons = useMemo(
    () =>
      mergeCatalogLayers(
        SRD_WEAPONS,
        ...activePacks.map((p) => p.weapons),
        data.homebrew.weapons
      ),
    [activePacks, data.homebrew.weapons]
  );

  const allSpells = useMemo(
    () => mergeCatalogLayers(SRD_SPELLS, ...activePacks.map((p) => p.spells)),
    [activePacks]
  );

  const canCreateCharacter = data.characters.length < MAX_CHARACTERS;

  const addCharacter = useCallback((character: Character) => {
    let result: { ok: boolean; error?: string } = { ok: true };
    setData((prev) => {
      if (prev.characters.length >= MAX_CHARACTERS) {
        result = {
          ok: false,
          error: `Has alcanzado el límite máximo de ${MAX_CHARACTERS} personajes. Elimina uno antes de crear otro.`,
        };
        return prev;
      }
      const nextChar: Character = {
        ...character,
        schemaVersion: SCHEMA_VERSION,
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        characters: [...prev.characters, nextChar],
      };
    });
    return result;
  }, []);

  const updateCharacter = useCallback((character: Character) => {
    setData((prev) => ({
      ...prev,
      characters: prev.characters.map((c) =>
        c.id === character.id
          ? { ...character, schemaVersion: SCHEMA_VERSION, updatedAt: new Date().toISOString() }
          : c
      ),
    }));
  }, []);

  const deleteCharacter = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      characters: prev.characters.filter((c) => c.id !== id),
    }));
  }, []);

  const replaceCharacter = useCallback((targetId: string, incoming: Character): Character => {
    const prepared: Character = {
      ...createBlankCharacter(),
      ...incoming,
      id: generateId('pj'),
      schemaVersion: SCHEMA_VERSION,
      updatedAt: new Date().toISOString(),
    };
    setData((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => (c.id === targetId ? prepared : c)),
    }));
    return prepared;
  }, []);

  const upsertHomebrewClass = useCallback((item: ClassDefinition) => {
    const tagged = { ...item, isHomebrew: true };
    setData((prev) => {
      const exists = prev.homebrew.classes.some((c) => c.id === tagged.id);
      return {
        ...prev,
        homebrew: {
          ...prev.homebrew,
          classes: exists
            ? prev.homebrew.classes.map((c) => (c.id === tagged.id ? tagged : c))
            : [...prev.homebrew.classes, tagged],
        },
      };
    });
  }, []);

  const deleteHomebrewClass = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      homebrew: {
        ...prev.homebrew,
        classes: prev.homebrew.classes.filter((c) => c.id !== id),
      },
    }));
  }, []);

  const upsertHomebrewSubclass = useCallback((item: SubclassDefinition) => {
    const tagged = { ...item, isHomebrew: true };
    setData((prev) => {
      const exists = prev.homebrew.subclasses.some((sc) => sc.id === tagged.id);
      return {
        ...prev,
        homebrew: {
          ...prev.homebrew,
          subclasses: exists
            ? prev.homebrew.subclasses.map((sc) => (sc.id === tagged.id ? tagged : sc))
            : [...prev.homebrew.subclasses, tagged],
        },
      };
    });
  }, []);

  const deleteHomebrewSubclass = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      homebrew: {
        ...prev.homebrew,
        subclasses: prev.homebrew.subclasses.filter((sc) => sc.id !== id),
      },
    }));
  }, []);

  const upsertHomebrewSpecies = useCallback((item: SpeciesDefinition) => {
    const tagged = { ...item, isHomebrew: true };
    setData((prev) => {
      const exists = prev.homebrew.species.some((s) => s.id === tagged.id);
      return {
        ...prev,
        homebrew: {
          ...prev.homebrew,
          species: exists
            ? prev.homebrew.species.map((s) => (s.id === tagged.id ? tagged : s))
            : [...prev.homebrew.species, tagged],
        },
      };
    });
  }, []);

  const deleteHomebrewSpecies = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      homebrew: {
        ...prev.homebrew,
        species: prev.homebrew.species.filter((s) => s.id !== id),
      },
    }));
  }, []);

  const upsertHomebrewFeat = useCallback((item: FeatDefinition) => {
    const tagged = { ...item, isHomebrew: true };
    setData((prev) => {
      const exists = prev.homebrew.feats.some((f) => f.id === tagged.id);
      return {
        ...prev,
        homebrew: {
          ...prev.homebrew,
          feats: exists
            ? prev.homebrew.feats.map((f) => (f.id === tagged.id ? tagged : f))
            : [...prev.homebrew.feats, tagged],
        },
      };
    });
  }, []);

  const deleteHomebrewFeat = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      homebrew: {
        ...prev.homebrew,
        feats: prev.homebrew.feats.filter((f) => f.id !== id),
      },
    }));
  }, []);

  const upsertHomebrewWeapon = useCallback((item: WeaponDefinition) => {
    const tagged = { ...item, isHomebrew: true };
    setData((prev) => {
      const exists = prev.homebrew.weapons.some((w) => w.id === tagged.id);
      return {
        ...prev,
        homebrew: {
          ...prev.homebrew,
          weapons: exists
            ? prev.homebrew.weapons.map((w) => (w.id === tagged.id ? tagged : w))
            : [...prev.homebrew.weapons, tagged],
        },
      };
    });
  }, []);

  const deleteHomebrewWeapon = useCallback((id: string) => {
    setData((prev) => ({
      ...prev,
      homebrew: {
        ...prev.homebrew,
        weapons: prev.homebrew.weapons.filter((w) => w.id !== id),
      },
    }));
  }, []);

  // Gestión de Compendios en IndexedDB
  const importCompendiumPack = useCallback(async (pack: CompendiumPack) => {
    setCompendiumPacks((prev) => {
      const exists = prev.some((p) => p.id === pack.id);
      const next = exists ? prev.map((p) => (p.id === pack.id ? pack : p)) : [...prev, pack];
      void saveCompendiumPacks(next);
      return next;
    });
  }, []);

  const importCompendiumPacks = useCallback(async (incomingPacks: CompendiumPack[]) => {
    if (incomingPacks.length === 0) return;
    setCompendiumPacks((prev) => {
      const next = [...prev];
      for (const pack of incomingPacks) {
        const idx = next.findIndex((p) => p.id === pack.id);
        if (idx >= 0) {
          next[idx] = pack;
        } else {
          next.push(pack);
        }
      }
      void saveCompendiumPacks(next);
      return next;
    });
  }, []);

  const toggleCompendiumPack = useCallback(async (packId: string) => {
    setCompendiumPacks((prev) => {
      const next = prev.map((p) => (p.id === packId ? { ...p, enabled: !p.enabled } : p));
      void saveCompendiumPacks(next);
      return next;
    });
  }, []);

  const deleteCompendiumPack = useCallback(async (packId: string) => {
    setCompendiumPacks((prev) => {
      const next = prev.filter((p) => p.id !== packId);
      void saveCompendiumPacks(next);
      return next;
    });
  }, []);

  const exportCompendiumPack = useCallback(
    (packId: string) => {
      const found = compendiumPacks.find((p) => p.id === packId);
      if (!found) return;
      const slug =
        found.name
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '') || 'compendio';
      triggerCompendiumDownload(`compendio-${slug}.json`, found);
    },
    [compendiumPacks]
  );

  const exportUnifiedCompendium = useCallback((): boolean => {
    const unified = buildUnifiedCompendiumPack(compendiumPacks);
    if (!unified) return false;
    triggerCompendiumDownload('compendio-unificado-dnd2024.json', unified);
    return true;
  }, [compendiumPacks]);

  const exportCharacterJson = useCallback(
    (id: string) => {
      const char = data.characters.find((c) => c.id === id);
      if (!char) return;
      const slug = char.name
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'personaje';

      const bundle: ExportBundle = {
        schemaVersion: SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        type: 'character',
        characters: [char],
        homebrew: data.homebrew,
      };
      triggerJsonDownload(`dnd2024-${slug}.json`, bundle);
    },
    [data.characters, data.homebrew]
  );

  const buildFullBackupBundle = useCallback((): ExportBundle => {
    return {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      type: 'full',
      characters: data.characters,
      homebrew: data.homebrew,
    };
  }, [data.characters, data.homebrew]);

  const exportFullBackupJson = useCallback(() => {
    const now = new Date();
    const bundle = buildFullBackupBundle();
    triggerJsonDownload(getBackupFilename(now), bundle);
    setLastBackupAt(saveLastBackupTimestamp(now.toISOString()));
  }, [buildFullBackupBundle]);

  const shareFullBackupJson = useCallback(async () => {
    const bundle = buildFullBackupBundle();
    const result = await shareBackupBundle(bundle);
    if (result === 'shared') {
      setLastBackupAt(saveLastBackupTimestamp(new Date().toISOString()));
    }
    return result;
  }, [buildFullBackupBundle]);

  const restoreFullBackupJson = useCallback((rawJson: string): ImportResult => {
    const validation = validateBackupJson(rawJson);
    if (!validation.ok) {
      return { ok: false, message: validation.error };
    }

    const usedIds = new Set<string>();
    const restoredChars: Character[] = validation.characters
      .slice(0, MAX_CHARACTERS)
      .map((rawChar) => {
        const candidateId = rawChar.id && !usedIds.has(rawChar.id) ? rawChar.id : generateId('pj');
        usedIds.add(candidateId);
        return {
          ...createBlankCharacter(),
          ...rawChar,
          id: candidateId,
          activeConditions: Array.isArray(rawChar.activeConditions) ? rawChar.activeConditions : [],
          exhaustionLevel: Math.max(
            0,
            Math.min(6, Math.floor(Number(rawChar.exhaustionLevel) || 0))
          ),
          concentrationSpell:
            typeof rawChar.concentrationSpell === 'string' && rawChar.concentrationSpell.trim()
              ? rawChar.concentrationSpell
              : null,
          classResources: Array.isArray(rawChar.classResources) ? rawChar.classResources : [],
          schemaVersion: SCHEMA_VERSION,
          updatedAt: new Date().toISOString(),
        };
      });

    setData((prev) => {
      const nextHb: HomebrewCatalog = validation.homebrew
        ? {
            classes: Array.isArray(validation.homebrew.classes)
              ? validation.homebrew.classes.map((x) => ({ ...x, isHomebrew: true }))
              : prev.homebrew.classes,
            subclasses: Array.isArray(validation.homebrew.subclasses)
              ? validation.homebrew.subclasses.map((x) => ({ ...x, isHomebrew: true }))
              : prev.homebrew.subclasses,
            species: Array.isArray(validation.homebrew.species)
              ? validation.homebrew.species.map((x) => ({ ...x, isHomebrew: true }))
              : prev.homebrew.species,
            feats: Array.isArray(validation.homebrew.feats)
              ? validation.homebrew.feats.map((x) => ({ ...x, isHomebrew: true }))
              : prev.homebrew.feats,
            weapons: Array.isArray(validation.homebrew.weapons)
              ? validation.homebrew.weapons.map((x) => ({ ...x, isHomebrew: true }))
              : prev.homebrew.weapons,
          }
        : prev.homebrew;

      return {
        ...prev,
        characters: validation.hasCharactersField ? restoredChars : prev.characters,
        homebrew: nextHb,
      };
    });

    const parts: string[] = [];
    if (validation.hasCharactersField) {
      parts.push(
        `${restoredChars.length} personaje${restoredChars.length === 1 ? '' : 's'} restaurado${restoredChars.length === 1 ? '' : 's'}`
      );
    }
    if (validation.homebrewCount > 0) {
      parts.push(
        `${validation.homebrewCount} elemento${validation.homebrewCount === 1 ? '' : 's'} de Forja restaurado${validation.homebrewCount === 1 ? '' : 's'}`
      );
    }
    const skipped = validation.characters.length - restoredChars.length;
    if (skipped > 0) {
      parts.push(
        `${skipped} omitido${skipped === 1 ? '' : 's'} por el límite de ${MAX_CHARACTERS} personajes`
      );
    }

    return { ok: true, message: parts.join(' · ') || 'Copia restaurada correctamente.' };
  }, []);

  const exportHomebrewJson = useCallback(() => {
    const bundle: ExportBundle = {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      type: 'homebrew',
      homebrew: data.homebrew,
    };
    triggerJsonDownload(`dumbos-n-dragons-forja.json`, bundle);
  }, [data.homebrew]);

  const importFromJson = useCallback(
    (rawJson: string): ImportResult => {
      try {
        const parsed = JSON.parse(rawJson) as Record<string, unknown>;
        if (!parsed || typeof parsed !== 'object') {
          return { ok: false, message: 'El archivo no contiene un objeto JSON válido.' };
        }

        // Soporte para paquete ExportBundle o ficha individual directa
        let incomingChars: Character[] = [];
        let incomingHomebrew: Partial<HomebrewCatalog> | null = null;

        if (Array.isArray(parsed.characters)) {
          incomingChars = parsed.characters as Character[];
        } else if (typeof parsed.name === 'string' && typeof parsed.baseAbilities === 'object') {
          incomingChars = [parsed as unknown as Character];
        }

        if (parsed.homebrew && typeof parsed.homebrew === 'object') {
          incomingHomebrew = parsed.homebrew as Partial<HomebrewCatalog>;
        }

        if (incomingChars.length === 0 && !incomingHomebrew) {
          return {
            ok: false,
            message: 'No se encontraron personajes ni contenido de Forja en el JSON.',
          };
        }

        const slotsAvailable = MAX_CHARACTERS - data.characters.length;
        if (incomingChars.length > 0 && slotsAvailable <= 0) {
          return {
            ok: false,
            message: `Límite máximo alcanzado (${MAX_CHARACTERS}/${MAX_CHARACTERS}). Elimina un personaje antes de importar otro.`,
          };
        }

        const charsToAdd = incomingChars.slice(0, slotsAvailable).map((rawChar) => {
          const idConflict = data.characters.some((c) => c.id === rawChar.id);
          return {
            ...createBlankCharacter(),
            ...rawChar,
            id: idConflict || !rawChar.id ? generateId('pj') : rawChar.id,
            schemaVersion: SCHEMA_VERSION,
            updatedAt: new Date().toISOString(),
          };
        });

        let hbCount = 0;
        setData((prev) => {
          const nextHb: HomebrewCatalog = {
            classes: incomingHomebrew?.classes
              ? mergeById(
                  prev.homebrew.classes,
                  incomingHomebrew.classes.map((x) => ({ ...x, isHomebrew: true }))
                )
              : prev.homebrew.classes,
            subclasses: incomingHomebrew?.subclasses
              ? mergeById(
                  prev.homebrew.subclasses,
                  incomingHomebrew.subclasses.map((x) => ({ ...x, isHomebrew: true }))
                )
              : prev.homebrew.subclasses,
            species: incomingHomebrew?.species
              ? mergeById(
                  prev.homebrew.species,
                  incomingHomebrew.species.map((x) => ({ ...x, isHomebrew: true }))
                )
              : prev.homebrew.species,
            feats: incomingHomebrew?.feats
              ? mergeById(
                  prev.homebrew.feats,
                  incomingHomebrew.feats.map((x) => ({ ...x, isHomebrew: true }))
                )
              : prev.homebrew.feats,
            weapons: incomingHomebrew?.weapons
              ? mergeById(
                  prev.homebrew.weapons,
                  incomingHomebrew.weapons.map((x) => ({ ...x, isHomebrew: true }))
                )
              : prev.homebrew.weapons,
          };

          return {
            ...prev,
            characters: [...prev.characters, ...charsToAdd].slice(0, MAX_CHARACTERS),
            homebrew: nextHb,
          };
        });

        if (incomingHomebrew) {
          hbCount =
            (incomingHomebrew.classes?.length ?? 0) +
            (incomingHomebrew.subclasses?.length ?? 0) +
            (incomingHomebrew.species?.length ?? 0) +
            (incomingHomebrew.feats?.length ?? 0) +
            (incomingHomebrew.weapons?.length ?? 0);
        }

        const skipped = incomingChars.length - charsToAdd.length;
        const parts: string[] = [];
        if (charsToAdd.length > 0) {
          parts.push(`${charsToAdd.length} personaje${charsToAdd.length > 1 ? 's' : ''} importado${charsToAdd.length > 1 ? 's' : ''}`);
        }
        if (hbCount > 0) {
          parts.push(`${hbCount} elemento${hbCount > 1 ? 's' : ''} de Forja sincronizado${hbCount > 1 ? 's' : ''}`);
        }
        if (skipped > 0) {
          parts.push(`${skipped} omitido${skipped > 1 ? 's' : ''} por el límite de ${MAX_CHARACTERS} personajes`);
        }

        return { ok: true, message: parts.join(' · ') || 'Importación completada.' };
      } catch {
        return { ok: false, message: 'Error al leer el archivo JSON. Verifica el formato.' };
      }
    },
    [data.characters]
  );

  const performD20Roll = useCallback(
    (
      label: string,
      modifier: number,
      overrideMode?: RollMode,
      followUpDamage?: Omit<DiceRollFollowUpDamage, 'isCrit'>
    ) => {
      const entry = rollD20Check(label, modifier, overrideMode ?? rollMode, followUpDamage);
      playDiceRollSound(soundMuted);
      setRollHistory((prev) => [entry, ...prev].slice(0, 50));
      setLastRoll(entry);
      return entry;
    },
    [rollMode, soundMuted]
  );

  const performFormulaRoll = useCallback(
    (
      formula: string,
      label?: string,
      overrideMode?: RollMode,
      isCriticalDamage = false,
      options?: { sound?: 'dice' | 'none' }
    ) => {
      const entry = rollFormula(formula, label ?? formula, overrideMode ?? rollMode, isCriticalDamage);
      if (options?.sound !== 'none') {
        playDiceRollSound(soundMuted);
      }
      setRollHistory((prev) => [entry, ...prev].slice(0, 50));
      setLastRoll(entry);
      return entry;
    },
    [rollMode, soundMuted]
  );

  const clearLastRoll = useCallback(() => setLastRoll(null), []);
  const clearRollHistory = useCallback(() => {
    setRollHistory([]);
    setLastRoll(null);
  }, []);

  const value: AppStoreValue = {
    characters: data.characters,
    homebrew: data.homebrew,
    compendiumPacks,
    compendiumsLoaded,
    allClasses,
    allSubclasses,
    allSpecies,
    allBackgrounds,
    allFeats,
    allWeapons,
    allSpells,
    canCreateCharacter,
    addCharacter,
    updateCharacter,
    replaceCharacter,
    deleteCharacter,
    upsertHomebrewClass,
    deleteHomebrewClass,
    upsertHomebrewSubclass,
    deleteHomebrewSubclass,
    upsertHomebrewSpecies,
    deleteHomebrewSpecies,
    upsertHomebrewFeat,
    deleteHomebrewFeat,
    upsertHomebrewWeapon,
    deleteHomebrewWeapon,
    importCompendiumPack,
    importCompendiumPacks,
    toggleCompendiumPack,
    deleteCompendiumPack,
    exportCompendiumPack,
    exportUnifiedCompendium,
    exportCharacterJson,
    exportFullBackupJson,
    shareFullBackupJson,
    restoreFullBackupJson,
    lastBackupAt,
    exportHomebrewJson,
    importFromJson,
    rollMode,
    setRollMode,
    rollHistory,
    lastRoll,
    clearLastRoll,
    clearRollHistory,
    performD20Roll,
    performFormulaRoll,
    soundMuted,
    setSoundMuted,
    toggleSoundMuted,
    rollerOpen,
    setRollerOpen,
  };

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
};

export function useAppStore(): AppStoreValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) throw new Error('useAppStore debe usarse dentro de AppStoreProvider');
  return ctx;
}

/**
 * Hook dedicado al Catálogo Unificado (SRD 2024 + Compendios activos en IndexedDB + Forja).
 */
export function useCatalog() {
  const {
    allClasses,
    allSubclasses,
    allSpecies,
    allBackgrounds,
    allFeats,
    allWeapons,
    allSpells,
    compendiumPacks,
    compendiumsLoaded,
  } = useAppStore();

  return {
    classes: allClasses,
    subclasses: allSubclasses,
    species: allSpecies,
    backgrounds: allBackgrounds,
    feats: allFeats,
    weapons: allWeapons,
    spells: allSpells,
    compendiumPacks,
    compendiumsLoaded,
  };
}
