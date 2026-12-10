import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Eye,
  Focus,
  Info,
  X,
} from 'lucide-react';
import {
  CONDITIONS_2024,
  EXHAUSTION_MAX_LEVEL,
  getExhaustionSummary,
} from '../../data/constants';
import type { Character, ConditionId, DerivedCharacterStats } from '../../types/dnd';

interface ConditionsConcentrationSectionProps {
  character: Character;
  stats: DerivedCharacterStats;
  onChange: (updated: Character) => void;
}

export const ConditionsConcentrationSection: React.FC<ConditionsConcentrationSectionProps> = ({
  character,
  stats,
  onChange,
}) => {
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [inspectedId, setInspectedId] = useState<ConditionId | 'exhaustion' | null>(null);
  const [customConcInput, setCustomConcInput] = useState('');
  const [showConcPicker, setShowConcPicker] = useState(false);

  const activeConditions = character.activeConditions ?? [];
  const exhaustionLevel = character.exhaustionLevel ?? 0;
  const concentrationSpell = character.concentrationSpell ?? null;

  // Conjuros con concentración disponibles en el grimorio y otorgados
  const concentrationSpells = useMemo(() => {
    const names = new Set<string>();
    for (const sp of stats.grantedSpells) {
      if (sp.concentration) names.add(sp.name);
    }
    for (const sp of character.spells) {
      if (sp.concentration) names.add(sp.name);
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [character.spells, stats.grantedSpells]);

  const toggleCondition = (id: ConditionId) => {
    const exists = activeConditions.includes(id);
    const next = exists
      ? activeConditions.filter((c) => c !== id)
      : [...activeConditions, id];

    onChange({
      ...character,
      activeConditions: next,
    });

    if (!exists) {
      setInspectedId(id);
    } else if (inspectedId === id) {
      setInspectedId(null);
    }
  };

  const setExhaustion = (nextLevel: number) => {
    const clamped = Math.max(0, Math.min(EXHAUSTION_MAX_LEVEL, nextLevel));
    onChange({
      ...character,
      exhaustionLevel: clamped,
    });
    if (clamped > 0) {
      setInspectedId('exhaustion');
    } else if (inspectedId === 'exhaustion') {
      setInspectedId(null);
    }
  };

  const clearAllConditions = () => {
    onChange({
      ...character,
      activeConditions: [],
      exhaustionLevel: 0,
    });
    setInspectedId(null);
  };

  const setConcentration = (name: string | null) => {
    const cleaned = name?.trim() || null;
    onChange({
      ...character,
      concentrationSpell: cleaned,
    });
    setShowConcPicker(false);
    setCustomConcInput('');
  };

  const inspectedCondition =
    inspectedId && inspectedId !== 'exhaustion'
      ? CONDITIONS_2024.find((c) => c.id === inspectedId) ?? null
      : null;

  const totalActiveCount = activeConditions.length + (exhaustionLevel > 0 ? 1 : 0);

  return (
    <section className="sheet-box p-3.5 space-y-3">
      {/* Cabecera: Estados 2024 + Concentración */}
      <div className="flex items-center justify-between gap-2 border-b border-ink pb-2">
        <div className="flex items-center gap-2 min-w-0">
          <AlertTriangle className="w-4 h-4 text-crimson shrink-0" />
          <h2 className="sheet-title text-base uppercase tracking-wider truncate">
            Estados y Concentración
          </h2>
          {totalActiveCount > 0 && (
            <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 bg-crimson text-white border border-ink shrink-0">
              {totalActiveCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {totalActiveCount > 0 && (
            <button
              type="button"
              onClick={clearAllConditions}
              className="text-[11px] font-bold text-crimson hover:underline px-1.5 min-h-[36px]"
            >
              Limpiar
            </button>
          )}
          <button
            type="button"
            onClick={() => setSelectorOpen((v) => !v)}
            className="btn-paper-thin text-xs min-h-[36px] py-1 px-2.5"
            aria-expanded={selectorOpen}
          >
            <span>{selectorOpen ? 'Ocultar' : 'Estados'}</span>
            {selectorOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Concentración activa */}
      <div
        className={`p-2.5 border-2 ${
          concentrationSpell
            ? 'border-crimson bg-crimson-soft'
            : 'border-ink bg-paper'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Focus
              className={`w-4 h-4 shrink-0 ${
                concentrationSpell ? 'text-crimson' : 'text-ink-secondary'
              }`}
            />
            <div className="min-w-0">
              <span className="sheet-label block text-[10px]">Concentración</span>
              {concentrationSpell ? (
                <p className="text-sm font-bold text-ink truncate">{concentrationSpell}</p>
              ) : (
                <p className="text-xs text-ink-secondary">Sin conjuro activo</p>
              )}
            </div>
          </div>

          {concentrationSpell ? (
            <button
              type="button"
              onClick={() => setConcentration(null)}
              className="min-h-[38px] px-2.5 border-2 border-ink bg-paper-pure text-xs font-bold text-crimson hover:bg-paper-muted shrink-0"
            >
              Terminar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowConcPicker((v) => !v)}
              className="min-h-[38px] px-2.5 border-2 border-ink bg-paper-pure text-xs font-bold text-ink hover:bg-paper-muted shrink-0"
            >
              {showConcPicker ? 'Cerrar' : 'Activar'}
            </button>
          )}
        </div>

        {!concentrationSpell && showConcPicker && (
          <div className="mt-2.5 pt-2.5 border-t border-ink-rule space-y-2">
            {concentrationSpells.length > 0 && (
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase text-ink-secondary block">
                  Tus conjuros de concentración:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {concentrationSpells.map((spellName) => (
                    <button
                      key={spellName}
                      type="button"
                      onClick={() => setConcentration(spellName)}
                      className="min-h-[36px] px-2.5 py-1 border border-ink bg-paper-pure hover:bg-ink hover:text-white text-xs font-bold transition-colors"
                    >
                      {spellName}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setConcentration(customConcInput.trim() || 'Efecto de concentración');
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                value={customConcInput}
                onChange={(e) => setCustomConcInput(e.target.value)}
                placeholder="Nombre del conjuro o efecto..."
                className="paper-input min-h-[40px] py-1 text-xs flex-1"
              />
              <button type="submit" className="btn-primary min-h-[40px] px-3 text-xs shrink-0">
                Activar
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Chips de estados activos (siempre visibles para consulta rápida) */}
      {(activeConditions.length > 0 || exhaustionLevel > 0) && (
        <div className="flex flex-wrap gap-1.5">
          {activeConditions.map((condId) => {
            const meta = CONDITIONS_2024.find((c) => c.id === condId);
            if (!meta) return null;
            const selected = inspectedId === condId;
            return (
              <button
                key={condId}
                type="button"
                onClick={() => setInspectedId(selected ? null : condId)}
                className={`min-h-[38px] px-2.5 py-1 border-2 text-xs font-bold flex items-center gap-1.5 transition-colors ${
                  selected
                    ? 'bg-ink text-white border-ink'
                    : 'bg-crimson text-white border-ink hover:bg-crimson-dark'
                }`}
              >
                <span>{meta.name}</span>
                <Info className="w-3.5 h-3.5 opacity-90" />
              </button>
            );
          })}

          {exhaustionLevel > 0 && (
            <button
              type="button"
              onClick={() => setInspectedId(inspectedId === 'exhaustion' ? null : 'exhaustion')}
              className={`min-h-[38px] px-2.5 py-1 border-2 text-xs font-bold flex items-center gap-1.5 ${
                inspectedId === 'exhaustion'
                  ? 'bg-ink text-white border-ink'
                  : 'bg-crimson text-white border-ink'
              }`}
            >
              <span>Agotamiento Nv.{exhaustionLevel}</span>
              <span className="font-mono text-[10px] bg-paper-pure text-ink px-1">
                -{exhaustionLevel * 2} d20
              </span>
            </button>
          )}
        </div>
      )}

      {/* Resumen del estado inspeccionado */}
      {inspectedId && (
        <div className="p-3 border-2 border-ink border-l-4 border-l-crimson bg-paper space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-crimson shrink-0" />
              <span className="font-serif font-bold text-sm">
                {inspectedId === 'exhaustion'
                  ? `Agotamiento (Nivel ${exhaustionLevel}/${EXHAUSTION_MAX_LEVEL})`
                  : inspectedCondition?.name}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {inspectedCondition && activeConditions.includes(inspectedCondition.id) && (
                <button
                  type="button"
                  onClick={() => toggleCondition(inspectedCondition.id)}
                  className="text-[11px] font-bold text-crimson border border-crimson px-2 py-0.5 bg-paper-pure"
                >
                  Quitar
                </button>
              )}
              <button
                type="button"
                onClick={() => setInspectedId(null)}
                aria-label="Cerrar resumen de estado"
                className="p-1 text-ink-secondary hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <p className="text-xs text-ink leading-relaxed">
            {inspectedId === 'exhaustion'
              ? getExhaustionSummary(exhaustionLevel)
              : inspectedCondition?.summary}
          </p>
        </div>
      )}

      {/* Selector táctil de los 14 estados + Agotamiento */}
      {selectorOpen && (
        <div className="space-y-3 pt-1 border-t border-ink-rule">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {CONDITIONS_2024.map((cond) => {
              const active = activeConditions.includes(cond.id);
              return (
                <button
                  key={cond.id}
                  type="button"
                  onClick={() => toggleCondition(cond.id)}
                  aria-pressed={active}
                  className={`min-h-[42px] px-2.5 py-1.5 border-2 text-xs font-bold text-left flex items-center justify-between gap-1 transition-colors ${
                    active
                      ? 'bg-crimson text-white border-ink'
                      : 'bg-paper-pure text-ink border-ink hover:bg-paper-muted'
                  }`}
                >
                  <span className="truncate">{cond.name}</span>
                  <span className="font-mono text-[10px] shrink-0">
                    {active ? '✓' : '+'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Niveles de Agotamiento (D&D 2024: 0 a 6) */}
          <div className="p-2.5 border-2 border-ink bg-paper space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  setInspectedId(inspectedId === 'exhaustion' ? null : 'exhaustion')
                }
                className="text-left flex items-center gap-1.5"
              >
                <span className="text-xs font-bold uppercase tracking-wide">
                  Agotamiento (2024)
                </span>
                <Info className="w-3.5 h-3.5 text-crimson" />
              </button>
              <span
                className={`font-mono font-bold text-xs num ${
                  exhaustionLevel > 0 ? 'text-crimson' : 'text-ink-secondary'
                }`}
              >
                Nv. {exhaustionLevel} / {EXHAUSTION_MAX_LEVEL}
                {exhaustionLevel > 0 && exhaustionLevel < 6
                  ? ` (-${exhaustionLevel * 2} d20 · -${exhaustionLevel * 5} pies)`
                  : ''}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={exhaustionLevel <= 0}
                onClick={() => setExhaustion(exhaustionLevel - 1)}
                aria-label="Reducir agotamiento"
                className="w-10 h-10 border-2 border-ink bg-paper-pure font-mono font-bold disabled:opacity-30 shrink-0"
              >
                -
              </button>
              <div className="grid grid-cols-6 gap-1 flex-1">
                {[1, 2, 3, 4, 5, 6].map((lvl) => {
                  const filled = exhaustionLevel >= lvl;
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setExhaustion(exhaustionLevel === lvl ? lvl - 1 : lvl)}
                      aria-label={`Nivel de agotamiento ${lvl}`}
                      className={`h-10 border-2 border-ink font-mono font-bold text-xs transition-colors ${
                        filled
                          ? 'bg-crimson text-white'
                          : 'bg-paper-pure text-ink hover:bg-paper-muted'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                disabled={exhaustionLevel >= EXHAUSTION_MAX_LEVEL}
                onClick={() => setExhaustion(exhaustionLevel + 1)}
                aria-label="Aumentar agotamiento"
                className="w-10 h-10 border-2 border-ink bg-paper-pure font-mono font-bold disabled:opacity-30 shrink-0"
              >
                +
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
