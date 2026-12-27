export const SCHEMA_VERSION = 1 as const;
export const COMPENDIUM_SCHEMA_VERSION = 1 as const;
export const MAX_CHARACTERS = 12 as const;

export type AbilityKey = 'fue' | 'des' | 'con' | 'int' | 'sab' | 'car';

export type SkillKey =
  | 'acrobacias'
  | 'arcanos'
  | 'atletismo'
  | 'engano'
  | 'historia'
  | 'interpretacion'
  | 'intimidacion'
  | 'investigacion'
  | 'juegoDeManos'
  | 'medicina'
  | 'naturaleza'
  | 'percepcion'
  | 'perspicacia'
  | 'persuasion'
  | 'religion'
  | 'sigilo'
  | 'supervivencia'
  | 'tratoConAnimales';

export type ProficiencyLevel = 'none' | 'half' | 'proficient' | 'expertise';

export type HitDieSize = 6 | 8 | 10 | 12;

export type SpellcastingType = 'none' | 'full' | 'half' | 'pact';

export type WeaponMasteryId =
  | ''
  | 'drenar'
  | 'derribar'
  | 'empujar'
  | 'hender'
  | 'ralentizar'
  | 'rozar'
  | 'tajar'
  | 'vexar';

export type WeaponAttackAbility = AbilityKey | 'sutil';

export type WeaponCategory =
  | 'simple-melee'
  | 'simple-ranged'
  | 'martial-melee'
  | 'martial-ranged';

export type ArmorCategory = 'ligera' | 'media' | 'pesada' | 'escudo';

export type FeatCategory = 'origen' | 'general';

export type RollMode = 'desventaja' | 'normal' | 'ventaja';

export type ConditionId =
  | 'agarrado'
  | 'apresado'
  | 'asustado'
  | 'aturdido'
  | 'cegado'
  | 'derribado'
  | 'encantado'
  | 'ensordecido'
  | 'envenenado'
  | 'invisible'
  | 'paralizado'
  | 'petrificado'
  | 'restringido'
  | 'inconsciente';

export type ResourceRecharge = 'short' | 'long' | 'manual';

export interface ClassResource {
  id: string;
  name: string;
  max: number;
  used: number;
  recharge: ResourceRecharge;
}

export interface DiceRollFollowUpDamage {
  label: string;
  formula: string;
  damageType?: string;
  isRangedWeapon?: boolean;
  isCrit: boolean;
}

export interface PassiveModifiers {
  abilityBonuses?: Partial<Record<AbilityKey, number>>;
  initiativeProficiency?: boolean;
  initiativeBonus?: number;
  hpPerLevel?: number;
  speedBonus?: number;
  acBonus?: number;
  passivePerceptionBonus?: number;
  extraSkillProficiencies?: number;
  saveProficiency?: AbilityKey;
}

export type Modifier = PassiveModifiers;

export interface ClassFeature {
  level: number;
  name: string;
  description: string;
}

export interface ClassDefinition {
  id: string;
  name: string;
  isHomebrew?: boolean;
  sourcePackId?: string;
  description: string;
  hitDie: HitDieSize;
  primaryAbilities: AbilityKey[];
  savingThrows: AbilityKey[];
  armorProficiencies: string[];
  weaponProficiencies: string[];
  toolProficiencies: string[];
  skillChoicesCount: number;
  skillChoices: SkillKey[];
  spellcastingType: SpellcastingType;
  spellcastingAbility?: AbilityKey;
  weaponMasteriesCount?: number;
  asiLevels: number[];
  unarmoredDefense?: 'none' | 'barbarian' | 'monk';
  startingEquipment: string[];
  features: ClassFeature[];
}

export interface TraitItem {
  name: string;
  description: string;
}

export type Feature = TraitItem;

export interface SubclassDefinition {
  id: string;
  classId: string;
  name: string;
  isHomebrew?: boolean;
  sourcePackId?: string;
  description: string;
  featuresByLevel: Record<number, Feature[]>;
  alwaysPreparedSpells?: Record<number, string[]>;
  modifiers?: PassiveModifiers;
}

export type Subclass = SubclassDefinition;

export interface InnateSpellGrant {
  unlockLevel: number;
  spellNameOrId: string;
}

export interface SpeciesLineage {
  id: string;
  name: string;
  description: string;
  speedOverride?: number;
  darkvisionOverride?: number;
  innateSpells?: InnateSpellGrant[];
  features?: Feature[];
  modifiers?: PassiveModifiers;
}

