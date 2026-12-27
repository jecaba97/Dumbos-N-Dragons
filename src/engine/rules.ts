import {
  ABILITY_KEYS,
  ABILITY_LABELS,
  FULL_CASTER_SLOTS,
  HALF_CASTER_SLOTS_2024,
  PACT_MAGIC_SLOTS,
  POINT_BUY_COSTS,
  SKILLS_LIST,
} from '../data/constants';
import { SRD_ARMORS } from '../data/equipment';
import {
  SCHEMA_VERSION,
  type AbilityKey,
  type Character,
  type CharacterWeapon,
  type ClassDefinition,
  type DerivedCharacterStats,
  type DerivedGrantedSpell,
  type FeatDefinition,
  type FeatureEntry,
  type HitDieSize,
  type PassiveModifiers,
  type ProficiencyLevel,
  type SkillKey,
  type SpeciesDefinition,
  type SpeciesLineage,
  type SpellDefinition,
  type SubclassDefinition,
} from '../types/dnd';

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function resolveSpellFromCatalog(
  spellNameOrId: string,
  allSpells: SpellDefinition[]
): SpellDefinition | undefined {
  const byId = allSpells.find((s) => s.id === spellNameOrId);
  if (byId) return byId;
  const target = normalizeSearchText(spellNameOrId);
  return allSpells.find(
    (s) => normalizeSearchText(s.id) === target || normalizeSearchText(s.name) === target
  );
}

export function resolveFeatFromCatalog(
  featNameOrId: string,
  allFeats: FeatDefinition[]
): FeatDefinition | undefined {
  const byId = allFeats.find((f) => f.id === featNameOrId);
  if (byId) return byId;
  const target = normalizeSearchText(featNameOrId);
  return allFeats.find(
    (f) => normalizeSearchText(f.id) === target || normalizeSearchText(f.name) === target
  );
}

export function getProficiencyBonus(level: number): number {
  const clamped = Math.max(1, Math.min(20, Math.floor(level) || 1));
  return Math.floor((clamped - 1) / 4) + 2;
}

export function getAbilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

export function formatSigned(value: number): string {
  return value >= 0 ? `+${value}` : `${value}`;
}

export function getAverageHpGain(hitDie: HitDieSize): number {
  return Math.floor(hitDie / 2) + 1;
}

export function calculatePointBuySpent(scores: Record<AbilityKey, number>): number {
  return ABILITY_KEYS.reduce((sum, key) => {
    const val = scores[key];
    return sum + (POINT_BUY_COSTS[val] ?? 0);
  }, 0);
}

export function createEmptyAbilities(defaultValue = 0): Record<AbilityKey, number> {
  return {
    fue: defaultValue,
    des: defaultValue,
    con: defaultValue,
    int: defaultValue,
    sab: defaultValue,
    car: defaultValue,
  };
}

export function createEmptySkills(): Record<SkillKey, ProficiencyLevel> {
  return SKILLS_LIST.reduce((acc, s) => {
    acc[s.key] = 'none';
    return acc;
  }, {} as Record<SkillKey, ProficiencyLevel>);
}

