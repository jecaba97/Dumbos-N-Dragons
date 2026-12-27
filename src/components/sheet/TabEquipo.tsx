import React, { useMemo, useState } from 'react';
import { Backpack, Coins, Plus, Scale, Search, Trash2, X } from 'lucide-react';
import { generateId, normalizeSearchText } from '../../engine/rules';
import type { Character, CurrencyPurse, DerivedCharacterStats, InventoryItem } from '../../types/dnd';
import { RpgDivider } from '../ui/RpgDecorations';

interface TabEquipoProps {
  character: Character;
  stats: DerivedCharacterStats;
  mode: 'play' | 'edit';
  onChange: (updated: Character) => void;
}

const COIN_META: Array<{ key: keyof CurrencyPurse; label: string; full: string }> = [
  { key: 'pc', label: 'PC', full: 'Cobre' },
  { key: 'pp', label: 'PP', full: 'Plata' },
  { key: 'pe', label: 'PE', full: 'Electro' },
  { key: 'po', label: 'PO', full: 'Oro' },
  { key: 'ppt', label: 'PPT', full: 'Platino' },
];

type InventoryFilterKey = 'equipped' | 'notes' | 'weighted' | 'multiple';

const INVENTORY_FILTER_CHIPS: Array<{ key: InventoryFilterKey; label: string }> = [
  { key: 'equipped', label: 'Equipado' },
  { key: 'notes', label: 'Con notas' },
  { key: 'weighted', label: 'Con peso' },
  { key: 'multiple', label: 'Múltiples' },
];

