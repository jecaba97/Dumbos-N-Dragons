import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Sparkles } from 'lucide-react';
import { CharacterPortrait, PortraitUploader } from '../components/ui/CharacterPortrait';
import {
  ABILITY_KEYS,
  ABILITY_LABELS,
  ALIGNMENTS,
  COMMON_LANGUAGES,
  POINT_BUY_COSTS,
  POINT_BUY_MAX,
  SKILL_MAP,
  SKILLS_LIST,
  STANDARD_ARRAY,
} from '../data/constants';
import { SRD_ARMORS } from '../data/equipment';
import {
  calculatePointBuySpent,
  computeCharacterStats,
  createBlankCharacter,
  createEmptyAbilities,
  createEmptySaves,
  createEmptySkills,
  formatSigned,
  generateId,
  getAverageHpGain,
  resolveFeatFromCatalog,
  resolveSpellFromCatalog,
} from '../engine/rules';
import { useAppStore } from '../store/useAppStore';
import type {
  AbilityKey,
  Character,
  CharacterSpell,
  CharacterWeapon,
  InventoryItem,
  SelectedFeat,
  SkillKey,
} from '../types/dnd';

type AbilityMethod = 'standard' | 'pointbuy' | 'manual';
type BgBonusScheme = '2-1' | '1-1-1';

const STEP_LABELS = [
  '1. Especie',
  '2. Clase',
  '3. Trasfondo y Atributos',
  '4. Dotes y Competencias',
  '5. Equipo y Magia',
  '6. Resumen',
];

interface CreationWizardPageProps {
  onBack: () => void;
  onComplete: (character: Character) => void;
}

