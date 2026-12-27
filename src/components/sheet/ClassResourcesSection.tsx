import React, { useState } from 'react';
import { Flame, Plus, RotateCcw, Settings2, Trash2 } from 'lucide-react';
import {
  CLASS_RESOURCE_PRESETS,
  RESOURCE_RECHARGE_LABELS,
} from '../../data/constants';
import { generateId } from '../../engine/rules';
import type { Character, ClassResource, ResourceRecharge } from '../../types/dnd';

interface ClassResourcesSectionProps {
  character: Character;
  mode: 'play' | 'edit';
  onChange: (updated: Character) => void;
}

export const ClassResourcesSection: React.FC<ClassResourcesSectionProps> = ({
  character,
  mode,
  onChange,
}) => {
  const isPlay = mode === 'play';
  const [configuringInPlay, setConfiguringInPlay] = useState(false);
  const [newName, setNewName] = useState('');
  const [newMax, setNewMax] = useState('2');
  const [newRecharge, setNewRecharge] = useState<ResourceRecharge>('short');

  const resources = character.classResources ?? [];
  const showConfig = !isPlay || configuringInPlay;

  const updateResources = (next: ClassResource[]) => {
    onChange({
      ...character,
      classResources: next,
    });
  };

  const toggleBox = (id: string, boxIndex: number) => {
    updateResources(
      resources.map((res) => {
        if (res.id !== id) return res;
        const used = Math.min(res.max, Math.max(0, res.used));
        const nextUsed = boxIndex < used ? boxIndex : boxIndex + 1;
        return { ...res, used: Math.min(res.max, Math.max(0, nextUsed)) };
      })
    );
  };

  const adjustRemaining = (id: string, deltaRemaining: number) => {
    updateResources(
      resources.map((res) => {
        if (res.id !== id) return res;
        const currentRemaining = Math.max(0, res.max - res.used);
        const nextRemaining = Math.max(0, Math.min(res.max, currentRemaining + deltaRemaining));
        return { ...res, used: res.max - nextRemaining };
      })
    );
  };

  const resetResource = (id: string) => {
    updateResources(resources.map((res) => (res.id === id ? { ...res, used: 0 } : res)));
  };

  const updateResource = (id: string, patch: Partial<ClassResource>) => {
    updateResources(
      resources.map((res) => {
        if (res.id !== id) return res;
        const nextMax = patch.max !== undefined ? Math.max(1, Math.min(999, patch.max)) : res.max;
        const nextUsed = Math.min(nextMax, Math.max(0, patch.used ?? res.used));
        return { ...res, ...patch, max: nextMax, used: nextUsed };
      })
    );
  };

  const removeResource = (id: string) => {
    updateResources(resources.filter((res) => res.id !== id));
  };

  const addPreset = (preset: { name: string; defaultMax: number; recharge: ResourceRecharge }) => {
    const item: ClassResource = {
      id: generateId('res'),
      name: preset.name,
      max: preset.defaultMax,
      used: 0,
      recharge: preset.recharge,
    };
    updateResources([...resources, item]);
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const maxVal = Math.max(1, Math.min(999, Math.floor(Number(newMax) || 1)));
    const item: ClassResource = {
      id: generateId('res'),
      name: trimmed,
      max: maxVal,
      used: 0,
      recharge: newRecharge,
    };
    updateResources([...resources, item]);
    setNewName('');
    setNewMax('2');
  };

  return (
    <section className="sheet-box p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2 border-b border-ink pb-2">
        <div className="flex items-center gap-2 min-w-0">
          <Flame className="w-4 h-4 text-crimson shrink-0" />
          <h2 className="sheet-title text-base uppercase tracking-wider truncate">
            Recursos de Clase
          </h2>
          {resources.length > 0 && (
            <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 border border-ink bg-paper-muted shrink-0">
              {resources.length}
            </span>
          )}
        </div>

        {isPlay && (
          <button
            type="button"
            onClick={() => setConfiguringInPlay((v) => !v)}
            className={`btn-paper-thin text-xs min-h-[36px] py-1 px-2.5 shrink-0 ${
              configuringInPlay ? 'bg-ink text-white hover:bg-ink-secondary' : ''
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            <span>{configuringInPlay ? 'Listo' : 'Configurar'}</span>
          </button>
        )}
      </div>

      {resources.length === 0 ? (
        <div className="p-3 border border-ink-rule bg-paper text-center space-y-2">
          <p className="text-xs text-ink-secondary">
            Aún no has añadido recursos de clase (Furia, Inspiración Bárdica, Canalizar Divinidad, etc.).
          </p>
          {isPlay && !configuringInPlay && (
            <button
              type="button"
              onClick={() => setConfiguringInPlay(true)}
              className="btn-paper-thin text-xs min-h-[38px]"
            >
              <Plus className="w-3.5 h-3.5 text-crimson" />
              <span>Añadir recursos de clase</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {resources.map((res) => {
            const used = Math.min(res.max, Math.max(0, res.used));
            const remaining = Math.max(0, res.max - used);
            return (
              <div
                key={res.id}
                className="p-2.5 border-2 border-ink bg-paper space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-sm text-ink">{res.name}</span>
                      <span
                        className={`text-[10px] font-bold uppercase px-1.5 py-0.5 border ${
                          res.recharge === 'short'
                            ? 'border-crimson text-crimson bg-crimson-soft'
                            : res.recharge === 'long'
                              ? 'border-ink bg-paper-pure text-ink'
                              : 'border-ink-rule bg-paper-muted text-ink-secondary'
                        }`}
                      >
                        {RESOURCE_RECHARGE_LABELS[res.recharge]}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`font-mono font-bold text-sm num ${
                        remaining === 0 ? 'text-crimson' : 'text-ink'
                      }`}
                    >
                      {remaining}/{res.max}
                    </span>
                    {used > 0 && (
                      <button
                        type="button"
                        onClick={() => resetResource(res.id)}
                        title="Recargar este recurso"
                        aria-label={`Recargar ${res.name}`}
                        className="w-8 h-8 flex items-center justify-center border border-ink bg-paper-pure hover:bg-paper-muted"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {showConfig && (
                      <button
                        type="button"
                        onClick={() => removeResource(res.id)}
                        title="Eliminar recurso"
                        aria-label={`Eliminar ${res.name}`}
                        className="w-8 h-8 flex items-center justify-center border border-crimson text-crimson bg-paper-pure"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Controles táctiles de gasto / recuperación */}
                {res.max <= 12 ? (
                  <div className="flex flex-wrap gap-1">
                    {Array.from({ length: res.max }).map((_, i) => {
                      const isSpent = i < used;
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => toggleBox(res.id, i)}
                          aria-label={`${res.name} carga ${i + 1}`}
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
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={remaining <= 0}
                      onClick={() => adjustRemaining(res.id, -5)}
                      className="btn-danger-outline min-h-[40px] px-2.5 py-1 font-mono text-xs flex-1"
                    >
                      -5
                    </button>
                    <button
                      type="button"
                      disabled={remaining <= 0}
                      onClick={() => adjustRemaining(res.id, -1)}
                      className="btn-danger-outline min-h-[40px] px-2.5 py-1 font-mono text-xs flex-1"
                    >
                      -1
                    </button>
                    <button
                      type="button"
                      disabled={remaining >= res.max}
                      onClick={() => adjustRemaining(res.id, 1)}
                      className="btn-paper-thin min-h-[40px] px-2.5 py-1 font-mono text-xs flex-1"
                    >
                      +1
                    </button>
                    <button
                      type="button"
                      disabled={remaining >= res.max}
                      onClick={() => adjustRemaining(res.id, 5)}
                      className="btn-paper-thin min-h-[40px] px-2.5 py-1 font-mono text-xs flex-1"
                    >
                      +5
                    </button>
                  </div>
                )}

                {/* Controles de edición inline */}
                {showConfig && (
                  <div className="grid grid-cols-12 gap-1.5 pt-2 border-t border-ink-rule text-xs">
                    <input
                      type="text"
                      value={res.name}
                      onChange={(e) => updateResource(res.id, { name: e.target.value })}
                      aria-label="Nombre del recurso"
                      className="col-span-6 paper-input min-h-[38px] py-1 text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={res.max}
                      onChange={(e) =>
                        updateResource(res.id, { max: Math.max(1, Number(e.target.value) || 1) })
                      }
                      aria-label="Máximo de cargas"
                      className="col-span-2 paper-input min-h-[38px] py-1 text-xs text-center font-mono"
                    />
                    <select
                      value={res.recharge}
                      onChange={(e) =>
                        updateResource(res.id, {
                          recharge: e.target.value as ResourceRecharge,
                        })
                      }
                      aria-label="Regla de recarga"
                      className="col-span-4 paper-select min-h-[38px] py-1 text-[11px]"
                    >
                      <option value="short">D. Corto</option>
                      <option value="long">D. Largo</option>
                      <option value="manual">Manual</option>
                    </select>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Panel para añadir recursos (presets + personalizado) */}
      {showConfig && (
        <div className="pt-2.5 border-t border-ink-rule space-y-2.5">
          <div className="space-y-1.5">
            <span className="sheet-label block text-[10px]">
              Añadir recurso rápido (D&amp;D 2024)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CLASS_RESOURCE_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() => addPreset(preset)}
                  className="min-h-[34px] px-2 py-1 border border-ink bg-paper-pure hover:bg-ink hover:text-white text-[11px] font-bold transition-colors"
                >
                  + {preset.name}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleAddCustom} className="space-y-2 pt-2 border-t border-ink-rule">
            <span className="sheet-label block text-[10px]">Nuevo recurso personalizado</span>
            <div className="grid grid-cols-12 gap-1.5">
              <input
                type="text"
                required
                placeholder="Ej. Puntos de Concentración"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="col-span-12 sm:col-span-6 paper-input min-h-[40px] py-1 text-xs"
              />
              <input
                type="number"
                min={1}
                max={999}
                required
                placeholder="Máx."
                value={newMax}
                onChange={(e) => setNewMax(e.target.value)}
                aria-label="Máximo de cargas del nuevo recurso"
                className="col-span-4 sm:col-span-2 paper-input min-h-[40px] py-1 text-xs text-center font-mono"
              />
              <select
                value={newRecharge}
                onChange={(e) => setNewRecharge(e.target.value as ResourceRecharge)}
                aria-label="Recarga del nuevo recurso"
                className="col-span-8 sm:col-span-4 paper-select min-h-[40px] py-1 text-xs"
              >
                <option value="short">Descanso Corto</option>
                <option value="long">Descanso Largo</option>
                <option value="manual">Manual</option>
              </select>
            </div>
            <button type="submit" className="btn-primary w-full min-h-[40px] text-xs">
              <Plus className="w-4 h-4" />
              <span>Añadir Recurso de Clase</span>
            </button>
          </form>
        </div>
      )}
    </section>
  );
};
