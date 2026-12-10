import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Dices,
  Focus,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ABILITY_KEYS, ABILITY_LABELS } from '../../data/constants';
import { formatSigned, generateId, normalizeSearchText } from '../../engine/rules';
import { useAppStore } from '../../store/useAppStore';
import type {
  AbilityKey,
  Character,
  CharacterSpell,
  DerivedCharacterStats,
  SpellDefinition,
} from '../../types/dnd';
import { SpellBrowserModal } from '../SpellBrowserModal';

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

export const TabGrimorio: React.FC<TabGrimorioProps> = ({
  character,
  stats,
  mode,
  onChange,
}) => {
  const { performD20Roll } = useAppStore();
  const isPlay = mode === 'play';

  const [onlyPrepared, setOnlyPrepared] = useState(false);
  const [expandedSpellId, setExpandedSpellId] = useState<string | null>(null);
  const [browserOpen, setBrowserOpen] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);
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

  const visibleSpells = unifiedSpells.filter((s) =>
    !onlyPrepared
      ? true
      : s.level === 0 ||
        s.prepared ||
        s.badgeType === 'always-prepared' ||
        s.badgeType === 'innate'
  );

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
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: stats.pactSlotsMax }).map((_, i) => {
                const spent = i < character.pactSlotsSpent;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => togglePactSlot(i)}
                    className={`w-11 h-11 border-2 border-ink font-mono font-bold text-sm ${
                      spent ? 'bg-crimson text-white' : 'bg-paper-pure text-ink'
                    }`}
                    aria-label={`Espacio de pacto ${i + 1}`}
                  >
                    {spent ? '✕' : '○'}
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
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {Array.from({ length: max }).map((_, i) => {
                      const isSpent = i < spent;
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => toggleSlot(lvl, i)}
                          aria-label={`Espacio nivel ${lvl} ranura ${i + 1}`}
                          className={`w-11 h-11 border-2 border-ink font-mono font-bold text-sm transition-colors ${
                            isSpent
                              ? 'bg-crimson text-white'
                              : 'bg-paper-pure text-ink hover:bg-paper-muted'
                          }`}
                        >
                          {isSpent ? '✕' : ''}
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

      {/* Listado de Trucos y Conjuros */}
      <section className="space-y-3">
        <div className="flex items-center justify-between border-b-2 border-ink pb-1.5">
          <h2 className="sheet-title text-base uppercase tracking-wider flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-crimson" /> Conjuros ({unifiedSpells.length})
          </h2>
          <button
            type="button"
            onClick={() => setOnlyPrepared((v) => !v)}
            className={`text-xs font-bold px-2.5 min-h-[34px] border border-ink ${
              onlyPrepared ? 'bg-ink text-white' : 'bg-paper-pure'
            }`}
          >
            {onlyPrepared ? 'Solo preparados' : 'Ver todos'}
          </button>
        </div>

        {visibleSpells.length === 0 ? (
          <div className="sheet-box-thin p-5 text-center text-xs text-ink-secondary">
            No hay conjuros registrados. Pulsa <strong>Explorar / Añadir Conjuros</strong> para buscar en el catálogo.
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
