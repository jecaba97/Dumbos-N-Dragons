import { get, set } from 'idb-keyval';
import {
  COMPENDIUM_SCHEMA_VERSION,
  type CompendiumPack,
} from '../types/dnd';

const COMPENDIUM_PACKS_KEY = 'dumbos_n_dragons_compendiums_v1';
export const COMPENDIUM_HASH_PREFIX = '#compendium=';

export interface CompendiumCounts {
  classes: number;
  subclasses: number;
  species: number;
  backgrounds: number;
  feats: number;
  weapons: number;
  spells: number;
  total: number;
}

export type CompendiumValidationResult =
  | { ok: true; pack: CompendiumPack; counts: CompendiumCounts }
  | { ok: false; error: string };

export type ParseCompendiumHashResult =
  | { ok: true; url: string }
  | { ok: false; error: string };

function isValidHttpUrl(candidate: string): boolean {
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Extrae una URL HTTP(S) válida a partir de:
 * - Una URL directa a un archivo JSON (ej. GitHub Gist Raw)
 * - Un enlace mágico completo (https://.../#compendium=...)
 * - Un fragmento hash (#compendium=...)
 */
export function extractCompendiumUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  let candidate = trimmed;
  const hashIndex = trimmed.indexOf(COMPENDIUM_HASH_PREFIX);
  if (hashIndex !== -1) {
    const encoded = trimmed.slice(hashIndex + COMPENDIUM_HASH_PREFIX.length).trim();
    if (!encoded) return null;
    try {
      candidate = decodeURIComponent(encoded).trim();
    } catch {
      candidate = encoded;
    }
  }

  return isValidHttpUrl(candidate) ? candidate : null;
}

export function parseCompendiumHash(hash: string): ParseCompendiumHashResult | null {
  if (!hash || !hash.startsWith(COMPENDIUM_HASH_PREFIX)) {
    return null;
  }

  const encoded = hash.slice(COMPENDIUM_HASH_PREFIX.length).trim();
  if (!encoded) {
    return { ok: false, error: 'El enlace mágico de compendio está vacío.' };
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(encoded).trim();
  } catch {
    return {
      ok: false,
      error: 'La URL del compendio en el enlace mágico está mal codificada.',
    };
  }

  if (!isValidHttpUrl(decoded)) {
    return {
      ok: false,
      error: 'El enlace mágico no contiene una URL HTTP/HTTPS válida.',
    };
  }

  return { ok: true, url: decoded };
}

export function buildCompendiumMagicLink(rawUrl: string): string {
  const normalized = extractCompendiumUrl(rawUrl) ?? rawUrl.trim();
  const base = `${window.location.origin}${import.meta.env.BASE_URL}`;
  return `${base}${COMPENDIUM_HASH_PREFIX}${encodeURIComponent(normalized)}`;
}

/**
 * Carga asíncrona y segura de compendios desde IndexedDB.
 * Nunca lanza excepción ni bloquea el arranque si IndexedDB no está disponible o está vacío.
 */
export async function loadCompendiumPacks(): Promise<CompendiumPack[]> {
  try {
    if (typeof indexedDB === 'undefined') return [];
    const stored = await get<CompendiumPack[]>(COMPENDIUM_PACKS_KEY);
    if (!Array.isArray(stored)) return [];
    return stored.filter(
      (p): p is CompendiumPack =>
        Boolean(p && typeof p === 'object' && typeof p.id === 'string' && typeof p.name === 'string')
    );
  } catch {
    return [];
  }
}

export async function saveCompendiumPacks(packs: CompendiumPack[]): Promise<boolean> {
  try {
    if (typeof indexedDB === 'undefined') return false;
    await set(COMPENDIUM_PACKS_KEY, packs);
    return true;
  } catch {
    return false;
  }
}

export function getCompendiumCounts(pack: CompendiumPack): CompendiumCounts {
  const classes = Array.isArray(pack.classes) ? pack.classes.length : 0;
  const subclasses = Array.isArray(pack.subclasses) ? pack.subclasses.length : 0;
  const species = Array.isArray(pack.species) ? pack.species.length : 0;
  const backgrounds = Array.isArray(pack.backgrounds) ? pack.backgrounds.length : 0;
  const feats = Array.isArray(pack.feats) ? pack.feats.length : 0;
  const weapons = Array.isArray(pack.weapons) ? pack.weapons.length : 0;
  const spells = Array.isArray(pack.spells) ? pack.spells.length : 0;
  return {
    classes,
    subclasses,
    species,
    backgrounds,
    feats,
    weapons,
    spells,
    total: classes + subclasses + species + backgrounds + feats + weapons + spells,
  };
}

export function formatCompendiumCounts(counts: CompendiumCounts): string {
  const parts: string[] = [];
  if (counts.classes > 0) parts.push(`${counts.classes} ${counts.classes === 1 ? 'clase' : 'clases'}`);
  if (counts.subclasses > 0) parts.push(`${counts.subclasses} ${counts.subclasses === 1 ? 'subclase' : 'subclases'}`);
  if (counts.species > 0) parts.push(`${counts.species} ${counts.species === 1 ? 'especie' : 'especies'}`);
  if (counts.backgrounds > 0) parts.push(`${counts.backgrounds} ${counts.backgrounds === 1 ? 'trasfondo' : 'trasfondos'}`);
  if (counts.feats > 0) parts.push(`${counts.feats} ${counts.feats === 1 ? 'dote' : 'dotes'}`);
  if (counts.weapons > 0) parts.push(`${counts.weapons} ${counts.weapons === 1 ? 'arma' : 'armas'}`);
  if (counts.spells > 0) parts.push(`${counts.spells} ${counts.spells === 1 ? 'conjuro' : 'conjuros'}`);
  return parts.length > 0 ? parts.join(', ') : 'Sin elementos detectados';
}

function isValidEntityArray(arr: unknown): arr is Array<{ id: string; name: string }> {
  return (
    Array.isArray(arr) &&
    arr.every(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof (item as Record<string, unknown>).id === 'string' &&
        (item as Record<string, unknown>).id !== '' &&
        typeof (item as Record<string, unknown>).name === 'string' &&
        (item as Record<string, unknown>).name !== ''
    )
  );
}

export function validateCompendiumJson(
  rawJson: string,
  sourceUrl?: string
): CompendiumValidationResult {
  try {
    const parsed = JSON.parse(rawJson) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'El archivo no contiene un objeto JSON válido.' };
    }

    const obj = parsed as Record<string, unknown>;
    if (obj.compendiumSchemaVersion !== COMPENDIUM_SCHEMA_VERSION) {
      return {
        ok: false,
        error: `Versión de esquema no soportada. Se requiere "compendiumSchemaVersion": ${COMPENDIUM_SCHEMA_VERSION}.`,
      };
    }

    if (typeof obj.id !== 'string' || !obj.id.trim()) {
      return { ok: false, error: 'El compendio debe incluir un campo "id" no vacío.' };
    }
    if (typeof obj.name !== 'string' || !obj.name.trim()) {
      return { ok: false, error: 'El compendio debe incluir un campo "name" no vacío.' };
    }

    const categories = ['classes', 'subclasses', 'species', 'backgrounds', 'feats', 'weapons', 'spells'] as const;
    for (const cat of categories) {
      if (obj[cat] !== undefined && !isValidEntityArray(obj[cat])) {
        return {
          ok: false,
          error: `La categoría "${cat}" debe ser un array de objetos con "id" y "name" válidos.`,
        };
      }
    }

    // Validar que cada trasfondo incluya los campos requeridos
    if (Array.isArray(obj.backgrounds)) {
      for (const bg of obj.backgrounds as Array<Record<string, unknown>>) {
        const bgLabel = String(bg.name ?? bg.id);
        if (
          !Array.isArray(bg.abilityOptions) ||
          bg.abilityOptions.length === 0 ||
          !bg.abilityOptions.every((a) => typeof a === 'string' && a.trim() !== '')
        ) {
          return {
            ok: false,
            error: `El trasfondo "${bgLabel}" debe incluir un array "abilityOptions" no vacío.`,
          };
        }
        if (typeof bg.originFeatId !== 'string' || !bg.originFeatId.trim()) {
          return {
            ok: false,
            error: `El trasfondo "${bgLabel}" debe especificar un "originFeatId" válido.`,
          };
        }
        if (
          !Array.isArray(bg.skillProficiencies) ||
          !bg.skillProficiencies.every((s) => typeof s === 'string' && s.trim() !== '')
        ) {
          return {
            ok: false,
            error: `El trasfondo "${bgLabel}" debe incluir un array "skillProficiencies" válido.`,
          };
        }
        if (typeof bg.toolProficiency !== 'string' || !bg.toolProficiency.trim()) {
          return {
            ok: false,
            error: `El trasfondo "${bgLabel}" debe especificar un "toolProficiency" válido.`,
          };
        }
        if (
          !Array.isArray(bg.startingEquipment) ||
          !bg.startingEquipment.every((item) => typeof item === 'string')
        ) {
          return {
            ok: false,
            error: `El trasfondo "${bgLabel}" debe incluir un array "startingEquipment" válido.`,
          };
        }
        if (
          typeof bg.startingGold !== 'number' ||
          !Number.isFinite(bg.startingGold) ||
          bg.startingGold < 0
        ) {
          return {
            ok: false,
            error: `El trasfondo "${bgLabel}" debe especificar un "startingGold" numérico >= 0.`,
          };
        }
      }
    }

    // Validar que cada subclase tenga classId y featuresByLevel
    if (Array.isArray(obj.subclasses)) {
      for (const sc of obj.subclasses as Array<Record<string, unknown>>) {
        if (typeof sc.classId !== 'string' || !sc.classId.trim()) {
          return {
            ok: false,
            error: `La subclase "${String(sc.name ?? sc.id)}" debe especificar un "classId" válido.`,
          };
        }
        if (!sc.featuresByLevel || typeof sc.featuresByLevel !== 'object') {
          return {
            ok: false,
            error: `La subclase "${String(sc.name ?? sc.id)}" debe incluir "featuresByLevel".`,
          };
        }
      }
    }

    const packId = obj.id.trim();
    const resolvedSourceUrl =
      typeof sourceUrl === 'string' && sourceUrl.trim()
        ? sourceUrl.trim()
        : typeof obj.sourceUrl === 'string' && obj.sourceUrl.trim()
          ? obj.sourceUrl.trim()
          : undefined;
    const pack: CompendiumPack = {
      compendiumSchemaVersion: COMPENDIUM_SCHEMA_VERSION,
      id: packId,
      name: obj.name.trim(),
      version: typeof obj.version === 'string' && obj.version.trim() ? obj.version.trim() : '1.0.0',
      author: typeof obj.author === 'string' && obj.author.trim() ? obj.author.trim() : undefined,
      description:
        typeof obj.description === 'string' && obj.description.trim()
          ? obj.description.trim()
          : undefined,
      enabled: typeof obj.enabled === 'boolean' ? obj.enabled : true,
      importedAt: new Date().toISOString(),
      sourceUrl: resolvedSourceUrl,
      classes: Array.isArray(obj.classes)
        ? (obj.classes as CompendiumPack['classes'])!.map((x) => ({ ...x, sourcePackId: packId }))
        : undefined,
      subclasses: Array.isArray(obj.subclasses)
        ? (obj.subclasses as CompendiumPack['subclasses'])!.map((x) => ({ ...x, sourcePackId: packId }))
        : undefined,
      species: Array.isArray(obj.species)
        ? (obj.species as CompendiumPack['species'])!.map((x) => ({ ...x, sourcePackId: packId }))
        : undefined,
      backgrounds: Array.isArray(obj.backgrounds)
        ? (obj.backgrounds as CompendiumPack['backgrounds'])!.map((x) => ({
            ...x,
            sourcePackId: packId,
          }))
        : undefined,
      feats: Array.isArray(obj.feats)
        ? (obj.feats as CompendiumPack['feats'])!.map((x) => ({ ...x, sourcePackId: packId }))
        : undefined,
      weapons: Array.isArray(obj.weapons)
        ? (obj.weapons as CompendiumPack['weapons'])!.map((x) => ({ ...x, sourcePackId: packId }))
        : undefined,
      spells: Array.isArray(obj.spells)
        ? (obj.spells as CompendiumPack['spells'])!.map((x) => ({ ...x, sourcePackId: packId }))
        : undefined,
    };

    const counts = getCompendiumCounts(pack);
    if (counts.total === 0) {
      return {
        ok: false,
        error:
          'El compendio no contiene ningún elemento en classes, subclasses, species, backgrounds, feats, weapons o spells.',
      };
    }

    return { ok: true, pack, counts };
  } catch {
    return { ok: false, error: 'Error al parsear el JSON. Revisa la sintaxis del archivo.' };
  }
}

