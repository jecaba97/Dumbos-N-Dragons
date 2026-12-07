import React, { useState } from 'react';
import { Backpack, Coins, Plus, Scale, Trash2 } from 'lucide-react';
import { generateId } from '../../engine/rules';
import type { Character, CurrencyPurse, DerivedCharacterStats, InventoryItem } from '../../types/dnd';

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

      {/* Lista de Inventario */}
      <section className="space-y-2">
        <div className="flex items-center justify-between border-b-2 border-ink pb-1">
          <h2 className="sheet-title text-base uppercase tracking-wider flex items-center gap-1.5">
            <Backpack className="w-4 h-4 text-crimson" /> Inventario ({character.inventory.length})
          </h2>
          <span className="text-[11px] text-ink-secondary">Cant. y peso</span>
        </div>

        {character.inventory.length === 0 ? (
          <div className="sheet-box-thin p-5 text-center text-xs text-ink-secondary">
            Tu mochila está vacía. Usa el formulario superior para añadir objetos.
          </div>
        ) : (
          <div className="sheet-box divide-y divide-ink-rule">
            {character.inventory.map((item) => (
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
