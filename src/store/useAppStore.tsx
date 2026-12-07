import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { SRD_CLASSES } from '../data/classes';
import { SRD_WEAPONS } from '../data/equipment';
import { SRD_FEATS } from '../data/feats';
import { SRD_SPECIES } from '../data/species';
import { rollD20Check, rollFormula } from '../engine/dice';
import { createBlankCharacter, generateId } from '../engine/rules';
import {
  MAX_CHARACTERS,
  SCHEMA_VERSION,
  type AppStorageData,
  type Character,
  type ClassDefinition,
  type DiceRollEntry,
  type ExportBundle,
  type FeatDefinition,
  type HomebrewCatalog,
  type RollMode,
  type SpeciesDefinition,
  type WeaponDefinition,
} from '../types/dnd';

const STORAGE_KEY = 'dumbos_n_dragons_data_v1';

const EMPTY_HOMEBREW: HomebrewCatalog = {
  classes: [],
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
          schemaVersion: SCHEMA_VERSION,
        }))
      : [];
    const hb = parsed.homebrew;
    const homebrew: HomebrewCatalog = {
      classes: Array.isArray(hb?.classes) ? hb.classes.map((x) => ({ ...x, isHomebrew: true })) : [],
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
  allClasses: ClassDefinition[];
  allSpecies: SpeciesDefinition[];
  allFeats: FeatDefinition[];
  allWeapons: WeaponDefinition[];
  canCreateCharacter: boolean;

  addCharacter: (character: Character) => { ok: boolean; error?: string };
  updateCharacter: (character: Character) => void;
  replaceCharacter: (targetId: string, incoming: Character) => Character;
  deleteCharacter: (id: string) => void;

  upsertHomebrewClass: (item: ClassDefinition) => void;
  deleteHomebrewClass: (id: string) => void;
  upsertHomebrewSpecies: (item: SpeciesDefinition) => void;
  deleteHomebrewSpecies: (id: string) => void;
  upsertHomebrewFeat: (item: FeatDefinition) => void;
  deleteHomebrewFeat: (id: string) => void;
  upsertHomebrewWeapon: (item: WeaponDefinition) => void;
  deleteHomebrewWeapon: (id: string) => void;

  exportCharacterJson: (id: string) => void;
  exportFullBackupJson: () => void;
  exportHomebrewJson: () => void;
  importFromJson: (rawJson: string) => ImportResult;

  // Lanzador de dados de sesión
  rollMode: RollMode;
  setRollMode: (mode: RollMode) => void;
  rollHistory: DiceRollEntry[];
  lastRoll: DiceRollEntry | null;
  clearLastRoll: () => void;
  clearRollHistory: () => void;
  performD20Roll: (label: string, modifier: number, overrideMode?: RollMode) => DiceRollEntry;
  performFormulaRoll: (formula: string, label?: string, overrideMode?: RollMode) => DiceRollEntry;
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

export const AppStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<AppStorageData>(loadInitialData);
  const [rollMode, setRollMode] = useState<RollMode>('normal');
  const [rollHistory, setRollHistory] = useState<DiceRollEntry[]>([]);
  const [lastRoll, setLastRoll] = useState<DiceRollEntry | null>(null);
  const [rollerOpen, setRollerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Silencioso si localStorage está lleno o restringido
    }
  }, [data]);

  const allClasses = useMemo(() => [...SRD_CLASSES, ...data.homebrew.classes], [data.homebrew.classes]);
  const allSpecies = useMemo(() => [...SRD_SPECIES, ...data.homebrew.species], [data.homebrew.species]);
  const allFeats = useMemo(() => [...SRD_FEATS, ...data.homebrew.feats], [data.homebrew.feats]);
  const allWeapons = useMemo(() => [...SRD_WEAPONS, ...data.homebrew.weapons], [data.homebrew.weapons]);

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

  const exportFullBackupJson = useCallback(() => {
    const bundle: ExportBundle = {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      type: 'full',
      characters: data.characters,
      homebrew: data.homebrew,
    };
    triggerJsonDownload(`dumbos-n-dragons-copia.json`, bundle);
  }, [data.characters, data.homebrew]);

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
    (label: string, modifier: number, overrideMode?: RollMode) => {
      const entry = rollD20Check(label, modifier, overrideMode ?? rollMode);
      setRollHistory((prev) => [entry, ...prev].slice(0, 50));
      setLastRoll(entry);
      return entry;
    },
    [rollMode]
  );

  const performFormulaRoll = useCallback(
    (formula: string, label?: string, overrideMode?: RollMode) => {
      const entry = rollFormula(formula, label ?? formula, overrideMode ?? rollMode);
      setRollHistory((prev) => [entry, ...prev].slice(0, 50));
      setLastRoll(entry);
      return entry;
    },
    [rollMode]
  );

  const clearLastRoll = useCallback(() => setLastRoll(null), []);
  const clearRollHistory = useCallback(() => {
    setRollHistory([]);
    setLastRoll(null);
  }, []);

  const value: AppStoreValue = {
    characters: data.characters,
    homebrew: data.homebrew,
    allClasses,
    allSpecies,
    allFeats,
    allWeapons,
    canCreateCharacter,
    addCharacter,
    updateCharacter,
    replaceCharacter,
    deleteCharacter,
    upsertHomebrewClass,
    deleteHomebrewClass,
    upsertHomebrewSpecies,
    deleteHomebrewSpecies,
    upsertHomebrewFeat,
    deleteHomebrewFeat,
    upsertHomebrewWeapon,
    deleteHomebrewWeapon,
    exportCharacterJson,
    exportFullBackupJson,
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