export const TabEquipo: React.FC<TabEquipoProps> = ({
  character,
  stats,
  mode,
  onChange,
}) => {
  const isPlay = mode === 'play';

  const [newName, setNewName] = useState('');
  const [newQty, setNewQty] = useState('1');
  const [newWeight, setNewWeight] = useState('1');
  const [newNotes, setNewNotes] = useState('');
  const [invSearch, setInvSearch] = useState('');
  const [invFilters, setInvFilters] = useState<InventoryFilterKey[]>([]);

  const toggleInvFilter = (key: InventoryFilterKey) => {
    setInvFilters((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const hasActiveInvFilters = invSearch.trim().length > 0 || invFilters.length > 0;

  const clearInvFilters = () => {
    setInvSearch('');
    setInvFilters([]);
  };

  const visibleInventory = useMemo(() => {
    const query = normalizeSearchText(invSearch);
    const filterSet = new Set(invFilters);

    return character.inventory.filter((item) => {
      if (filterSet.has('equipped') && !item.equipped) return false;
      if (filterSet.has('notes') && !item.notes?.trim()) return false;
      if (filterSet.has('weighted') && !(item.weight > 0)) return false;
      if (filterSet.has('multiple') && !(item.quantity > 1)) return false;

      if (query) {
        const haystack = normalizeSearchText(`${item.name} ${item.notes ?? ''}`);
        if (!haystack.includes(query)) return false;
      }

      return true;
    });
  }, [character.inventory, invSearch, invFilters]);

  const updateCoin = (key: keyof CurrencyPurse, nextVal: number) => {
    onChange({
      ...character,
      coins: {
        ...character.coins,
        [key]: Math.max(0, nextVal),
      },
    });
  };

  const addItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const item: InventoryItem = {
      id: generateId('inv'),
      name: newName.trim(),
      quantity: Math.max(1, Number(newQty) || 1),
      weight: Math.max(0, Number(newWeight) || 0),
      notes: newNotes.trim() || undefined,
    };
    onChange({
      ...character,
      inventory: [...character.inventory, item],
    });
    setNewName('');
    setNewQty('1');
    setNewWeight('1');
    setNewNotes('');
  };

  const updateQty = (id: string, delta: number) => {
    onChange({
      ...character,
      inventory: character.inventory.map((it) =>
        it.id === id ? { ...it, quantity: Math.max(0, it.quantity + delta) } : it
      ),
    });
  };

  const removeItem = (id: string) => {
    onChange({
      ...character,
      inventory: character.inventory.filter((it) => it.id !== id),
    });
  };

  const overloaded = stats.totalWeight > stats.carryingCapacity;

  return (
    <div className="space-y-4">
      {/* Gestor de Monedas (PC, PP, PE, PO, PPT) */}
      <section className="sheet-box p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-ink pb-1.5">
          <h2 className="sheet-title text-base uppercase tracking-wider flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-crimson" /> Monedero
          </h2>
          <span className="text-[11px] text-ink-secondary">PC · PP · PE · PO · PPT</span>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {COIN_META.map((c) => {
            const val = character.coins[c.key] ?? 0;
            return (
              <div key={c.key} className="border-2 border-ink bg-paper p-1.5 text-center space-y-1">
                <span className="text-[10px] font-bold uppercase block" title={c.full}>
                  {c.label}
                </span>
                <input
                  type="number"
                  min={0}
                  value={val}
                  aria-label={`Monedas de ${c.full}`}
                  onChange={(e) => updateCoin(c.key, Number(e.target.value) || 0)}
                  className="w-full min-h-[38px] border border-ink bg-paper-pure text-center font-mono font-bold text-sm num"
                />
                <div className="grid grid-cols-2 gap-0.5">
                  <button
                    type="button"
                    onClick={() => updateCoin(c.key, val - 1)}
                    className="h-8 border border-ink bg-paper-pure font-mono text-xs font-bold active:bg-paper-muted"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    onClick={() => updateCoin(c.key, val + 1)}
                    className="h-8 border border-ink bg-paper-pure font-mono text-xs font-bold active:bg-paper-muted"
                  >
                    +
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Peso y Capacidad de Carga */}
      <section
        className={`sheet-box p-3.5 flex items-center justify-between gap-3 ${
          overloaded ? 'border-crimson bg-crimson-soft' : ''
        }`}
      >
        <div className="flex items-center gap-2">
          <Scale className={`w-5 h-5 ${overloaded ? 'text-crimson' : 'text-ink'}`} />
          <div>
            <span className="sheet-label block">Peso Transportado</span>
            <span className="text-[11px] text-ink-secondary">
              Capacidad (FUE × 15): {stats.carryingCapacity} lb
              {overloaded ? ' · ¡Sobrecargado!' : ''}
            </span>
          </div>
        </div>
        <span
          className={`font-mono font-bold text-xl num ${
            overloaded ? 'text-crimson' : 'text-ink'
          }`}
        >
          {stats.totalWeight} lb
        </span>
      </section>

      {/* Formulario añadir objeto */}
      <form onSubmit={addItem} className="sheet-box-thin p-3.5 space-y-2.5 bg-paper-pure">
        <p className="sheet-label text-ink">Añadir Objeto al Inventario</p>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input
            className="paper-input sm:col-span-2 text-sm"
            required
            placeholder="Ej. Poción de curación, Cuerda..."
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <input
            type="number"
            min={1}
            className="paper-input font-mono text-sm"
            placeholder="Cant."
            aria-label="Cantidad"
            value={newQty}
            onChange={(e) => setNewQty(e.target.value)}
          />
          <input
            type="number"
            min={0}
            step={0.5}
            className="paper-input font-mono text-sm"
            placeholder="Peso (lb)"
            aria-label="Peso por unidad"
            value={newWeight}
            onChange={(e) => setNewWeight(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <input
            className="paper-input flex-1 text-xs"
            placeholder="Notas opcionales (ej. 2d4+2 PG)"
            value={newNotes}
            onChange={(e) => setNewNotes(e.target.value)}
          />
          <button type="submit" className="btn-primary shrink-0">
            <Plus className="w-4 h-4" /> Añadir
          </button>
        </div>
      </form>

      <RpgDivider variant="diamond" />

      {/* Lista de Inventario */}
      <section className="space-y-2">
        <div className="flex items-center justify-between border-b-2 border-ink pb-1">
          <h2 className="sheet-title text-base uppercase tracking-wider flex items-center gap-1.5">
            <Backpack className="w-4 h-4 text-crimson" /> Inventario ({character.inventory.length})
          </h2>
          <span className="text-[11px] text-ink-secondary">Cant. y peso</span>
        </div>

        {/* Barra compacta de búsqueda y filtros rápidos */}
        {character.inventory.length > 0 && (
          <div className="sheet-box-thin p-2.5 bg-paper-pure space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={invSearch}
                onChange={(e) => setInvSearch(e.target.value)}
                placeholder="Buscar por nombre o notas..."
                aria-label="Buscar objetos del inventario"
                className="paper-input w-full pl-8 pr-8 text-xs sm:text-sm min-h-[38px]"
              />
              {invSearch && (
                <button
                  type="button"
                  onClick={() => setInvSearch('')}
                  aria-label="Borrar búsqueda"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtros rápidos de inventario">
              {INVENTORY_FILTER_CHIPS.map((chip) => {
                const active = invFilters.includes(chip.key);
                return (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => toggleInvFilter(chip.key)}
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

            {hasActiveInvFilters && (
              <div className="flex items-center justify-between pt-1.5 border-t border-ink-rule text-xs">
                <span className="text-ink-muted font-mono">
                  {visibleInventory.length} {visibleInventory.length === 1 ? 'objeto' : 'objetos'}
                </span>
                <button
                  type="button"
                  onClick={clearInvFilters}
                  className="text-xs font-bold text-crimson hover:underline flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Limpiar</span>
                </button>
              </div>
            )}
          </div>
        )}

        {visibleInventory.length === 0 ? (
          <div className="sheet-box-thin p-5 text-center text-xs text-ink-secondary">
            {hasActiveInvFilters ? (
              <>
                No hay objetos que coincidan con los filtros activos.{' '}
                <button
                  type="button"
                  onClick={clearInvFilters}
                  className="font-bold text-crimson underline ml-1"
                >
                  Limpiar filtros
                </button>
              </>
            ) : (
              'Tu mochila está vacía. Usa el formulario superior para añadir objetos.'
            )}
          </div>
        ) : (
          <div className="sheet-box divide-y divide-ink-rule">
            {visibleInventory.map((item) => (
              <div key={item.id} className="p-3 flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-sm truncate">{item.name}</p>
                  <p className="text-[11px] text-ink-secondary font-mono">
                    {item.weight} lb/ud · Total: {Math.round(item.weight * item.quantity * 10) / 10} lb
                    {item.notes ? ` · ${item.notes}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateQty(item.id, -1)}
                    aria-label="Restar cantidad"
                    className="w-10 h-10 border border-ink bg-paper-pure font-mono font-bold active:bg-paper-muted"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-mono font-bold text-sm num">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQty(item.id, 1)}
                    aria-label="Sumar cantidad"
                    className="w-10 h-10 border border-ink bg-paper-pure font-mono font-bold active:bg-paper-muted"
                  >
                    +
                  </button>
                  {!isPlay && (
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label="Eliminar objeto"
                      className="w-10 h-10 ml-1 flex items-center justify-center border border-crimson text-crimson"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
