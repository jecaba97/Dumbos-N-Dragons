import React from 'react';
import { Dices, Eye, ShieldCheck } from 'lucide-react';
import { ABILITY_KEYS, ABILITY_LABELS, SKILLS_LIST } from '../../data/constants';
import { formatSigned } from '../../engine/rules';
import { useAppStore } from '../../store/useAppStore';
import type { AbilityKey, Character, DerivedCharacterStats, ProficiencyLevel, SkillKey } from '../../types/dnd';

interface TabFichaProps {
  character: Character;
  stats: DerivedCharacterStats;
  mode: 'play' | 'edit';
  onChange: (updated: Character) => void;
}

const PROF_CYCLE: ProficiencyLevel[] = ['none', 'proficient', 'expertise', 'half'];
const PROF_LABELS: Record<ProficiencyLevel, { badge: string; title: string }> = {
  none: { badge: '○', title: 'Sin competencia' },
  half: { badge: '◐', title: 'Media competencia' },
  proficient: { badge: '●', title: 'Competente' },
  expertise: { badge: '★', title: 'Pericia (2×BC)' },
};

export const TabFicha: React.FC<TabFichaProps> = ({ character, stats, mode, onChange }) => {
  const { performD20Roll } = useAppStore();
  const isPlay = mode === 'play';

  const updateAbilityField = (
    field: 'baseAbilities' | 'backgroundBonuses' | 'asiBonuses' | 'miscAbilityBonuses',
    key: AbilityKey,
    val: number
  ) => {
    onChange({
      ...character,
      [field]: {
        ...character[field],
        [key]: val,
      },
    });
  };

  const toggleSaveProf = (key: AbilityKey) => {
    if (isPlay) return;
    onChange({
      ...character,
      savingThrowProficiencies: {
        ...character.savingThrowProficiencies,
        [key]: !character.savingThrowProficiencies[key],
      },
    });
  };

  const cycleSkillProf = (key: SkillKey) => {
    if (isPlay) return;
    const current = character.skillProficiencies[key] ?? 'none';
    const next = PROF_CYCLE[(PROF_CYCLE.indexOf(current) + 1) % PROF_CYCLE.length];
    onChange({
      ...character,
      skillProficiencies: {
        ...character.skillProficiencies,
        [key]: next,
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Barra superior: Competencia y Percepción Pasiva */}
      <div className="grid grid-cols-2 gap-3">
        <div className="sheet-box p-3 flex items-center justify-between">
          <div>
            <span className="sheet-label block">Competencia</span>
            <span className="text-[11px] text-ink-muted">Nivel {character.level}</span>
          </div>
          <span className="font-mono font-bold text-2xl text-crimson num">
            +{stats.proficiencyBonus}
          </span>
        </div>

        <div className="sheet-box p-3 flex items-center justify-between">
          <div>
            <span className="sheet-label block">Perc. Pasiva</span>
            <span className="text-[11px] text-ink-muted flex items-center gap-1">
              <Eye className="w-3 h-3" /> 10 + Perc.
            </span>
          </div>
          <span className="font-mono font-bold text-2xl num">{stats.passivePerception}</span>
        </div>
      </div>

      {/* 6 Atributos */}
      <section className="space-y-2">
        <div className="flex items-center justify-between border-b-2 border-ink pb-1">
          <h2 className="sheet-title text-base uppercase tracking-wider">Atributos</h2>
          <span className="text-[11px] text-ink-secondary">
            {isPlay ? 'Pulsa para tirar prueba' : 'Edita base y bonificadores'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {ABILITY_KEYS.map((key) => {
            const info = stats.abilities[key];
            if (isPlay) {
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => performD20Roll(`Prueba de ${ABILITY_LABELS[key].name}`, info.mod)}
                  className="sheet-box p-3 text-center hover:bg-paper-muted active:translate-y-[1px] active:border-crimson transition-colors flex flex-col items-center justify-between min-h-[108px]"
                >
                  <span className="sheet-label text-ink">{ABILITY_LABELS[key].name}</span>
                  <span className="font-mono font-bold text-3xl leading-none my-1 num">
                    {formatSigned(info.mod)}
                  </span>
                  <div className="w-full pt-1.5 border-t border-ink-rule flex items-center justify-between text-xs font-mono">
                    <span className="text-ink-secondary">Val: {info.score}</span>
                    <Dices className="w-3.5 h-3.5 text-crimson" />
                  </div>
                </button>
              );
            }

            return (
              <div key={key} className="sheet-box p-2.5 space-y-2">
                <div className="flex items-center justify-between border-b border-ink pb-1">
                  <span className="sheet-label text-ink">{ABILITY_LABELS[key].short}</span>
                  <span className="font-mono font-bold text-sm num">
                    {info.score} ({formatSigned(info.mod)})
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <label className="block">
                    <span className="text-ink-muted block">Base</span>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={character.baseAbilities[key]}
                      onChange={(e) =>
                        updateAbilityField('baseAbilities', key, Number(e.target.value) || 0)
                      }
                      className="w-full min-h-[36px] border border-ink bg-paper text-center font-mono font-bold"
                    />
                  </label>
                  <label className="block">
                    <span className="text-ink-muted block">Trasf.</span>
                    <input
                      type="number"
                      min={-4}
                      max={6}
                      value={character.backgroundBonuses[key]}
                      onChange={(e) =>
                        updateAbilityField('backgroundBonuses', key, Number(e.target.value) || 0)
                      }
                      className="w-full min-h-[36px] border border-ink bg-paper text-center font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-ink-muted block">Mejora</span>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={character.asiBonuses[key]}
                      onChange={(e) =>
                        updateAbilityField('asiBonuses', key, Number(e.target.value) || 0)
                      }
                      className="w-full min-h-[36px] border border-ink bg-paper text-center font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-ink-muted block">Otros</span>
                    <input
                      type="number"
                      min={-10}
                      max={10}
                      value={character.miscAbilityBonuses[key]}
                      onChange={(e) =>
                        updateAbilityField('miscAbilityBonuses', key, Number(e.target.value) || 0)
                      }
                      className="w-full min-h-[36px] border border-ink bg-paper text-center font-mono"
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tiradas de Salvación */}
      <section className="space-y-2">
        <div className="flex items-center justify-between border-b-2 border-ink pb-1">
          <h2 className="sheet-title text-base uppercase tracking-wider flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-crimson" />
            Tiradas de Salvación
          </h2>
          <span className="text-[11px] text-ink-secondary">
            {isPlay ? 'Pulsa para tirar' : 'Pulsa para marcar competencia'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {ABILITY_KEYS.map((key) => {
            const save = stats.savingThrows[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() =>
                  isPlay
                    ? performD20Roll(`Salvación de ${ABILITY_LABELS[key].name}`, save.total)
                    : toggleSaveProf(key)
                }
                className={`min-h-[46px] px-3 py-2 border-2 flex items-center justify-between gap-2 text-left transition-colors ${
                  save.proficient
                    ? 'border-ink bg-paper-pure'
                    : 'border-ink-rule bg-paper-pure hover:border-ink'
                } active:bg-paper-muted`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className={`w-4 h-4 border border-ink flex items-center justify-center text-[10px] shrink-0 ${
                      save.proficient ? 'bg-crimson text-white border-crimson' : 'bg-paper'
                    }`}
                  >
                    {save.proficient ? '●' : ''}
                  </span>
                  <span className="text-xs font-bold truncate">{ABILITY_LABELS[key].name}</span>
                </span>
                <span
                  className={`font-mono font-bold text-sm shrink-0 num ${
                    save.proficient ? 'text-crimson' : 'text-ink'
                  }`}
                >
                  {formatSigned(save.total)}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 18 Habilidades */}
      <section className="space-y-2">
        <div className="flex items-center justify-between border-b-2 border-ink pb-1">
          <h2 className="sheet-title text-base uppercase tracking-wider">Habilidades (18)</h2>
          <span className="text-[11px] text-ink-secondary">
            {isPlay ? 'Pulsa para tirar' : 'Pulsa para ciclar ○ ● ★ ◐'}
          </span>
        </div>

        <div className="sheet-box divide-y divide-ink-rule">
          {SKILLS_LIST.map((skill) => {
            const sk = stats.skills[skill.key];
            const profMeta = PROF_LABELS[sk.level];
            const isHighlighted = sk.level === 'proficient' || sk.level === 'expertise';

            return (
              <button
                key={skill.key}
                type="button"
                onClick={() =>
                  isPlay
                    ? performD20Roll(skill.name, sk.total)
                    : cycleSkillProf(skill.key)
                }
                className="w-full min-h-[46px] px-3 py-2 flex items-center justify-between gap-3 text-left hover:bg-paper-muted active:bg-crimson-soft transition-colors"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    title={profMeta.title}
                    className={`w-6 h-6 border flex items-center justify-center text-xs font-bold shrink-0 ${
                      sk.level === 'expertise'
                        ? 'bg-crimson text-white border-ink'
                        : sk.level === 'proficient'
                        ? 'bg-ink text-white border-ink'
                        : sk.level === 'half'
                        ? 'bg-paper-muted text-ink border-ink'
                        : 'bg-paper text-ink-muted border-ink-rule'
                    }`}
                  >
                    {profMeta.badge}
                  </span>
                  <div className="min-w-0">
                    <span className={`text-sm block truncate ${isHighlighted ? 'font-bold' : 'font-medium'}`}>
                      {skill.name}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-[11px] text-ink-muted uppercase">
                    {ABILITY_LABELS[skill.ability].short}
                  </span>
                  <span
                    className={`font-mono font-bold text-base w-9 text-right num ${
                      sk.level === 'expertise'
                        ? 'text-crimson'
                        : sk.level === 'proficient'
                        ? 'text-ink'
                        : 'text-ink-secondary'
                    }`}
                  >
                    {formatSigned(sk.total)}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-ink-muted text-center">
          Leyenda: ○ Sin comp. · ● Competente (+BC) · ★ Pericia (+2×BC) · ◐ Media (+½BC)
        </p>
      </section>
    </div>
  );
};