export interface SpeciesDefinition {
  id: string;
  name: string;
  isHomebrew?: boolean;
  sourcePackId?: string;
  size: 'Pequeño' | 'Mediano' | 'Grande' | 'Pequeño o Mediano';
  speed: number;
  darkvision: number;
  description: string;
  traits: TraitItem[];
  lineages?: SpeciesLineage[];
  extraOriginFeat?: boolean;
  modifiers?: PassiveModifiers;
}

export interface BackgroundDefinition {
  id: string;
  name: string;
  isHomebrew?: boolean;
  sourcePackId?: string;
  description: string;
  abilityOptions: AbilityKey[];
  originFeatId: string;
  skillProficiencies: SkillKey[];
  toolProficiency: string;
  startingEquipment: string[];
  startingGold: number;
}

export interface FeatDefinition {
  id: string;
  name: string;
  isHomebrew?: boolean;
  sourcePackId?: string;
  category: FeatCategory;
  prerequisite?: string;
  description: string;
  abilityIncreaseChoices?: AbilityKey[];
  abilityIncreaseAmount?: number;
  modifiers?: PassiveModifiers;
}

export interface WeaponDefinition {
  id: string;
  name: string;
  isHomebrew?: boolean;
  sourcePackId?: string;
  category: WeaponCategory;
  damageDice: string;
  damageType: string;
  properties: string[];
  mastery?: WeaponMasteryId;
  attackAbility: WeaponAttackAbility;
  weight: number;
  range?: string;
}

export interface ArmorDefinition {
  id: string;
  name: string;
  category: ArmorCategory;
  baseAC: number;
  maxDexBonus?: number | null;
  minStrength?: number;
  stealthDisadvantage?: boolean;
  weight: number;
}

export interface SpellDefinition {
  id: string;
  name: string;
  isHomebrew?: boolean;
  sourcePackId?: string;
  level: number; // 0 = Truco, 1-9 = Nivel de conjuro
  school: string;
  castingTime: string;
  range: string;
  components: string;
  duration: string;
  concentration: boolean;
  ritual: boolean;
  classes: string[]; // class IDs
  description: string;
  damageOrEffect?: string;
  higherLevels?: string;
}

export interface CharacterWeapon {
  id: string;
  weaponId?: string;
  name: string;
  damageDice: string;
  damageType: string;
  attackAbility: WeaponAttackAbility;
  proficient: boolean;
  magicBonus: number;
  properties: string[];
  mastery?: WeaponMasteryId;
  masteryActive?: boolean;
  range?: string;
  notes?: string;
}

export interface CharacterSpell {
  id: string;
  spellId?: string;
  name: string;
  level: number;
  school: string;
  castingTime: string;
  range: string;
  components: string;
  duration: string;
  concentration: boolean;
  ritual: boolean;
  prepared: boolean;
  description: string;
  damageOrEffect?: string;
  higherLevels?: string;
}

export type SpellGrantOrigin = 'always-prepared' | 'innate';

export interface DerivedGrantedSpell {
  id: string;
  spellId?: string;
  name: string;
  level: number;
  school: string;
  castingTime: string;
  range: string;
  components: string;
  duration: string;
  concentration: boolean;
  ritual: boolean;
  description: string;
  damageOrEffect?: string;
  higherLevels?: string;
  origin: SpellGrantOrigin;
  originLabel: string;
  unlockLevel: number;
}

export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  weight: number;
  notes?: string;
  equipped?: boolean;
}

export interface SelectedFeat {
  id: string;
  featId: string;
  source: 'origen' | 'especie' | 'nivel' | 'libre';
  levelAcquired: number;
  abilityBonuses?: Partial<Record<AbilityKey, number>>;
  saveProficiencyChoice?: AbilityKey;
}

export interface FeatureEntry {
  id: string;
  name: string;
  source: 'clase' | 'subclase' | 'especie' | 'linaje' | 'trasfondo' | 'dote' | 'personalizado';
  level?: number;
  description: string;
}

export interface CurrencyPurse {
  pc: number;
  pp: number;
  pe: number;
  po: number;
  ppt: number;
}

export interface Character {
  id: string;
  schemaVersion: typeof SCHEMA_VERSION;
  createdAt: string;
  updatedAt: string;

  // Identidad
  name: string;
  playerName: string;
  portrait?: string;
  speciesId: string;
  speciesName: string;
  lineageId?: string;
  lineageName?: string;
  classId: string;
  className: string;
  subclassId?: string;
  subclassName: string;
  backgroundId: string;
  backgroundName: string;
  level: number;
  size: string;
  alignment: string;
  heroicInspiration: boolean;

  // Atributos (Reglas 2024: base + bonos de trasfondo + ASI + dotes + varios)
  baseAbilities: Record<AbilityKey, number>;
  backgroundBonuses: Record<AbilityKey, number>;
  asiBonuses: Record<AbilityKey, number>;
  miscAbilityBonuses: Record<AbilityKey, number>;

