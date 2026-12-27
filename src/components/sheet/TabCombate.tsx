import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Dices,
  Flame,
  Focus,
  Footprints,
  Heart,
  Moon,
  Plus,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Sun,
  Swords,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { DAMAGE_TYPES, WEAPON_MASTERIES } from '../../data/constants';
import { SRD_ARMORS } from '../../data/equipment';
import { buildCriticalDamageFormula } from '../../engine/dice';
import { formatSigned, generateId, getWeaponCombatStats, normalizeSearchText } from '../../engine/rules';
import { useAppStore } from '../../store/useAppStore';
import { isRangedWeaponCategory, playDamageSound } from '../../utils/soundEffects';
import { getComputedWeaponMastery } from '../../utils/weaponMasteries';
import type {
  Character,
  CharacterWeapon,
  DerivedCharacterStats,
  WeaponAttackAbility,
  WeaponMasteryId,
} from '../../types/dnd';
import { ClassResourcesSection } from './ClassResourcesSection';
import { ConditionsConcentrationSection } from './ConditionsConcentrationSection';
import { ArmorClassShield, RpgDivider } from '../ui/RpgDecorations';

interface ConcentrationAlertState {
  spellName: string;
  damage: number;
  dc: number;
  fellToZero: boolean;
  rollResult?: {
    total: number;
    passed: boolean;
    breakdown: string;
  };
}

interface WeaponAttackResultState {
  weaponId: string;
  total: number;
  isCrit: boolean;
  isFumble: boolean;
  damageFormula: string;
}

interface TurnEconomyState {
  actionUsed: boolean;
  bonusActionUsed: boolean;
  reactionUsed: boolean;
  movementRemaining: number;
}

// Estado de sesión en memoria por personaje (no se persiste en localStorage)
const sessionTurnStateMap = new Map<string, TurnEconomyState>();

function getInitialTurnState(characterId: string, speed: number): TurnEconomyState {
  const existing = sessionTurnStateMap.get(characterId);
  if (existing) {
    return {
      ...existing,
      movementRemaining: Math.max(0, Math.min(speed, existing.movementRemaining)),
    };
  }
  return {
    actionUsed: false,
    bonusActionUsed: false,
    reactionUsed: false,
    movementRemaining: Math.max(0, speed),
  };
}

interface TabCombateProps {
  character: Character;
  stats: DerivedCharacterStats;
  mode: 'play' | 'edit';
  onChange: (updated: Character) => void;
  onOpenRest: () => void;
}

const QUICK_ACTIONS_2024 = [
  { name: 'Atacar', desc: 'Realiza ataques con arma o desarmados (aplica Maestría de Arma).' },
  { name: 'Magia', desc: 'Lanza un conjuro o activa un objeto mágico.' },
  { name: 'Correr', desc: 'Ganas movimiento adicional igual a tu velocidad.' },
  { name: 'Destrabarse', desc: 'Tu movimiento no provoca ataques de oportunidad este turno.' },
  { name: 'Esquivar', desc: 'Ataques contra ti tienen Desventaja y tú Ventaja en salvaciones de DES.' },
  { name: 'Ayudar', desc: 'Otorgas Ventaja al próximo ataque o prueba de un aliado.' },
  { name: 'Esconderse / Buscar', desc: 'Sigilo CD 15 para ocultarte o Percepción/Investigación para detectar.' },
];

