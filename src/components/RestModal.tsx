import React, { useState } from 'react';
import { Dices, Moon, Sun } from 'lucide-react';
import { applyLongRest, applyShortRest, formatSigned } from '../engine/rules';
import type { Character, DerivedCharacterStats } from '../types/dnd';
import { Modal } from './ui/Modal';

interface RestModalProps {
  open: boolean;
  onClose: () => void;
  character: Character;
  stats: DerivedCharacterStats;
  onApply: (updated: Character) => void;
}

export const RestModal: React.FC<RestModalProps> = ({
  open,
  onClose,
  character,
  stats,
  onApply,
}) => {
  const [diceToSpend, setDiceToSpend] = useState(1);
  const [lastHealRoll, setLastHealRoll] = useState<{ rolls: number[]; total: number } | null>(null);

  const conMod = stats.abilities.con.mod;
  const maxSpendable = stats.hitDiceRemaining;
  const classResources = character.classResources ?? [];
  const shortRestResources = classResources.filter((r) => r.recharge === 'short');
  const longRestResources = classResources.filter(
    (r) => r.recharge === 'short' || r.recharge === 'long'
  );

  const handleShortRestRoll = () => {
    const count = Math.min(maxSpendable, Math.max(0, diceToSpend));
    const rolls: number[] = [];
    let total = 0;
    for (let i = 0; i < count; i++) {
      const r = Math.floor(Math.random() * stats.hitDie) + 1;
      rolls.push(r);
      total += Math.max(1, r + conMod);
    }
    setLastHealRoll({ rolls, total });
    onApply(applyShortRest(character, stats, count, total));
  };

  const handleLongRest = () => {
    setLastHealRoll(null);
    onApply(applyLongRest(character, stats));
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        setLastHealRoll(null);
        onClose();
      }}
      title="Descanso (Reglas 2024)"
      subtitle={`${character.name} · PG ${character.hpCurrent}/${stats.hpMax}`}
    >
      <div className="space-y-4">
        {/* Descanso Corto */}
        <section className="sheet-box-thin p-3.5 space-y-3">
          <div className="flex items-center gap-2">
            <Sun className="w-5 h-5 text-crimson" />
            <div>
              <h3 className="sheet-title text-base">Descanso Corto (1 hora)</h3>
              <p className="text-xs text-ink-secondary">
                Gasta Dados de Golpe (1d{stats.hitDie} {formatSigned(conMod)} CON cada uno).
                {stats.spellcastingType === 'pact' && ' Recupera tus espacios de Magia de Pacto.'}
                {shortRestResources.length > 0 && (
                  <>
                    {' '}
                    Recarga:{' '}
                    <strong>{shortRestResources.map((r) => r.name).join(', ')}</strong>.
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 bg-paper p-2.5 border border-ink-rule text-xs">
            <span>Dados disponibles:</span>
            <strong className="font-mono text-sm">
              {stats.hitDiceRemaining} / {stats.hitDiceTotal} (d{stats.hitDie})
            </strong>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-bold shrink-0">Dados a gastar:</label>
            <div className="flex items-center gap-1 ml-auto">
              <button
                type="button"
                disabled={diceToSpend <= 0}
                onClick={() => setDiceToSpend((d) => Math.max(0, d - 1))}
                className="btn-paper-thin w-[44px] px-0 font-mono"
              >
                -
              </button>
              <span className="w-10 text-center font-mono font-bold text-base num">
                {Math.min(diceToSpend, maxSpendable)}
              </span>
              <button
                type="button"
                disabled={diceToSpend >= maxSpendable}
                onClick={() => setDiceToSpend((d) => Math.min(maxSpendable, d + 1))}
                className="btn-paper-thin w-[44px] px-0 font-mono"
              >
                +
              </button>
            </div>
          </div>

          {lastHealRoll && (
            <div className="p-2.5 border-2 border-ink bg-paper-muted text-xs font-mono">
              Tirada: [{lastHealRoll.rolls.join(', ')}] → Curados{' '}
              <strong className="text-crimson">+{lastHealRoll.total} PG</strong>
            </div>
          )}

          <button
            type="button"
            onClick={handleShortRestRoll}
            className="btn-paper w-full"
          >
            <Dices className="w-4 h-4 text-crimson" />
            <span>
              {maxSpendable > 0 && diceToSpend > 0
                ? `Hacer Descanso Corto (gastar ${Math.min(diceToSpend, maxSpendable)}d${stats.hitDie})`
                : 'Hacer Descanso Corto (sin gastar dados)'}
            </span>
          </button>
        </section>

        {/* Descanso Largo */}
        <section className="sheet-box-thin p-3.5 space-y-3 border-ink">
          <div className="flex items-center gap-2">
            <Moon className="w-5 h-5" />
            <div>
              <h3 className="sheet-title text-base">Descanso Largo (8 horas)</h3>
              <p className="text-xs text-ink-secondary">
                Restaura todos los PG ({stats.hpMax}), <strong>todos los Dados de Golpe (regla 2024)</strong>,
                todos los espacios de conjuro y reinicia salvaciones contra muerte.
                {longRestResources.length > 0 && (
                  <>
                    {' '}
                    Recarga:{' '}
                    <strong>{longRestResources.map((r) => r.name).join(', ')}</strong>.
                  </>
                )}
                {(character.exhaustionLevel ?? 0) > 0 && ' Reduce 1 nivel de Agotamiento.'}
                {character.speciesId === 'humano' && ' Además activa Inspiración Heroica (Ingenioso).'}
              </p>
            </div>
          </div>

          <button type="button" onClick={handleLongRest} className="btn-primary w-full">
            <Moon className="w-4 h-4" />
            <span>Completar Descanso Largo</span>
          </button>
        </section>
      </div>
    </Modal>
  );
};
