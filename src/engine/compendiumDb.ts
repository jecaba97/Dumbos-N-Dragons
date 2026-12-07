import { get, set } from 'idb-keyval';
import {
  COMPENDIUM_SCHEMA_VERSION,
  type CompendiumPack,
} from '../types/dnd';

const COMPENDIUM_PACKS_KEY = 'dumbos_n_dragons_compendiums_v1';

export interface CompendiumCounts {
  classes: number;
  subclasses: number;
  species: number;
  feats: number;
  weapons: number;
  spells: number;
  total: number;
}

export type CompendiumValidationResult =
  | { ok: true; pack: CompendiumPack; counts: CompendiumCounts }
  | { ok: false; error: string };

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
  const feats = Array.isArray(pack.feats) ? pack.feats.length : 0;
  const weapons = Array.isArray(pack.weapons) ? pack.weapons.length : 0;
  const spells = Array.isArray(pack.spells) ? pack.spells.length : 0;
  return {
    classes,
    subclasses,
    species,
    feats,
    weapons,
    spells,
    total: classes + subclasses + species + feats + weapons + spells,
  };
}

export function formatCompendiumCounts(counts: CompendiumCounts): string {
  const parts: string[] = [];
  if (counts.classes > 0) parts.push(`${counts.classes} ${counts.classes === 1 ? 'clase' : 'clases'}`);
  if (counts.subclasses > 0) parts.push(`${counts.subclasses} ${counts.subclasses === 1 ? 'subclase' : 'subclases'}`);
  if (counts.species > 0) parts.push(`${counts.species} ${counts.species === 1 ? 'especie' : 'especies'}`);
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

export function validateCompendiumJson(rawJson: string): CompendiumValidationResult {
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

    const categories = ['classes', 'subclasses', 'species', 'feats', 'weapons', 'spells'] as const;
    for (const cat of categories) {
      if (obj[cat] !== undefined && !isValidEntityArray(obj[cat])) {
        return {
          ok: false,
          error: `La categoría "${cat}" debe ser un array de objetos con "id" y "name" válidos.`,
        };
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
      classes: Array.isArray(obj.classes)
        ? (obj.classes as CompendiumPack['classes'])!.map((x) => ({ ...x, sourcePackId: packId }))
        : undefined,
      subclasses: Array.isArray(obj.subclasses)
        ? (obj.subclasses as CompendiumPack['subclasses'])!.map((x) => ({ ...x, sourcePackId: packId }))
        : undefined,
      species: Array.isArray(obj.species)
        ? (obj.species as CompendiumPack['species'])!.map((x) => ({ ...x, sourcePackId: packId }))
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
        error: 'El compendio no contiene ningún elemento en classes, subclasses, species, feats, weapons o spells.',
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
      'Plantilla lista para editar e importar en Dumbos N\' Dragons. Incluye 1 ejemplo de subclase, especie con linajes, dote, arma y conjuro.',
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
