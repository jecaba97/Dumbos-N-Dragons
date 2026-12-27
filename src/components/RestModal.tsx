import React, { useEffect, useState } from 'react';
import {
  Check,
  Dices,
  Heart,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
} from 'lucide-react';
import { applyLongRest, applyShortRest, formatSigned } from '../engine/rules';
import { useAppStore } from '../store/useAppStore';
import type { Character, DerivedCharacterStats } from '../types/dnd';
import { playDiceRollSound } from '../utils/soundEffects';
import { Modal } from './ui/Modal';

interface RestModalProps {
  open: boolean;
  onClose: () => void;
  character: Character;
  stats: DerivedCharacterStats;
  onApply: (updated: Character) => void;
}

type RestTab = 'short' | 'long';

interface HitDieRollEntry {
  id: number;
  raw: number;
  isAverage: boolean;
  healed: number;
}

export const RestModal: React.FC<RestModalProps> = ({
  open,
  onClose,
  character,
  stats,
  onApply,
}) => {
  const { soundMuted } = useAppStore();
  const [activeTab, setActiveTab] = useState<RestTab>('short');
  const [pendingRolls, setPendingRolls] = useState<HitDieRollEntry[]>([]);

  useEffect(() => {
    if (open) {
      setActiveTab('short');
      setPendingRolls([]);
    }
  }, [open]);

  const conMod = stats.abilities.con.mod;
  const avgDie = Math.floor(stats.hitDie / 2) + 1;
  const avgHeal = Math.max(1, avgDie + conMod);

  const pendingDiceSpent = pendingRolls.length;
  const remainingDice = Math.max(0, stats.hitDiceRemaining - pendingDiceSpent);
  const totalRolledHeal = pendingRolls.reduce((sum, entry) => sum + entry.healed, 0);
  const projectedHp = Math.min(stats.hpMax, character.hpCurrent + totalRolledHeal);
  const effectiveHeal = Math.max(0, projectedHp - character.hpCurrent);

  const canSpendDie = remainingDice > 0 && projectedHp < stats.hpMax;

  const classResources = character.classResources ?? [];
  const shortRestResources = classResources.filter((r) => r.recharge === 'short');
  const longRestResources = classResources.filter(
    (r) => r.recharge === 'short' || r.recharge === 'long'
  );

  const isPactCaster = stats.spellcastingType === 'pact' && stats.pactSlotsMax > 0;
  const pactSlotsToRecover = isPactCaster ? character.pactSlotsSpent : 0;

  const totalSpellSlotsSpent = Object.values(character.spellSlotsSpent ?? {}).reduce(
    (sum, n) => sum + (n || 0),
    0
  );
  const hasStandardSlots = Object.values(stats.spellSlotsMax ?? {}).some((n) => n > 0);
  const hpToRecoverLong = Math.max(0, stats.hpMax - character.hpCurrent);
  const hitDiceToRecoverLong = Math.max(0, stats.hitDiceTotal - stats.hitDiceRemaining);
  const exhaustionLevel = character.exhaustionLevel ?? 0;

  const handleClose = () => {
    setPendingRolls([]);
    onClose();
  };

  const handleRollHitDie = () => {
    if (!canSpendDie) return;
    playDiceRollSound(soundMuted);
    const raw = Math.floor(Math.random() * stats.hitDie) + 1;
    const healed = Math.max(1, raw + conMod);
    setPendingRolls((prev) => [
      ...prev,
      { id: prev.length + 1, raw, isAverage: false, healed },
    ]);
  };

  const handleUseAverage = () => {
    if (!canSpendDie) return;
    setPendingRolls((prev) => [
      ...prev,
      { id: prev.length + 1, raw: avgDie, isAverage: true, healed: avgHeal },
    ]);
  };

  const handleResetRolls = () => {
    setPendingRolls([]);
  };

  const handleConfirmShortRest = () => {
    onApply(applyShortRest(character, stats, pendingDiceSpent, effectiveHeal));
    handleClose();
  };

  const handleConfirmLongRest = () => {
    onApply(applyLongRest(character, stats));
    handleClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Descanso (Reglas 2024)"
      subtitle={`${character.name} · PG ${character.hpCurrent}/${stats.hpMax}`}
    >
      <div className="space-y-4">
        {/* Selector de pestaña Descanso Corto / Largo */}
        <div
          className="grid grid-cols-2 border-2 border-ink bg-paper-pure"
          role="tablist"
          aria-label="Tipo de descanso"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'short'}
            onClick={() => setActiveTab('short')}
            className={`min-h-[44px] px-3 py-2 flex items-center justify-center gap-2 text-xs sm:text-sm font-bold border-r border-ink transition-colors ${
              activeTab === 'short'
                ? 'bg-crimson text-white'
                : 'bg-paper-pure text-ink hover:bg-paper-muted'
            }`}
          >
            <Sun className="w-4 h-4 shrink-0" />
            <span>Descanso Corto</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'long'}
            onClick={() => setActiveTab('long')}
            className={`min-h-[44px] px-3 py-2 flex items-center justify-center gap-2 text-xs sm:text-sm font-bold transition-colors ${
              activeTab === 'long'
                ? 'bg-crimson text-white'
                : 'bg-paper-pure text-ink hover:bg-paper-muted'
            }`}
          >
            <Moon className="w-4 h-4 shrink-0" />
            <span>Descanso Largo</span>
          </button>
        </div>

        {/* Pestaña: Descanso Corto */}
        {activeTab === 'short' && (
          <div className="space-y-3" role="tabpanel" aria-label="Descanso Corto">
            <p className="text-xs text-ink-secondary">
              1 hora de reposo. Gasta Dados de Golpe (1d{stats.hitDie}{' '}
              {formatSigned(conMod)} CON, mínimo 1 PG por dado) antes de confirmar.
            </p>

            {/* Indicadores PG y Dados de Golpe */}
            <div className="grid grid-cols-2 gap-2">
              <div className="sheet-box-thin p-2.5 bg-paper">
                <span className="sheet-label block text-[10px]">Puntos de Golpe</span>
                <div className="flex items-baseline gap-1.5 mt-0.5 font-mono num">
                  <Heart className="w-3.5 h-3.5 text-crimson shrink-0 self-center" />
                  <strong className="text-base">{projectedHp}</strong>
                  <span className="text-xs text-ink-muted">/ {stats.hpMax}</span>
                  {effectiveHeal > 0 && (
                    <span className="text-xs font-bold text-crimson ml-auto">
                      +{effectiveHeal}
                    </span>
                  )}
                </div>
              </div>
              <div className="sheet-box-thin p-2.5 bg-paper">
                <span className="sheet-label block text-[10px]">Dados de Golpe</span>
                <div className="flex items-baseline gap-1.5 mt-0.5 font-mono num">
                  <Dices className="w-3.5 h-3.5 text-ink shrink-0 self-center" />
                  <strong className="text-base">{remainingDice}</strong>
                  <span className="text-xs text-ink-muted">
                    / {stats.hitDiceTotal} (d{stats.hitDie})
                  </span>
                </div>
              </div>
            </div>

            {/* Botones interactivos de tirada */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleRollHitDie}
                disabled={!canSpendDie}
                className="btn-paper w-full text-xs sm:text-sm"
              >
                <Dices className="w-4 h-4 text-crimson shrink-0" />
                <span>Tirar 1 Dado de Golpe</span>
              </button>
              <button
                type="button"
                onClick={handleUseAverage}
                disabled={!canSpendDie}
                className="btn-paper-thin w-full text-xs sm:text-sm"
              >
                <span>Usar media (+{avgHeal} PG)</span>
              </button>
            </div>

            {!canSpendDie && (
              <p className="text-[11px] text-ink-muted text-center">
                {projectedHp >= stats.hpMax
                  ? 'PG al máximo: no necesitas gastar más Dados de Golpe.'
                  : 'No te quedan Dados de Golpe disponibles.'}
              </p>
            )}

            {/* Desglose de tiradas acumuladas en esta sesión */}
            {pendingRolls.length > 0 && (
              <div className="sheet-box-thin p-3 bg-paper-muted space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="sheet-label text-[10px]">
                    Tiradas en este descanso ({pendingRolls.length})
                  </span>
                  <button
                    type="button"
                    onClick={handleResetRolls}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-ink-secondary hover:text-ink underline"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reiniciar</span>
                  </button>
                </div>
                <ul className="space-y-1 max-h-32 overflow-y-auto pr-1 text-xs font-mono num">
                  {pendingRolls.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-center justify-between gap-2 border-b border-ink-rule last:border-b-0 pb-1 last:pb-0"
                    >
                      <span className="text-ink-secondary">
                        #{entry.id}: {entry.raw} (d{stats.hitDie}
                        {entry.isAverage ? ', media' : ''}) {formatSigned(conMod)} CON
                      </span>
                      <strong className="text-crimson">+{entry.healed} PG</strong>
                    </li>
                  ))}
                </ul>
                {totalRolledHeal > effectiveHeal && (
                  <p className="text-[11px] text-ink-muted">
                    Total tirado: +{totalRolledHeal} PG (limitado a +{effectiveHeal} PG por tu máximo).
                  </p>
                )}
              </div>
            )}

            {/* Vista previa de recursos de descanso corto */}
            {(isPactCaster || shortRestResources.length > 0) && (
              <div className="sheet-box-thin p-3 bg-paper space-y-1.5">
                <span className="sheet-label block text-[10px]">
                  Se recargará al confirmar
                </span>
                <ul className="space-y-1 text-xs">
                  {isPactCaster && (
                    <li className="flex items-center justify-between gap-2">
                      <span>Espacios de Magia de Pacto</span>
                      <span className="font-mono text-ink-muted num">
                        {pactSlotsToRecover > 0
                          ? `recarga ${pactSlotsToRecover}`
                          : `${stats.pactSlotsMax}/${stats.pactSlotsMax}`}
                      </span>
                    </li>
                  )}
                  {shortRestResources.map((res) => (
                    <li key={res.id} className="flex items-center justify-between gap-2">
                      <span className="truncate">{res.name}</span>
                      <span className="font-mono text-ink-muted shrink-0 num">
                        {res.used > 0 ? `recarga ${res.used}` : 'lleno'}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <button
              type="button"
              onClick={handleConfirmShortRest}
              className="btn-primary w-full"
            >
              <Sun className="w-4 h-4 shrink-0" />
              <span>Confirmar Descanso Corto</span>
            </button>
          </div>
        )}

        {/* Pestaña: Descanso Largo (Reglas D&D 2024) */}
        {activeTab === 'long' && (
          <div className="space-y-3" role="tabpanel" aria-label="Descanso Largo">
            <p className="text-xs text-ink-secondary">
              8 horas de descanso. Según las reglas oficiales de D&amp;D 2024, se restaurará lo siguiente:
            </p>

            <ul className="sheet-box-thin divide-y divide-ink-rule bg-paper-pure text-xs sm:text-sm">
              <li className="flex items-start gap-2.5 p-2.5">
                <Check className="w-4 h-4 text-crimson shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <strong className="text-ink">Puntos de Golpe al máximo</strong>
                  <p className="text-xs text-ink-secondary font-mono num">
                    {character.hpCurrent} → {stats.hpMax} PG
                    {hpToRecoverLong > 0 ? ` (+${hpToRecoverLong} recuperados)` : ' (ya al máximo)'}
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-2.5 p-2.5">
                <Check className="w-4 h-4 text-crimson shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <strong className="text-ink">Todos los Dados de Golpe (regla 2024)</strong>
                  <p className="text-xs text-ink-secondary font-mono num">
                    {stats.hitDiceRemaining} → {stats.hitDiceTotal} (d{stats.hitDie})
                    {hitDiceToRecoverLong > 0
                      ? ` (+${hitDiceToRecoverLong} restaurados)`
                      : ' (todos disponibles)'}
                  </p>
                </div>
              </li>

              {(hasStandardSlots || isPactCaster || longRestResources.length > 0) && (
                <li className="flex items-start gap-2.5 p-2.5">
                  <Check className="w-4 h-4 text-crimson shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <strong className="text-ink">Espacios de conjuro y recursos</strong>
                    {(hasStandardSlots || isPactCaster) && (
                      <p className="text-xs text-ink-secondary">
                        Todos los espacios de conjuro restaurados
                        {totalSpellSlotsSpent + pactSlotsToRecover > 0
                          ? ` (${totalSpellSlotsSpent + pactSlotsToRecover} gastados)`
                          : ''}
                        .
                      </p>
                    )}
                    {longRestResources.length > 0 && (
                      <p className="text-xs text-ink-secondary">
                        Recursos: {longRestResources.map((r) => r.name).join(', ')}.
                      </p>
                    )}
                  </div>
                </li>
              )}

              {exhaustionLevel > 0 && (
                <li className="flex items-start gap-2.5 p-2.5 bg-crimson-soft">
                  <Check className="w-4 h-4 text-crimson shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <strong className="text-crimson">Agotamiento -1 nivel</strong>
                    <p className="text-xs text-ink-secondary font-mono num">
                      Nivel {exhaustionLevel} → {exhaustionLevel - 1}
                    </p>
                  </div>
                </li>
              )}

              {character.speciesId === 'humano' && !character.heroicInspiration && (
                <li className="flex items-start gap-2.5 p-2.5">
                  <Sparkles className="w-4 h-4 text-crimson shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <strong className="text-ink">Inspiración Heroica (Ingenioso)</strong>
                    <p className="text-xs text-ink-secondary">
                      Se activa automáticamente por ser Humano.
                    </p>
                  </div>
                </li>
              )}
            </ul>

            <button
              type="button"
              onClick={handleConfirmLongRest}
              className="btn-primary w-full"
            >
              <Moon className="w-4 h-4 shrink-0" />
              <span>Confirmar Descanso Largo</span>
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
};