export function createCompendiumTemplate(): CompendiumPack {
  return {
    compendiumSchemaVersion: COMPENDIUM_SCHEMA_VERSION,
    id: 'compendio-ejemplo-2024',
    name: 'Compendio de Ejemplo D&D 2024',
    version: '1.0.0',
    author: 'Tu Nombre o Mesa',
    description:
      'Plantilla lista para editar e importar en Dumbos N\' Dragons. Incluye 1 ejemplo de subclase, especie con linajes, trasfondo, dote, arma y conjuro.',
    enabled: true,
    subclasses: [
      {
        id: 'guerrero-maestro-batalla-ejemplo',
        classId: 'guerrero',
        name: 'Maestro de Batalla (Ejemplo)',
        description:
          'Guerrero táctico que emplea Dados de Superioridad y Maniobras para controlar el campo de batalla.',
        featuresByLevel: {
          3: [
            {
              name: 'Superioridad en Combate',
              description:
                'Aprendes 3 maniobras y obtienes 4 Dados de Superioridad (d8) que se recuperan en Descanso Corto o Largo.',
            },
            {
              name: 'Estudiante de la Guerra',
              description: 'Obtienes competencia en una herramienta de artesano y una habilidad de Guerrero.',
            },
          ],
          7: [
            {
              name: 'Conoce a tu Enemigo',
              description:
                'Como acción adicional, analizas a una criatura visible para conocer sus vulnerabilidades, resistencias o inmunidades.',
            },
          ],
          10: [
            {
              name: 'Superioridad Mejorada',
              description: 'Tus Dados de Superioridad pasan a ser d10.',
            },
          ],
          15: [
            {
              name: 'Implacable',
              description:
                'Una vez por turno, puedes usar una maniobra tirando 1d8 gratuito sin gastar un Dado de Superioridad.',
            },
          ],
        },
        modifiers: {
          initiativeBonus: 0,
        },
      },
    ],
    species: [
      {
        id: 'aasimar-ejemplo',
        name: 'Aasimar (Ejemplo)',
        size: 'Pequeño o Mediano',
        speed: 30,
        darkvision: 60,
        description: 'Portadores de una chispa celestial en su alma, capaces de canalizar luz sanadora o radiante.',
        traits: [
          {
            name: 'Resistencia Celestial',
            description: 'Tienes Resistencia al daño necrótico y al daño radiante.',
          },
          {
            name: 'Manos Sanadoras',
            description: 'Como acción mágica tocas a una criatura para curarle un número de d4 igual a tu BC (1/DL).',
          },
        ],
        lineages: [
          {
            id: 'aasimar-protector',
            name: 'Revelación Celestial: Alas Radiantes',
            description: 'Canalizas alas espectrales luminosas a partir de nivel 3.',
            darkvisionOverride: 60,
            innateSpells: [
              { unlockLevel: 1, spellNameOrId: 'luz' },
              { unlockLevel: 3, spellNameOrId: 'bendicion' },
            ],
            features: [
              {
                name: 'Alas Celestiales (Nivel 3)',
                description:
                  'Como acción adicional durante 1 minuto (1/DL), ganas velocidad de vuelo igual a tu velocidad y daño radiante adicional igual a tu BC.',
              },
            ],
          },
          {
            id: 'aasimar-azote',
            name: 'Revelación Celestial: Sudario Necrótico',
            description: 'Desatas un aura temible de sombras celestiales a partir de nivel 3.',
            innateSpells: [{ unlockLevel: 1, spellNameOrId: 'luz' }],
            features: [
              {
                name: 'Sudario Necrótico (Nivel 3)',
                description:
                  'Al activar tu revelación, los enemigos a 10 pies deben superar una salvación de CAR o quedar Asustados hasta el final de tu siguiente turno.',
              },
            ],
          },
        ],
      },
    ],
    backgrounds: [
      {
        id: 'cazador-reliquias-ejemplo',
        name: 'Cazador de Reliquias (Ejemplo)',
        description:
          'Recorriste ruinas antiguas y criptas olvidadas buscando artefactos arcanos e historias perdidas.',
        abilityOptions: ['des', 'int', 'sab'],
        originFeatId: 'alerta',
        skillProficiencies: ['investigacion', 'percepcion'],
        toolProficiency: 'Herramientas de ladrón',
        startingEquipment: ['Lupa', 'Cuerda de cáñamo (50 pies)', 'Ropa de viaje', 'Diario de campo'],
        startingGold: 15,
      },
    ],
    feats: [
      {
        id: 'centinela-ejemplo',
        name: 'Centinela (Ejemplo)',
        category: 'general',
        prerequisite: 'Nivel 4+',
        description:
          'Aumentas FUE o DES en +1. Cuando impactas con un ataque de oportunidad, la velocidad del objetivo se reduce a 0 este turno.',
        abilityIncreaseChoices: ['fue', 'des'],
        abilityIncreaseAmount: 1,
      },
    ],
    weapons: [
      {
        id: 'alabarda-runica-ejemplo',
        name: 'Alabarda Rúnica (Ejemplo)',
        category: 'martial-melee',
        damageDice: '1d10',
        damageType: 'Cortante',
        properties: ['Pesada', 'Alcance', 'A dos manos'],
        mastery: 'hender',
        attackAbility: 'fue',
        weight: 6,
      },
    ],
    spells: [
      {
        id: 'orbe-cromatico-ejemplo',
        name: 'Orbe Cromático (Ejemplo)',
        level: 1,
        school: 'Evocación',
        castingTime: '1 acción',
        range: '90 pies',
        components: 'V, S, M (diamante de 50 PO)',
        duration: 'Instantánea',
        concentration: false,
        ritual: false,
        classes: ['hechicero', 'mago'],
        damageOrEffect: '3d8 Ácido/Frío/Fuego/Relámpago/Veneno/Trueno',
        description:
          'Lanzas una esfera de energía de 4 pulgadas hacia un objetivo. Si impactas con un ataque de conjuro a distancia, inflige 3d8 del tipo elegido.',
        higherLevels: 'Al lanzarlo con un espacio de nivel 2 o superior, el daño aumenta en 1d8 por cada nivel por encima de 1.',
      },
    ],
  };
}