export const CreationWizardPage: React.FC<CreationWizardPageProps> = ({
  onBack,
  onComplete,
}) => {
  const {
    allClasses,
    allSubclasses,
    allSpecies,
    allBackgrounds,
    allFeats,
    allWeapons,
    allSpells,
  } = useAppStore();

  const [step, setStep] = useState(0);

  // Paso 1: Identidad, Especie y Linaje
  const [name, setName] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [portrait, setPortrait] = useState<string | undefined>(undefined);
  const [alignment, setAlignment] = useState(ALIGNMENTS[1]);
  const [speciesId, setSpeciesId] = useState(allSpecies[0]?.id ?? 'humano');
  const [lineageId, setLineageId] = useState<string>('');

  // Paso 2: Clase, Nivel y Subclase (si nivel >= 3)
  const [classId, setClassId] = useState(allClasses[6]?.id ?? allClasses[0]?.id ?? 'guerrero');
  const [level, setLevel] = useState(1);
  const [subclassId, setSubclassId] = useState<string>('');
  const [classSkills, setClassSkills] = useState<SkillKey[]>([]);

  // Paso 3: Trasfondo y Atributos (Reglas 2024)
  const [backgroundId, setBackgroundId] = useState(
    allBackgrounds[12]?.id ?? allBackgrounds[0]?.id ?? 'soldado'
  );
  const [abilityMethod, setAbilityMethod] = useState<AbilityMethod>('standard');
  const [baseAbilities, setBaseAbilities] = useState<Record<AbilityKey, number>>({
    fue: 15,
    des: 14,
    con: 13,
    int: 10,
    sab: 12,
    car: 8,
  });
  const [bgScheme, setBgScheme] = useState<BgBonusScheme>('2-1');
  const [bgPlus2, setBgPlus2] = useState<AbilityKey>('fue');
  const [bgPlus1, setBgPlus1] = useState<AbilityKey>('con');

  // Paso 4: Dotes y Competencias extra
  const [humanExtraFeatId, setHumanExtraFeatId] = useState<string>('duro');
  const [extraSkills, setExtraSkills] = useState<SkillKey[]>([]);
  const [languages, setLanguages] = useState<string[]>(['Común', 'Élfico']);

  // Paso 5: Equipo y Conjuros
  const [selectedArmorId, setSelectedArmorId] = useState<string | null>(null);
  const [hasShield, setHasShield] = useState(false);
  const [selectedWeaponIds, setSelectedWeaponIds] = useState<string[]>(['espada-larga']);
  const [selectedSpellIds, setSelectedSpellIds] = useState<string[]>([]);

  const selectedSpecies = allSpecies.find((s) => s.id === speciesId) ?? allSpecies[0];
  const selectedClass = allClasses.find((c) => c.id === classId) ?? allClasses[0];
  const selectedBg = allBackgrounds.find((b) => b.id === backgroundId) ?? allBackgrounds[0];
  const selectedBgOriginFeat = useMemo(
    () => (selectedBg.originFeatId ? resolveFeatFromCatalog(selectedBg.originFeatId, allFeats) : undefined),
    [selectedBg.originFeatId, allFeats]
  );

  const availableLineages = selectedSpecies?.lineages ?? [];
  const effectiveLineage =
    availableLineages.find((l) => l.id === lineageId) ?? availableLineages[0] ?? null;

  const availableSubclasses = useMemo(
    () => allSubclasses.filter((sc) => sc.classId === selectedClass?.id),
    [allSubclasses, selectedClass]
  );
  const effectiveSubclass =
    level >= 3
      ? availableSubclasses.find((sc) => sc.id === subclassId) ?? availableSubclasses[0] ?? null
      : null;

  const originFeats = useMemo(
    () => allFeats.filter((f) => f.category === 'origen'),
    [allFeats]
  );

  // Asegurar que los bonos de trasfondo correspondan a las 3 opciones del trasfondo elegido
  const effectiveBgBonuses = useMemo(() => {
    const bonuses = createEmptyAbilities(0);
    const opts = selectedBg.abilityOptions;
    if (bgScheme === '1-1-1') {
      opts.forEach((k) => {
        bonuses[k] = 1;
      });
    } else {
      const p2 = opts.includes(bgPlus2) ? bgPlus2 : opts[0];
      const p1 = opts.includes(bgPlus1) && bgPlus1 !== p2 ? bgPlus1 : opts.find((o) => o !== p2) ?? opts[0];
      bonuses[p2] = 2;
      bonuses[p1] = 1;
    }
    return bonuses;
  }, [selectedBg, bgScheme, bgPlus2, bgPlus1]);

  const pointBuySpent = calculatePointBuySpent(baseAbilities);

  const handleMethodChange = (method: AbilityMethod) => {
    setAbilityMethod(method);
    if (method === 'standard') {
      setBaseAbilities({ fue: 15, des: 14, con: 13, int: 10, sab: 12, car: 8 });
    } else if (method === 'pointbuy') {
      setBaseAbilities({ fue: 8, des: 8, con: 8, int: 8, sab: 8, car: 8 });
    }
  };

  const handleStandardSwap = (targetKey: AbilityKey, newVal: number) => {
    const prevVal = baseAbilities[targetKey];
    const swapKey = ABILITY_KEYS.find((k) => k !== targetKey && baseAbilities[k] === newVal);
    setBaseAbilities((prev) => ({
      ...prev,
      [targetKey]: newVal,
      ...(swapKey ? { [swapKey]: prevVal } : {}),
    }));
  };

  const toggleClassSkill = (sk: SkillKey) => {
    if (classSkills.includes(sk)) {
      setClassSkills(classSkills.filter((x) => x !== sk));
    } else if (classSkills.length < selectedClass.skillChoicesCount) {
      setClassSkills([...classSkills, sk]);
    }
  };

  const extraSkillsAllowed = useMemo(() => {
    let count = selectedSpecies?.modifiers?.extraSkillProficiencies ?? 0;
    count += selectedBgOriginFeat?.modifiers?.extraSkillProficiencies ?? 0;
    if (selectedSpecies?.extraOriginFeat) {
      const hFeat = allFeats.find((f) => f.id === humanExtraFeatId);
      count += hFeat?.modifiers?.extraSkillProficiencies ?? 0;
    }
    return count;
  }, [selectedSpecies, selectedBgOriginFeat, allFeats, humanExtraFeatId]);

  const toggleExtraSkill = (sk: SkillKey) => {
    if (extraSkills.includes(sk)) {
      setExtraSkills(extraSkills.filter((x) => x !== sk));
    } else if (extraSkills.length < extraSkillsAllowed) {
      setExtraSkills([...extraSkills, sk]);
    }
  };

  const toggleWeapon = (wid: string) => {
    setSelectedWeaponIds((prev) =>
      prev.includes(wid) ? prev.filter((x) => x !== wid) : [...prev, wid]
    );
  };

  const toggleSpell = (sid: string) => {
    setSelectedSpellIds((prev) =>
      prev.includes(sid) ? prev.filter((x) => x !== sid) : [...prev, sid]
    );
  };

  const buildDraftCharacter = (): Character => {
    const saves = createEmptySaves();
    selectedClass.savingThrows.forEach((k) => {
      saves[k] = true;
    });

    const skills = createEmptySkills();
    selectedBg.skillProficiencies.forEach((sk) => {
      skills[sk] = 'proficient';
    });
    classSkills.forEach((sk) => {
      skills[sk] = 'proficient';
    });
    extraSkills.forEach((sk) => {
      skills[sk] = 'proficient';
    });

    const selectedFeats: SelectedFeat[] = [];
    if (selectedBg.originFeatId) {
      selectedFeats.push({
        id: generateId('sfeat'),
        featId: selectedBgOriginFeat?.id ?? selectedBg.originFeatId,
        source: 'origen',
        levelAcquired: 1,
      });
    }
    if (selectedSpecies.extraOriginFeat && humanExtraFeatId) {
      selectedFeats.push({
        id: generateId('sfeat'),
        featId: humanExtraFeatId,
        source: 'especie',
        levelAcquired: 1,
      });
    }

    const hitDie = selectedClass.hitDie;
    const avg = getAverageHpGain(hitDie);
    const hpRolls = Array.from({ length: level }, (_, i) => (i === 0 ? hitDie : avg));

    const weapons: CharacterWeapon[] = selectedWeaponIds
      .map((wid) => allWeapons.find((w) => w.id === wid))
      .filter((w): w is NonNullable<typeof w> => Boolean(w))
      .map((w) => ({
        id: generateId('cwpn'),
        weaponId: w.id,
        name: w.name,
        damageDice: w.damageDice,
        damageType: w.damageType,
        attackAbility: w.attackAbility,
        proficient: true,
        magicBonus: 0,
        properties: w.properties,
        mastery: w.mastery,
        masteryActive: Boolean(selectedClass.weaponMasteriesCount && w.mastery),
        range: w.range,
      }));

    const spells: CharacterSpell[] = selectedSpellIds
      .map((sid) => allSpells.find((s) => s.id === sid))
      .filter((s): s is NonNullable<typeof s> => Boolean(s))
      .map((s) => ({
        id: generateId('cspl'),
        spellId: s.id,
        name: s.name,
        level: s.level,
        school: s.school,
        castingTime: s.castingTime,
        range: s.range,
        components: s.components,
        duration: s.duration,
        concentration: s.concentration,
        ritual: s.ritual,
        prepared: true,
        description: s.description,
        damageOrEffect: s.damageOrEffect,
        higherLevels: s.higherLevels,
      }));

    const inventory: InventoryItem[] = [
      ...selectedClass.startingEquipment,
      ...selectedBg.startingEquipment,
    ].map((itemName) => ({
      id: generateId('inv'),
      name: itemName,
      quantity: 1,
      weight: 2,
    }));

    const draft = createBlankCharacter({
      name: name.trim() || `${selectedSpecies.name} ${selectedClass.name}`,
      playerName: playerName.trim(),
      portrait,
      speciesId: selectedSpecies.id,
      speciesName: selectedSpecies.name,
      lineageId: effectiveLineage?.id,
      lineageName: effectiveLineage?.name,
      classId: selectedClass.id,
      className: selectedClass.name,
      subclassId: effectiveSubclass?.id,
      subclassName: effectiveSubclass?.name ?? '',
      backgroundId: selectedBg.id,
      backgroundName: selectedBg.name,
      level,
      size: selectedSpecies.size,
      alignment,
      baseAbilities: { ...baseAbilities },
      backgroundBonuses: effectiveBgBonuses,
      savingThrowProficiencies: saves,
      skillProficiencies: skills,
      armorProficiencies: [...selectedClass.armorProficiencies],
      weaponProficiencies: [...selectedClass.weaponProficiencies],
      toolProficiencies: Array.from(
        new Set([...selectedClass.toolProficiencies, selectedBg.toolProficiency].filter(Boolean))
      ),
      languages: languages.length > 0 ? languages : ['Común'],
      hpRolls,
      equippedArmorId: selectedArmorId,
      hasShield,
      unarmoredDefense: selectedClass.unarmoredDefense ?? 'none',
      weapons,
      spells,
      coins: { pc: 0, pp: 0, pe: 0, po: selectedBg.startingGold, ppt: 0 },
      inventory,
      selectedFeats,
    });

    const stats = computeCharacterStats(
      draft,
      allClasses,
      allSpecies,
      allFeats,
      allSubclasses,
      allSpells
    );
    draft.hpCurrent = stats.hpMax;
    return draft;
  };

  const draftPreview = useMemo(
    () => (step === 5 ? buildDraftCharacter() : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [step, name, portrait, speciesId, lineageId, classId, subclassId, level, backgroundId, baseAbilities, effectiveBgBonuses, classSkills, extraSkills, humanExtraFeatId, selectedArmorId, hasShield, selectedWeaponIds, selectedSpellIds, languages]
  );

  const previewStats = useMemo(
    () =>
      draftPreview
        ? computeCharacterStats(
            draftPreview,
            allClasses,
            allSpecies,
            allFeats,
            allSubclasses,
            allSpells
          )
        : null,
    [draftPreview, allClasses, allSpecies, allFeats, allSubclasses, allSpells]
  );

  const classSpells = useMemo(
    () =>
      allSpells.filter(
        (s) =>
          s.level <= Math.min(9, Math.ceil(level / 2)) &&
          (s.classes.includes(selectedClass.id) || selectedClass.isHomebrew)
      ),
    [allSpells, selectedClass, level]
  );

  const canProceed = () => {
    if (step === 2 && abilityMethod === 'pointbuy' && pointBuySpent > POINT_BUY_MAX) {
      return false;
    }
    return true;
  };

  return (
    <div className="min-h-screen bg-paper pb-24">
      {/* Cabecera */}
      <header className="sticky top-0 z-30 bg-paper-pure border-b-2 border-ink px-4 py-3">
        <div className="max-w-2xl mx-auto space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={step === 0 ? onBack : () => setStep(step - 1)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center border-2 border-ink bg-paper-pure"
              aria-label="Paso anterior"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="text-center min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-widest text-crimson">
                Asistente D&amp;D 2024 · Paso {step + 1} de {STEP_LABELS.length}
              </p>
              <h1 className="sheet-title text-base sm:text-lg truncate">{STEP_LABELS[step]}</h1>
            </div>
            <div className="w-[44px]" />
          </div>

          {/* Barra de progreso nítida */}
          <div className="grid grid-cols-6 gap-1">
            {STEP_LABELS.map((_, idx) => (
              <div
                key={idx}
                className={`h-2 border border-ink ${
                  idx < step ? 'bg-ink' : idx === step ? 'bg-crimson' : 'bg-paper'
                }`}
              />
            ))}
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {/* === PASO 1: IDENTIDAD Y ESPECIE === */}
        {step === 0 && (
          <div className="space-y-4">
            <div className="sheet-box p-4 space-y-3">
              <div className="pb-3 border-b border-ink-rule">
                <PortraitUploader
                  portrait={portrait}
                  name={name}
                  onChange={setPortrait}
                  compact
                />
              </div>
              <div>
                <label className="sheet-label block mb-1">Nombre del Personaje</label>
                <input
                  className="paper-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Valerius, Lyra, Thorin..."
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="sheet-label block mb-1">Nombre del Jugador (opcional)</label>
                  <input
                    className="paper-input"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Tu nombre"
                  />
                </div>
                <div>
                  <label className="sheet-label block mb-1">Alineamiento</label>
                  <select
                    className="paper-select"
                    value={alignment}
                    onChange={(e) => setAlignment(e.target.value)}
                  >
                    {ALIGNMENTS.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <p className="sheet-label">Selecciona tu Especie (Reglas 2024: sin bonos de atributo)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {allSpecies.map((sp) => {
                  const active = sp.id === speciesId;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => {
                        setSpeciesId(sp.id);
                        setLineageId(sp.lineages?.[0]?.id ?? '');
                      }}
                      className={`text-left p-3 border-2 transition-colors ${
                        active ? 'border-crimson bg-crimson-soft' : 'border-ink bg-paper-pure hover:bg-paper-muted'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="sheet-title text-base">
                          {sp.name}
                          {sp.isHomebrew && (
                            <span className="ml-1.5 text-[10px] font-sans uppercase px-1 py-0.5 bg-crimson text-white">
                              Forja
                            </span>
                          )}
                        </span>
                        <span className="font-mono text-xs">{sp.speed} pies</span>
                      </div>
                      <p className="text-xs text-ink-secondary mt-1">{sp.description}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedSpecies && (
              <div className="sheet-box-thin p-3 space-y-1.5">
                <p className="sheet-label text-ink">Rasgos de {selectedSpecies.name}</p>
                {selectedSpecies.traits.map((t, i) => (
                  <p key={i} className="text-xs">
                    <strong>{t.name}:</strong> {t.description}
                  </p>
                ))}
              </div>
            )}

            {/* Selector de Linaje / Ascendencia (Reglas 2024) */}
            {availableLineages.length > 0 && (
              <div className="sheet-box p-4 space-y-3 border-crimson">
                <div>
                  <p className="sheet-label text-crimson">
                    Linaje / Ascendencia de {selectedSpecies.name} (D&amp;D 2024)
                  </p>
                  <p className="text-xs text-ink-secondary">
                    Define tus conjuros innatos (niveles 1, 3 y 5), rasgos y mejoras de velocidad o visión.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {availableLineages.map((lin) => {
                    const active = effectiveLineage?.id === lin.id;
                    return (
                      <button
                        key={lin.id}
                        type="button"
                        onClick={() => setLineageId(lin.id)}
                        className={`text-left p-2.5 border-2 transition-colors ${
                          active
                            ? 'border-crimson bg-crimson-soft'
                            : 'border-ink bg-paper-pure hover:bg-paper-muted'
                        }`}
                      >
                        <p className="font-bold text-sm">{lin.name}</p>
                        <p className="text-[11px] text-ink-secondary mt-0.5">{lin.description}</p>
                        {(lin.speedOverride || lin.darkvisionOverride) && (
                          <p className="font-mono text-[10px] text-crimson mt-1 font-bold">
                            {lin.speedOverride ? `Vel. ${lin.speedOverride} pies` : ''}
                            {lin.speedOverride && lin.darkvisionOverride ? ' · ' : ''}
                            {lin.darkvisionOverride ? `Vis. Osc. ${lin.darkvisionOverride} pies` : ''}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>

                {effectiveLineage && (
                  <div className="bg-paper p-2.5 border border-ink-rule text-xs space-y-1">
                    {effectiveLineage.features?.map((f, idx) => (
                      <p key={idx}>
                        <strong>{f.name}:</strong> {f.description}
                      </p>
                    ))}
                    {effectiveLineage.innateSpells && effectiveLineage.innateSpells.length > 0 && (
                      <p>
                        <strong>Conjuros Innatos:</strong>{' '}
                        {effectiveLineage.innateSpells
                          .map((g) => {
                            const sp = resolveSpellFromCatalog(g.spellNameOrId, allSpells);
                            return `${sp?.name ?? g.spellNameOrId} (Nv.${g.unlockLevel})`;
                          })
                          .join(', ')}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* === PASO 2: CLASE Y NIVEL === */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="sheet-box p-4 flex items-center justify-between gap-3">
              <div>
                <p className="sheet-label">Nivel Inicial</p>
                <p className="text-xs text-ink-secondary">Puedes empezar en nivel 1 o en niveles superiores</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLevel((l) => Math.max(1, l - 1))}
                  className="btn-paper-thin w-[44px] px-0 font-mono text-lg"
                >
                  -
                </button>
                <span className="font-mono font-bold text-xl w-10 text-center num">{level}</span>
                <button
                  type="button"
                  onClick={() => setLevel((l) => Math.min(20, l + 1))}
                  className="btn-paper-thin w-[44px] px-0 font-mono text-lg"
                >
                  +
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {allClasses.map((cls) => {
                const active = cls.id === classId;
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => {
                      setClassId(cls.id);
                      setClassSkills([]);
                      const firstSub = allSubclasses.find((sc) => sc.classId === cls.id);
                      setSubclassId(firstSub?.id ?? '');
                    }}
                    className={`text-left p-3 border-2 ${
                      active ? 'border-crimson bg-crimson-soft' : 'border-ink bg-paper-pure hover:bg-paper-muted'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="sheet-title text-base">
                        {cls.name}
                        {cls.isHomebrew && (
                          <span className="ml-1.5 text-[10px] font-sans uppercase px-1 py-0.5 bg-crimson text-white">
                            Forja
                          </span>
                        )}
                      </span>
                      <span className="font-mono text-xs border border-ink px-1.5 py-0.5 bg-paper">
                        d{cls.hitDie}
                      </span>
                    </div>
                    <p className="text-xs text-ink-secondary mt-1">{cls.description}</p>
                    <p className="text-[11px] font-mono mt-1.5">
                      Salv: {cls.savingThrows.map((s) => ABILITY_LABELS[s].short).join(' / ')}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Selector de Subclase (Reglas 2024: Nivel >= 3) */}
            {level >= 3 && (
              <div className="sheet-box p-4 space-y-3 border-crimson">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="sheet-label text-crimson">
                      Subclase de {selectedClass.name} (Nivel 3+)
                    </p>
                    <p className="text-xs text-ink-secondary">
                      Al comenzar en nivel {level}, eliges tu arquetipo y desbloqueas sus rasgos automáticamente.
                    </p>
                  </div>
                </div>

                {availableSubclasses.length === 0 ? (
                  <p className="text-xs text-ink-secondary bg-paper p-2.5 border border-ink-rule">
                    No hay subclases registradas para esta clase. Puedes crear una en la Forja o importar un compendio.
                  </p>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {availableSubclasses.map((sc) => {
                        const active = effectiveSubclass?.id === sc.id;
                        return (
                          <button
                            key={sc.id}
                            type="button"
                            onClick={() => setSubclassId(sc.id)}
                            className={`text-left p-3 border-2 transition-colors ${
                              active
                                ? 'border-crimson bg-crimson-soft'
                                : 'border-ink bg-paper-pure hover:bg-paper-muted'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="sheet-title text-sm">{sc.name}</span>
                              {sc.isHomebrew && (
                                <span className="text-[10px] font-bold uppercase px-1 py-0.5 bg-crimson text-white">
                                  Forja
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-ink-secondary mt-1">{sc.description}</p>
                          </button>
                        );
                      })}
                    </div>

                    {effectiveSubclass && (
                      <div className="bg-paper p-2.5 border border-ink-rule text-xs space-y-1">
                        <p className="font-bold text-ink">
                          Rasgos desbloqueados hasta nivel {level}:
                        </p>
                        {Object.keys(effectiveSubclass.featuresByLevel)
                          .map(Number)
                          .filter((lvl) => !Number.isNaN(lvl) && lvl <= level)
                          .sort((a, b) => a - b)
                          .flatMap((lvl) =>
                            (effectiveSubclass.featuresByLevel[lvl] ?? []).map((f, idx) => (
                              <p key={`${lvl}_${idx}`}>
                                <strong>
                                  [Nv.{lvl}] {f.name}:
                                </strong>{' '}
                                {f.description}
                              </p>
                            ))
                          )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Competencias de habilidades de clase */}
            <div className="sheet-box p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="sheet-label text-ink">
                  Habilidades de {selectedClass.name}
                </p>
                <span className="font-mono text-xs font-bold text-crimson">
                  {classSkills.length} / {selectedClass.skillChoicesCount} elegidas
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {selectedClass.skillChoices.map((sk) => {
                  const chosen = classSkills.includes(sk);
                  const meta = SKILL_MAP[sk];
                  return (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => toggleClassSkill(sk)}
                      className={`min-h-[44px] px-2.5 py-1.5 text-xs text-left border-2 flex items-center justify-between ${
                        chosen
                          ? 'bg-ink text-white border-ink font-bold'
                          : 'bg-paper-pure border-ink-rule hover:border-ink'
                      }`}
                    >
                      <span>{meta.name}</span>
                      <span className="font-mono text-[10px] opacity-75">
                        {ABILITY_LABELS[meta.ability].short}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* === PASO 3: TRASFONDO Y ATRIBUTOS (REGLAS 2024) === */}
        {step === 2 && (
          <div className="space-y-4">
            {/* Trasfondo */}
            <div className="sheet-box p-4 space-y-3">
              <label className="sheet-label block text-ink">Trasfondo (2024: otorga bonos de atributo y Dote de Origen)</label>
              <select
                className="paper-select"
                value={backgroundId}
                onChange={(e) => {
                  const nextBg = allBackgrounds.find((b) => b.id === e.target.value);
                  setBackgroundId(e.target.value);
                  if (nextBg) {
                    setBgPlus2(nextBg.abilityOptions[0]);
                    setBgPlus1(nextBg.abilityOptions[1] ?? nextBg.abilityOptions[0]);
                  }
                }}
              >
                {allBackgrounds.map((bg) => (
                  <option key={bg.id} value={bg.id}>
                    {bg.name} ({bg.abilityOptions.map((a) => ABILITY_LABELS[a].short).join(', ')})
                    {bg.sourcePackId ? ' [Compendio]' : bg.isHomebrew ? ' [Forja]' : ''}
                  </option>
                ))}
              </select>
              <p className="text-xs text-ink-secondary">{selectedBg.description}</p>
              <div className="text-xs bg-paper p-2.5 border border-ink-rule space-y-1">
                <p>
                  <strong>Habilidades:</strong>{' '}
                  {selectedBg.skillProficiencies.map((s) => SKILL_MAP[s].name).join(', ')}
                </p>
                <p>
                  <strong>Dote de Origen:</strong>{' '}
                  {selectedBgOriginFeat?.name ?? selectedBg.originFeatId}
                </p>
                <p>
                  <strong>Herramienta:</strong> {selectedBg.toolProficiency} · <strong>Oro inicial:</strong>{' '}
                  {selectedBg.startingGold} PO
                </p>
              </div>

              {/* Bonos de atributo del Trasfondo */}
              <div className="border-t border-ink pt-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="sheet-label text-crimson">Bonificadores de Trasfondo</span>
                  <div className="flex border border-ink">
                    <button
                      type="button"
                      onClick={() => setBgScheme('2-1')}
                      className={`px-3 min-h-[36px] text-xs font-mono font-bold ${
                        bgScheme === '2-1' ? 'bg-crimson text-white' : 'bg-paper-pure'
                      }`}
                    >
                      +2 / +1
                    </button>
                    <button
                      type="button"
                      onClick={() => setBgScheme('1-1-1')}
                      className={`px-3 min-h-[36px] text-xs font-mono font-bold border-l border-ink ${
                        bgScheme === '1-1-1' ? 'bg-crimson text-white' : 'bg-paper-pure'
                      }`}
                    >
                      +1 / +1 / +1
                    </button>
                  </div>
                </div>

                {bgScheme === '2-1' ? (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[11px] font-bold block mb-1">Atributo con +2</label>
                      <select
                        className="paper-select text-sm"
                        value={selectedBg.abilityOptions.includes(bgPlus2) ? bgPlus2 : selectedBg.abilityOptions[0]}
                        onChange={(e) => {
                          const val = e.target.value as AbilityKey;
                          setBgPlus2(val);
                          if (bgPlus1 === val) {
                            setBgPlus1(selectedBg.abilityOptions.find((o) => o !== val) ?? val);
                          }
                        }}
                      >
                        {selectedBg.abilityOptions.map((k) => (
                          <option key={k} value={k}>
                            {ABILITY_LABELS[k].name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold block mb-1">Atributo con +1</label>
                      <select
                        className="paper-select text-sm"
                        value={
                          selectedBg.abilityOptions.includes(bgPlus1) && bgPlus1 !== bgPlus2
                            ? bgPlus1
                            : selectedBg.abilityOptions.find((o) => o !== bgPlus2) ?? selectedBg.abilityOptions[1]
                        }
                        onChange={(e) => setBgPlus1(e.target.value as AbilityKey)}
                      >
                        {selectedBg.abilityOptions
                          .filter((k) => k !== (selectedBg.abilityOptions.includes(bgPlus2) ? bgPlus2 : selectedBg.abilityOptions[0]))
                          .map((k) => (
                            <option key={k} value={k}>
                              {ABILITY_LABELS[k].name}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs font-mono bg-paper p-2 border border-ink">
                    +1 a{' '}
                    {selectedBg.abilityOptions.map((k) => ABILITY_LABELS[k].name).join(', ')}
                  </p>
                )}
              </div>
            </div>

            {/* Puntuaciones de Atributo */}
            <div className="sheet-box p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="sheet-label text-ink">Método de Atributos Base</span>
                {abilityMethod === 'pointbuy' && (
                  <span
                    className={`font-mono text-xs font-bold px-2 py-0.5 border ${
                      pointBuySpent > POINT_BUY_MAX
                        ? 'border-crimson bg-crimson text-white'
                        : 'border-ink bg-paper-muted'
                    }`}
                  >
                    Puntos: {pointBuySpent} / {POINT_BUY_MAX}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 border-2 border-ink">
                {(
                  [
                    { id: 'standard', label: 'Array Est.' },
                    { id: 'pointbuy', label: 'Compra (27)' },
                    { id: 'manual', label: 'Manual' },
                  ] as const
                ).map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleMethodChange(m.id)}
                    className={`min-h-[44px] text-xs font-bold ${idx > 0 ? 'border-l border-ink' : ''} ${
                      abilityMethod === m.id ? 'bg-ink text-white' : 'bg-paper-pure'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {ABILITY_KEYS.map((k) => {
                  const base = baseAbilities[k];
                  const bgBonus = effectiveBgBonuses[k];
                  const total = base + bgBonus;
                  const mod = Math.floor((total - 10) / 2);

                  return (
                    <div key={k} className="border-2 border-ink bg-paper-pure p-2.5 text-center space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{ABILITY_LABELS[k].short}</span>
                        {bgBonus > 0 && (
                          <span className="font-mono text-crimson">+{bgBonus}</span>
                        )}
                      </div>

                      {abilityMethod === 'standard' && (
                        <select
                          className="w-full min-h-[40px] border border-ink bg-paper text-center font-mono font-bold"
                          value={base}
                          onChange={(e) => handleStandardSwap(k, Number(e.target.value))}
                        >
                          {STANDARD_ARRAY.map((v) => (
                            <option key={v} value={v}>
                              {v}
                            </option>
                          ))}
                        </select>
                      )}

                      {abilityMethod === 'pointbuy' && (
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            disabled={base <= 8}
                            onClick={() =>
                              setBaseAbilities((p) => ({ ...p, [k]: Math.max(8, p[k] - 1) }))
                            }
                            className="w-10 h-10 border border-ink font-mono font-bold disabled:opacity-30"
                          >
                            -
                          </button>
                          <div className="text-center">
                            <span className="font-mono font-bold text-base block">{base}</span>
                            <span className="text-[10px] text-ink-muted">
                              ({POINT_BUY_COSTS[base] ?? 0} pt)
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={base >= 15}
                            onClick={() =>
                              setBaseAbilities((p) => ({ ...p, [k]: Math.min(15, p[k] + 1) }))
                            }
                            className="w-10 h-10 border border-ink font-mono font-bold disabled:opacity-30"
                          >
                            +
                          </button>
                        </div>
                      )}

                      {abilityMethod === 'manual' && (
                        <input
                          type="number"
                          min={3}
                          max={20}
                          className="w-full min-h-[40px] border border-ink bg-paper text-center font-mono font-bold"
                          value={base}
                          onChange={(e) =>
                            setBaseAbilities((p) => ({
                              ...p,
                              [k]: Math.max(3, Math.min(20, Number(e.target.value) || 8)),
                            }))
                          }
                        />
                      )}

                      <div className="pt-1 border-t border-ink-rule flex items-center justify-between font-mono text-xs num">
                        <span className="text-ink-secondary">Total: {total}</span>
                        <span className="font-bold text-crimson">{formatSigned(mod)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* === PASO 4: DOTES Y COMPETENCIAS === */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="sheet-box p-4 space-y-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-crimson" />
                <p className="sheet-label text-ink">Dote de Origen del Trasfondo ({selectedBg.name})</p>
              </div>
              {selectedBgOriginFeat ? (
                <div className="bg-paper p-3 border border-ink">
                  <p className="font-bold text-sm">{selectedBgOriginFeat.name}</p>
                  <p className="text-xs text-ink-secondary mt-1">{selectedBgOriginFeat.description}</p>
                </div>
              ) : null}
            </div>

            {selectedSpecies.extraOriginFeat && (
              <div className="sheet-box p-4 space-y-2 border-crimson">
                <p className="sheet-label text-crimson">
                  Rasgo Versátil ({selectedSpecies.name}): Elige una Dote de Origen adicional
                </p>
                <select
                  className="paper-select"
                  value={humanExtraFeatId}
                  onChange={(e) => setHumanExtraFeatId(e.target.value)}
                >
                  {originFeats.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} {f.isHomebrew ? '[Forja]' : ''}
                    </option>
                  ))}
                </select>
                {(() => {
                  const f = originFeats.find((x) => x.id === humanExtraFeatId);
                  return f ? <p className="text-xs text-ink-secondary">{f.description}</p> : null;
                })()}
              </div>
            )}

            {extraSkillsAllowed > 0 && (
              <div className="sheet-box p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="sheet-label text-ink">Habilidades adicionales (Especie / Dotes)</p>
                  <span className="font-mono text-xs font-bold text-crimson">
                    {extraSkills.length} / {extraSkillsAllowed}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {SKILLS_LIST.map((s) => {
                    const already =
                      selectedBg.skillProficiencies.includes(s.key) || classSkills.includes(s.key);
                    const picked = extraSkills.includes(s.key);
                    return (
                      <button
                        key={s.key}
                        type="button"
                        disabled={already}
                        onClick={() => toggleExtraSkill(s.key)}
                        className={`min-h-[42px] px-2.5 text-xs text-left border flex items-center justify-between ${
                          already
                            ? 'bg-paper-muted text-ink-muted border-ink-rule cursor-not-allowed'
                            : picked
                            ? 'bg-crimson text-white border-ink font-bold'
                            : 'bg-paper-pure border-ink-rule hover:border-ink'
                        }`}
                      >
                        <span>{s.name}</span>
                        {already && <span className="text-[10px]">Ya comp.</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="sheet-box p-4 space-y-2">
              <p className="sheet-label text-ink">Idiomas conocidos</p>
              <div className="flex flex-wrap gap-1.5">
                {COMMON_LANGUAGES.map((lang) => {
                  const active = languages.includes(lang);
                  return (
                    <button
                      key={lang}
                      type="button"
                      onClick={() =>
                        setLanguages((prev) =>
                          prev.includes(lang) ? prev.filter((x) => x !== lang) : [...prev, lang]
                        )
                      }
                      className={`min-h-[38px] px-3 text-xs border font-semibold ${
                        active ? 'bg-ink text-white border-ink' : 'bg-paper-pure border-ink-rule'
                      }`}
                    >
                      {lang}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* === PASO 5: EQUIPO INICIAL Y CONJUROS === */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="sheet-box p-4 space-y-3">
              <p className="sheet-label text-ink">Armadura y Escudo Inicial</p>
              <select
                className="paper-select"
                value={selectedArmorId ?? ''}
                onChange={(e) => setSelectedArmorId(e.target.value || null)}
              >
                <option value="">Sin armadura</option>
                {SRD_ARMORS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} (CA {a.baseAC} · {a.category})
                  </option>
                ))}
              </select>

              <label className="flex items-center gap-2.5 min-h-[44px] cursor-pointer text-sm">
                <input
                  type="checkbox"
                  className="w-5 h-5 accent-crimson"
                  checked={hasShield}
                  onChange={(e) => setHasShield(e.target.checked)}
                />
                <span className="font-semibold">Equipar Escudo (+2 CA)</span>
              </label>
            </div>

            <div className="sheet-box p-4 space-y-2.5">
              <p className="sheet-label text-ink">Armas Iniciales (SRD 2024 + Forja)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                {allWeapons.map((w) => {
                  const active = selectedWeaponIds.includes(w.id);
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => toggleWeapon(w.id)}
                      className={`min-h-[44px] px-3 py-2 text-left border-2 flex items-center justify-between gap-2 ${
                        active ? 'border-crimson bg-crimson-soft' : 'border-ink-rule bg-paper-pure'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-bold block truncate">
                          {w.name} {w.isHomebrew ? '[Forja]' : ''}
                        </span>
                        <span className="font-mono text-[11px] text-ink-secondary">
                          {w.damageDice} {w.damageType}
                        </span>
                      </div>
                      {active && <Check className="w-4 h-4 text-crimson shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedClass.spellcastingType !== 'none' && (
              <div className="sheet-box p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="sheet-label text-ink">Conjuros Iniciales ({selectedSpellIds.length})</p>
                  <span className="text-xs text-ink-secondary">Puedes añadir más en el Grimorio</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-64 overflow-y-auto pr-1">
                  {classSpells.map((sp) => {
                    const active = selectedSpellIds.includes(sp.id);
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => toggleSpell(sp.id)}
                        className={`min-h-[44px] px-3 py-1.5 text-left border flex items-center justify-between gap-2 ${
                          active ? 'bg-ink text-white border-ink' : 'bg-paper-pure border-ink-rule'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="text-xs font-bold block truncate">{sp.name}</span>
                          <span className={`text-[10px] ${active ? 'text-paper-muted' : 'text-ink-muted'}`}>
                            {sp.level === 0 ? 'Truco' : `Nivel ${sp.level}`} · {sp.school}
                          </span>
                        </div>
                        {active && <Check className="w-4 h-4 text-crimson shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* === PASO 6: RESUMEN === */}
        {step === 5 && draftPreview && previewStats && (
          <div className="space-y-4">
            <div className="sheet-box p-4 space-y-3">
              <div className="flex items-start justify-between gap-3 border-b-2 border-ink pb-3">
                <div className="flex items-start gap-3 min-w-0">
                  {draftPreview.portrait && (
                    <CharacterPortrait
                      src={draftPreview.portrait}
                      name={draftPreview.name}
                      size="md"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="sheet-label text-crimson">Resumen de Ficha</p>
                    <h2 className="sheet-title text-2xl truncate">{draftPreview.name}</h2>
                    <p className="text-sm text-ink-secondary">
                      {draftPreview.speciesName}
                      {draftPreview.lineageName ? ` (${draftPreview.lineageName})` : ''} ·{' '}
                      {draftPreview.className}
                      {draftPreview.subclassName ? ` (${draftPreview.subclassName})` : ''} Nivel{' '}
                      {draftPreview.level} · {draftPreview.backgroundName}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 border-2 border-ink text-center font-mono num">
                <div className="p-2 border-r border-ink">
                  <span className="sheet-label block text-[10px]">PG Máx</span>
                  <strong className="text-lg text-crimson">{previewStats.hpMax}</strong>
                </div>
                <div className="p-2 border-r border-ink">
                  <span className="sheet-label block text-[10px]">CA</span>
                  <strong className="text-lg">{previewStats.armorClass}</strong>
                </div>
                <div className="p-2 border-r border-ink">
                  <span className="sheet-label block text-[10px]">Inic.</span>
                  <strong className="text-lg">{formatSigned(previewStats.initiative)}</strong>
                </div>
                <div className="p-2">
                  <span className="sheet-label block text-[10px]">Vel.</span>
                  <strong className="text-lg">{previewStats.speed}</strong>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {ABILITY_KEYS.map((k) => (
                  <div key={k} className="border border-ink p-2 text-center bg-paper">
                    <span className="text-[10px] font-bold block">{ABILITY_LABELS[k].short}</span>
                    <span className="font-mono font-bold text-lg block num">
                      {formatSigned(previewStats.abilities[k].mod)}
                    </span>
                    <span className="font-mono text-xs text-ink-secondary num">
                      {previewStats.abilities[k].score}
                    </span>
                  </div>
                ))}
              </div>

              <div className="text-xs space-y-1 pt-2 border-t border-ink-rule">
                <p>
                  <strong>Percepción Pasiva:</strong> {previewStats.passivePerception} ·{' '}
                  <strong>Bonif. Competencia:</strong> +{previewStats.proficiencyBonus}
                </p>
                <p>
                  <strong>Armas ({draftPreview.weapons.length}):</strong>{' '}
                  {draftPreview.weapons.map((w) => w.name).join(', ') || 'Ninguna'}
                </p>
                <p>
                  <strong>Dotes ({draftPreview.selectedFeats.length}):</strong>{' '}
                  {draftPreview.selectedFeats
                    .map((sf) => allFeats.find((f) => f.id === sf.featId)?.name)
                    .filter(Boolean)
                    .join(', ') || 'Ninguna'}
                </p>
                {previewStats.spellSaveDC !== null && (
                  <p>
                    <strong>Magia:</strong> CD {previewStats.spellSaveDC} · Ataque{' '}
                    {formatSigned(previewStats.spellAttackBonus ?? 0)} ({draftPreview.spells.length} conjuros)
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Pie fijo con navegación del asistente */}
      <footer className="fixed bottom-0 inset-x-0 z-30 bg-paper-pure border-t-2 border-ink px-4 py-3 pb-safe">
        <div className="max-w-2xl mx-auto flex gap-3">
          {step > 0 && (
            <button type="button" onClick={() => setStep(step - 1)} className="btn-paper flex-1">
              <ArrowLeft className="w-4 h-4" />
              <span>Anterior</span>
            </button>
          )}
          {step < STEP_LABELS.length - 1 ? (
            <button
              type="button"
              disabled={!canProceed()}
              onClick={() => setStep(step + 1)}
              className="btn-primary flex-1"
            >
              <span>Siguiente</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onComplete(buildDraftCharacter())}
              className="btn-primary flex-1"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>Guardar Personaje</span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};
