import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Dices, Plus, Sparkles, Trash2 } from 'lucide-react';
import { ABILITY_KEYS, ABILITY_LABELS } from '../../data/constants';
import { SRD_SPELLS } from '../../data/spells';
import { formatSigned, generateId } from '../../engine/rules';
import { useAppStore } from '../../store/useAppStore';
import type { AbilityKey, Character, CharacterSpell, DerivedCharacterStats } from '../../types/dnd';

interface TabGrimorioProps {
  character: Character;
  stats: DerivedCharacterStats;
  mode: 'play' | 'edit';
  onChange: (updated: Character) => void;
}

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
  const [catalogSearch, setCatalogSearch] = useState('');
  const [selectedCatalogId, setSelectedCatalogId] = useState(SRD_SPELLS[0].id);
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

  const removeSpell = (id: string) => {
    onChange({
      ...character,
      spells: character.spells.filter((s) => s.id !== id),
    });
  };

  const addSpellFromCatalog = () => {
    const def = SRD_SPELLS.find((s) => s.id === selectedCatalogId);
    if (!def) return;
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
    };
    onChange({ ...character, spells: [...character.spells, next] });
  };

  const addCustomSpell = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customSpell.name.trim()) return;
    onChange({
      ...character,
      spells: [
        ...character.spells,
        { ...customSpell, id: generateId('cspl'), name: customSpell.name.trim() },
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
    });
    setShowCustomForm(false);
  };

  const slotLevels = Object.keys(stats.spellSlotsMax)
    .map(Number)
    .filter((lvl) => (stats.spellSlotsMax[lvl] ?? 0) > 0)
    .sort((a, b) => a - b);

  const visibleSpells = character.spells
    .filter((s) => (!onlyPrepared ? true : s.level === 0 || s.prepared))
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));

  const groupedSpells = new Map<number, CharacterSpell[]>();
  visibleSpells.forEach((s) => {
    const list = groupedSpells.get(s.level) ?? [];
    list.push(s);
    groupedSpells.set(s.level, list);
  });

  const filteredCatalog = SRD_SPELLS.filter((s) =>
    s.name.toLowerCase().includes(catalogSearch.trim().toLowerCase())
  );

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
                <div key={lvl} className="flex items-center justify-between gap-3 border-b border-ink-rule pb-2 last:border-b-0 last:pb-0">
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
                            isSpent ? 'bg-crimson text-white' : 'bg-paper-pure text-ink hover:bg-paper-muted'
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

      {/* Añadir Conjuros en Modo Edición */}
      {!isPlay && (
        <section className="sheet-box-thin p-3.5 space-y-2.5 bg-paper-pure">
          <p className="sheet-label text-ink">Añadir Conjuro al Grimorio (SRD 2024)</p>
          <input
            type="text"
            className="paper-input text-sm"
            placeholder="Filtrar conjuros por nombre..."
            value={catalogSearch}
            onChange={(e) => {
              setCatalogSearch(e.target.value);
              const first = SRD_SPELLS.find((s) =>
                s.name.toLowerCase().includes(e.target.value.toLowerCase())
              );
              if (first) setSelectedCatalogId(first.id);
            }}
          />
          <div className="flex gap-2">
            <select
              className="paper-select flex-1 text-sm"
              value={selectedCatalogId}
              onChange={(e) => setSelectedCatalogId(e.target.value)}
            >
              {filteredCatalog.map((s) => (
                <option key={s.id} value={s.id}>
                  [{s.level === 0 ? 'Truco' : `Nv.${s.level}`}] {s.name} ({s.school})
                </option>
              ))}
            </select>
            <button type="button" onClick={addSpellFromCatalog} className="btn-primary shrink-0">
              <Plus className="w-4 h-4" /> Añadir
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowCustomForm((v) => !v)}
            className="text-xs font-bold underline text-ink-secondary"
          >
            {showCustomForm ? 'Ocultar formulario de conjuro personalizado' : '+ Añadir conjuro personalizado'}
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
                  onChange={(e) => setCustomSpell({ ...customSpell, level: Number(e.target.value) })}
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
                  onChange={(e) => setCustomSpell({ ...customSpell, castingTime: e.target.value })}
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
                onChange={(e) => setCustomSpell({ ...customSpell, description: e.target.value })}
              />
              <button type="submit" className="btn-ink w-full text-xs">
                Guardar Conjuro
              </button>
            </form>
          )}
        </section>
      )}

      {/* Listado de Trucos y Conjuros */}
      <section className="space-y-3">
        <div className="flex items-center justify-between border-b-2 border-ink pb-1.5">
          <h2 className="sheet-title text-base uppercase tracking-wider flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-crimson" /> Conjuros ({character.spells.length})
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
            No hay conjuros registrados. Cambia a <strong>Modo Edición</strong> para añadir trucos o conjuros del catálogo.
          </div>
        ) : (
          Array.from(groupedSpells.entries()).map(([lvl, list]) => (
            <div key={lvl} className="space-y-1.5">
              <h3 className="sheet-label text-crimson">
                {lvl === 0 ? 'Trucos (Nivel 0)' : `Conjuros de Nivel ${lvl}`}
              </h3>
              <div className="sheet-box divide-y divide-ink-rule">
                {list.map((sp) => {
                  const open = expandedSpellId === sp.id;
                  return (
                    <div key={sp.id} className="p-3">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedSpellId(open ? null : sp.id)}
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
                          </div>
                          <p className="text-[11px] text-ink-secondary truncate">
                            {sp.castingTime} · {sp.range}
                            {sp.damageOrEffect ? ` · ${sp.damageOrEffect}` : ''}
                          </p>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {sp.level > 0 && (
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
                          {!isPlay && (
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
                            onClick={() => setExpandedSpellId(open ? null : sp.id)}
                            className="min-w-[36px] min-h-[38px] flex items-center justify-center"
                            aria-label="Detalles del conjuro"
                          >
                            {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {open && (
                        <div className="mt-2.5 pt-2.5 border-t border-ink-rule text-xs space-y-1.5 bg-paper p-2.5">
                          <p className="text-ink-secondary">
                            <strong>Escuela:</strong> {sp.school} · <strong>Comp.:</strong> {sp.components} ·{' '}
                            <strong>Duración:</strong> {sp.duration}
                          </p>
                          <p className="text-ink leading-relaxed">{sp.description}</p>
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
    </div>
  );
};
