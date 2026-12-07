import React, { useState } from 'react';
import { ArrowLeft, Download, Hammer, Pencil, Plus, Trash2 } from 'lucide-react';
import { ABILITY_KEYS, ABILITY_LABELS, DAMAGE_TYPES, SKILLS_LIST, WEAPON_MASTERIES } from '../data/constants';
import { generateId } from '../engine/rules';
import { useAppStore } from '../store/useAppStore';
import type {
  AbilityKey,
  ClassDefinition,
  ClassFeature,
  FeatCategory,
  FeatDefinition,
  HitDieSize,
  SkillKey,
  SpeciesDefinition,
  SpellcastingType,
  TraitItem,
  WeaponAttackAbility,
  WeaponCategory,
  WeaponDefinition,
  WeaponMasteryId,
} from '../types/dnd';

type ForgeTab = 'classes' | 'species' | 'feats' | 'weapons';

interface ForgePageProps {
  onBack: () => void;
}

export const ForgePage: React.FC<ForgePageProps> = ({ onBack }) => {
  const {
    homebrew,
    upsertHomebrewClass,
    deleteHomebrewClass,
    upsertHomebrewSpecies,
    deleteHomebrewSpecies,
    upsertHomebrewFeat,
    deleteHomebrewFeat,
    upsertHomebrewWeapon,
    deleteHomebrewWeapon,
    exportHomebrewJson,
  } = useAppStore();

  const [tab, setTab] = useState<ForgeTab>('classes');
  const [editingClass, setEditingClass] = useState<ClassDefinition | null>(null);
  const [editingSpecies, setEditingSpecies] = useState<SpeciesDefinition | null>(null);
  const [editingFeat, setEditingFeat] = useState<FeatDefinition | null>(null);
  const [editingWeapon, setEditingWeapon] = useState<WeaponDefinition | null>(null);

  const startNewClass = () => {
    setEditingClass({
      id: generateId('hb_cls'),
      name: '',
      isHomebrew: true,
      description: '',
      hitDie: 8,
      primaryAbilities: ['fue'],
      savingThrows: ['fue', 'con'],
      armorProficiencies: ['Armadura ligera'],
      weaponProficiencies: ['Armas sencillas'],
      toolProficiencies: [],
      skillChoicesCount: 2,
      skillChoices: ['atletismo', 'percepcion'],
      spellcastingType: 'none',
      asiLevels: [4, 8, 12, 16, 19],
      startingEquipment: [],
      features: [{ level: 1, name: '', description: '' }],
    });
  };

  const startNewSpecies = () => {
    setEditingSpecies({
      id: generateId('hb_sp'),
      name: '',
      isHomebrew: true,
      size: 'Mediano',
      speed: 30,
      darkvision: 60,
      description: '',
      traits: [{ name: '', description: '' }],
      modifiers: {},
    });
  };

  const startNewFeat = () => {
    setEditingFeat({
      id: generateId('hb_feat'),
      name: '',
      isHomebrew: true,
      category: 'origen',
      prerequisite: '',
      description: '',
      modifiers: {},
    });
  };

  const startNewWeapon = () => {
    setEditingWeapon({
      id: generateId('hb_wpn'),
      name: '',
      isHomebrew: true,
      category: 'martial-melee',
      damageDice: '1d8',
      damageType: 'Cortante',
      properties: [],
      mastery: '',
      attackAbility: 'fue',
      weight: 3,
      range: '',
    });
  };

  return (
    <div className="min-h-screen bg-paper pb-10">
      {/* Cabecera fija */}
      <header className="sticky top-0 z-30 bg-paper-pure border-b-2 border-ink px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Volver"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center border-2 border-ink bg-paper-pure hover:bg-paper-muted"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <Hammer className="w-4 h-4 text-crimson shrink-0" />
                <h1 className="sheet-title text-lg truncate">Forja (Contenido Propio)</h1>
              </div>
              <p className="text-xs text-ink-secondary truncate">
                Clases, especies, dotes y armas personalizadas
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={exportHomebrewJson}
            className="btn-paper-thin text-xs shrink-0"
            title="Exportar solo contenido propio"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Exportar</span>
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-4 space-y-4">
        {/* Selector de categoría */}
        <div className="grid grid-cols-4 border-2 border-ink bg-paper-pure">
          {(
            [
              { id: 'classes', label: 'Clases', count: homebrew.classes.length },
              { id: 'species', label: 'Especies', count: homebrew.species.length },
              { id: 'feats', label: 'Dotes', count: homebrew.feats.length },
              { id: 'weapons', label: 'Armas', count: homebrew.weapons.length },
            ] as const
          ).map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setEditingClass(null);
                setEditingSpecies(null);
                setEditingFeat(null);
                setEditingWeapon(null);
              }}
              className={`min-h-[48px] px-1 py-2 text-xs font-bold uppercase tracking-wide flex flex-col items-center justify-center ${
                idx > 0 ? 'border-l border-ink' : ''
              } ${tab === item.id ? 'bg-ink text-white' : 'bg-paper-pure text-ink hover:bg-paper-muted'}`}
            >
              <span>{item.label}</span>
              <span className={`font-mono text-[11px] ${tab === item.id ? 'text-crimson-soft' : 'text-ink-muted'}`}>
                ({item.count})
              </span>
            </button>
          ))}
        </div>

        {/* === CLASES === */}
        {tab === 'classes' && !editingClass && (
          <div className="space-y-3">
            <button type="button" onClick={startNewClass} className="btn-primary w-full">
              <Plus className="w-5 h-5" />
              Crear Nueva Clase
            </button>

            {homebrew.classes.length === 0 ? (
              <div className="sheet-box p-6 text-center text-sm text-ink-secondary">
                Aún no has forjado ninguna clase propia. Aparecerán automáticamente en el asistente y en edición libre.
              </div>
            ) : (
              homebrew.classes.map((cls) => (
                <div key={cls.id} className="sheet-box p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="sheet-title text-base">{cls.name}</h3>
                      <span className="font-mono text-xs px-1.5 py-0.5 border border-ink bg-paper-muted">
                        d{cls.hitDie}
                      </span>
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 bg-crimson text-white">
                        Forja
                      </span>
                    </div>
                    <p className="text-xs text-ink-secondary mt-1">
                      Salvaciones: {cls.savingThrows.map((s) => ABILITY_LABELS[s].short).join(', ') || '—'} ·{' '}
                      {cls.features.length} rasgos
                    </p>
                    {cls.description && <p className="text-xs text-ink mt-1.5">{cls.description}</p>}
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingClass(cls)}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center border border-ink bg-paper-pure hover:bg-paper-muted"
                      aria-label="Editar clase"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteHomebrewClass(cls.id)}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center border border-crimson text-crimson bg-paper-pure hover:bg-crimson-soft"
                      aria-label="Eliminar clase"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'classes' && editingClass && (
          <ClassEditor
            value={editingClass}
            onCancel={() => setEditingClass(null)}
            onSave={(cls) => {
              upsertHomebrewClass(cls);
              setEditingClass(null);
            }}
          />
        )}

        {/* === ESPECIES === */}
        {tab === 'species' && !editingSpecies && (
          <div className="space-y-3">
            <button type="button" onClick={startNewSpecies} className="btn-primary w-full">
              <Plus className="w-5 h-5" />
              Crear Nueva Especie / Raza
            </button>

            {homebrew.species.length === 0 ? (
              <div className="sheet-box p-6 text-center text-sm text-ink-secondary">
                Aún no has creado ninguna especie personalizada.
              </div>
            ) : (
              homebrew.species.map((sp) => (
                <div key={sp.id} className="sheet-box p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="sheet-title text-base">{sp.name}</h3>
                      <span className="font-mono text-xs px-1.5 py-0.5 border border-ink bg-paper-muted">
                        {sp.speed} pies · {sp.size}
                      </span>
                    </div>
                    <p className="text-xs text-ink-secondary mt-1">
                      {sp.traits.length} rasgos{sp.darkvision > 0 ? ` · Visión oscuridad ${sp.darkvision} pies` : ''}
                    </p>
                    {sp.description && <p className="text-xs text-ink mt-1.5">{sp.description}</p>}
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingSpecies(sp)}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center border border-ink bg-paper-pure"
                      aria-label="Editar especie"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteHomebrewSpecies(sp.id)}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center border border-crimson text-crimson bg-paper-pure"
                      aria-label="Eliminar especie"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'species' && editingSpecies && (
          <SpeciesEditor
            value={editingSpecies}
            onCancel={() => setEditingSpecies(null)}
            onSave={(sp) => {
              upsertHomebrewSpecies(sp);
              setEditingSpecies(null);
            }}
          />
        )}

        {/* === DOTES === */}
        {tab === 'feats' && !editingFeat && (
          <div className="space-y-3">
            <button type="button" onClick={startNewFeat} className="btn-primary w-full">
              <Plus className="w-5 h-5" />
              Crear Nueva Dote
            </button>

            {homebrew.feats.length === 0 ? (
              <div className="sheet-box p-6 text-center text-sm text-ink-secondary">
                Aún no has creado ninguna dote personalizada.
              </div>
            ) : (
              homebrew.feats.map((ft) => (
                <div key={ft.id} className="sheet-box p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="sheet-title text-base">{ft.name}</h3>
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 border border-ink bg-paper-muted">
                        {ft.category === 'origen' ? 'Origen' : 'General'}
                      </span>
                    </div>
                    <p className="text-xs text-ink mt-1.5">{ft.description}</p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingFeat(ft)}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center border border-ink bg-paper-pure"
                      aria-label="Editar dote"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteHomebrewFeat(ft.id)}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center border border-crimson text-crimson bg-paper-pure"
                      aria-label="Eliminar dote"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'feats' && editingFeat && (
          <FeatEditor
            value={editingFeat}
            onCancel={() => setEditingFeat(null)}
            onSave={(ft) => {
              upsertHomebrewFeat(ft);
              setEditingFeat(null);
            }}
          />
        )}

        {/* === ARMAS === */}
        {tab === 'weapons' && !editingWeapon && (
          <div className="space-y-3">
            <button type="button" onClick={startNewWeapon} className="btn-primary w-full">
              <Plus className="w-5 h-5" />
              Crear Nueva Arma
            </button>

            {homebrew.weapons.length === 0 ? (
              <div className="sheet-box p-6 text-center text-sm text-ink-secondary">
                Aún no has forjado ningún arma personalizada.
              </div>
            ) : (
              homebrew.weapons.map((wp) => (
                <div key={wp.id} className="sheet-box p-4 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="sheet-title text-base">{wp.name}</h3>
                      <span className="font-mono text-xs px-1.5 py-0.5 border border-ink bg-paper-muted">
                        {wp.damageDice} {wp.damageType}
                      </span>
                      {wp.mastery && (
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 border border-crimson text-crimson">
                          Maestría: {WEAPON_MASTERIES[wp.mastery].name}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink-secondary mt-1">
                      Atributo: {wp.attackAbility === 'sutil' ? 'Sutil (FUE/DES)' : ABILITY_LABELS[wp.attackAbility].short}
                      {wp.properties.length > 0 ? ` · ${wp.properties.join(', ')}` : ''}
                    </p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingWeapon(wp)}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center border border-ink bg-paper-pure"
                      aria-label="Editar arma"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteHomebrewWeapon(wp.id)}
                      className="min-w-[44px] min-h-[44px] flex items-center justify-center border border-crimson text-crimson bg-paper-pure"
                      aria-label="Eliminar arma"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'weapons' && editingWeapon && (
          <WeaponEditor
            value={editingWeapon}
            onCancel={() => setEditingWeapon(null)}
            onSave={(wp) => {
              upsertHomebrewWeapon(wp);
              setEditingWeapon(null);
            }}
          />
        )}
      </main>
    </div>
  );
};

/* =================== SUB-EDITORES DE LA FORJA =================== */

const ClassEditor: React.FC<{
  value: ClassDefinition;
  onSave: (v: ClassDefinition) => void;
  onCancel: () => void;
}> = ({ value, onSave, onCancel }) => {
  const [form, setForm] = useState<ClassDefinition>(value);
  const [armorText, setArmorText] = useState(value.armorProficiencies.join(', '));
  const [weaponText, setWeaponText] = useState(value.weaponProficiencies.join(', '));

  const toggleSave = (key: AbilityKey) => {
    setForm((prev) => ({
      ...prev,
      savingThrows: prev.savingThrows.includes(key)
        ? prev.savingThrows.filter((s) => s !== key)
        : [...prev.savingThrows, key],
    }));
  };

  const toggleSkill = (key: SkillKey) => {
    setForm((prev) => ({
      ...prev,
      skillChoices: prev.skillChoices.includes(key)
        ? prev.skillChoices.filter((s) => s !== key)
        : [...prev.skillChoices, key],
    }));
  };

  const updateFeature = (idx: number, patch: Partial<ClassFeature>) => {
    setForm((prev) => ({
      ...prev,
      features: prev.features.map((f, i) => (i === idx ? { ...f, ...patch } : f)),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSave({
      ...form,
      name: form.name.trim(),
      armorProficiencies: armorText.split(',').map((s) => s.trim()).filter(Boolean),
      weaponProficiencies: weaponText.split(',').map((s) => s.trim()).filter(Boolean),
      features: form.features.filter((f) => f.name.trim()),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="sheet-box p-4 space-y-4">
      <h2 className="sheet-title text-lg border-b border-ink pb-2">Editor de Clase Personalizada</h2>

      <div>
        <label className="sheet-label block mb-1">Nombre de la clase *</label>
        <input
          className="paper-input"
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Ej. Artífice, Cazador de Sangre..."
        />
      </div>

      <div>
        <label className="sheet-label block mb-1">Descripción</label>
        <textarea
          className="paper-textarea"
          rows={2}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="sheet-label block mb-1">Dado de Golpe</label>
          <select
            className="paper-select"
            value={form.hitDie}
            onChange={(e) => setForm({ ...form, hitDie: Number(e.target.value) as HitDieSize })}
          >
            <option value={6}>d6</option>
            <option value={8}>d8</option>
            <option value={10}>d10</option>
            <option value={12}>d12</option>
          </select>
        </div>

        <div>
          <label className="sheet-label block mb-1">Lanzamiento de Conjuros</label>
          <select
            className="paper-select"
            value={form.spellcastingType}
            onChange={(e) => {
              const t = e.target.value as SpellcastingType;
              setForm({
                ...form,
                spellcastingType: t,
                spellcastingAbility: t === 'none' ? undefined : form.spellcastingAbility ?? 'int',
              });
            }}
          >
            <option value="none">No lanza conjuros</option>
            <option value="full">Lanzador completo</option>
            <option value="half">Semilanzador (2024)</option>
            <option value="pact">Magia de Pacto</option>
          </select>
        </div>
      </div>

      {form.spellcastingType !== 'none' && (
        <div>
          <label className="sheet-label block mb-1">Atributo de Conjuro</label>
          <select
            className="paper-select"
            value={form.spellcastingAbility ?? 'int'}
            onChange={(e) => setForm({ ...form, spellcastingAbility: e.target.value as AbilityKey })}
          >
            {ABILITY_KEYS.map((k) => (
              <option key={k} value={k}>
                {ABILITY_LABELS[k].name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="sheet-label block mb-1">Competencias en Salvaciones</label>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {ABILITY_KEYS.map((k) => {
            const active = form.savingThrows.includes(k);
            return (
              <button
                key={k}
                type="button"
                onClick={() => toggleSave(k)}
                className={`min-h-[44px] border-2 font-mono text-xs font-bold ${
                  active ? 'bg-crimson text-white border-ink' : 'bg-paper-pure text-ink border-ink'
                }`}
              >
                {ABILITY_LABELS[k].short}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="sheet-label block mb-1">Competencias de Armadura (coma)</label>
          <input
            className="paper-input"
            value={armorText}
            onChange={(e) => setArmorText(e.target.value)}
            placeholder="Armadura ligera, Escudos"
          />
        </div>
        <div>
          <label className="sheet-label block mb-1">Competencias de Armas (coma)</label>
          <input
            className="paper-input"
            value={weaponText}
            onChange={(e) => setWeaponText(e.target.value)}
            placeholder="Armas sencillas, Armas marciales"
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <label className="sheet-label">Habilidades elegibles ({form.skillChoices.length})</label>
          <div className="flex items-center gap-2 text-xs">
            <span>Elegir:</span>
            <input
              type="number"
              min={0}
              max={6}
              className="w-16 min-h-[36px] px-2 border border-ink bg-paper-pure font-mono text-center"
              value={form.skillChoicesCount}
              onChange={(e) => setForm({ ...form, skillChoicesCount: Number(e.target.value) || 0 })}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-44 overflow-y-auto p-2 border border-ink bg-paper">
          {SKILLS_LIST.map((s) => {
            const active = form.skillChoices.includes(s.key);
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => toggleSkill(s.key)}
                className={`min-h-[38px] px-2 text-xs text-left border ${
                  active ? 'bg-ink text-white border-ink font-bold' : 'bg-paper-pure border-ink-rule'
                }`}
              >
                {s.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="sheet-label">Rasgos por Nivel</label>
          <button
            type="button"
            onClick={() =>
              setForm({
                ...form,
                features: [...form.features, { level: 1, name: '', description: '' }],
              })
            }
            className="btn-paper-thin text-xs"
          >
            <Plus className="w-4 h-4" /> Añadir rasgo
          </button>
        </div>

        {form.features.map((feat, idx) => (
          <div key={idx} className="p-3 border border-ink bg-paper space-y-2">
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                max={20}
                className="w-20 min-h-[44px] px-2 border-2 border-ink bg-paper-pure font-mono text-center"
                value={feat.level}
                onChange={(e) => updateFeature(idx, { level: Math.max(1, Math.min(20, Number(e.target.value) || 1)) })}
                aria-label="Nivel del rasgo"
              />
              <input
                className="paper-input flex-1"
                value={feat.name}
                onChange={(e) => updateFeature(idx, { name: e.target.value })}
                placeholder="Nombre del rasgo"
              />
              <button
                type="button"
                onClick={() =>
                  setForm({ ...form, features: form.features.filter((_, i) => i !== idx) })
                }
                className="min-w-[44px] min-h-[44px] flex items-center justify-center border border-crimson text-crimson bg-paper-pure"
                aria-label="Quitar rasgo"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <textarea
              className="paper-textarea text-sm"
              rows={2}
              value={feat.description}
              onChange={(e) => updateFeature(idx, { description: e.target.value })}
              placeholder="Descripción mecánica del rasgo..."
            />
          </div>
        ))}
      </div>

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onCancel} className="btn-paper flex-1">
          Cancelar
        </button>
        <button type="submit" className="btn-primary flex-1">
          Guardar Clase
        </button>
      </div>
    </form>
  );
};

const SpeciesEditor: React.FC<{
  value: SpeciesDefinition;
  onSave: (v: SpeciesDefinition) => void;
  onCancel: () => void;
}> = ({ value, onSave, onCancel }) => {
  const [form, setForm] = useState<SpeciesDefinition>(value);

  const updateTrait = (idx: number, patch: Partial<TraitItem>) => {
    setForm((prev) => ({
      ...prev,
      traits: prev.traits.map((t, i) => (i === idx ? { ...t, ...patch } : t)),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSave({
      ...form,
      name: form.name.trim(),
      traits: form.traits.filter((t) => t.name.trim()),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="sheet-box p-4 space-y-4">
      <h2 className="sheet-title text-lg border-b border-ink pb-2">Editor de Especie / Raza</h2>

      <div>
        <label className="sheet-label block mb-1">Nombre *</label>
        <input
          className="paper-input"
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="Ej. Tabaxi, Genasi, Forjado..."
        />
      </div>

      <div>
        <label className="sheet-label block mb-1">Descripción</label>
        <textarea
          className="paper-textarea"
          rows={2}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="sheet-label block mb-1">Tamaño</label>
          <select
            className="paper-select text-sm"
            value={form.size}
            onChange={(e) => setForm({ ...form, size: e.target.value as SpeciesDefinition['size'] })}
          >
            <option value="Pequeño">Pequeño</option>
            <option value="Mediano">Mediano</option>
            <option value="Pequeño o Mediano">Peq./Med.</option>
            <option value="Grande">Grande</option>
          </select>
        </div>
        <div>
          <label className="sheet-label block mb-1">Velocidad (pies)</label>
          <input
            type="number"
            min={5}
            max={120}
            step={5}
            className="paper-input font-mono"
            value={form.speed}
            onChange={(e) => setForm({ ...form, speed: Number(e.target.value) || 30 })}
          />
        </div>
        <div>
          <label className="sheet-label block mb-1">Visión Osc. (pies)</label>
          <input
            type="number"
            min={0}
            max={120}
            step={30}
            className="paper-input font-mono"
            value={form.darkvision}
            onChange={(e) => setForm({ ...form, darkvision: Number(e.target.value) || 0 })}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 p-3 border border-ink bg-paper">
        <div>
          <label className="sheet-label block mb-1">PG extra por nivel</label>
          <input
            type="number"
            min={0}
            max={5}
            className="paper-input font-mono"
            value={form.modifiers?.hpPerLevel ?? 0}
            onChange={(e) =>
              setForm({
                ...form,
                modifiers: { ...form.modifiers, hpPerLevel: Number(e.target.value) || 0 },
              })
            }
          />
        </div>
        <div>
          <label className="sheet-label block mb-1">Bono CA pasivo</label>
          <input
            type="number"
            min={0}
            max={5}
            className="paper-input font-mono"
            value={form.modifiers?.acBonus ?? 0}
            onChange={(e) =>
              setForm({
                ...form,
                modifiers: { ...form.modifiers, acBonus: Number(e.target.value) || 0 },
              })
            }
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="sheet-label">Rasgos de Especie</label>
          <button
            type="button"
            onClick={() => setForm({ ...form, traits: [...form.traits, { name: '', description: '' }] })}
            className="btn-paper-thin text-xs"
          >
            <Plus className="w-4 h-4" /> Añadir rasgo
          </button>
        </div>
        {form.traits.map((trait, idx) => (
          <div key={idx} className="p-3 border border-ink bg-paper space-y-2">
            <div className="flex gap-2">
              <input
                className="paper-input flex-1"
                value={trait.name}
                onChange={(e) => updateTrait(idx, { name: e.target.value })}
                placeholder="Nombre del rasgo"
              />
              <button
                type="button"
                onClick={() => setForm({ ...form, traits: form.traits.filter((_, i) => i !== idx) })}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center border border-crimson text-crimson bg-paper-pure"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <textarea
              className="paper-textarea text-sm"
              rows={2}
              value={trait.description}
              onChange={(e) => updateTrait(idx, { description: e.target.value })}
              placeholder="Descripción..."
            />
          </div>
        ))}
      </div>

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onCancel} className="btn-paper flex-1">
          Cancelar
        </button>
        <button type="submit" className="btn-primary flex-1">
          Guardar Especie
        </button>
      </div>
    </form>
  );
};

const FeatEditor: React.FC<{
  value: FeatDefinition;
  onSave: (v: FeatDefinition) => void;
  onCancel: () => void;
}> = ({ value, onSave, onCancel }) => {
  const [form, setForm] = useState<FeatDefinition>(value);

  const setAbilityBonus = (key: AbilityKey, val: number) => {
    setForm((prev) => ({
      ...prev,
      modifiers: {
        ...prev.modifiers,
        abilityBonuses: {
          ...prev.modifiers?.abilityBonuses,
          [key]: val,
        },
      },
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSave({ ...form, name: form.name.trim() });
  };

  return (
    <form onSubmit={handleSubmit} className="sheet-box p-4 space-y-4">
      <h2 className="sheet-title text-lg border-b border-ink pb-2">Editor de Dote Personalizada</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="sheet-label block mb-1">Nombre *</label>
          <input
            className="paper-input"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Ej. Mente de Acero"
          />
        </div>
        <div>
          <label className="sheet-label block mb-1">Categoría</label>
          <select
            className="paper-select"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value as FeatCategory })}
          >
            <option value="origen">Dote de Origen (Nivel 1)</option>
            <option value="general">Dote General (Nivel 4+)</option>
          </select>
        </div>
      </div>

      <div>
        <label className="sheet-label block mb-1">Descripción *</label>
        <textarea
          className="paper-textarea"
          rows={3}
          required
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Describe los efectos de la dote..."
        />
      </div>

      <div className="p-3 border border-ink bg-paper space-y-3">
        <p className="sheet-label">Modificadores Automáticos (Opcionales)</p>

        <div>
          <span className="text-xs font-semibold block mb-1">Bonificadores de Atributo</span>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {ABILITY_KEYS.map((k) => (
              <div key={k} className="text-center">
                <span className="text-[11px] font-mono font-bold block">{ABILITY_LABELS[k].short}</span>
                <input
                  type="number"
                  min={-2}
                  max={4}
                  className="w-full min-h-[40px] border border-ink bg-paper-pure text-center font-mono"
                  value={form.modifiers?.abilityBonuses?.[k] ?? 0}
                  onChange={(e) => setAbilityBonus(k, Number(e.target.value) || 0)}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div>
            <span className="text-[11px] font-bold block">Iniciativa (+)</span>
            <input
              type="number"
              className="w-full min-h-[40px] border border-ink bg-paper-pure text-center font-mono"
              value={form.modifiers?.initiativeBonus ?? 0}
              onChange={(e) =>
                setForm({
                  ...form,
                  modifiers: { ...form.modifiers, initiativeBonus: Number(e.target.value) || 0 },
                })
              }
            />
          </div>
          <div>
            <span className="text-[11px] font-bold block">PG / Nivel</span>
            <input
              type="number"
              className="w-full min-h-[40px] border border-ink bg-paper-pure text-center font-mono"
              value={form.modifiers?.hpPerLevel ?? 0}
              onChange={(e) =>
                setForm({
                  ...form,
                  modifiers: { ...form.modifiers, hpPerLevel: Number(e.target.value) || 0 },
                })
              }
            />
          </div>
          <div>
            <span className="text-[11px] font-bold block">Velocidad (+)</span>
            <input
              type="number"
              step={5}
              className="w-full min-h-[40px] border border-ink bg-paper-pure text-center font-mono"
              value={form.modifiers?.speedBonus ?? 0}
              onChange={(e) =>
                setForm({
                  ...form,
                  modifiers: { ...form.modifiers, speedBonus: Number(e.target.value) || 0 },
                })
              }
            />
          </div>
          <div>
            <span className="text-[11px] font-bold block">CA (+)</span>
            <input
              type="number"
              className="w-full min-h-[40px] border border-ink bg-paper-pure text-center font-mono"
              value={form.modifiers?.acBonus ?? 0}
              onChange={(e) =>
                setForm({
                  ...form,
                  modifiers: { ...form.modifiers, acBonus: Number(e.target.value) || 0 },
                })
              }
            />
          </div>
        </div>

        <label className="flex items-center gap-2 min-h-[44px] cursor-pointer text-sm">
          <input
            type="checkbox"
            className="w-5 h-5 accent-crimson"
            checked={Boolean(form.modifiers?.initiativeProficiency)}
            onChange={(e) =>
              setForm({
                ...form,
                modifiers: { ...form.modifiers, initiativeProficiency: e.target.checked },
              })
            }
          />
          <span>Sumar Bonificador de Competencia a la Iniciativa</span>
        </label>
      </div>

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onCancel} className="btn-paper flex-1">
          Cancelar
        </button>
        <button type="submit" className="btn-primary flex-1">
          Guardar Dote
        </button>
      </div>
    </form>
  );
};

const WeaponEditor: React.FC<{
  value: WeaponDefinition;
  onSave: (v: WeaponDefinition) => void;
  onCancel: () => void;
}> = ({ value, onSave, onCancel }) => {
  const [form, setForm] = useState<WeaponDefinition>(value);
  const [propsText, setPropsText] = useState(value.properties.join(', '));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSave({
      ...form,
      name: form.name.trim(),
      damageDice: form.damageDice.trim() || '1d6',
      properties: propsText.split(',').map((s) => s.trim()).filter(Boolean),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="sheet-box p-4 space-y-4">
      <h2 className="sheet-title text-lg border-b border-ink pb-2">Editor de Arma Personalizada</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="sheet-label block mb-1">Nombre del arma *</label>
          <input
            className="paper-input"
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Ej. Katana rúnica"
          />
        </div>
        <div>
          <label className="sheet-label block mb-1">Categoría</label>
          <select
            className="paper-select"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value as WeaponCategory })}
          >
            <option value="simple-melee">Sencilla cuerpo a cuerpo</option>
            <option value="simple-ranged">Sencilla a distancia</option>
            <option value="martial-melee">Marcial cuerpo a cuerpo</option>
            <option value="martial-ranged">Marcial a distancia</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div>
          <label className="sheet-label block mb-1">Dado de daño *</label>
          <input
            className="paper-input font-mono"
            required
            value={form.damageDice}
            onChange={(e) => setForm({ ...form, damageDice: e.target.value })}
            placeholder="1d8, 2d6..."
          />
        </div>
        <div>
          <label className="sheet-label block mb-1">Tipo de daño</label>
          <select
            className="paper-select"
            value={form.damageType}
            onChange={(e) => setForm({ ...form, damageType: e.target.value })}
          >
            {DAMAGE_TYPES.map((dt) => (
              <option key={dt} value={dt}>
                {dt}
              </option>
            ))}
          </select>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <label className="sheet-label block mb-1">Atributo de ataque</label>
          <select
            className="paper-select"
            value={form.attackAbility}
            onChange={(e) => setForm({ ...form, attackAbility: e.target.value as WeaponAttackAbility })}
          >
            <option value="fue">Fuerza (FUE)</option>
            <option value="des">Destreza (DES)</option>
            <option value="sutil">Sutil (Mayor FUE/DES)</option>
            <option value="int">Inteligencia (INT)</option>
            <option value="sab">Sabiduría (SAB)</option>
            <option value="car">Carisma (CAR)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="sheet-label block mb-1">Maestría de Arma (2024)</label>
          <select
            className="paper-select"
            value={form.mastery ?? ''}
            onChange={(e) => setForm({ ...form, mastery: e.target.value as WeaponMasteryId })}
          >
            <option value="">Ninguna</option>
            {(Object.keys(WEAPON_MASTERIES) as Array<Exclude<WeaponMasteryId, ''>>).map((mKey) => (
              <option key={mKey} value={mKey}>
                {WEAPON_MASTERIES[mKey].name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="sheet-label block mb-1">Peso (lb)</label>
          <input
            type="number"
            min={0}
            step={0.5}
            className="paper-input font-mono"
            value={form.weight}
            onChange={(e) => setForm({ ...form, weight: Number(e.target.value) || 0 })}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="sheet-label block mb-1">Propiedades (separadas por coma)</label>
          <input
            className="paper-input"
            value={propsText}
            onChange={(e) => setPropsText(e.target.value)}
            placeholder="Sutil, Ligera, Versátil (1d10)"
          />
        </div>
        <div>
          <label className="sheet-label block mb-1">Alcance (opcional)</label>
          <input
            className="paper-input"
            value={form.range ?? ''}
            onChange={(e) => setForm({ ...form, range: e.target.value })}
            placeholder="Ej. 10 pies o 80/320 pies"
          />
        </div>
      </div>

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onCancel} className="btn-paper flex-1">
          Cancelar
        </button>
        <button type="submit" className="btn-primary flex-1">
          Guardar Arma
        </button>
      </div>
    </form>
  );
};
