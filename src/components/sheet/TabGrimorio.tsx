import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Dices,
  Flame,
  Focus,
  Heart,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ABILITY_KEYS, ABILITY_LABELS } from '../../data/constants';
import { buildCriticalDamageFormula } from '../../engine/dice';
import { formatSigned, generateId, normalizeSearchText } from '../../engine/rules';
import { useAppStore } from '../../store/useAppStore';
import type {
  AbilityKey,
  Character,
  CharacterSpell,
  DerivedCharacterStats,
  SpellDefinition,
} from '../../types/dnd';
import { playDamageSound } from '../../utils/soundEffects';
import { getSpellRollConfig } from '../../utils/spellRolls';
import { SpellBrowserModal } from '../SpellBrowserModal';
import { RpgDivider } from '../ui/RpgDecorations';

interface TabGrimorioProps {
  character: Character;
  stats: DerivedCharacterStats;
  mode: 'play' | 'edit';
  onChange: (updated: Character) => void;
}

type UnifiedSpellItem = {
  key: string;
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
  badgeType: 'always-prepared' | 'innate' | 'prepared' | 'unprepared' | 'cantrip';
  originLabel?: string;
  isCharacterSpell: boolean;
};

type SpellFilterKey = 'prepared' | 'bonus' | 'reaction' | 'concentration' | 'ritual';

const SPELL_FILTER_CHIPS: Array<{ key: SpellFilterKey; label: string }> = [
  { key: 'prepared', label: 'Preparados' },
  { key: 'bonus', label: 'Acción Adicional' },
  { key: 'reaction', label: 'Reacción' },
  { key: 'concentration', label: 'Concentración' },
  { key: 'ritual', label: 'Ritual' },
];

