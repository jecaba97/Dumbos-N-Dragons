import React, { useState } from 'react';
import { Dices, Sparkles, Trash2, Volume2, VolumeX } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { Character, DiceRollEntry, RollMode } from '../types/dnd';
import { Modal } from './ui/Modal';

const QUICK_DICE = [4, 6, 8, 10, 12, 20, 100] as const;

interface DiceRollerProps {
  character?: Character;
}

function isD20CheckEntry(entry: DiceRollEntry): boolean {
  return /^(?:1?d20|2d20k[hl]1)(?:[+-]\d+)?$/i.test(entry.formula.trim());
}

export const DiceRoller: React.FC<DiceRollerProps> = ({ character }) => {
  const {
    rollMode,
    setRollMode,
    rollHistory,
    clearRollHistory,
    performD20Roll,
    performFormulaRoll,
    updateCharacter,
    soundMuted,
    toggleSoundMuted,
    rollerOpen,
    setRollerOpen,
  } = useAppStore();

  const handleUseHeroicInspiration = (entry: DiceRollEntry) => {
    if (!character || !character.heroicInspiration) return;
    updateCharacter({
      ...character,
      heroicInspiration: false,
    });
    const baseLabel = entry.label.replace(/\s*\(Inspiración Heroica\)$/i, '').trim();
    const nextFollowUp = entry.followUpDamage
      ? {
          label: entry.followUpDamage.label,
          formula: entry.followUpDamage.formula,
          damageType: entry.followUpDamage.damageType,
          isRangedWeapon: entry.followUpDamage.isRangedWeapon,
        }
      : undefined;
    performD20Roll(`${baseLabel} (Inspiración Heroica)`, entry.modifier, 'normal', nextFollowUp);
  };

  const [formula, setFormula] = useState('1d20+5');
  const [error, setError] = useState<string | null>(null);

  const handleQuickDie = (sides: number) => {
    setError(null);
    if (sides === 20) {
      performD20Roll('Tirada d20', 0);
    } else {
      performFormulaRoll(`1d${sides}`, `Tirada d${sides}`, 'normal');
    }
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formula.trim()) return;
    try {
      setError(null);
      performFormulaRoll(formula, `Fórmula (${formula.trim()})`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fórmula inválida');
    }
  };

  return (
    <>
      {/* Botón flotante discreto en rojo intenso */}
      <button
        type="button"
        onClick={() => setRollerOpen(true)}
        aria-label="Abrir lanzador de dados"
        className="fixed right-4 bottom-[80px] z-30 w-14 h-14 bg-crimson text-white border-2 border-ink shadow-ink flex flex-col items-center justify-center active:translate-y-[1px] active:bg-crimson-dark"
      >
        <Dices className="w-6 h-6" />
        {rollMode !== 'normal' && (
          <span className="text-[9px] font-mono font-bold uppercase leading-none mt-0.5">
            {rollMode === 'ventaja' ? 'VEN' : 'DES'}
          </span>
        )}
      </button>

      {/* Bottom Sheet del lanzador */}
      <Modal
        open={rollerOpen}
        onClose={() => setRollerOpen(false)}
        title="Lanzador de Dados"
        subtitle="Aplica Ventaja / Desventaja también a las tiradas de la ficha"
        variant="sheet"
      >
        <div className="space-y-4 pb-2">
          {/* Interruptor persistente de Sonido / Silencio */}
          <div className="flex items-center justify-between gap-2 border-2 border-ink bg-paper p-2.5">
            <div className="min-w-0">
              <span className="sheet-label text-ink block">Efectos de Sonido</span>
              <span className="text-[11px] text-ink-secondary">
                {soundMuted ? 'Silenciado (se guarda en este dispositivo)' : 'Activos para d20 y daño por tipo'}
              </span>
            </div>
            <button
              type="button"
              onClick={toggleSoundMuted}
              aria-pressed={!soundMuted}
              className={`min-h-[40px] px-3 border-2 border-ink text-xs font-bold uppercase tracking-wide flex items-center gap-1.5 shrink-0 ${
                soundMuted
                  ? 'bg-paper-pure text-ink-muted hover:bg-paper-muted'
                  : 'bg-ink text-white hover:bg-ink-secondary'
              }`}
            >
              {soundMuted ? (
                <>
                  <VolumeX className="w-4 h-4" />
                  <span>Silencio</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4 text-crimson" />
                  <span>Sonido</span>
                </>
              )}
            </button>
          </div>

          {/* Selector Desventaja / Normal / Ventaja */}
          <div>
            <span className="sheet-label block mb-1.5">Modo de Tirada d20</span>
            <div className="grid grid-cols-3 border-2 border-ink">
              {(
                [
                  { id: 'desventaja', label: 'Desventaja' },
                  { id: 'normal', label: 'Normal' },
                  { id: 'ventaja', label: 'Ventaja' },
                ] as { id: RollMode; label: string }[]
              ).map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setRollMode(m.id)}
                  className={`min-h-[44px] text-xs font-bold uppercase tracking-wide ${
                    idx > 0 ? 'border-l border-ink' : ''
                  } ${
                    rollMode === m.id
                      ? m.id === 'normal'
                        ? 'bg-ink text-white'
                        : 'bg-crimson text-white'
                      : 'bg-paper-pure text-ink hover:bg-paper-muted'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dados rápidos */}
          <div>
            <span className="sheet-label block mb-1.5">Tirada Rápida</span>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {QUICK_DICE.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleQuickDie(d)}
                  className={`min-h-[46px] border-2 border-ink font-mono font-bold text-sm active:translate-y-[1px] ${
                    d === 20
                      ? 'bg-crimson text-white hover:bg-crimson-dark'
                      : 'bg-paper-pure text-ink hover:bg-paper-muted'
                  }`}
                >
                  d{d}
                </button>
              ))}
            </div>
          </div>

          {/* Fórmula libre */}
          <form onSubmit={handleCustomSubmit} className="space-y-1.5">
            <label htmlFor="dice-formula-input" className="sheet-label block">
              Fórmula Libre (ej. 2d6+4, 1d20+7, 4d6kh3)
            </label>
            <div className="flex gap-2">
              <input
                id="dice-formula-input"
                type="text"
                value={formula}
                onChange={(e) => setFormula(e.target.value)}
                placeholder="2d6+3"
                className="paper-input font-mono flex-1"
              />
              <button type="submit" className="btn-primary shrink-0 px-5">
                Tirar
              </button>
            </div>
            {error && <p className="text-xs font-bold text-crimson">{error}</p>}
          </form>

          {/* Historial de sesión */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between border-b-2 border-ink pb-1">
              <span className="sheet-label text-ink">Historial de Sesión ({rollHistory.length})</span>
              {rollHistory.length > 0 && (
                <button
                  type="button"
                  onClick={clearRollHistory}
                  className="inline-flex items-center gap-1 text-xs font-bold text-crimson hover:underline min-h-[32px]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Limpiar
                </button>
              )}
            </div>

            {rollHistory.length === 0 ? (
              <p className="text-xs text-ink-secondary py-4 text-center">
                Aún no hay tiradas en esta sesión. Pulsa cualquier dado o atributo en la ficha.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto px-2 py-2">
                {rollHistory.map((item, idx) => {
                  const isD20 = isD20CheckEntry(item);
                  const isLatest = idx === 0;
                  const isCritD20 = isD20 && item.isCrit;
                  const isFumbleD20 = isD20 && item.isFumble;
                  const isCritDmg = Boolean(item.isCriticalDamage);
                  const canRerollWithInspiration =
                    isLatest && Boolean(character?.heroicInspiration) && isD20;
                  const feedbackAnimClass = isLatest
                    ? isCritD20
                      ? 'animate-dnd-crit'
                      : isFumbleD20
                        ? 'animate-dnd-fumble'
                        : ''
                    : '';

                  const cardBorderClass = isCritD20 || isCritDmg
                    ? 'border-[3px] border-solid'
                    : isFumbleD20
                      ? 'border-[3px] border-dashed'
                      : 'border-2 border-ink bg-paper-pure';

                  const cardStyle: React.CSSProperties | undefined = isCritD20 || isCritDmg
                    ? {
                        borderColor: 'var(--theme-accent)',
                        backgroundColor: 'color-mix(in srgb, var(--theme-accent) 14%, var(--theme-surface))',
                      }
                    : isFumbleD20
                      ? {
                          borderColor: 'var(--theme-ink)',
                          backgroundColor: 'var(--theme-subtle)',
                        }
                      : undefined;

                  return (
                    <div
                      key={item.id}
                      style={cardStyle}
                      className={`p-2.5 space-y-2 ${cardBorderClass} ${feedbackAnimClass}`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-xs">{item.label}</span>
                            {isCritD20 && (
                              <span
                                className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 leading-none"
                                style={{
                                  backgroundColor: 'var(--theme-accent)',
                                  color: 'var(--theme-accent-fg)',
                                }}
                              >
                                ★ CRÍTICO
                              </span>
                            )}
                            {isCritDmg && (
                              <span
                                className="text-[10px] font-bold uppercase px-1.5 py-0.5 leading-none"
                                style={{
                                  backgroundColor: 'var(--theme-accent)',
                                  color: 'var(--theme-accent-fg)',
                                }}
                              >
                                Daño Crítico
                              </span>
                            )}
                            {isFumbleD20 && (
                              <span
                                className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 leading-none"
                                style={{
                                  backgroundColor: 'var(--theme-ink)',
                                  color: 'var(--theme-surface)',
                                }}
                              >
                                ✕ PIFIA
                              </span>
                            )}
                          </div>
                          <p className="font-mono text-xs text-ink-secondary break-all mt-0.5">
                            {item.breakdown}
                          </p>
                        </div>
                        <span
                          className="font-mono font-bold text-xl px-2.5 py-1 border-2 shrink-0 num"
                          style={
                            isCritD20 || isCritDmg
                              ? {
                                  backgroundColor: 'var(--theme-accent)',
                                  color: 'var(--theme-accent-fg)',
                                  borderColor: 'var(--theme-border)',
                                }
                              : isFumbleD20
                                ? {
                                    backgroundColor: 'var(--theme-ink)',
                                    color: 'var(--theme-surface)',
                                    borderColor: 'var(--theme-ink)',
                                  }
                                : {
                                    backgroundColor: 'var(--theme-bg)',
                                    color: 'var(--theme-ink)',
                                    borderColor: 'var(--theme-border)',
                                  }
                          }
                        >
                          {item.total}
                        </span>
                      </div>

                      {canRerollWithInspiration && (
                        <button
                          type="button"
                          onClick={() => handleUseHeroicInspiration(item)}
                          className="w-full min-h-[38px] px-2.5 py-1 border-2 border-ink bg-crimson text-white text-xs font-bold uppercase tracking-wide flex items-center justify-center gap-1.5 hover:bg-crimson-dark active:translate-y-[1px]"
                        >
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>Usar Inspiración Heroica (Repetir d20)</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
};
