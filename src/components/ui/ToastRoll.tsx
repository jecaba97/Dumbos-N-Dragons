import React, { useEffect } from 'react';
import { Dices, Flame, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { playDamageSound } from '../../utils/soundEffects';

export const ToastRoll: React.FC = () => {
  const { lastRoll, clearLastRoll, setRollerOpen, performFormulaRoll, soundMuted } = useAppStore();

  useEffect(() => {
    if (!lastRoll) return;
    const duration = lastRoll.followUpDamage ? 11000 : 6500;
    const timer = setTimeout(() => {
      clearLastRoll();
    }, duration);
    return () => clearTimeout(timer);
  }, [lastRoll, clearLastRoll]);

  if (!lastRoll) return null;

  const isSpecial = lastRoll.isCrit || lastRoll.isFumble || Boolean(lastRoll.isCriticalDamage);
  const followUp = lastRoll.followUpDamage;

  const handleFollowUpDamage = () => {
    if (!followUp) return;
    const typeSuffix = followUp.damageType ? ` (${followUp.damageType})` : '';
    const title = followUp.isCrit
      ? `Daño Crítico: ${followUp.label}${typeSuffix}`
      : `Daño: ${followUp.label}${typeSuffix}`;
    performFormulaRoll(followUp.formula, title, 'normal', followUp.isCrit, { sound: 'none' });
    playDamageSound(followUp.damageType, soundMuted, {
      isRangedWeapon: followUp.isRangedWeapon,
    });
  };

  return (
    <div className="fixed top-16 inset-x-3 z-40 max-w-xl mx-auto pointer-events-none">
      <div
        className={`pointer-events-auto border-2 p-3 space-y-2.5 shadow-ink ${
          isSpecial
            ? 'bg-crimson text-white border-ink'
            : 'bg-paper-pure text-ink border-ink'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              clearLastRoll();
              setRollerOpen(true);
            }}
            className="flex items-center gap-3 min-w-0 flex-1 text-left"
          >
            <div
              className={`w-12 h-12 shrink-0 border-2 flex flex-col items-center justify-center font-mono font-bold num ${
                isSpecial
                  ? 'bg-paper-pure text-crimson border-ink'
                  : 'bg-ink text-white border-ink'
              }`}
            >
              <span className="text-xl leading-none">{lastRoll.total}</span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <Dices className={`w-4 h-4 shrink-0 ${isSpecial ? 'text-white' : 'text-crimson'}`} />
                <span className="font-bold text-sm truncate">{lastRoll.label}</span>
                {lastRoll.isCrit && (
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 bg-ink text-white">
                    ¡Crítico 20!
                  </span>
                )}
                {lastRoll.isCriticalDamage && (
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 bg-ink text-white">
                    Dados x2
                  </span>
                )}
                {lastRoll.isFumble && (
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 bg-ink text-white">
                    ¡Pifia 1!
                  </span>
                )}
              </div>
              <p
                className={`font-mono text-xs truncate mt-0.5 ${
                  isSpecial ? 'text-white/95' : 'text-ink-secondary'
                }`}
              >
                {lastRoll.breakdown}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={clearLastRoll}
            aria-label="Cerrar aviso de tirada"
            className={`min-w-[40px] min-h-[40px] flex items-center justify-center border shrink-0 ${
              isSpecial ? 'border-white text-white' : 'border-ink text-ink'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Botón inmediato de Tirar Daño vinculado al ataque */}
        {followUp && (
          <button
            type="button"
            onClick={handleFollowUpDamage}
            className={`w-full min-h-[42px] px-3 py-1.5 border-2 border-ink font-bold text-xs uppercase tracking-wide flex items-center justify-between gap-2 active:translate-y-[1px] ${
              followUp.isCrit
                ? 'bg-ink text-white hover:bg-ink-secondary'
                : 'bg-crimson text-white hover:bg-crimson-dark'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Flame className="w-4 h-4 shrink-0" />
              <span>
                {followUp.isCrit ? '¡Golpe Crítico! Tirar daño (dados x2)' : 'Tirar daño'}
              </span>
            </span>
            <span className="font-mono text-sm num shrink-0">{followUp.formula}</span>
          </button>
        )}
      </div>
    </div>
  );
};