export async function fetchCompendiumFromUrl(
  rawInput: string
): Promise<CompendiumValidationResult> {
  const url = extractCompendiumUrl(rawInput);
  if (!url) {
    return {
      ok: false,
      error:
        'Introduce una URL válida (http:// o https://) a un archivo .json o un enlace mágico #compendium=...',
    };
  }

  try {
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) {
      return {
        ok: false,
        error: `Error al descargar el compendio (HTTP ${response.status}). Verifica que la URL Raw sea pública y exista.`,
      };
    }
    const rawText = await response.text();
    return validateCompendiumJson(rawText, url);
  } catch {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return {
        ok: false,
        error: 'Sin conexión a internet. Conéctate para descargar este compendio remoto.',
      };
    }
    return {
      ok: false,
      error:
        'No se pudo descargar el compendio remoto (posible bloqueo CORS o URL inaccesible). Usa una URL Raw pública como GitHub Gist Raw o pega el JSON manualmente.',
    };
  }
}

function dedupeById<T extends { id: string }>(
  arrays: Array<T[] | undefined>,
  unifiedPackId: string
): T[] | undefined {
  const map = new Map<string, T>();
  for (const arr of arrays) {
    if (!Array.isArray(arr)) continue;
    for (const item of arr) {
      map.set(item.id, { ...item, sourcePackId: unifiedPackId });
    }
  }
  return map.size > 0 ? Array.from(map.values()) : undefined;
}