export const TabGrimorio: React.FC<TabGrimorioProps> = ({
  character,
  stats,
  mode,
  onChange,
}) => {
  const { performD20Roll, performFormulaRoll, soundMuted, toggleSoundMuted } = useAppStore();
  const isPlay = mode === 'play';

  const [spellSearch, setSpellSearch] = useState('');
  const [activeFilters, setActiveFilters] = useState<SpellFilterKey[]>([]);
  const [expandedSpellId, setExpandedSpellId] = useState<string | null>(null);
  const [browserOpen, setBrowserOpen] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [castLevels, setCastLevels] = useState<Record<string, number>>({});
  const [critSpells, setCritSpells] = useState<Record<string, boolean>>({});
  const [customSpell, setCustomSpell] = useState<Omit<CharacterSpell, 'id'>>({
    name: '',
    level: 1,
    school: 'Evocación',
    castingTime: '1 acción',
    range: '60 pies',
    components: 'V, S',
    duration: 'Instantánea',
    concentration: false,
    ritual: false,
    prepared: true,
    description: '',
    damageOrEffect: '',
    higherLevels: '',
  });

  const toggleSlot = (slotLevel: number, slotIndex: number) => {
    const spent = character.spellSlotsSpent[slotLevel] ?? 0;
    const nextSpent = slotIndex < spent ? slotIndex : slotIndex + 1;
    onChange({
      ...character,
      spellSlotsSpent: {
        ...character.spellSlotsSpent,
        [slotLevel]: nextSpent,
      },
    });
  };

  const togglePactSlot = (idx: number) => {
    const spent = character.pactSlotsSpent;
    const nextSpent = idx < spent ? idx : idx + 1;
    onChange({ ...character, pactSlotsSpent: nextSpent });
  };

  const togglePrepared = (id: string) => {
    onChange({
      ...character,
      spells: character.spells.map((s) => (s.id === id ? { ...s, prepared: !s.prepared } : s)),
    });
  };

  const toggleConcentrationSpell = (spellName: string) => {
    const isSame = character.concentrationSpell === spellName;
    onChange({
      ...character,
      concentrationSpell: isSame ? null : spellName,
    });
  };

  const removeSpell = (id: string) => {
    onChange({
      ...character,
      spells: character.spells.filter((s) => s.id !== id),
    });
  };

  const addSpellFromBrowser = (def: SpellDefinition) => {
    const alreadyExists = character.spells.some(
      (s) => s.spellId === def.id || normalizeSearchText(s.name) === normalizeSearchText(def.name)
    );
    if (alreadyExists) return;

    const next: CharacterSpell = {
      id: generateId('cspl'),
      spellId: def.id,
      name: def.name,
      level: def.level,
      school: def.school,
      castingTime: def.castingTime,
      range: def.range,
      components: def.components,
      duration: def.duration,
      concentration: def.concentration,
      ritual: def.ritual,
      prepared: true,
      description: def.description,
      damageOrEffect: def.damageOrEffect,
      higherLevels: def.higherLevels,
    };
    onChange({ ...character, spells: [...character.spells, next] });
  };

  const removeSpellByCatalogDef = (def: SpellDefinition) => {
    const norm = normalizeSearchText(def.name);
    onChange({
      ...character,
      spells: character.spells.filter(
        (s) => s.spellId !== def.id && normalizeSearchText(s.name) !== norm
      ),
    });
  };

  const addCustomSpell = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customSpell.name.trim()) return;
    onChange({
      ...character,
      spells: [
        ...character.spells,
        {
          ...customSpell,
          id: generateId('cspl'),
          name: customSpell.name.trim(),
          higherLevels: customSpell.higherLevels?.trim() || undefined,
        },
      ],
    });
    setCustomSpell({
      name: '',
      level: 1,
      school: 'Evocación',
      castingTime: '1 acción',
      range: '60 pies',
      components: 'V, S',
      duration: 'Instantánea',
      concentration: false,
      ritual: false,
      prepared: true,
      description: '',
      damageOrEffect: '',
      higherLevels: '',
    });
    setShowCustomForm(false);
  };

  const slotLevels = Object.keys(stats.spellSlotsMax)
    .map(Number)
    .filter((lvl) => (stats.spellSlotsMax[lvl] ?? 0) > 0)
    .sort((a, b) => a - b);

  // Combinar conjuros otorgados (Subclase siempre preparados + Linaje innatos) con los del Grimorio
  const unifiedSpells = useMemo<UnifiedSpellItem[]>(() => {
    const list: UnifiedSpellItem[] = [];
    const grantedKeys = new Set<string>();

    for (const gs of stats.grantedSpells) {
      const k = gs.spellId ?? normalizeSearchText(gs.name);
      grantedKeys.add(k);
      list.push({
        key: gs.id,
        id: gs.id,
        spellId: gs.spellId,
        name: gs.name,
        level: gs.level,
        school: gs.school,
        castingTime: gs.castingTime,
        range: gs.range,
        components: gs.components,
        duration: gs.duration,
        concentration: gs.concentration,
        ritual: gs.ritual,
        prepared: true,
        description: gs.description,
        damageOrEffect: gs.damageOrEffect,
        higherLevels: gs.higherLevels,
        badgeType: gs.origin === 'always-prepared' ? 'always-prepared' : 'innate',
        originLabel: gs.originLabel,
        isCharacterSpell: false,
      });
    }

    for (const sp of character.spells) {
      const k = sp.spellId ?? normalizeSearchText(sp.name);
      if (grantedKeys.has(k)) continue;
      list.push({
        key: sp.id,
        id: sp.id,
        spellId: sp.spellId,
        name: sp.name,
        level: sp.level,
        school: sp.school,
        castingTime: sp.castingTime,
        range: sp.range,
        components: sp.components,
        duration: sp.duration,
        concentration: sp.concentration,
        ritual: sp.ritual,
        prepared: sp.prepared,
        description: sp.description,
        damageOrEffect: sp.damageOrEffect,
        higherLevels: sp.higherLevels,
        badgeType: sp.level === 0 ? 'cantrip' : sp.prepared ? 'prepared' : 'unprepared',
        isCharacterSpell: true,
      });
    }

    return list.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  }, [character.spells, stats.grantedSpells]);

  const toggleSpellFilter = (key: SpellFilterKey) => {
    setActiveFilters((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const hasActiveSpellFilters =
    spellSearch.trim().length > 0 || activeFilters.length > 0;

  const clearSpellFilters = () => {
    setSpellSearch('');
    setActiveFilters([]);
  };

  const visibleSpells = useMemo(() => {
    const query = normalizeSearchText(spellSearch);
    const filterSet = new Set(activeFilters);

    return unifiedSpells.filter((s) => {
      if (filterSet.has('prepared')) {
        const isPrep =
          s.level === 0 ||
          s.prepared ||
          s.badgeType === 'always-prepared' ||
          s.badgeType === 'innate';
        if (!isPrep) return false;
      }

      if (filterSet.has('bonus')) {
        const castNorm = normalizeSearchText(s.castingTime);
        if (
          !castNorm.includes('accion adicional') &&
          !castNorm.includes('adicional') &&
          !castNorm.includes('bonus')
        ) {
          return false;
        }
      }

      if (filterSet.has('reaction')) {
        const castNorm = normalizeSearchText(s.castingTime);
        if (!castNorm.includes('reaccion') && !castNorm.includes('reaction')) {
          return false;
        }
      }

      if (filterSet.has('concentration') && !s.concentration) return false;
      if (filterSet.has('ritual') && !s.ritual) return false;

      if (query) {
        const haystack = normalizeSearchText(`${s.name} ${s.school} ${s.description}`);
        if (!haystack.includes(query)) return false;
      }

      return true;
    });
  }, [unifiedSpells, spellSearch, activeFilters]);

  const groupedSpells = new Map<number, UnifiedSpellItem[]>();
  visibleSpells.forEach((s) => {
    const list = groupedSpells.get(s.level) ?? [];
    list.push(s);
    groupedSpells.set(s.level, list);
  });

  return (
    <div className="space-y-4">
      {/* Cabecera mágica: Atributo, CD, Ataque */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="sheet-box p-3 text-center">
          <span className="sheet-label block">Atributo</span>
          {!isPlay ? (
            <select
              className="w-full mt-1 border border-ink bg-paper text-center font-mono font-bold text-sm min-h-[38px]"
              value={character.spellcastingAbilityOverride ?? stats.spellcastingAbility ?? ''}
              onChange={(e) =>
                onChange({
                  ...character,
                  spellcastingAbilityOverride: (e.target.value || null) as AbilityKey | null,
                })
              }
            >
              <option value="">Ninguno</option>
              {ABILITY_KEYS.map((k) => (
                <option key={k} value={k}>
                  {ABILITY_LABELS[k].short}
                </option>
              ))}
            </select>
          ) : (
            <span className="font-mono font-bold text-2xl block mt-1">
              {stats.spellcastingAbility ? ABILITY_LABELS[stats.spellcastingAbility].short : '—'}
            </span>
          )}
        </div>

        <div className="sheet-box p-3 text-center">
          <span className="sheet-label block">CD Salv.</span>
          <span className="font-mono font-bold text-2xl block mt-1 num">
            {stats.spellSaveDC ?? '—'}
          </span>
        </div>

        <button
          type="button"
          disabled={!isPlay || stats.spellAttackBonus === null}
          onClick={() =>
            stats.spellAttackBonus !== null &&
            performD20Roll('Ataque de Conjuro', stats.spellAttackBonus)
          }
          className={`sheet-box p-3 text-center ${
            isPlay && stats.spellAttackBonus !== null
              ? 'hover:bg-paper-muted active:border-crimson'
              : ''
          }`}
        >
          <span className="sheet-label flex items-center justify-center gap-1">
            Ataque {isPlay && stats.spellAttackBonus !== null && <Dices className="w-3 h-3 text-crimson" />}
          </span>
          <span className="font-mono font-bold text-2xl block mt-1 text-crimson num">
            {stats.spellAttackBonus !== null ? formatSigned(stats.spellAttackBonus) : '—'}
          </span>
        </button>
      </div>

      {/* Banner de Concentración activa */}
      {character.concentrationSpell && (
        <div className="p-3 border-2 border-crimson bg-crimson-soft flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Focus className="w-4 h-4 text-crimson shrink-0" />
            <div className="min-w-0">
              <span className="sheet-label text-[10px] block text-crimson">
                Concentración activa
              </span>
              <p className="text-sm font-bold text-ink truncate">
                {character.concentrationSpell}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onChange({ ...character, concentrationSpell: null })}
            className="min-h-[38px] px-2.5 border-2 border-ink bg-paper-pure text-xs font-bold text-crimson shrink-0"
          >
            Terminar
          </button>
        </div>
      )}

      {/* Espacios de Conjuro */}
      <section className="sheet-box p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-ink pb-1.5">
          <h2 className="sheet-title text-base uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-crimson" /> Espacios de Conjuro
          </h2>
          <span className="text-[11px] text-ink-secondary">Pulsa para gastar / recuperar</span>
        </div>

        {stats.pactSlotsMax > 0 && (
          <div className="p-2.5 border-2 border-ink bg-paper space-y-2">
            <div className="flex items-center justify-between text-xs">
              <strong>Magia de Pacto (Nivel {stats.pactSlotLevel})</strong>
              <span className="font-mono">
                {stats.pactSlotsMax - character.pactSlotsSpent} / {stats.pactSlotsMax} disp.
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Array.from({ length: stats.pactSlotsMax }).map((_, i) => {
                const isSpent = i < character.pactSlotsSpent;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => togglePactSlot(i)}
                    aria-label={`Espacio de pacto ${i + 1}`}
                    aria-pressed={!isSpent}
                    title={isSpent ? 'Gastado — pulsa para recuperar' : 'Disponible — pulsa para gastar'}
                    className="w-10 h-10 flex items-center justify-center active:scale-95 transition-transform focus:outline-none"
                  >
                    <span
                      className="w-5 h-5 rotate-45 border-2 transition-colors"
                      style={
                        isSpent
                          ? {
                              backgroundColor: 'transparent',
                              borderColor: 'var(--theme-border)',
                            }
                          : {
                              backgroundColor: 'var(--theme-accent)',
                              borderColor: 'var(--theme-border)',
                            }
                      }
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {slotLevels.length === 0 && stats.pactSlotsMax === 0 ? (
          <p className="text-xs text-ink-secondary">
            Esta clase no tiene espacios de conjuro automáticos en este nivel.
            {!isPlay && ' Puedes configurar espacios manuales abajo si tienes dotes o multiclase.'}
          </p>
        ) : (
          <div className="space-y-2.5">
            {slotLevels.map((lvl) => {
              const max = stats.spellSlotsMax[lvl] ?? 0;
              const spent = Math.min(max, character.spellSlotsSpent[lvl] ?? 0);
              return (
                <div
                  key={lvl}
                  className="flex items-center justify-between gap-3 border-b border-ink-rule pb-2 last:border-b-0 last:pb-0"
                >
                  <div className="shrink-0">
                    <span className="font-bold text-sm block">Nivel {lvl}</span>
                    <span className="font-mono text-[11px] text-ink-secondary">
                      {max - spent}/{max} libres
                    </span>
                  </div>
                  <div className="flex flex-wrap justify-end gap-1">
                    {Array.from({ length: max }).map((_, i) => {
                      const isSpent = i < spent;
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => toggleSlot(lvl, i)}
                          aria-label={`Espacio nivel ${lvl} ranura ${i + 1}`}
                          aria-pressed={!isSpent}
                          title={isSpent ? 'Gastado — pulsa para recuperar' : 'Disponible — pulsa para gastar'}
                          className="w-10 h-10 flex items-center justify-center active:scale-95 transition-transform focus:outline-none"
                        >
                          <span
                            className="w-5 h-5 rotate-45 border-2 transition-colors"
                            style={
                              isSpent
                                ? {
                                    backgroundColor: 'transparent',
                                    borderColor: 'var(--theme-border)',
                                  }
                                : {
                                    backgroundColor: 'var(--theme-accent)',
                                    borderColor: 'var(--theme-border)',
                                  }
                            }
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {!isPlay && (
          <div className="pt-2 border-t border-ink-rule space-y-2">
            <span className="sheet-label block">Espacios Máximos Manuales (Niveles 1–5)</span>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((lvl) => (
                <label key={lvl} className="text-center text-[11px]">
                  <span className="font-bold block">Nv.{lvl}</span>
                  <input
                    type="number"
                    min={0}
                    max={6}
                    placeholder={String(stats.spellSlotsMax[lvl] ?? 0)}
                    value={character.spellSlotsMaxOverride[lvl] ?? ''}
                    onChange={(e) => {
                      const next = { ...character.spellSlotsMaxOverride };
                      if (e.target.value === '') delete next[lvl];
                      else next[lvl] = Math.max(0, Number(e.target.value) || 0);
                      onChange({ ...character, spellSlotsMaxOverride: next });
                    }}
                    className="w-full min-h-[38px] border border-ink bg-paper text-center font-mono"
                  />
                </label>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Botón destacado del Buscador de Grimorio + Conjuro personalizado */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => setBrowserOpen(true)}
          className="btn-primary w-full shadow-ink"
        >
          <Search className="w-5 h-5" />
          <span>Explorar / Añadir Conjuros</span>
        </button>

        {!isPlay && (
          <div className="sheet-box-thin p-3 bg-paper-pure space-y-2">
            <button
              type="button"
              onClick={() => setShowCustomForm((v) => !v)}
              className="text-xs font-bold underline text-ink-secondary flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              {showCustomForm
                ? 'Ocultar formulario de conjuro personalizado'
                : 'Crear conjuro personalizado manual'}
            </button>

            {showCustomForm && (
              <form onSubmit={addCustomSpell} className="space-y-2 pt-2 border-t border-ink-rule">
                <div className="grid grid-cols-3 gap-2">
                  <input
                    className="paper-input col-span-2 text-sm"
                    required
                    placeholder="Nombre del conjuro"
                    value={customSpell.name}
                    onChange={(e) => setCustomSpell({ ...customSpell, name: e.target.value })}
                  />
                  <select
                    className="paper-select text-xs"
                    value={customSpell.level}
                    onChange={(e) =>
                      setCustomSpell({ ...customSpell, level: Number(e.target.value) })
                    }
                  >
                    <option value={0}>Truco</option>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((l) => (
                      <option key={l} value={l}>
                        Nivel {l}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    className="paper-input text-xs"
                    placeholder="Tiempo (1 acción)"
                    value={customSpell.castingTime}
                    onChange={(e) =>
                      setCustomSpell({ ...customSpell, castingTime: e.target.value })
                    }
                  />
                  <input
                    className="paper-input text-xs"
                    placeholder="Alcance (60 pies)"
                    value={customSpell.range}
                    onChange={(e) => setCustomSpell({ ...customSpell, range: e.target.value })}
                  />
                </div>
                <textarea
                  className="paper-textarea text-xs"
                  rows={2}
                  placeholder="Descripción del conjuro..."
                  value={customSpell.description}
                  onChange={(e) =>
                    setCustomSpell({ ...customSpell, description: e.target.value })
                  }
                />
                <button type="submit" className="btn-ink w-full text-xs">
                  Guardar Conjuro
                </button>
              </form>
            )}
          </div>
        )}
      </div>

      <RpgDivider variant="d20" />

      {/* Listado de Trucos y Conjuros */}
      <section className="space-y-3">
        <div className="flex items-center justify-between border-b-2 border-ink pb-1.5">
          <h2 className="sheet-title text-base uppercase tracking-wider flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-crimson" /> Conjuros ({unifiedSpells.length})
          </h2>
          <button
            type="button"
            onClick={toggleSoundMuted}
            title={soundMuted ? 'Activar sonidos' : 'Silenciar sonidos'}
            aria-label={soundMuted ? 'Activar sonido' : 'Silenciar sonido'}
            className={`min-w-[34px] min-h-[34px] border border-ink flex items-center justify-center ${
              soundMuted ? 'bg-paper text-ink-muted' : 'bg-paper-pure text-ink hover:bg-paper-muted'
            }`}
          >
            {soundMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>

        {/* Barra compacta de búsqueda y filtros rápidos */}
        {unifiedSpells.length > 0 && (
          <div className="sheet-box-thin p-2.5 bg-paper-pure space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={spellSearch}
                onChange={(e) => setSpellSearch(e.target.value)}
                placeholder="Buscar por nombre, escuela o descripción..."
                aria-label="Buscar conjuros"
                className="paper-input w-full pl-8 pr-8 text-xs sm:text-sm min-h-[38px]"
              />
              {spellSearch && (
                <button
                  type="button"
                  onClick={() => setSpellSearch('')}
                  aria-label="Borrar búsqueda"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtros rápidos de conjuros">
              {SPELL_FILTER_CHIPS.map((chip) => {
                const active = activeFilters.includes(chip.key);
                return (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => toggleSpellFilter(chip.key)}
                    aria-pressed={active}
                    className={`min-h-[34px] px-2.5 text-[11px] font-bold border transition-colors ${
                      active
                        ? 'bg-crimson text-white border-ink'
                        : 'bg-paper text-ink border-ink-rule hover:border-ink hover:bg-paper-muted'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            {hasActiveSpellFilters && (
              <div className="flex items-center justify-between pt-1.5 border-t border-ink-rule text-xs">
                <span className="text-ink-muted font-mono">
                  {visibleSpells.length} {visibleSpells.length === 1 ? 'conjuro' : 'conjuros'}
                </span>
                <button
                  type="button"
                  onClick={clearSpellFilters}
                  className="text-xs font-bold text-crimson hover:underline flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Limpiar</span>
                </button>
              </div>
            )}
          </div>
        )}

        {visibleSpells.length === 0 ? (
          <div className="sheet-box-thin p-5 text-center text-xs text-ink-secondary">
            {hasActiveSpellFilters ? (
              <>
                No hay conjuros que coincidan con los filtros activos.{' '}
                <button
                  type="button"
                  onClick={clearSpellFilters}
                  className="font-bold text-crimson underline ml-1"
                >
                  Limpiar filtros
                </button>
              </>
            ) : (
              <>
                No hay conjuros registrados. Pulsa <strong>Explorar / Añadir Conjuros</strong> para buscar en el catálogo.
              </>
            )}
          </div>
        ) : (
          Array.from(groupedSpells.entries()).map(([lvl, list]) => (
            <div key={lvl} className="space-y-1.5">
              <h3 className="sheet-label text-crimson">
                {lvl === 0 ? 'Trucos (Nivel 0)' : `Conjuros de Nivel ${lvl}`}
              </h3>
              <div className="sheet-box divide-y divide-ink-rule">
                {list.map((sp) => {
                  const open = expandedSpellId === sp.key;
                  const isKnownOrPrepared =
                    sp.level === 0 ||
                    sp.prepared ||
                    sp.badgeType === 'always-prepared' ||
                    sp.badgeType === 'innate';
                  const selectedCastLevel =
                    sp.level === 0 ? 0 : Math.max(sp.level, castLevels[sp.key] ?? sp.level);
                  const rollConfig = getSpellRollConfig(
                    sp,
                    character.level,
                    stats,
                    selectedCastLevel
                  );
                  const isCritArmed = Boolean(critSpells[sp.key]);
                  const showRollActions =
                    isPlay &&
                    isKnownOrPrepared &&
                    (rollConfig.hasAttackRoll || Boolean(rollConfig.rollFormula));

                  const handleAttackRoll = () => {
                    if (stats.spellAttackBonus === null) return;
                    const entry = performD20Roll(`Ataque: ${sp.name}`, stats.spellAttackBonus);
                    if (entry.isCrit) {
                      setCritSpells((prev) => ({ ...prev, [sp.key]: true }));
                    }
                  };

                  const handleDamageOrHealRoll = () => {
                    if (!rollConfig.rollFormula) return;
                    const useCrit = isCritArmed && !rollConfig.isHealing;
                    const formulaToRoll = useCrit
                      ? buildCriticalDamageFormula(rollConfig.rollFormula)
                      : rollConfig.rollFormula;
                    const upcastSuffix =
                      selectedCastLevel > sp.level ? ` (Nv. ${selectedCastLevel})` : '';
                    const typeSuffix = rollConfig.damageTypeLabel
                      ? ` · ${rollConfig.damageTypeLabel}`
                      : '';
                    const rollLabel = rollConfig.isHealing
                      ? `Curación: ${sp.name}${upcastSuffix}`
                      : useCrit
                      ? `Daño Crítico: ${sp.name}${upcastSuffix}${typeSuffix}`
                      : `Daño: ${sp.name}${upcastSuffix}${typeSuffix}`;

                    performFormulaRoll(
                      formulaToRoll,
                      rollLabel,
                      'normal',
                      useCrit,
                      rollConfig.isHealing ? undefined : { sound: 'none' }
                    );

                    if (!rollConfig.isHealing) {
                      playDamageSound(rollConfig.damageType, soundMuted);
                    }

                    if (useCrit) {
                      setCritSpells((prev) => ({ ...prev, [sp.key]: false }));
                    }
                  };

                  return (
                    <div key={sp.key} className="p-3">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedSpellId(open ? null : sp.key)}
                          className="flex-1 text-left min-w-0"
                        >
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-sm">{sp.name}</span>
                            {sp.concentration && (
                              <span className="text-[10px] font-bold px-1 border border-crimson text-crimson">
                                C
                              </span>
                            )}
                            {sp.ritual && (
                              <span className="text-[10px] font-bold px-1 border border-ink">
                                R
                              </span>
                            )}
                            {sp.badgeType === 'always-prepared' && (
                              <span
                                title={sp.originLabel}
                                className="text-[10px] font-bold uppercase px-1.5 py-0.5 bg-crimson text-white"
                              >
                                Siempre prep.
                              </span>
                            )}
                            {sp.badgeType === 'innate' && (
                              <span
                                title={sp.originLabel}
                                className="text-[10px] font-bold uppercase px-1.5 py-0.5 border border-crimson text-crimson bg-crimson-soft"
                              >
                                Innato
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-ink-secondary truncate">
                            {sp.castingTime} · {sp.range}
                            {sp.damageOrEffect ? ` · ${sp.damageOrEffect}` : ''}
                          </p>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {sp.concentration && (
                            <button
                              type="button"
                              onClick={() => toggleConcentrationSpell(sp.name)}
                              title={
                                character.concentrationSpell === sp.name
                                  ? 'Terminar concentración'
                                  : 'Activar concentración en este conjuro'
                              }
                              className={`min-h-[38px] px-2 text-[10px] font-bold uppercase border flex items-center gap-1 ${
                                character.concentrationSpell === sp.name
                                  ? 'bg-crimson text-white border-ink'
                                  : 'bg-paper-pure text-crimson border-crimson hover:bg-crimson-soft'
                              }`}
                            >
                              <Focus className="w-3 h-3" />
                              <span>{character.concentrationSpell === sp.name ? 'Activa' : 'Conc.'}</span>
                            </button>
                          )}
                          {sp.isCharacterSpell && sp.level > 0 && (
                            <button
                              type="button"
                              onClick={() => togglePrepared(sp.id)}
                              title="Preparado"
                              className={`min-h-[38px] px-2 text-[10px] font-bold uppercase border ${
                                sp.prepared
                                  ? 'bg-ink text-white border-ink'
                                  : 'bg-paper text-ink-muted border-ink-rule'
                              }`}
                            >
                              {sp.prepared ? 'Prep.' : 'No'}
                            </button>
                          )}
                          {!isPlay && sp.isCharacterSpell && (
                            <button
                              type="button"
                              onClick={() => removeSpell(sp.id)}
                              className="min-w-[38px] min-h-[38px] flex items-center justify-center border border-crimson text-crimson"
                              aria-label="Eliminar conjuro"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setExpandedSpellId(open ? null : sp.key)}
                            className="min-w-[36px] min-h-[38px] flex items-center justify-center"
                            aria-label="Detalles del conjuro"
                          >
                            {open ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {showRollActions && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          {rollConfig.hasAttackRoll && (
                            <button
                              type="button"
                              disabled={stats.spellcastingAbility === null}
                              onClick={handleAttackRoll}
                              title={
                                stats.spellcastingAbility === null
                                  ? 'Configura la característica de lanzamiento en Modo Edición'
                                  : `Tirar ataque de conjuro (${formatSigned(stats.spellAttackBonus ?? 0)})`
                              }
                              className={`min-h-[36px] px-2.5 border-2 border-ink text-xs font-bold flex items-center gap-1.5 transition-colors ${
                                stats.spellcastingAbility === null
                                  ? 'bg-paper text-ink-muted cursor-not-allowed border-ink-rule'
                                  : 'bg-paper-pure text-ink hover:bg-paper-muted active:border-crimson'
                              }`}
                            >
                              <Dices className="w-3.5 h-3.5 text-crimson shrink-0" />
                              <span className="num">
                                Ataque (
                                {stats.spellAttackBonus !== null
                                  ? formatSigned(stats.spellAttackBonus)
                                  : '—'}
                                )
                              </span>
                            </button>
                          )}

                          {rollConfig.canUpcast && (
                            <select
                              aria-label={`Nivel de lanzamiento de ${sp.name}`}
                              value={selectedCastLevel}
                              onChange={(e) =>
                                setCastLevels((prev) => ({
                                  ...prev,
                                  [sp.key]: Number(e.target.value),
                                }))
                              }
                              className="min-h-[36px] px-1.5 border-2 border-ink bg-paper text-ink font-mono font-bold text-xs"
                            >
                              {Array.from(
                                { length: Math.max(1, 10 - sp.level) },
                                (_, idx) => sp.level + idx
                              ).map((lvlOption) => (
                                <option key={lvlOption} value={lvlOption}>
                                  Nv. {lvlOption}
                                </option>
                              ))}
                            </select>
                          )}

                          {rollConfig.rollFormula && (
                            <button
                              type="button"
                              onClick={handleDamageOrHealRoll}
                              className={`min-h-[36px] px-2.5 border-2 border-ink text-xs font-bold flex items-center gap-1.5 transition-colors active:translate-y-[1px] ${
                                rollConfig.isHealing
                                  ? 'bg-paper-pure text-ink hover:bg-paper-muted'
                                  : isCritArmed
                                  ? 'bg-crimson text-white hover:bg-crimson-dark'
                                  : 'bg-ink text-white hover:bg-crimson'
                              }`}
                            >
                              {rollConfig.isHealing ? (
                                <Heart className="w-3.5 h-3.5 text-crimson shrink-0" />
                              ) : (
                                <Flame className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>
                                {rollConfig.isHealing
                                  ? 'Curar'
                                  : isCritArmed
                                  ? 'Crítico ×2'
                                  : 'Daño'}
                              </span>
                              <span className="font-mono num">
                                {isCritArmed && !rollConfig.isHealing
                                  ? buildCriticalDamageFormula(rollConfig.rollFormula)
                                  : rollConfig.rollFormula}
                                {rollConfig.damageTypeLabel
                                  ? ` ${rollConfig.damageTypeLabel}`
                                  : ''}
                              </span>
                            </button>
                          )}

                          {rollConfig.hasAttackRoll && stats.spellcastingAbility === null && (
                            <span className="text-[11px] text-crimson font-medium">
                              Elige el atributo mágico en Modo Edición.
                            </span>
                          )}
                        </div>
                      )}

                      {open && (
                        <div className="mt-2.5 pt-2.5 border-t border-ink-rule text-xs space-y-1.5 bg-paper p-2.5">
                          <p className="text-ink-secondary">
                            <strong>Escuela:</strong> {sp.school} · <strong>Comp.:</strong>{' '}
                            {sp.components} · <strong>Duración:</strong> {sp.duration}
                          </p>
                          {sp.originLabel && (
                            <p className="text-[11px] font-bold text-crimson">
                              Origen: {sp.originLabel} (
                              {sp.badgeType === 'always-prepared'
                                ? 'Siempre preparado'
                                : 'Conjuro innato'}
                              )
                            </p>
                          )}
                          <p className="text-ink leading-relaxed">{sp.description}</p>
                          {sp.higherLevels && (
                            <p className="text-ink-secondary leading-relaxed border-l-2 border-crimson pl-2">
                              <strong>A niveles superiores:</strong> {sp.higherLevels}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </section>

      <SpellBrowserModal
        open={browserOpen}
        onClose={() => setBrowserOpen(false)}
        character={character}
        onAddSpell={addSpellFromBrowser}
        onRemoveSpellByCatalogId={removeSpellByCatalogDef}
      />
    </div>
  );
};