export function createEmptySaves(): Record<AbilityKey, boolean> {
  return {
    fue: false,
    des: false,
    con: false,
    int: false,
    sab: false,
    car: false,
  };
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function createBlankCharacter(partial?: Partial<Character>): Character {
  const now = new Date().toISOString();
  const base: Character = {
    id: generateId('pj'),
    schemaVersion: SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,

    name: 'Nuevo Aventurero',
    playerName: '',
    speciesId: '',
    speciesName: 'Humano',
    classId: '',
    className: 'Guerrero',
    subclassName: '',
    backgroundId: '',
    backgroundName: 'Soldado',
    level: 1,
    size: 'Mediano',
    alignment: 'Neutral Bueno',
    heroicInspiration: false,

    baseAbilities: createEmptyAbilities(10),
    backgroundBonuses: createEmptyAbilities(0),
    asiBonuses: createEmptyAbilities(0),
    miscAbilityBonuses: createEmptyAbilities(0),

    savingThrowProficiencies: createEmptySaves(),
    skillProficiencies: createEmptySkills(),
    armorProficiencies: [],
    weaponProficiencies: [],
    toolProficiencies: [],
    languages: ['Común'],

    hpRolls: [10],
    hpCurrent: 10,
    hpTemp: 0,
    hpMaxOverride: null,
    hitDiceSpent: 0,
    deathSaves: { successes: 0, failures: 0 },
    equippedArmorId: null,
    hasShield: false,
    acManualOverride: null,
    acMiscBonus: 0,
    unarmoredDefense: 'none',
    speedOverride: null,
    initiativeMiscBonus: 0,
    weapons: [],

    activeConditions: [],
    exhaustionLevel: 0,
    concentrationSpell: null,
    classResources: [],

    spellcastingAbilityOverride: null,
    spellSlotsSpent: {},
    spellSlotsMaxOverride: {},
    pactSlotsSpent: 0,
    spells: [],

    coins: { pc: 0, pp: 0, pe: 0, po: 0, ppt: 0 },
    inventory: [],

    selectedFeats: [],
    customFeatures: [],

    personality: '',
    ideals: '',
    bonds: '',
    flaws: '',
    appearance: '',
    notes: '',
  };

  return { ...base, ...partial };
}

export function computeCharacterStats(
  character: Character,
  allClasses: ClassDefinition[],
  allSpecies: SpeciesDefinition[],
  allFeats: FeatDefinition[],
  allSubclasses: SubclassDefinition[] = [],
  allSpells: SpellDefinition[] = []
): DerivedCharacterStats {
  const level = Math.max(1, Math.min(20, character.level || 1));
  const pb = getProficiencyBonus(level);

  const cls = allClasses.find((c) => c.id === character.classId);
  const species = allSpecies.find((s) => s.id === character.speciesId);

  const activeSubclass: SubclassDefinition | null =
    level >= 3 && character.subclassId
      ? allSubclasses.find((sc) => sc.id === character.subclassId) ?? null
      : null;

  const activeLineage: SpeciesLineage | null =
    species?.lineages && character.lineageId
      ? species.lineages.find((l) => l.id === character.lineageId) ?? null
      : null;

  // Acumular modificadores pasivos de Especie + Linaje + Subclase + Dotes seleccionadas
  let initiativeProficiency = false;
  let initiativeBonus = 0;
  let hpPerLevel = 0;
  let speedBonus = 0;
  let acFeatBonus = 0;
  let passivePerceptionBonus = 0;
  const featAbilityBonuses = createEmptyAbilities(0);
  const featSaveProficiencies = createEmptySaves();

  const applyModifiers = (m?: PassiveModifiers) => {
    if (!m) return;
    if (m.initiativeProficiency) initiativeProficiency = true;
    if (m.initiativeBonus) initiativeBonus += m.initiativeBonus;
    if (m.hpPerLevel) hpPerLevel += m.hpPerLevel;
    if (m.speedBonus) speedBonus += m.speedBonus;
    if (m.acBonus) acFeatBonus += m.acBonus;
    if (m.passivePerceptionBonus) passivePerceptionBonus += m.passivePerceptionBonus;
    if (m.saveProficiency) featSaveProficiencies[m.saveProficiency] = true;
    if (m.abilityBonuses) {
      for (const k of ABILITY_KEYS) {
        featAbilityBonuses[k] += m.abilityBonuses[k] ?? 0;
      }
    }
  };

  applyModifiers(species?.modifiers);
  applyModifiers(activeLineage?.modifiers);
  applyModifiers(activeSubclass?.modifiers);

  for (const sel of character.selectedFeats) {
    const featDef = allFeats.find((f) => f.id === sel.featId);
    applyModifiers(featDef?.modifiers);
    if (sel.abilityBonuses) {
      for (const k of ABILITY_KEYS) {
        featAbilityBonuses[k] += sel.abilityBonuses[k] ?? 0;
      }
    }
    if (sel.saveProficiencyChoice) {
      featSaveProficiencies[sel.saveProficiencyChoice] = true;
    }
  }

  // 1. Atributos y modificadores
  const abilities = {} as DerivedCharacterStats['abilities'];
  for (const k of ABILITY_KEYS) {
    const base = character.baseAbilities[k] ?? 10;
    const bg = character.backgroundBonuses[k] ?? 0;
    const asi = character.asiBonuses[k] ?? 0;
    const feat = featAbilityBonuses[k] ?? 0;
    const misc = character.miscAbilityBonuses[k] ?? 0;
    const score = Math.max(1, Math.min(30, base + bg + asi + feat + misc));
    const mod = getAbilityModifier(score);
    const parts = [`Base ${base}`];
    if (bg !== 0) parts.push(`Trasfondo ${formatSigned(bg)}`);
    if (asi !== 0) parts.push(`Mejora ${formatSigned(asi)}`);
    if (feat !== 0) parts.push(`Dotes ${formatSigned(feat)}`);
    if (misc !== 0) parts.push(`Otros ${formatSigned(misc)}`);
    abilities[k] = { score, mod, breakdown: parts.join(' · ') };
  }

  // 2. Tiradas de salvación
  const savingThrows = {} as DerivedCharacterStats['savingThrows'];
  for (const k of ABILITY_KEYS) {
    const proficient = Boolean(character.savingThrowProficiencies[k] || featSaveProficiencies[k]);
    savingThrows[k] = {
      proficient,
      total: abilities[k].mod + (proficient ? pb : 0),
    };
  }

  // 3. 18 Habilidades
  const skills = {} as DerivedCharacterStats['skills'];
  for (const s of SKILLS_LIST) {
    const profLevel = character.skillProficiencies[s.key] ?? 'none';
    let profAdd = 0;
    if (profLevel === 'half') profAdd = Math.floor(pb / 2);
    else if (profLevel === 'proficient') profAdd = pb;
    else if (profLevel === 'expertise') profAdd = pb * 2;

    skills[s.key] = {
      level: profLevel,
      ability: s.ability,
      total: abilities[s.ability].mod + profAdd,
    };
  }

  // 4. Percepción Pasiva
  const passivePerception = 10 + skills.percepcion.total + passivePerceptionBonus;

  // 5. Iniciativa
  const initParts = [`DES ${formatSigned(abilities.des.mod)}`];
  let initiative = abilities.des.mod;
  if (initiativeProficiency) {
    initiative += pb;
    initParts.push(`Alerta +${pb}`);
  }
  if (initiativeBonus !== 0) {
    initiative += initiativeBonus;
    initParts.push(`Dotes ${formatSigned(initiativeBonus)}`);
  }
  if (character.initiativeMiscBonus !== 0) {
    initiative += character.initiativeMiscBonus;
    initParts.push(`Extra ${formatSigned(character.initiativeMiscBonus)}`);
  }

  // 6. Clase de Armadura (CA)
  let armorClass = 10 + abilities.des.mod;
  let acBreakdown = `Sin armadura (10 ${formatSigned(abilities.des.mod)} DES)`;

  if (character.acManualOverride !== null) {
    armorClass = character.acManualOverride;
    acBreakdown = `Sobrescritura manual (${character.acManualOverride})`;
  } else {
    const armor = character.equippedArmorId
      ? SRD_ARMORS.find((a) => a.id === character.equippedArmorId)
      : undefined;

    if (armor) {
      let dexContrib = abilities.des.mod;
      if (armor.category === 'pesada') dexContrib = 0;
      else if (armor.maxDexBonus !== null && armor.maxDexBonus !== undefined) {
        dexContrib = Math.min(dexContrib, armor.maxDexBonus);
      }
      armorClass = armor.baseAC + dexContrib;
      acBreakdown =
        armor.category === 'pesada'
          ? `${armor.name} (${armor.baseAC})`
          : `${armor.name} (${armor.baseAC} ${formatSigned(dexContrib)} DES)`;
    } else if (character.unarmoredDefense === 'barbarian') {
      armorClass = 10 + abilities.des.mod + abilities.con.mod;
      acBreakdown = `Sin armadura Bárbaro (10 ${formatSigned(abilities.des.mod)} DES ${formatSigned(abilities.con.mod)} CON)`;
    } else if (character.unarmoredDefense === 'monk' && !character.hasShield) {
      armorClass = 10 + abilities.des.mod + abilities.sab.mod;
      acBreakdown = `Sin armadura Monje (10 ${formatSigned(abilities.des.mod)} DES ${formatSigned(abilities.sab.mod)} SAB)`;
    }

    if (character.hasShield) {
      armorClass += 2;
      acBreakdown += ' + 2 Escudo';
    }
    if (acFeatBonus !== 0) {
      armorClass += acFeatBonus;
      acBreakdown += ` ${formatSigned(acFeatBonus)} Dotes`;
    }
    if (character.acMiscBonus !== 0) {
      armorClass += character.acMiscBonus;
      acBreakdown += ` ${formatSigned(character.acMiscBonus)} Extra`;
    }
  }

  // 7. Velocidad y Visión en la Oscuridad
  const baseSpeed = character.speedOverride ?? activeLineage?.speedOverride ?? species?.speed ?? 30;
  const speed = Math.max(0, baseSpeed + speedBonus);
  const darkvision = activeLineage?.darkvisionOverride ?? species?.darkvision ?? 0;

  // 8. Puntos de Golpe (PG) y Dados de Golpe
  const hitDie: HitDieSize = cls?.hitDie ?? 8;
  const avgGain = getAverageHpGain(hitDie);
  let hpBaseTotal = 0;
  for (let i = 0; i < level; i++) {
    const rawRoll = character.hpRolls[i] ?? (i === 0 ? hitDie : avgGain);
    hpBaseTotal += Math.max(1, rawRoll + abilities.con.mod);
  }
  const passiveHpTotal = hpPerLevel * level;
  const computedHpMax = Math.max(1, hpBaseTotal + passiveHpTotal);
  const hpMax = character.hpMaxOverride !== null ? Math.max(1, character.hpMaxOverride) : computedHpMax;
  const hpBreakdown =
    character.hpMaxOverride !== null
      ? `PG máximos manuales (${character.hpMaxOverride})`
      : `Dados + CON (${hpBaseTotal})${passiveHpTotal > 0 ? ` + Rasgos/Dotes (+${passiveHpTotal})` : ''}`;

  const hitDiceTotal = level;
  const hitDiceRemaining = Math.max(0, hitDiceTotal - Math.min(hitDiceTotal, character.hitDiceSpent));

  // 9. Lanzamiento de conjuros
  const spellcastingType = cls?.spellcastingType ?? (character.spellcastingAbilityOverride ? 'full' : 'none');
  const spellcastingAbility =
    character.spellcastingAbilityOverride ?? cls?.spellcastingAbility ?? null;

  const spellSaveDC = spellcastingAbility ? 8 + pb + abilities[spellcastingAbility].mod : null;
  const spellAttackBonus = spellcastingAbility ? pb + abilities[spellcastingAbility].mod : null;

  const spellSlotsMax: Record<number, number> = {};
  if (spellcastingType === 'full') {
    const row = FULL_CASTER_SLOTS[level] ?? [];
    row.forEach((count, idx) => {
      spellSlotsMax[idx + 1] = count;
    });
  } else if (spellcastingType === 'half') {
    const row = HALF_CASTER_SLOTS_2024[level] ?? [];
    row.forEach((count, idx) => {
      spellSlotsMax[idx + 1] = count;
    });
  }
  // Aplicar sobrescrituras manuales de espacios si existen
  for (let lvl = 1; lvl <= 9; lvl++) {
    const override = character.spellSlotsMaxOverride[lvl];
    if (override !== undefined && override >= 0) {
      spellSlotsMax[lvl] = override;
    }
  }

  let pactSlotsMax = 0;
  let pactSlotLevel = 1;
  if (spellcastingType === 'pact') {
    const pact = PACT_MAGIC_SLOTS[level] ?? { slots: 1, level: 1 };
    pactSlotsMax = pact.slots;
    pactSlotLevel = pact.level;
  }

  // 10. Peso y capacidad de carga
  const invWeight = character.inventory.reduce(
    (sum, item) => sum + (item.weight || 0) * Math.max(0, item.quantity || 0),
    0
  );
  const armorWeight = character.equippedArmorId
    ? SRD_ARMORS.find((a) => a.id === character.equippedArmorId)?.weight ?? 0
    : 0;
  const shieldWeight = character.hasShield ? 6 : 0;
  const totalWeight = Math.round((invWeight + armorWeight + shieldWeight) * 10) / 10;
  const carryingCapacity = abilities.fue.score * 15;

  // 11. Rasgos consolidados (Clase + Subclase + Especie + Linaje + Dotes + Personalizados)
  const resolvedFeatures: FeatureEntry[] = [];
  if (cls) {
    cls.features
      .filter((f) => f.level <= level)
      .forEach((f, idx) => {
        resolvedFeatures.push({
          id: `cls_${cls.id}_${f.level}_${idx}`,
          name: f.name,
          source: 'clase',
          level: f.level,
          description: f.description,
        });
      });
  }
  if (activeSubclass) {
    const subLevels = Object.keys(activeSubclass.featuresByLevel)
      .map(Number)
      .filter((lvl) => !Number.isNaN(lvl) && lvl <= level)
      .sort((a, b) => a - b);

    for (const subLvl of subLevels) {
      const featsAtLvl = activeSubclass.featuresByLevel[subLvl] ?? [];
      featsAtLvl.forEach((f, idx) => {
        resolvedFeatures.push({
          id: `sub_${activeSubclass.id}_${subLvl}_${idx}`,
          name: f.name,
          source: 'subclase',
          level: subLvl,
          description: f.description,
        });
      });
    }
  }
  if (species) {
    species.traits.forEach((t, idx) => {
      resolvedFeatures.push({
        id: `sp_${species.id}_${idx}`,
        name: t.name,
        source: 'especie',
        description: t.description,
      });
    });
  }
  if (activeLineage?.features) {
    activeLineage.features.forEach((f, idx) => {
      resolvedFeatures.push({
        id: `lin_${activeLineage.id}_${idx}`,
        name: f.name,
        source: 'linaje',
        description: f.description,
      });
    });
  }
  character.selectedFeats.forEach((sel) => {
    const fDef = allFeats.find((f) => f.id === sel.featId);
    if (fDef) {
      resolvedFeatures.push({
        id: `feat_${sel.id}`,
        name: `${fDef.name} (${fDef.category === 'origen' ? 'Origen' : 'General'})`,
        source: 'dote',
        level: sel.levelAcquired,
        description: fDef.description,
      });
    }
  });
  character.customFeatures.forEach((cf) => resolvedFeatures.push(cf));

  // 12. Conjuros otorgados automáticamente (Subclase: Siempre preparados + Linaje: Innatos)
  const grantedSpells: DerivedGrantedSpell[] = [];
  const seenGranted = new Set<string>();

  const pushGrantedSpell = (
    spellRef: string,
    origin: 'always-prepared' | 'innate',
    originLabel: string,
    unlockLevel: number
  ) => {
    const resolved = resolveSpellFromCatalog(spellRef, allSpells);
    const dedupeKey = `${origin}:${resolved?.id ?? normalizeSearchText(spellRef)}`;
    if (seenGranted.has(dedupeKey)) return;
    seenGranted.add(dedupeKey);

    if (resolved) {
      grantedSpells.push({
        id: `granted_${origin}_${resolved.id}`,
        spellId: resolved.id,
        name: resolved.name,
        level: resolved.level,
        school: resolved.school,
        castingTime: resolved.castingTime,
        range: resolved.range,
        components: resolved.components,
        duration: resolved.duration,
        concentration: resolved.concentration,
        ritual: resolved.ritual,
        description: resolved.description,
        damageOrEffect: resolved.damageOrEffect,
        higherLevels: resolved.higherLevels,
        origin,
        originLabel,
        unlockLevel,
      });
    } else {
      grantedSpells.push({
        id: `granted_${origin}_${normalizeSearchText(spellRef)}`,
        name: spellRef,
        level: unlockLevel <= 1 ? 0 : Math.min(9, Math.ceil(unlockLevel / 2)),
        school: 'Especial',
        castingTime: '1 acción',
        range: 'Consultar manual',
        components: 'V, S',
        duration: 'Instantánea',
        concentration: false,
        ritual: false,
        description: `Conjuro otorgado por ${originLabel}.`,
        origin,
        originLabel,
        unlockLevel,
      });
    }
  };

  if (activeSubclass?.alwaysPreparedSpells) {
    const spellLevels = Object.keys(activeSubclass.alwaysPreparedSpells)
      .map(Number)
      .filter((lvl) => !Number.isNaN(lvl) && lvl <= level)
      .sort((a, b) => a - b);

    for (const unlockLvl of spellLevels) {
      const refs = activeSubclass.alwaysPreparedSpells[unlockLvl] ?? [];
      for (const ref of refs) {
        pushGrantedSpell(ref, 'always-prepared', activeSubclass.name, unlockLvl);
      }
    }
  }

  if (activeLineage?.innateSpells) {
    activeLineage.innateSpells
      .filter((grant) => grant.unlockLevel <= level)
      .sort((a, b) => a.unlockLevel - b.unlockLevel)
      .forEach((grant) => {
        pushGrantedSpell(grant.spellNameOrId, 'innate', activeLineage.name, grant.unlockLevel);
      });
  }

  return {
    proficiencyBonus: pb,
    abilities,
    savingThrows,
    skills,
    passivePerception,
    initiative,
    initiativeBreakdown: initParts.join(' · '),
    armorClass,
    acBreakdown,
    speed,
    darkvision,
    hpMax,
    hpBreakdown,
    hitDie,
    hitDiceTotal,
    hitDiceRemaining,
    spellcastingType,
    spellcastingAbility,
    spellSaveDC,
    spellAttackBonus,
    spellSlotsMax,
    pactSlotsMax,
    pactSlotLevel,
    totalWeight,
    carryingCapacity,
    resolvedFeatures,
    activeSubclass,
    activeLineage,
    grantedSpells,
  };
}

export function getWeaponCombatStats(
  weapon: CharacterWeapon,
  stats: DerivedCharacterStats
): {
  resolvedAbility: AbilityKey;
  abilityLabel: string;
  attackBonus: number;
  damageBonus: number;
  damageFormula: string;
} {
  let resolvedAbility: AbilityKey = 'fue';
  if (weapon.attackAbility === 'sutil') {
    resolvedAbility = stats.abilities.des.mod >= stats.abilities.fue.mod ? 'des' : 'fue';
  } else {
    resolvedAbility = weapon.attackAbility;
  }

  const abilityMod = stats.abilities[resolvedAbility].mod;
  const attackBonus = abilityMod + (weapon.proficient ? stats.proficiencyBonus : 0) + (weapon.magicBonus || 0);
  const damageBonus = abilityMod + (weapon.magicBonus || 0);
  const damageFormula =
    damageBonus !== 0
      ? `${weapon.damageDice}${formatSigned(damageBonus)}`
      : weapon.damageDice;

  return {
    resolvedAbility,
    abilityLabel: ABILITY_LABELS[resolvedAbility].short,
    attackBonus,
    damageBonus,
    damageFormula,
  };
}

export function applyLongRest(
  character: Character,
  stats: DerivedCharacterStats
): Character {
  const isHuman = character.speciesId === 'humano';
  const rechargedResources = (character.classResources ?? []).map((res) =>
    res.recharge === 'short' || res.recharge === 'long' ? { ...res, used: 0 } : res
  );
  const nextExhaustion = Math.max(0, (character.exhaustionLevel ?? 0) - 1);

  return {
    ...character,
    hpCurrent: stats.hpMax,
    hpTemp: 0,
    hitDiceSpent: 0, // Reglas D&D 2024: Descanso Largo recupera TODOS los Dados de Golpe
    deathSaves: { successes: 0, failures: 0 },
    spellSlotsSpent: {},
    pactSlotsSpent: 0,
    classResources: rechargedResources,
    exhaustionLevel: nextExhaustion,
    heroicInspiration: isHuman ? true : character.heroicInspiration,
    updatedAt: new Date().toISOString(),
  };
}

export function applyShortRest(
  character: Character,
  stats: DerivedCharacterStats,
  diceSpentNow: number,
  healedHp: number
): Character {
  const newSpent = Math.min(stats.hitDiceTotal, character.hitDiceSpent + Math.max(0, diceSpentNow));
  const newHp = Math.min(stats.hpMax, character.hpCurrent + Math.max(0, healedHp));
  const rechargedResources = (character.classResources ?? []).map((res) =>
    res.recharge === 'short' ? { ...res, used: 0 } : res
  );

  return {
    ...character,
    hpCurrent: newHp,
    hitDiceSpent: newSpent,
    pactSlotsSpent: stats.spellcastingType === 'pact' ? 0 : character.pactSlotsSpent,
    classResources: rechargedResources,
    updatedAt: new Date().toISOString(),
  };
}