export const TabCombate: React.FC<TabCombateProps> = ({
  character,
  stats,
  mode,
  onChange,
  onOpenRest,
}) => {
  const { allWeapons, performD20Roll, performFormulaRoll, soundMuted } = useAppStore();
  const isPlay = mode === 'play';

  const [hpDeltaInput, setHpDeltaInput] = useState('5');
  const [selectedCatalogWeapon, setSelectedCatalogWeapon] = useState(allWeapons[0]?.id ?? '');
  const [showCustomWeapon, setShowCustomWeapon] = useState(false);
  const [customWeapon, setCustomWeapon] = useState<Omit<CharacterWeapon, 'id'>>({
    name: '',
    damageDice: '1d8',
    damageType: 'Cortante',
    attackAbility: 'fue',
    proficient: true,
    magicBonus: 0,
    properties: [],
    mastery: '',
    masteryActive: true,
    range: '',
  });
  const [expandedMasteryId, setExpandedMasteryId] = useState<string | null>(null);
  const [concentrationAlert, setConcentrationAlert] = useState<ConcentrationAlertState | null>(null);
  const [lastWeaponAttack, setLastWeaponAttack] = useState<WeaponAttackResultState | null>(null);
  const [turnState, setTurnState] = useState<TurnEconomyState>(() =>
    getInitialTurnState(character.id, stats.speed)
  );
  const [hpPulseKey, setHpPulseKey] = useState(0);
  const prevHpRef = useRef<{ id: string; hp: number }>({
    id: character.id,
    hp: character.hpCurrent,
  });

  useEffect(() => {
    setTurnState(getInitialTurnState(character.id, stats.speed));
  }, [character.id, stats.speed]);

  useEffect(() => {
    if (prevHpRef.current.id !== character.id) {
      prevHpRef.current = { id: character.id, hp: character.hpCurrent };
      return;
    }
    if (prevHpRef.current.hp !== character.hpCurrent) {
      prevHpRef.current = { id: character.id, hp: character.hpCurrent };
      setHpPulseKey((k) => k + 1);
    }
  }, [character.id, character.hpCurrent]);

  const updateTurnState = (patch: Partial<TurnEconomyState>) => {
    setTurnState((prev) => {
      const next: TurnEconomyState = {
        ...prev,
        ...patch,
      };
      next.movementRemaining = Math.max(0, Math.min(stats.speed, next.movementRemaining));
      sessionTurnStateMap.set(character.id, next);
      return next;
    });
  };

  const resetTurn = () => {
    const fresh: TurnEconomyState = {
      actionUsed: false,
      bonusActionUsed: false,
      reactionUsed: false,
      movementRemaining: Math.max(0, stats.speed),
    };
    sessionTurnStateMap.set(character.id, fresh);
    setTurnState(fresh);
    setLastWeaponAttack(null);
  };

  const clampedMovement = Math.max(0, Math.min(stats.speed, turnState.movementRemaining));
  const movementPercent =
    stats.speed > 0 ? Math.max(0, Math.min(100, Math.round((clampedMovement / stats.speed) * 100))) : 0;

  const hpPercent = Math.max(0, Math.min(100, Math.round((character.hpCurrent / stats.hpMax) * 100)));
  const isBloodied =
    character.hpCurrent > 0 && character.hpCurrent <= Math.floor(stats.hpMax / 2);

  const applyDamage = (amount: number) => {
    const dmg = Math.max(0, amount);
    if (dmg === 0) return;
    const absorbed = Math.min(character.hpTemp, dmg);
    const remaining = dmg - absorbed;
    const nextHp = Math.max(0, character.hpCurrent - remaining);
    onChange({
      ...character,
      hpTemp: character.hpTemp - absorbed,
      hpCurrent: nextHp,
    });

    if (character.concentrationSpell) {
      const dc = Math.max(10, Math.floor(dmg / 2));
      setConcentrationAlert({
        spellName: character.concentrationSpell,
        damage: dmg,
        dc,
        fellToZero: nextHp === 0,
      });
    }
  };

  const rollConcentrationSave = () => {
    if (!concentrationAlert) return;
    const res = performD20Roll(
      `Concentración (${concentrationAlert.spellName} · CD ${concentrationAlert.dc})`,
      stats.savingThrows.con.total
    );
    setConcentrationAlert({
      ...concentrationAlert,
      rollResult: {
        total: res.total,
        passed: res.total >= concentrationAlert.dc,
        breakdown: res.breakdown,
      },
    });
  };

  const endConcentrationFromAlert = () => {
    onChange({
      ...character,
      concentrationSpell: null,
    });
    setConcentrationAlert(null);
  };

  const applyHeal = (amount: number) => {
    const heal = Math.max(0, amount);
    if (heal === 0) return;
    onChange({
      ...character,
      hpCurrent: Math.min(stats.hpMax, character.hpCurrent + heal),
      deathSaves: character.hpCurrent === 0 ? { successes: 0, failures: 0 } : character.deathSaves,
    });
  };

  const toggleDeathSave = (kind: 'successes' | 'failures', idx: number) => {
    const current = character.deathSaves[kind];
    const next = current === idx + 1 ? idx : idx + 1;
    onChange({
      ...character,
      deathSaves: {
        ...character.deathSaves,
        [kind]: next,
      },
    });
  };

  const rollDeathSave = () => {
    const res = performD20Roll('Salvación contra Muerte', 0, 'normal');
    const roll = res.keptRolls[0] ?? 10;
    if (roll === 20) {
      onChange({
        ...character,
        hpCurrent: 1,
        deathSaves: { successes: 0, failures: 0 },
      });
    } else if (roll === 1) {
      onChange({
        ...character,
        deathSaves: {
          ...character.deathSaves,
          failures: Math.min(3, character.deathSaves.failures + 2),
        },
      });
    } else if (roll >= 10) {
      onChange({
        ...character,
        deathSaves: {
          ...character.deathSaves,
          successes: Math.min(3, character.deathSaves.successes + 1),
        },
      });
    } else {
      onChange({
        ...character,
        deathSaves: {
          ...character.deathSaves,
          failures: Math.min(3, character.deathSaves.failures + 1),
        },
      });
    }
  };

  const addWeaponFromCatalog = () => {
    const def = allWeapons.find((w) => w.id === selectedCatalogWeapon);
    if (!def) return;
    const next: CharacterWeapon = {
      id: generateId('cwpn'),
      weaponId: def.id,
      name: def.name,
      damageDice: def.damageDice,
      damageType: def.damageType,
      attackAbility: def.attackAbility,
      proficient: true,
      magicBonus: 0,
      properties: def.properties,
      mastery: def.mastery,
      masteryActive: Boolean(def.mastery),
      range: def.range,
    };
    onChange({ ...character, weapons: [...character.weapons, next] });
  };

  const addCustomWeapon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customWeapon.name.trim()) return;
    onChange({
      ...character,
      weapons: [
        ...character.weapons,
        { ...customWeapon, id: generateId('cwpn'), name: customWeapon.name.trim() },
      ],
    });
    setCustomWeapon({
      name: '',
      damageDice: '1d8',
      damageType: 'Cortante',
      attackAbility: 'fue',
      proficient: true,
      magicBonus: 0,
      properties: [],
      mastery: '',
      masteryActive: true,
      range: '',
    });
    setShowCustomWeapon(false);
  };

  const updateWeapon = (id: string, patch: Partial<CharacterWeapon>) => {
    onChange({
      ...character,
      weapons: character.weapons.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    });
  };

  const removeWeapon = (id: string) => {
    onChange({
      ...character,
      weapons: character.weapons.filter((w) => w.id !== id),
    });
  };

  return (
    <div className="space-y-4">
      {/* Asistente de Turno (Economía de Acciones - solo en Modo Partida, estado de sesión) */}
      {isPlay && (
        <section
          aria-label="Asistente de turno"
          className="sheet-box p-3 space-y-2.5 bg-paper-pure"
        >
          <div className="flex items-center justify-between gap-2 border-b border-ink-rule pb-1.5">
            <span className="sheet-label text-ink flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-crimson" /> Asistente de Turno
            </span>
            <button
              type="button"
              onClick={resetTurn}
              className="min-h-[32px] px-2.5 border-2 border-ink bg-crimson text-white text-[11px] font-bold uppercase tracking-wide flex items-center gap-1 hover:bg-crimson-dark active:translate-y-[1px]"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Nuevo turno</span>
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { key: 'actionUsed', label: 'Acción' },
                { key: 'bonusActionUsed', label: 'Acción Adic.' },
                { key: 'reactionUsed', label: 'Reacción' },
              ] as const
            ).map((slot) => {
              const used = turnState[slot.key];
              return (
                <button
                  key={slot.key}
                  type="button"
                  aria-pressed={used}
                  onClick={() => updateTurnState({ [slot.key]: !used })}
                  className={`min-h-[40px] px-1.5 py-1 border-2 text-[11px] font-bold uppercase tracking-wide flex items-center justify-center gap-1 transition-colors ${
                    used
                      ? 'border-ink bg-ink text-white/80 line-through'
                      : 'border-ink bg-paper text-ink hover:bg-paper-muted'
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 border flex items-center justify-center shrink-0 ${
                      used ? 'border-white bg-crimson text-white' : 'border-ink bg-paper-pure'
                    }`}
                  >
                    {used && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </span>
                  <span className="truncate">{slot.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <div className="flex-1 min-w-[140px] space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold uppercase tracking-wide flex items-center gap-1 text-ink">
                  <Footprints className="w-3.5 h-3.5 text-crimson" /> Movimiento
                </span>
                <span className="font-mono font-bold num">
                  {clampedMovement} / {stats.speed} pies
                </span>
              </div>
              <div className="h-2 w-full border border-ink bg-paper">
                <div
                  className={`h-full transition-all ${clampedMovement === 0 ? 'bg-crimson' : 'bg-ink'}`}
                  style={{ width: `${movementPercent}%` }}
                />
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                disabled={clampedMovement <= 0}
                onClick={() => updateTurnState({ movementRemaining: clampedMovement - 5 })}
                className="min-h-[34px] px-2 border-2 border-ink bg-paper-pure font-mono font-bold text-xs hover:bg-paper-muted disabled:opacity-35"
              >
                -5
              </button>
              <button
                type="button"
                disabled={clampedMovement <= 0}
                onClick={() => updateTurnState({ movementRemaining: clampedMovement - 10 })}
                className="min-h-[34px] px-2 border-2 border-ink bg-paper-pure font-mono font-bold text-xs hover:bg-paper-muted disabled:opacity-35"
              >
                -10
              </button>
              <button
                type="button"
                disabled={clampedMovement >= stats.speed}
                onClick={() => updateTurnState({ movementRemaining: stats.speed })}
                title="Reiniciar movimiento"
                aria-label="Reiniciar movimiento"
                className="min-h-[34px] px-2 border-2 border-ink bg-paper font-bold text-xs hover:bg-paper-muted disabled:opacity-35"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* CA / Iniciativa / Velocidad */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="sheet-box p-2.5 flex flex-col items-center justify-center text-center">
          <span className="sheet-label flex items-center justify-center gap-1 mb-0.5">
            <Shield className="w-3.5 h-3.5" /> CA
          </span>
          <ArmorClassShield>
            <span className="font-mono font-bold text-2xl leading-none num">
              {stats.armorClass}
            </span>
          </ArmorClassShield>
          <span className="text-[10px] text-ink-muted block truncate mt-0.5 max-w-full" title={stats.acBreakdown}>
            {character.acManualOverride !== null ? 'Manual' : 'Automática'}
          </span>
        </div>

        <button
          type="button"
          disabled={!isPlay}
          onClick={() => performD20Roll('Iniciativa', stats.initiative)}
          className={`sheet-box p-3 text-center ${
            isPlay ? 'hover:bg-paper-muted active:border-crimson cursor-pointer' : ''
          }`}
        >
          <span className="sheet-label flex items-center justify-center gap-1">
            <Zap className="w-3.5 h-3.5 text-crimson" /> Inic.
          </span>
          <span className="font-mono font-bold text-3xl block mt-1 num">
            {formatSigned(stats.initiative)}
          </span>
          <span className="text-[10px] text-ink-muted block truncate mt-0.5">
            {isPlay ? 'Pulsa para tirar' : stats.initiativeBreakdown}
          </span>
        </button>

        <div className="sheet-box p-3 text-center">
          <span className="sheet-label flex items-center justify-center gap-1">
            <Footprints className="w-3.5 h-3.5" /> Vel.
          </span>
          <span className="font-mono font-bold text-3xl block mt-1 num">{stats.speed}</span>
          <span className="text-[10px] text-ink-muted block mt-0.5">pies / turno</span>
        </div>
      </div>

      {/* Edición de CA / Velocidad / Iniciativa en Modo Edición */}
      {!isPlay && (
        <div className="sheet-box-thin p-3 space-y-3 bg-paper-pure">
          <p className="sheet-label text-crimson">Ajustes de CA, Iniciativa y Velocidad</p>
          <p className="text-xs text-ink-secondary">{stats.acBreakdown}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            <label>
              <span className="font-bold block mb-1">Armadura</span>
              <select
                className="paper-select text-xs"
                value={character.equippedArmorId ?? ''}
                onChange={(e) => onChange({ ...character, equippedArmorId: e.target.value || null })}
              >
                <option value="">Sin armadura</option>
                {SRD_ARMORS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.baseAC})
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="font-bold block mb-1">Defensa sin armadura</span>
              <select
                className="paper-select text-xs"
                value={character.unarmoredDefense}
                onChange={(e) =>
                  onChange({
                    ...character,
                    unarmoredDefense: e.target.value as Character['unarmoredDefense'],
                  })
                }
              >
                <option value="none">Normal (10+DES)</option>
                <option value="barbarian">Bárbaro (10+DES+CON)</option>
                <option value="monk">Monje (10+DES+SAB)</option>
              </select>
            </label>
            <label className="flex items-center gap-2 pt-5 cursor-pointer">
              <input
                type="checkbox"
                className="w-5 h-5 accent-crimson"
                checked={character.hasShield}
                onChange={(e) => onChange({ ...character, hasShield: e.target.checked })}
              />
              <span className="font-bold">Escudo (+2)</span>
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <label>
              <span className="font-bold block mb-1">CA Manual (vacío=auto)</span>
              <input
                type="number"
                className="paper-input font-mono"
                placeholder="Auto"
                value={character.acManualOverride ?? ''}
                onChange={(e) =>
                  onChange({
                    ...character,
                    acManualOverride: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
              />
            </label>
            <label>
              <span className="font-bold block mb-1">Bono CA Extra</span>
              <input
                type="number"
                className="paper-input font-mono"
                value={character.acMiscBonus}
                onChange={(e) => onChange({ ...character, acMiscBonus: Number(e.target.value) || 0 })}
              />
            </label>
            <label>
              <span className="font-bold block mb-1">Bono Inic. Extra</span>
              <input
                type="number"
                className="paper-input font-mono"
                value={character.initiativeMiscBonus}
                onChange={(e) =>
                  onChange({ ...character, initiativeMiscBonus: Number(e.target.value) || 0 })
                }
              />
            </label>
            <label>
              <span className="font-bold block mb-1">Vel. Base Manual</span>
              <input
                type="number"
                step={5}
                placeholder="Auto"
                className="paper-input font-mono"
                value={character.speedOverride ?? ''}
                onChange={(e) =>
                  onChange({
                    ...character,
                    speedOverride: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
              />
            </label>
          </div>
        </div>
      )}

      {/* Puntos de Golpe y PG Temporales */}
      <section
        key={hpPulseKey > 0 ? `hp-card-${hpPulseKey}` : 'hp-card-initial'}
        className={`sheet-box p-4 space-y-3 ${hpPulseKey > 0 ? 'animate-dnd-hp-pulse' : ''}`}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="sheet-label flex items-center gap-1.5 text-ink">
                <Heart className="w-4 h-4 text-crimson" /> Puntos de Golpe
              </span>
              {isBloodied && (
                <span
                  className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 border leading-none"
                  style={{
                    borderColor: 'var(--theme-accent)',
                    color: 'var(--theme-accent)',
                    backgroundColor: 'color-mix(in srgb, var(--theme-accent) 12%, var(--theme-surface))',
                  }}
                >
                  Ensangrentado
                </span>
              )}
            </div>
            <p className="text-[11px] text-ink-muted mt-0.5">{stats.hpBreakdown}</p>
          </div>
          <div className="text-right font-mono num">
            <span className={`text-2xl font-bold ${character.hpCurrent === 0 ? 'text-crimson' : 'text-ink'}`}>
              {character.hpCurrent}
            </span>
            <span className="text-base text-ink-secondary"> / {stats.hpMax}</span>
          </div>
        </div>

        {/* Barra de vida lineal con muesca de Ensangrentado (50%) */}
        <div
          className="relative h-2.5 w-full border"
          style={{
            borderColor: 'var(--theme-border)',
            backgroundColor: 'var(--theme-subtle)',
          }}
        >
          <div
            className="h-full transition-all"
            style={{
              width: `${hpPercent}%`,
              backgroundColor:
                isBloodied || character.hpCurrent === 0
                  ? 'var(--theme-accent)'
                  : 'var(--theme-ink)',
            }}
          />
          {/* Muesca vertical en el 50 % */}
          <span
            aria-hidden="true"
            title="Marca de Ensangrentado (50%)"
            className="absolute top-[-3px] bottom-[-3px] left-1/2 -translate-x-1/2 w-[2px] pointer-events-none"
            style={{ backgroundColor: 'var(--theme-border)' }}
          />
        </div>

        {/* Controles rápidos de daño / curación + PG temporales */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="space-y-2">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => applyDamage(5)}
                className="btn-danger-outline flex-1 px-2 font-mono text-sm"
              >
                -5
              </button>
              <button
                type="button"
                onClick={() => applyDamage(1)}
                className="btn-danger-outline flex-1 px-2 font-mono text-sm"
              >
                -1
              </button>
              <button
                type="button"
                onClick={() => applyHeal(1)}
                className="btn-paper-thin flex-1 px-2 font-mono text-sm"
              >
                +1
              </button>
              <button
                type="button"
                onClick={() => applyHeal(5)}
                className="btn-paper-thin flex-1 px-2 font-mono text-sm"
              >
                +5
              </button>
            </div>

            <div className="flex gap-1.5">
              <input
                type="number"
                min={1}
                value={hpDeltaInput}
                onChange={(e) => setHpDeltaInput(e.target.value)}
                aria-label="Cantidad de daño o curación"
                className="w-20 min-h-[44px] border-2 border-ink bg-paper-pure text-center font-mono font-bold"
              />
              <button
                type="button"
                onClick={() => applyDamage(Number(hpDeltaInput) || 0)}
                className="btn-primary flex-1 text-xs"
              >
                Daño
              </button>
              <button
                type="button"
                onClick={() => applyHeal(Number(hpDeltaInput) || 0)}
                className="btn-paper flex-1 text-xs"
              >
                Curar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="border-2 border-ink bg-paper p-2 flex flex-col justify-between">
              <span className="sheet-label text-[10px]">PG Temp.</span>
              <div className="flex items-center justify-between gap-1 mt-1">
                <button
                  type="button"
                  onClick={() => onChange({ ...character, hpTemp: Math.max(0, character.hpTemp - 1) })}
                  className="w-8 h-9 border border-ink bg-paper-pure font-mono font-bold"
                >
                  -
                </button>
                <span className="font-mono font-bold text-lg num">{character.hpTemp}</span>
                <button
                  type="button"
                  onClick={() => onChange({ ...character, hpTemp: character.hpTemp + 1 })}
                  className="w-8 h-9 border border-ink bg-paper-pure font-mono font-bold"
                >
                  +
                </button>
              </div>
            </div>

            <div className="border-2 border-ink bg-paper p-2 flex flex-col justify-between">
              <span className="sheet-label text-[10px]">Dados Golpe (d{stats.hitDie})</span>
              <div className="flex items-center justify-between gap-1 mt-1">
                <button
                  type="button"
                  disabled={stats.hitDiceRemaining <= 0}
                  onClick={() =>
                    onChange({
                      ...character,
                      hitDiceSpent: Math.min(stats.hitDiceTotal, character.hitDiceSpent + 1),
                    })
                  }
                  className="w-8 h-9 border border-ink bg-paper-pure font-mono font-bold disabled:opacity-30"
                >
                  -
                </button>
                <span className="font-mono font-bold text-base num">
                  {stats.hitDiceRemaining}/{stats.hitDiceTotal}
                </span>
                <button
                  type="button"
                  disabled={character.hitDiceSpent <= 0}
                  onClick={() =>
                    onChange({
                      ...character,
                      hitDiceSpent: Math.max(0, character.hitDiceSpent - 1),
                    })
                  }
                  className="w-8 h-9 border border-ink bg-paper-pure font-mono font-bold disabled:opacity-30"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </div>

        {!isPlay && (
          <div className="pt-2 border-t border-ink-rule flex items-center justify-between gap-2 text-xs">
            <label htmlFor="hp-max-override" className="font-bold">
              Sobrescribir PG Máx (vacío = automático):
            </label>
            <input
              id="hp-max-override"
              type="number"
              min={1}
              placeholder="Auto"
              value={character.hpMaxOverride ?? ''}
              onChange={(e) =>
                onChange({
                  ...character,
                  hpMaxOverride: e.target.value === '' ? null : Math.max(1, Number(e.target.value)),
                })
              }
              className="w-24 min-h-[40px] border-2 border-ink bg-paper-pure text-center font-mono font-bold"
            />
          </div>
        )}
      </section>

      {/* Alerta automática de Concentración tras recibir daño */}
      {concentrationAlert && character.concentrationSpell && (
        <section
          role="alert"
          className="border-2 border-ink bg-crimson-soft p-3.5 space-y-2.5 shadow-ink"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <Focus className="w-5 h-5 text-crimson shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-crimson">
                  Chequeo de Concentración
                </p>
                <p className="text-sm font-bold text-ink">
                  {concentrationAlert.spellName} · Daño recibido: {concentrationAlert.damage} →{' '}
                  <span className="font-mono text-crimson">CD {concentrationAlert.dc}</span>
                </p>
                {concentrationAlert.fellToZero && (
                  <p className="text-xs font-bold text-crimson mt-0.5">
                    Has caído a 0 PG (Inconsciente): pierdes la concentración automáticamente.
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConcentrationAlert(null)}
              aria-label="Cerrar alerta de concentración"
              className="w-8 h-8 flex items-center justify-center border border-ink bg-paper-pure shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {concentrationAlert.rollResult && (
            <div
              className={`p-2 border-2 text-xs font-mono flex items-center justify-between gap-2 ${
                concentrationAlert.rollResult.passed
                  ? 'border-ink bg-paper-pure text-ink'
                  : 'border-crimson bg-crimson text-white'
              }`}
            >
              <span className="truncate">{concentrationAlert.rollResult.breakdown}</span>
              <strong className="shrink-0 uppercase">
                {concentrationAlert.rollResult.passed ? '¡Mantenida!' : '¡Rota!'}
              </strong>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {!concentrationAlert.fellToZero && (
              <button
                type="button"
                onClick={rollConcentrationSave}
                className="btn-primary flex-1 text-xs min-h-[42px]"
              >
                <Dices className="w-4 h-4" />
                <span>
                  Tirar Salv. CON ({formatSigned(stats.savingThrows.con.total)}) · CD{' '}
                  {concentrationAlert.dc}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={endConcentrationFromAlert}
              className="btn-paper text-xs min-h-[42px] px-3 text-crimson"
            >
              Terminar concentración
            </button>
          </div>
        </section>
      )}

      {/* Descanso Corto / Largo */}
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={onOpenRest} className="btn-paper w-full">
          <Sun className="w-4 h-4 text-crimson" />
          <span>Descanso Corto</span>
        </button>
        <button type="button" onClick={onOpenRest} className="btn-ink w-full">
          <Moon className="w-4 h-4" />
          <span>Descanso Largo</span>
        </button>
      </div>

      {/* Estados D&D 2024 y Concentración */}
      <ConditionsConcentrationSection
        character={character}
        stats={stats}
        onChange={onChange}
      />

      {/* Rastreador táctil de Recursos de Clase */}
      <ClassResourcesSection
        character={character}
        mode={mode}
        onChange={onChange}
      />

      {/* Salvaciones contra Muerte */}
      <section className="sheet-box p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="sheet-label text-ink flex items-center gap-1.5">
            <Skull className="w-4 h-4 text-crimson" /> Salvaciones contra Muerte
          </span>
          {isPlay && (
            <button type="button" onClick={rollDeathSave} className="btn-paper-thin text-xs min-h-[38px] py-1">
              <Dices className="w-4 h-4 text-crimson" /> Tirar d20
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center justify-between border border-ink p-2 bg-paper">
            <span className="text-xs font-bold">Éxitos</span>
            <div className="flex gap-1.5">
              {[0, 1, 2].map((i) => {
                const active = character.deathSaves.successes > i;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => toggleDeathSave('successes', i)}
                    aria-label={`Éxito ${i + 1}`}
                    className={`w-8 h-8 border-2 border-ink font-mono font-bold ${
                      active ? 'bg-ink text-white' : 'bg-paper-pure'
                    }`}
                  >
                    {active ? '✓' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between border border-ink p-2 bg-paper">
            <span className="text-xs font-bold text-crimson">Fallos</span>
            <div className="flex gap-1.5">
              {[0, 1, 2].map((i) => {
                const active = character.deathSaves.failures > i;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => toggleDeathSave('failures', i)}
                    aria-label={`Fallo ${i + 1}`}
                    className={`w-8 h-8 border-2 border-ink font-mono font-bold ${
                      active ? 'bg-crimson text-white' : 'bg-paper-pure'
                    }`}
                  >
                    {active ? '✕' : ''}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <RpgDivider variant="d20" />

      {/* Armas y Ataques */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between border-b-2 border-ink pb-1">
          <h2 className="sheet-title text-base uppercase tracking-wider flex items-center gap-1.5">
            <Swords className="w-4 h-4 text-crimson" /> Armas y Ataques
          </h2>
          <span className="text-[11px] text-ink-secondary">Maestrías 2024</span>
        </div>

        {character.weapons.length === 0 ? (
          <div className="sheet-box-thin p-4 text-center text-xs text-ink-secondary">
            No tienes armas equipadas. Cambia a <strong>Modo Edición</strong> para añadir armas del catálogo o de la Forja.
          </div>
        ) : (
          <div className="space-y-2.5">
            {character.weapons.map((wpn) => {
              const combat = getWeaponCombatStats(wpn, stats);
              const computedMastery = wpn.mastery
                ? getComputedWeaponMastery(wpn.mastery, wpn, character, stats)
                : null;
              const masteryOpen = expandedMasteryId === wpn.id;
              const matchedDef = allWeapons.find(
                (def) =>
                  (wpn.weaponId && def.id === wpn.weaponId) ||
                  normalizeSearchText(def.name) === normalizeSearchText(wpn.name)
              );
              const isRangedWeapon = isRangedWeaponCategory(matchedDef?.category);

              return (
                <div key={wpn.id} className="sheet-box p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="sheet-title text-base">{wpn.name}</h3>
                        <span className="font-mono text-[11px] px-1.5 py-0.5 border border-ink bg-paper-muted">
                          {combat.abilityLabel}
                        </span>
                        {computedMastery && (
                          <button
                            type="button"
                            onClick={() => setExpandedMasteryId(masteryOpen ? null : wpn.id)}
                            className={`text-[10px] font-bold uppercase px-1.5 py-0.5 border inline-flex items-center gap-1 ${
                              wpn.masteryActive
                                ? 'border-crimson bg-crimson text-white hover:bg-crimson-dark'
                                : 'border-ink bg-paper text-ink hover:bg-paper-muted'
                            }`}
                          >
                            <Sparkles className="w-2.5 h-2.5 shrink-0" />
                            <span>
                              {wpn.masteryActive
                                ? computedMastery.badgeText
                                : `Maestría: ${computedMastery.name}`}
                            </span>
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-ink-secondary mt-0.5">
                        {wpn.damageType}
                        {wpn.range ? ` · ${wpn.range}` : ''}
                        {wpn.properties.length > 0 ? ` · ${wpn.properties.join(', ')}` : ''}
                      </p>
                    </div>

                    {!isPlay && (
                      <button
                        type="button"
                        onClick={() => removeWeapon(wpn.id)}
                        aria-label="Eliminar arma"
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center border border-crimson text-crimson shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {masteryOpen && computedMastery && (
                    <div className="p-2 border-l-2 border-crimson bg-paper text-xs text-ink space-y-0.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <strong className="uppercase text-[11px] tracking-wide text-crimson">
                          {computedMastery.badgeText}
                        </strong>
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 border border-ink bg-paper-pure">
                          {computedMastery.trigger}
                        </span>
                      </div>
                      <p className="text-ink-secondary">{computedMastery.computedEffect}</p>
                    </div>
                  )}

                  {isPlay ? (
                    <div className="space-y-2 pt-1">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const res = performD20Roll(
                              `Ataque: ${wpn.name}`,
                              combat.attackBonus,
                              undefined,
                              {
                                label: wpn.name,
                                formula: combat.damageFormula,
                                damageType: wpn.damageType,
                                isRangedWeapon,
                              }
                            );
                            setLastWeaponAttack({
                              weaponId: wpn.id,
                              total: res.total,
                              isCrit: res.isCrit,
                              isFumble: res.isFumble,
                              damageFormula: res.isCrit
                                ? buildCriticalDamageFormula(combat.damageFormula)
                                : combat.damageFormula,
                            });
                          }}
                          className="btn-paper min-h-[46px] justify-between px-3"
                        >
                          <span className="text-xs uppercase">Atacar</span>
                          <span className="font-mono text-base text-crimson num">
                            {formatSigned(combat.attackBonus)}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            performFormulaRoll(
                              combat.damageFormula,
                              `Daño: ${wpn.name} (${wpn.damageType})`,
                              'normal',
                              false,
                              { sound: 'none' }
                            );
                            playDamageSound(wpn.damageType, soundMuted, { isRangedWeapon });
                          }}
                          className="btn-primary min-h-[46px] justify-between px-3"
                        >
                          <span className="text-xs uppercase">Daño</span>
                          <span className="font-mono text-sm num">{combat.damageFormula}</span>
                        </button>
                      </div>

                      {/* Flujo inmediato tras tirada de ataque: botón vinculado de Tirar daño + Crítico 20 natural + Maestría */}
                      {lastWeaponAttack && lastWeaponAttack.weaponId === wpn.id && (
                        <div
                          className={`p-2 border-2 space-y-2 ${
                            lastWeaponAttack.isCrit
                              ? 'border-crimson bg-crimson-soft'
                              : 'border-ink bg-paper'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-mono font-bold text-xs num">
                                  Ataque: {lastWeaponAttack.total}
                                </span>
                                {lastWeaponAttack.isCrit && (
                                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 bg-crimson text-white">
                                    ¡20 Natural · Crítico!
                                  </span>
                                )}
                                {lastWeaponAttack.isFumble && (
                                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 bg-ink text-white">
                                    Pifia 1
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  const isCrit = lastWeaponAttack.isCrit;
                                  const dmgFormula = lastWeaponAttack.damageFormula;
                                  performFormulaRoll(
                                    dmgFormula,
                                    isCrit
                                      ? `Daño Crítico: ${wpn.name} (${wpn.damageType})`
                                      : `Daño: ${wpn.name} (${wpn.damageType})`,
                                    'normal',
                                    isCrit,
                                    { sound: 'none' }
                                  );
                                  playDamageSound(wpn.damageType, soundMuted, { isRangedWeapon });
                                  setLastWeaponAttack(null);
                                }}
                                className={`min-h-[38px] px-2.5 py-1 border-2 border-ink font-bold text-xs flex items-center gap-1.5 ${
                                  lastWeaponAttack.isCrit
                                    ? 'bg-crimson text-white hover:bg-crimson-dark'
                                    : 'bg-ink text-white hover:bg-ink-secondary'
                                }`}
                              >
                                <Flame className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {lastWeaponAttack.isCrit
                                    ? `Tirar daño crítico (${lastWeaponAttack.damageFormula})`
                                    : `Tirar daño (${lastWeaponAttack.damageFormula})`}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setLastWeaponAttack(null)}
                                aria-label="Cerrar resultado de ataque"
                                className="w-8 h-8 flex items-center justify-center border border-ink bg-paper-pure"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Recordatorio interactivo de Maestría de Arma lista para aplicar */}
                          {computedMastery && wpn.masteryActive && (
                            <div className="pt-1.5 border-t border-ink-rule flex items-center justify-between gap-2 flex-wrap text-xs">
                              <div className="min-w-0 flex-1">
                                <span className="inline-flex items-center gap-1 font-bold text-[10px] uppercase px-1.5 py-0.5 bg-crimson text-white mr-1.5">
                                  <Sparkles className="w-2.5 h-2.5 shrink-0" />
                                  {computedMastery.name}
                                </span>
                                <span className="text-ink-secondary">
                                  <strong>{computedMastery.trigger}:</strong>{' '}
                                  {computedMastery.shortSummary}
                                </span>
                              </div>
                              {computedMastery.id === 'rozar' &&
                                typeof computedMastery.grazeDamage === 'number' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const dmg = computedMastery.grazeDamage ?? 0;
                                      performFormulaRoll(
                                        String(dmg),
                                        `Rozar (fallo): ${wpn.name} (${wpn.damageType})`,
                                        'normal',
                                        false,
                                        { sound: 'none' }
                                      );
                                      playDamageSound(wpn.damageType, soundMuted, {
                                        isRangedWeapon,
                                      });
                                      setLastWeaponAttack(null);
                                    }}
                                    className="min-h-[32px] px-2.5 border-2 border-ink bg-paper-pure text-crimson font-bold text-[11px] hover:bg-paper-muted shrink-0"
                                  >
                                    Aplicar Rozar ({computedMastery.grazeDamage}{' '}
                                    {wpn.damageType})
                                  </button>
                                )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-ink-rule text-xs">
                      <label>
                        <span className="text-[10px] font-bold block">Dados daño</span>
                        <input
                          className="paper-input min-h-[38px] py-1 font-mono"
                          value={wpn.damageDice}
                          onChange={(e) => updateWeapon(wpn.id, { damageDice: e.target.value })}
                        />
                      </label>
                      <label>
                        <span className="text-[10px] font-bold block">Bono Mágico</span>
                        <input
                          type="number"
                          className="paper-input min-h-[38px] py-1 font-mono"
                          value={wpn.magicBonus}
                          onChange={(e) =>
                            updateWeapon(wpn.id, { magicBonus: Number(e.target.value) || 0 })
                          }
                        />
                      </label>
                      <label>
                        <span className="text-[10px] font-bold block">Maestría</span>
                        <select
                          className="paper-select min-h-[38px] py-1 text-xs"
                          value={wpn.mastery ?? ''}
                          onChange={(e) =>
                            updateWeapon(wpn.id, {
                              mastery: e.target.value as WeaponMasteryId,
                              masteryActive: Boolean(e.target.value),
                            })
                          }
                        >
                          <option value="">Ninguna</option>
                          {(Object.keys(WEAPON_MASTERIES) as Array<Exclude<WeaponMasteryId, ''>>).map((m) => (
                            <option key={m} value={m}>
                              {WEAPON_MASTERIES[m].name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="flex items-center gap-2 pt-4 cursor-pointer">
                        <input
                          type="checkbox"
                          className="w-4 h-4 accent-crimson"
                          checked={wpn.proficient}
                          onChange={(e) => updateWeapon(wpn.id, { proficient: e.target.checked })}
                        />
                        <span className="font-bold">Comp.</span>
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Añadir arma en Modo Edición */}
        {!isPlay && (
          <div className="sheet-box-thin p-3 space-y-2.5 bg-paper-pure">
            <p className="sheet-label text-ink">Añadir Arma (SRD 2024 + Forja)</p>
            <div className="flex gap-2">
              <select
                className="paper-select flex-1 text-sm"
                value={selectedCatalogWeapon}
                onChange={(e) => setSelectedCatalogWeapon(e.target.value)}
              >
                {allWeapons.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.damageDice} {w.damageType}){w.isHomebrew ? ' [Forja]' : ''}
                  </option>
                ))}
              </select>
              <button type="button" onClick={addWeaponFromCatalog} className="btn-primary shrink-0">
                <Plus className="w-4 h-4" /> Añadir
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowCustomWeapon((v) => !v)}
              className="text-xs font-bold underline text-ink-secondary"
            >
              {showCustomWeapon ? 'Ocultar arma rápida personalizada' : '+ Crear arma rápida en esta ficha'}
            </button>

            {showCustomWeapon && (
              <form onSubmit={addCustomWeapon} className="space-y-2 pt-2 border-t border-ink-rule">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    className="paper-input text-sm"
                    required
                    placeholder="Nombre del arma"
                    value={customWeapon.name}
                    onChange={(e) => setCustomWeapon({ ...customWeapon, name: e.target.value })}
                  />
                  <input
                    className="paper-input text-sm font-mono"
                    required
                    placeholder="Daño (ej. 1d8)"
                    value={customWeapon.damageDice}
                    onChange={(e) => setCustomWeapon({ ...customWeapon, damageDice: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    className="paper-select text-xs"
                    value={customWeapon.damageType}
                    onChange={(e) => setCustomWeapon({ ...customWeapon, damageType: e.target.value })}
                  >
                    {DAMAGE_TYPES.map((dt) => (
                      <option key={dt} value={dt}>
                        {dt}
                      </option>
                    ))}
                  </select>
                  <select
                    className="paper-select text-xs"
                    value={customWeapon.attackAbility}
                    onChange={(e) =>
                      setCustomWeapon({
                        ...customWeapon,
                        attackAbility: e.target.value as WeaponAttackAbility,
                      })
                    }
                  >
                    <option value="fue">FUE</option>
                    <option value="des">DES</option>
                    <option value="sutil">Sutil (FUE/DES)</option>
                    <option value="int">INT</option>
                    <option value="sab">SAB</option>
                    <option value="car">CAR</option>
                  </select>
                </div>
                <button type="submit" className="btn-ink w-full text-xs">
                  Guardar Arma en la Ficha
                </button>
              </form>
            )}
          </div>
        )}
      </section>

      {/* Acciones rápidas de combate */}
      <section className="sheet-box-thin p-3 space-y-2">
        <p className="sheet-label text-ink">Acciones Rápidas en Combate (2024)</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {QUICK_ACTIONS_2024.map((act) => (
            <div key={act.name} className="border-l-2 border-ink pl-2 text-xs">
              <strong>{act.name}:</strong> <span className="text-ink-secondary">{act.desc}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
