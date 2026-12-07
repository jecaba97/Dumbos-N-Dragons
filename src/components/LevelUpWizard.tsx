import React, { useMemo, useState } from 'react';
import { ArrowUpCircle, Dices, Sparkles } from 'lucide-react';
import { ABILITY_KEYS, ABILITY_LABELS } from '../data/constants';
import {
  computeCharacterStats,
  formatSigned,
  generateId,
  getAverageHpGain,
  resolveSpellFromCatalog,
} from '../engine/rules';
import { useAppStore } from '../store/useAppStore';
import type { AbilityKey, Character, SelectedFeat } from '../types/dnd';
import { Modal } from './ui/Modal';

interface LevelUpWizardProps {
  character: Character | null;
  onClose: () => void;
  onConfirm: (updated: Character) => void;
}

export const LevelUpWizard: React.FC<LevelUpWizardProps> = ({
  character,
  onClose,
  onConfirm,
}) => {
  const { allClasses, allSubclasses, allSpecies, allFeats, allSpells } = useAppStore();

  const [hpMode, setHpMode] = useState<'average' | 'roll'>('average');
  const [rolledDie, setRolledDie] = useState<number>(1);
  const [hasRolled, setHasRolled] = useState(false);

  // Subclase (Nivel 3 en D&D 2024)
  const [chosenSubclassId, setChosenSubclassId] = useState<string>('');

  // Mejora de Característica (ASI) vs Dote
  const [asiType, setAsiType] = useState<'asi' | 'feat'>('asi');
  const [asiFirst, setAsiFirst] = useState<AbilityKey>('fue');
  const [asiSecond, setAsiSecond] = useState<AbilityKey>('fue');
  const [selectedFeatId, setSelectedFeatId] = useState<string>('');
  const [featAbilityChoice, setFeatAbilityChoice] = useState<AbilityKey>('fue');

  const cls = useMemo(
    () => (character ? allClasses.find((c) => c.id === character.classId) : undefined),
    [character, allClasses]
  );

  const classSubclasses = useMemo(
    () => (character ? allSubclasses.filter((sc) => sc.classId === character.classId) : []),
    [character, allSubclasses]
  );

  if (!character) return null;

  const nextLevel = Math.min(20, character.level + 1);
  const currentStats = computeCharacterStats(
    character,
    allClasses,
    allSpecies,
    allFeats,
    allSubclasses,
    allSpells
  );
  const hitDie = cls?.hitDie ?? 8;
  const avgDie = getAverageHpGain(hitDie);
  const conMod = currentStats.abilities.con.mod;

  const asiLevels = cls?.asiLevels ?? [4, 8, 12, 16, 19];
  const isAsiLevel = asiLevels.includes(nextLevel);

  // Paso guiado/obligatorio de subclase al alcanzar nivel 3 (o si aún no tiene subclase en nivel >= 3)
  const needsSubclassSelection =
    nextLevel >= 3 && !character.subclassId && classSubclasses.length > 0;
  const effectiveSubclassId = character.subclassId || chosenSubclassId;
  const activeSubclassForNext = allSubclasses.find((sc) => sc.id === effectiveSubclassId) ?? null;

  const unlockedFeatures = (cls?.features ?? []).filter((f) => f.level === nextLevel);
  const unlockedSubclassFeatures = activeSubclassForNext?.featuresByLevel[nextLevel] ?? [];
  const unlockedSubclassSpells = (activeSubclassForNext?.alwaysPreparedSpells?.[nextLevel] ?? []).map(
    (ref) => resolveSpellFromCatalog(ref, allSpells)?.name ?? ref
  );

  const speciesDef = allSpecies.find((s) => s.id === character.speciesId);
  const activeLineage =
    speciesDef?.lineages && character.lineageId
      ? speciesDef.lineages.find((l) => l.id === character.lineageId) ?? null
      : null;
  const unlockedLineageSpells = (activeLineage?.innateSpells ?? [])
    .filter((g) => g.unlockLevel === nextLevel)
    .map((g) => resolveSpellFromCatalog(g.spellNameOrId, allSpells)?.name ?? g.spellNameOrId);

  const selectableFeats = allFeats.filter((f) => f.id !== 'mejora-caracteristica');
  const chosenFeatDef = selectableFeats.find((f) => f.id === selectedFeatId);

  const rawDieForLevel = hpMode === 'average' ? avgDie : rolledDie;
  const hpGainPreview = Math.max(1, rawDieForLevel + conMod);

  const handleRollHitDie = () => {
    const val = Math.floor(Math.random() * hitDie) + 1;
    setRolledDie(val);
    setHasRolled(true);
    setHpMode('roll');
  };

  const handleFinish = () => {
    const nextHpRolls = [...character.hpRolls];
    while (nextHpRolls.length < character.level) {
      nextHpRolls.push(nextHpRolls.length === 0 ? hitDie : avgDie);
    }
    nextHpRolls[nextLevel - 1] = rawDieForLevel;

    const nextAsiBonuses = { ...character.asiBonuses };
    const nextSelectedFeats: SelectedFeat[] = [...character.selectedFeats];

    if (isAsiLevel) {
      if (asiType === 'asi') {
        nextAsiBonuses[asiFirst] = (nextAsiBonuses[asiFirst] ?? 0) + 1;
        nextAsiBonuses[asiSecond] = (nextAsiBonuses[asiSecond] ?? 0) + 1;
      } else if (selectedFeatId) {
        const featEntry: SelectedFeat = {
          id: generateId('sfeat'),
          featId: selectedFeatId,
          source: 'nivel',
          levelAcquired: nextLevel,
        };
        if (chosenFeatDef?.abilityIncreaseChoices?.length) {
          const validChoice = chosenFeatDef.abilityIncreaseChoices.includes(featAbilityChoice)
            ? featAbilityChoice
            : chosenFeatDef.abilityIncreaseChoices[0];
          featEntry.abilityBonuses = {
            [validChoice]: chosenFeatDef.abilityIncreaseAmount ?? 1,
          };
          if (chosenFeatDef.id === 'resistente') {
            featEntry.saveProficiencyChoice = validChoice;
          }
        }
        nextSelectedFeats.push(featEntry);
      }
    }

    const draftChar: Character = {
      ...character,
      level: nextLevel,
      subclassId: activeSubclassForNext?.id ?? character.subclassId,
      subclassName: activeSubclassForNext?.name ?? character.subclassName,
      hpRolls: nextHpRolls,
      asiBonuses: nextAsiBonuses,
      selectedFeats: nextSelectedFeats,
    };

    const newStats = computeCharacterStats(
      draftChar,
      allClasses,
      allSpecies,
      allFeats,
      allSubclasses,
      allSpells
    );
    const deltaMax = Math.max(1, newStats.hpMax - currentStats.hpMax);

    onConfirm({
      ...draftChar,
      hpCurrent: Math.min(newStats.hpMax, character.hpCurrent + deltaMax),
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <Modal
      open={Boolean(character)}
      onClose={onClose}
      title={`Subir a Nivel ${nextLevel}`}
      subtitle={`${character.name} · ${character.className}`}
    >
      <div className="space-y-4">
        {/* Paso 1: Aumento de PG */}
        <section className="sheet-box-thin p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="sheet-label text-ink">1. Aumento de Puntos de Golpe (1d{hitDie})</h3>
            <span className="font-mono text-xs font-bold text-crimson">
              +{hpGainPreview} PG (+ bonos pasivos)
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setHpMode('average')}
              className={`min-h-[44px] px-3 py-2 border-2 text-xs font-bold ${
                hpMode === 'average' ? 'bg-ink text-white border-ink' : 'bg-paper-pure border-ink'
              }`}
            >
              Media ({avgDie} {formatSigned(conMod)} CON)
            </button>
            <button
              type="button"
              onClick={handleRollHitDie}
              className={`min-h-[44px] px-3 py-2 border-2 text-xs font-bold flex items-center justify-center gap-1.5 ${
                hpMode === 'roll' ? 'bg-crimson text-white border-ink' : 'bg-paper-pure border-ink'
              }`}
            >
              <Dices className="w-4 h-4" />
              <span>{hasRolled ? `Tirada: ${rolledDie}` : `Tirar 1d${hitDie}`}</span>
            </button>
          </div>

          {hpMode === 'roll' && (
            <div className="flex items-center justify-between gap-2 text-xs pt-1">
              <label htmlFor="manual-hp-roll">Resultado del dado (1-{hitDie}):</label>
              <input
                id="manual-hp-roll"
                type="number"
                min={1}
                max={hitDie}
                value={rolledDie}
                onChange={(e) => setRolledDie(Math.max(1, Math.min(hitDie, Number(e.target.value) || 1)))}
                className="w-20 min-h-[40px] border-2 border-ink bg-paper-pure text-center font-mono font-bold"
              />
            </div>
          )}
        </section>

        {/* Paso de Subclase (Obligatorio en Nivel 3 según Reglas D&D 2024) */}
        {needsSubclassSelection && (
          <section className="sheet-box-thin p-3 space-y-2.5 border-2 border-crimson bg-crimson-soft/40">
            <div className="flex items-center justify-between gap-2">
              <h3 className="sheet-label text-crimson flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                Elegir Subclase de {character.className} (Nivel 3)
              </h3>
              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 bg-crimson text-white">
                Obligatorio
              </span>
            </div>

            <select
              className="paper-select text-sm"
              value={chosenSubclassId}
              onChange={(e) => setChosenSubclassId(e.target.value)}
            >
              <option value="">-- Selecciona tu subclase --</option>
              {classSubclasses.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.name}
                  {sc.isHomebrew ? ' [Forja]' : ''}
                </option>
              ))}
            </select>

            {activeSubclassForNext && (
              <div className="bg-paper-pure p-2.5 border border-ink text-xs space-y-1.5">
                <p className="text-ink-secondary">{activeSubclassForNext.description}</p>
                {unlockedSubclassFeatures.map((f, idx) => (
                  <div key={idx} className="border-l-2 border-crimson pl-2">
                    <p className="font-bold">{f.name}</p>
                    <p className="text-ink-secondary">{f.description}</p>
                  </div>
                ))}
                {unlockedSubclassSpells.length > 0 && (
                  <p className="pt-1 border-t border-ink-rule">
                    <strong className="text-crimson">Siempre preparados:</strong>{' '}
                    {unlockedSubclassSpells.join(', ')}
                  </p>
                )}
              </div>
            )}
          </section>
        )}

        {/* Nuevos rasgos de Subclase en niveles superiores */}
        {!needsSubclassSelection &&
          activeSubclassForNext &&
          (unlockedSubclassFeatures.length > 0 || unlockedSubclassSpells.length > 0) && (
            <section className="sheet-box-thin p-3 space-y-2 border-crimson">
              <h3 className="sheet-label text-crimson">
                Rasgos de Subclase · {activeSubclassForNext.name} (Nivel {nextLevel})
              </h3>
              {unlockedSubclassFeatures.map((f, idx) => (
                <div key={idx} className="border-l-2 border-crimson pl-2.5">
                  <p className="font-bold text-sm">{f.name}</p>
                  <p className="text-xs text-ink-secondary">{f.description}</p>
                </div>
              ))}
              {unlockedSubclassSpells.length > 0 && (
                <p className="text-xs bg-paper p-2 border border-ink-rule">
                  <strong className="text-crimson">Conjuros siempre preparados desbloqueados:</strong>{' '}
                  {unlockedSubclassSpells.join(', ')}
                </p>
              )}
            </section>
          )}

        {/* Conjuros Innatos de Linaje desbloqueados en este nivel (ej. Nivel 3 y 5) */}
        {activeLineage && unlockedLineageSpells.length > 0 && (
          <section className="sheet-box-thin p-3 space-y-1.5 border-ink bg-paper">
            <h3 className="sheet-label text-ink">
              Linaje {activeLineage.name} · Conjuro Innato Desbloqueado
            </h3>
            <p className="text-xs">
              Al alcanzar el nivel {nextLevel}, se añade automáticamente a tu Grimorio:{' '}
              <strong className="text-crimson">{unlockedLineageSpells.join(', ')}</strong> (Innato).
            </p>
          </section>
        )}

        {/* Paso 2: Nuevos rasgos de clase */}
        <section className="sheet-box-thin p-3 space-y-2">
          <h3 className="sheet-label text-ink">2. Nuevos Rasgos de Clase (Nivel {nextLevel})</h3>
          {unlockedFeatures.length === 0 ? (
            <p className="text-xs text-ink-secondary">
              Esta clase mejora sus recursos (espacios de conjuro / dados de golpe / competencia) en este nivel.
            </p>
          ) : (
            <div className="space-y-2">
              {unlockedFeatures.map((f, i) => (
                <div key={i} className="border-l-2 border-crimson pl-2.5">
                  <p className="font-bold text-sm">{f.name}</p>
                  <p className="text-xs text-ink-secondary">{f.description}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Paso 3: ASI / Dote si corresponde */}
        {isAsiLevel && (
          <section className="sheet-box-thin p-3 space-y-3 border-crimson">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-crimson" />
              <h3 className="sheet-label text-crimson">3. Mejora de Característica o Dote</h3>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAsiType('asi')}
                className={`min-h-[44px] border-2 text-xs font-bold ${
                  asiType === 'asi' ? 'bg-ink text-white border-ink' : 'bg-paper-pure border-ink'
                }`}
              >
                +2 Atributos (ASI)
              </button>
              <button
                type="button"
                onClick={() => setAsiType('feat')}
                className={`min-h-[44px] border-2 text-xs font-bold ${
                  asiType === 'feat' ? 'bg-ink text-white border-ink' : 'bg-paper-pure border-ink'
                }`}
              >
                Elegir Dote
              </button>
            </div>

            {asiType === 'asi' ? (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold block mb-1">Primer +1</label>
                  <select
                    className="paper-select text-sm"
                    value={asiFirst}
                    onChange={(e) => setAsiFirst(e.target.value as AbilityKey)}
                  >
                    {ABILITY_KEYS.map((k) => (
                      <option key={k} value={k}>
                        {ABILITY_LABELS[k].name} ({currentStats.abilities[k].score})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold block mb-1">Segundo +1</label>
                  <select
                    className="paper-select text-sm"
                    value={asiSecond}
                    onChange={(e) => setAsiSecond(e.target.value as AbilityKey)}
                  >
                    {ABILITY_KEYS.map((k) => (
                      <option key={k} value={k}>
                        {ABILITY_LABELS[k].name} ({currentStats.abilities[k].score})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <select
                  className="paper-select text-sm"
                  value={selectedFeatId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedFeatId(id);
                    const found = selectableFeats.find((f) => f.id === id);
                    if (found?.abilityIncreaseChoices?.length) {
                      setFeatAbilityChoice(found.abilityIncreaseChoices[0]);
                    }
                  }}
                >
                  <option value="">-- Selecciona una dote --</option>
                  {selectableFeats.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.category === 'origen' ? 'Origen' : 'General'})
                      {f.isHomebrew ? ' [Forja]' : ''}
                    </option>
                  ))}
                </select>

                {chosenFeatDef && (
                  <p className="text-xs text-ink-secondary bg-paper p-2 border border-ink-rule">
                    {chosenFeatDef.description}
                  </p>
                )}

                {chosenFeatDef?.abilityIncreaseChoices && chosenFeatDef.abilityIncreaseChoices.length > 0 && (
                  <div>
                    <label className="text-[11px] font-bold block mb-1">
                      Atributo +{chosenFeatDef.abilityIncreaseAmount ?? 1} de la dote
                    </label>
                    <select
                      className="paper-select text-sm"
                      value={featAbilityChoice}
                      onChange={(e) => setFeatAbilityChoice(e.target.value as AbilityKey)}
                    >
                      {chosenFeatDef.abilityIncreaseChoices.map((k) => (
                        <option key={k} value={k}>
                          {ABILITY_LABELS[k].name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        <div className="flex gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-paper flex-1">
            Cancelar
          </button>
          <button
            type="button"
            disabled={
              (needsSubclassSelection && !chosenSubclassId) ||
              (isAsiLevel && asiType === 'feat' && !selectedFeatId)
            }
            onClick={handleFinish}
            className="btn-primary flex-1"
          >
            <ArrowUpCircle className="w-5 h-5" />
            <span>Confirmar Nivel {nextLevel}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