/**
 * Fusiona todos los compendios actualmente activos en un único CompendiumPack válido,
 * eliminando duplicados por id.
 */
export function buildUnifiedCompendiumPack(packs: CompendiumPack[]): CompendiumPack | null {
  const activePacks = packs.filter((p) => p.enabled);
  if (activePacks.length === 0) return null;

  const unifiedId = 'compendio-unificado-dnd2024';
  const pack: CompendiumPack = {
    compendiumSchemaVersion: COMPENDIUM_SCHEMA_VERSION,
    id: unifiedId,
    name: 'Compendio Unificado D&D 2024',
    version: '1.0.0',
    author: "Dumbos N' Dragons",
    description: `Fusión de ${activePacks.length} ${
      activePacks.length === 1 ? 'compendio activo' : 'compendios activos'
    }: ${activePacks.map((p) => p.name).join(', ')}.`,
    enabled: true,
    importedAt: new Date().toISOString(),
    classes: dedupeById(
      activePacks.map((p) => p.classes),
      unifiedId
    ),
    subclasses: dedupeById(
      activePacks.map((p) => p.subclasses),
      unifiedId
    ),
    species: dedupeById(
      activePacks.map((p) => p.species),
      unifiedId
    ),
    backgrounds: dedupeById(
      activePacks.map((p) => p.backgrounds),
      unifiedId
    ),
    feats: dedupeById(
      activePacks.map((p) => p.feats),
      unifiedId
    ),
    weapons: dedupeById(
      activePacks.map((p) => p.weapons),
      unifiedId
    ),
    spells: dedupeById(
      activePacks.map((p) => p.spells),
      unifiedId
    ),
  };

  if (getCompendiumCounts(pack).total === 0) return null;
  return pack;
}

export function triggerCompendiumDownload(filename: string, pack: CompendiumPack): void {
  const blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
