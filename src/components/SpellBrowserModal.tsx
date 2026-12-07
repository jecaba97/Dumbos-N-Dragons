import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { normalizeSearchText } from '../engine/rules';
import { useAppStore } from '../store/useAppStore';
import type { Character, SpellDefinition } from '../types/dnd';

interface SpellBrowserModalProps {
  open: boolean;
  onClose: () => void;
  character: Character;
  onAddSpell: (spell: SpellDefinition) => void;
  onRemoveSpellByCatalogId: (spell: SpellDefinition) => void;
}

const LEVEL_OPTIONS: Array<{ value: number | 'all'; label: string }> = [
  { value: 'all', label: 'Todos' },
  { value: 0, label: 'Truco' },
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4' },
  { value: 5, label: '5' },
  { value: 6, label: '6' },
  { value: 7, label: '7' },
  { value: 8, label: '8' },
  { value: 9, label: '9' },
];

export const SpellBrowserModal: React.FC<SpellBrowserModalProps> = ({
  open,
  onClose,
  character,
  onAddSpell,
  onRemoveSpellByCatalogId,
}) => {
  const { allSpells, allClasses } = useAppStore();

  const [query, setQuery] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<number | 'all'>('all');
  const [onlyMyClass, setOnlyMyClass] = useState(Boolean(character.classId));
  const [classFilter, setClassFilter] = useState<string>('');
  const [onlyConcentration, setOnlyConcentration] = useState(false);
  const [onlyRitual, setOnlyRitual] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const ownedSpellIds = useMemo(() => {
    const ids = new Set<string>();
    const names = new Set<string>();
    for (const s of character.spells) {
      if (s.spellId) ids.add(s.spellId);
      names.add(normalizeSearchText(s.name));
    }
    return { ids, names };
  }, [character.spells]);

  const isOwned = (sp: SpellDefinition): boolean =>
    ownedSpellIds.ids.has(sp.id) || ownedSpellIds.names.has(normalizeSearchText(sp.name));

  const filteredSpells = useMemo(() => {
    const normQuery = normalizeSearchText(query);
    const activeClassId = onlyMyClass ? character.classId : classFilter;

    return allSpells
      .filter((sp) => {
        if (normQuery && !normalizeSearchText(sp.name).includes(normQuery)) {
          return false;
        }
        if (selectedLevel !== 'all' && sp.level !== selectedLevel) {
          return false;
        }
        if (activeClassId && !sp.classes.includes(activeClassId)) {
          return false;
        }
        if (onlyConcentration && !sp.concentration) {
          return false;
        }
        if (onlyRitual && !sp.ritual) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  }, [
    allSpells,
    query,
    selectedLevel,
    onlyMyClass,
    classFilter,
    character.classId,
    onlyConcentration,
    onlyRitual,
  ]);

  if (!open) return null;

  const resetFilters = () => {
    setQuery('');
    setSelectedLevel('all');
    setOnlyMyClass(false);
    setClassFilter('');
    setOnlyConcentration(false);
    setOnlyRitual(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-paper flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="Explorador de Grimorio"
    >
      {/* Cabecera fija Pen & Paper */}
      <header className="bg-paper-pure border-b-2 border-ink px-4 py-3 shrink-0">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-5 h-5 text-crimson shrink-0" />
            <div className="min-w-0">
              <h2 className="sheet-title text-lg leading-tight truncate">
                Explorar / Añadir Conjuros
              </h2>
              <p className="text-[11px] text-ink-secondary truncate">
                {filteredSpells.length} de {allSpells.length} conjuros en catálogo ·{' '}
                {character.spells.length} en grimorio
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar explorador"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center border-2 border-ink bg-paper-pure hover:bg-paper-muted shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Zona de búsqueda y filtros táctiles */}
      <div className="bg-paper-pure border-b-2 border-ink px-4 py-3 shrink-0">
        <div className="max-w-2xl mx-auto space-y-2.5">
          {/* Buscador insensible a mayúsculas y tildes */}
          <div className="relative">
            <Search className="w-4 h-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar conjuro por nombre (ej. curacion, fuego, escudo)..."
              className="paper-input pl-9 pr-9 text-sm"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-ink-secondary hover:text-ink"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filtro por Nivel */}
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {LEVEL_OPTIONS.map((opt) => {
              const active = selectedLevel === opt.value;
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  onClick={() => setSelectedLevel(opt.value)}
                  className={`min-h-[36px] px-2.5 text-xs font-mono font-bold border-2 border-ink shrink-0 transition-colors ${
                    active
                      ? 'bg-crimson text-white border-crimson'
                      : 'bg-paper-pure text-ink hover:bg-paper-muted'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Filtro por Clase y Etiquetas (Concentración / Ritual) */}
          <div className="flex flex-wrap items-center gap-1.5">
            {character.classId && (
              <button
                type="button"
                onClick={() => {
                  setOnlyMyClass((v) => !v);
                  setClassFilter('');
                }}
                className={`min-h-[38px] px-3 text-xs font-bold border-2 border-ink transition-colors ${
                  onlyMyClass
                    ? 'bg-crimson text-white border-crimson'
                    : 'bg-paper-pure text-ink hover:bg-paper-muted'
                }`}
              >
                Solo mi clase ({character.className})
              </button>
            )}

            <select
              aria-label="Filtrar por clase"
              value={onlyMyClass ? character.classId : classFilter}
              onChange={(e) => {
                setOnlyMyClass(false);
                setClassFilter(e.target.value);
              }}
              className="min-h-[38px] px-2.5 border-2 border-ink bg-paper-pure text-xs font-semibold"
            >
              <option value="">Todas las clases</option>
              {allClasses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlyConcentration((v) => !v)}
              className={`min-h-[38px] px-3 text-xs font-bold border-2 border-ink transition-colors ${
                onlyConcentration
                  ? 'bg-crimson text-white border-crimson'
                  : 'bg-paper-pure text-ink hover:bg-paper-muted'
              }`}
            >
              Concentración (C)
            </button>

            <button
              type="button"
              onClick={() => setOnlyRitual((v) => !v)}
              className={`min-h-[38px] px-3 text-xs font-bold border-2 border-ink transition-colors ${
                onlyRitual
                  ? 'bg-crimson text-white border-crimson'
                  : 'bg-paper-pure text-ink hover:bg-paper-muted'
              }`}
            >
              Ritual (R)
            </button>
          </div>
        </div>
      </div>

      {/* Lista optimizada de conjuros */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        <div className="max-w-2xl mx-auto space-y-2">
          {filteredSpells.length === 0 ? (
            <div className="sheet-box p-6 text-center space-y-2">
              <p className="font-bold text-sm">No se encontraron conjuros con estos filtros.</p>
              <button type="button" onClick={resetFilters} className="btn-paper-thin text-xs mx-auto">
                Restablecer filtros
              </button>
            </div>
          ) : (
            filteredSpells.map((sp) => {
              const expanded = expandedId === sp.id;
              const owned = isOwned(sp);
              return (
                <div
                  key={sp.id}
                  className={`border-2 bg-paper-pure transition-colors ${
                    owned ? 'border-crimson' : 'border-ink'
                  }`}
                >
                  <div className="p-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setExpandedId(expanded ? null : sp.id)}
                      className="flex-1 text-left min-w-0"
                    >
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 border border-ink bg-paper">
                          {sp.level === 0 ? 'Truco' : `Nv.${sp.level}`}
                        </span>
                        <span className="font-bold text-sm">{sp.name}</span>
                        {sp.concentration && (
                          <span
                            title="Concentración"
                            className="text-[10px] font-bold px-1 border border-crimson text-crimson"
                          >
                            C
                          </span>
                        )}
                        {sp.ritual && (
                          <span
                            title="Ritual"
                            className="text-[10px] font-bold px-1 border border-ink text-ink"
                          >
                            R
                          </span>
                        )}
                        {owned && (
                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 bg-crimson text-white">
                            En grimorio
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-ink-secondary mt-0.5 truncate">
                        {sp.school} · {sp.castingTime} · {sp.range}
                      </p>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          owned ? onRemoveSpellByCatalogId(sp) : onAddSpell(sp)
                        }
                        className={`min-h-[38px] px-2.5 text-xs font-bold border-2 flex items-center gap-1 ${
                          owned
                            ? 'border-crimson text-crimson bg-paper-pure hover:bg-crimson-soft'
                            : 'border-ink bg-ink text-white hover:bg-crimson hover:border-crimson'
                        }`}
                        aria-label={owned ? `Quitar ${sp.name}` : `Añadir ${sp.name}`}
                      >
                        {owned ? (
                          <>
                            <Trash2 className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Quitar</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Añadir</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setExpandedId(expanded ? null : sp.id)}
                        aria-label="Ver detalles"
                        className="min-w-[34px] min-h-[38px] flex items-center justify-center"
                      >
                        {expanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {expanded && (
                    <div className="px-3 pb-3 pt-2 border-t border-ink-rule bg-paper text-xs space-y-2">
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                        <p>
                          <strong>Tiempo:</strong> {sp.castingTime}
                        </p>
                        <p>
                          <strong>Alcance:</strong> {sp.range}
                        </p>
                        <p>
                          <strong>Componentes:</strong> {sp.components}
                        </p>
                        <p>
                          <strong>Duración:</strong> {sp.duration}
                        </p>
                      </div>

                      {sp.damageOrEffect && (
                        <p className="font-mono text-[11px] font-bold text-crimson">
                          Efecto: {sp.damageOrEffect}
                        </p>
                      )}

                      <p className="text-ink leading-relaxed">{sp.description}</p>

                      {sp.higherLevels && (
                        <p className="text-ink-secondary leading-relaxed border-l-2 border-crimson pl-2">
                          <strong>A niveles superiores:</strong> {sp.higherLevels}
                        </p>
                      )}

                      <div className="pt-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            owned ? onRemoveSpellByCatalogId(sp) : onAddSpell(sp)
                          }
                          className={owned ? 'btn-paper-thin text-xs text-crimson border-crimson' : 'btn-primary text-xs min-h-[40px]'}
                        >
                          {owned ? (
                            <>
                              <Trash2 className="w-4 h-4" /> Quitar del Grimorio
                            </>
                          ) : (
                            <>
                              <Check className="w-4 h-4" /> Añadir al Grimorio
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