  // Competencias
  savingThrowProficiencies: Record<AbilityKey, boolean>;
  skillProficiencies: Record<SkillKey, ProficiencyLevel>;
  armorProficiencies: string[];
  weaponProficiencies: string[];
  toolProficiencies: string[];
  languages: string[];

  // Combate y vitalidad
  hpRolls: number[]; // Valor por nivel (índice 0 = nivel 1 = hitDie)
  hpCurrent: number;
  hpTemp: number;
  hpMaxOverride: number | null;
  hitDiceSpent: number;
  deathSaves: {
    successes: number;
    failures: number;
  };
  equippedArmorId: string | null;
  hasShield: boolean;
  acManualOverride: number | null;
  acMiscBonus: number;
  unarmoredDefense: 'none' | 'barbarian' | 'monk';
  speedOverride: number | null;
  initiativeMiscBonus: number;
  weapons: CharacterWeapon[];

  // Modo Partida: Estados 2024, Concentración y Recursos de Clase
  activeConditions: ConditionId[];
  exhaustionLevel: number;
  concentrationSpell: string | null;
  classResources: ClassResource[];

  // Conjuros
  spellcastingAbilityOverride: AbilityKey | null;
  spellSlotsSpent: Record<number, number>;
  spellSlotsMaxOverride: Record<number, number>;
  pactSlotsSpent: number;
  spells: CharacterSpell[];

  // Equipo y monedas
  coins: CurrencyPurse;
  inventory: InventoryItem[];

  // Dotes y rasgos adicionales
  selectedFeats: SelectedFeat[];
  customFeatures: FeatureEntry[];

  // Perfil y notas
  personality: string;
  ideals: string;
  bonds: string;
  flaws: string;
  appearance: string;
  notes: string;
}

export interface HomebrewCatalog {
  classes: ClassDefinition[];
  subclasses: SubclassDefinition[];
  species: SpeciesDefinition[];
  feats: FeatDefinition[];
  weapons: WeaponDefinition[];
}

export interface CompendiumPack {
  compendiumSchemaVersion: typeof COMPENDIUM_SCHEMA_VERSION;
  id: string;
  name: string;
  version: string;
  author?: string;
  description?: string;
  enabled: boolean;
  importedAt?: string;
  sourceUrl?: string;
  classes?: ClassDefinition[];
  subclasses?: SubclassDefinition[];
  species?: SpeciesDefinition[];
  backgrounds?: BackgroundDefinition[];
  feats?: FeatDefinition[];
  weapons?: WeaponDefinition[];
  spells?: SpellDefinition[];
}

export interface AppStorageData {
  schemaVersion: typeof SCHEMA_VERSION;
  characters: Character[];
  homebrew: HomebrewCatalog;
}

export interface ExportBundle {
  schemaVersion: typeof SCHEMA_VERSION;
  exportedAt: string;
  type: 'full' | 'character' | 'homebrew';
  characters?: Character[];
  homebrew?: HomebrewCatalog;
}

export interface DiceRollEntry {
  id: string;
  timestamp: number;
  label: string;
  formula: string;
  mode: RollMode;
  rolls: number[];
  keptRolls: number[];
  modifier: number;
  total: number;
  isCrit: boolean;
  isFumble: boolean;
  isCriticalDamage?: boolean;
  followUpDamage?: DiceRollFollowUpDamage;
  breakdown: string;
}

export interface DerivedCharacterStats {
  proficiencyBonus: number;
  abilities: Record<AbilityKey, { score: number; mod: number; breakdown: string }>;
  savingThrows: Record<AbilityKey, { total: number; proficient: boolean }>;
  skills: Record<SkillKey, { total: number; level: ProficiencyLevel; ability: AbilityKey }>;
  passivePerception: number;
  initiative: number;
  initiativeBreakdown: string;
  armorClass: number;
  acBreakdown: string;
  speed: number;
  darkvision: number;
  hpMax: number;
  hpBreakdown: string;
  hitDie: HitDieSize;
  hitDiceTotal: number;
  hitDiceRemaining: number;
  spellcastingType: SpellcastingType;
  spellcastingAbility: AbilityKey | null;
  spellSaveDC: number | null;
  spellAttackBonus: number | null;
  spellSlotsMax: Record<number, number>;
  pactSlotsMax: number;
  pactSlotLevel: number;
  totalWeight: number;
  carryingCapacity: number;
  resolvedFeatures: FeatureEntry[];
  activeSubclass: SubclassDefinition | null;
  activeLineage: SpeciesLineage | null;
  grantedSpells: DerivedGrantedSpell[];
}
