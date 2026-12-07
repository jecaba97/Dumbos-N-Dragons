import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  Download,
  FileJson,
  Hammer,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { ABILITY_KEYS, ABILITY_LABELS, DAMAGE_TYPES, SKILLS_LIST, WEAPON_MASTERIES } from '../data/constants';
import {
  createCompendiumTemplate,
  formatCompendiumCounts,
  getCompendiumCounts,
  triggerCompendiumDownload,
  validateCompendiumJson,
  type CompendiumCounts,
} from '../engine/compendiumDb';
import { generateId } from '../engine/rules';
import { useAppStore } from '../store/useAppStore';
import type {
  AbilityKey,
  ClassDefinition,
  ClassFeature,
  CompendiumPack,
  FeatCategory,
  FeatDefinition,
  HitDieSize,
  SkillKey,
  SpeciesDefinition,
  SpellcastingType,
  SubclassDefinition,
  TraitItem,
  WeaponAttackAbility,
  WeaponCategory,
  WeaponDefinition,
  WeaponMasteryId,
} from '../types/dnd';

type ForgeTab = 'classes' | 'subclasses' | 'species' | 'feats' | 'weapons' | 'compendiums';

interface ForgePageProps {
  onBack: () => void;
}

export const ForgePage: React.FC<ForgePageProps> = ({ onBack }) => {
  const {
    homebrew,
    allClasses,
    compendiumPacks,
    compendiumsLoaded,
    upsertHomebrewClass,
    deleteHomebrewClass,
    upsertHomebrewSubclass,
    deleteHomebrewSubclass,
    upsertHomebrewSpecies,
    deleteHomebrewSpecies,
    upsertHomebrewFeat,
    deleteHomebrewFeat,
    upsertHomebrewWeapon,
    deleteHomebrewWeapon,
    importCompendiumPack,
    toggleCompendiumPack,
    deleteCompendiumPack,
    exportCompendiumPack,
    exportHomebrewJson,
  } = useAppStore();

  const [tab, setTab] = useState<ForgeTab>('classes');
  const [editingClass, setEditingClass] = useState<ClassDefinition | null>(null);
  const [editingSubclass, setEditingSubclass] = useState<SubclassDefinition | null>(null);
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

  const startNewSubclass = () => {
    setEditingSubclass({
      id: generateId('hb_sub'),
      classId: allClasses[0]?.id ?? 'guerrero',
      name: '',
      isHomebrew: true,
      description: '',
      featuresByLevel: {
        3: [{ name: '', description: '' }],
      },
      alwaysPreparedSpells: {},
      modifiers: {},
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
                Clases, subclases, especies, dotes, armas y compendios JSON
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
        <div className="grid grid-cols-3 sm:grid-cols-6 border-2 border-ink bg-paper-pure">
          {(
            [
              { id: 'classes', label: 'Clases', count: homebrew.classes.length },
              { id: 'subclasses', label: 'Subclases', count: homebrew.subclasses.length },
              { id: 'species', label: 'Especies', count: homebrew.species.length },
              { id: 'feats', label: 'Dotes', count: homebrew.feats.length },
              { id: 'weapons', label: 'Armas', count: homebrew.weapons.length },
              { id: 'compendiums', label: 'Compendios', count: compendiumPacks.length },
            ] as const
          ).map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setEditingClass(null);
                setEditingSubclass(null);
                setEditingSpecies(null);
                setEditingFeat(null);
                setEditingWeapon(null);
              }}
              className={`min-h-[48px] px-1 py-2 text-[11px] font-bold uppercase tracking-wide flex flex-col items-center justify-center border-ink ${
                idx % 3 !== 0 ? 'border-l' : ''
              } ${idx >= 3 ? 'border-t sm:border-t-0 sm:border-l' : ''} ${
                tab === item.id ? 'bg-ink text-white' : 'bg-paper-pure text-ink hover:bg-paper-muted'
              }`}
            >
              <span className="truncate max-w-full">{item.label}</span>
              <span className={`font-mono text-[10px] ${tab === item.id ? 'text-crimson-soft' : 'text-ink-muted'}`}>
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

        {/* === SUBCLASES === */}
        {tab === 'subclasses' && !editingSubclass && (
          <div className="space-y-3">
            <button type="button" onClick={startNewSubclass} className="btn-primary w-full">
              <Plus className="w-5 h-5" />
              Crear Nueva Subclase (Nivel 3)
            </button>

            {homebrew.subclasses.length === 0 ? (
              <div className="sheet-box p-6 text-center text-sm text-ink-secondary">
                Aún no has forjado ninguna subclase propia. Aparecerán automáticamente al crear personajes de nivel 3+, al subir a nivel 3 y en Edición Libre.
              </div>
            ) : (
              homebrew.subclasses.map((sc) => {
                const parentClass = allClasses.find((c) => c.id === sc.classId);
                const featCount = Object.values(sc.featuresByLevel).reduce(
                  (sum, arr) => sum + arr.length,
                  0
                );
                return (
                  <div key={sc.id} className="sheet-box p-4 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="sheet-title text-base">{sc.name}</h3>
                        <span className="font-mono text-xs px-1.5 py-0.5 border border-ink bg-paper-muted">
                          {parentClass?.name ?? sc.classId}
                        </span>
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 bg-crimson text-white">
                          Forja
                        </span>
                      </div>
                      <p className="text-xs text-ink-secondary mt-1">
                        {featCount} {featCount === 1 ? 'rasgo' : 'rasgos'} configurados
                      </p>
                      {sc.description && <p className="text-xs text-ink mt-1.5">{sc.description}</p>}
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditingSubclass(sc)}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center border border-ink bg-paper-pure hover:bg-paper-muted"
                        aria-label="Editar subclase"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteHomebrewSubclass(sc.id)}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center border border-crimson text-crimson bg-paper-pure hover:bg-crimson-soft"
                        aria-label="Eliminar subclase"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'subclasses' && editingSubclass && (
          <SubclassEditor
            value={editingSubclass}
            allClasses={allClasses}
            onCancel={() => setEditingSubclass(null)}
            onSave={(sc) => {
              upsertHomebrewSubclass(sc);
              setEditingSubclass(null);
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

        {/* === COMPENDIOS JSON (INDEXEDDB) === */}
        {tab === 'compendiums' && (
          <CompendiumsPanel
            packs={compendiumPacks}
            loaded={compendiumsLoaded}
            onImport={importCompendiumPack}
            onToggle={toggleCompendiumPack}
            onDelete={deleteCompendiumPack}
            onExport={exportCompendiumPack}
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

/* =================== EDITOR DE SUBCLASE (FORJA) =================== */

const SubclassEditor: React.FC<{
  value: SubclassDefinition;
  allClasses: ClassDefinition[];
  onSave: (v: SubclassDefinition) => void;
  onCancel: () => void;
}> = ({ value, allClasses, onSave, onCancel }) => {
  const [name, setName] = useState(value.name);
  const [classId, setClassId] = useState(value.classId || allClasses[0]?.id || 'guerrero');
  const [description, setDescription] = useState(value.description);
  const [hpPerLevel, setHpPerLevel] = useState(value.modifiers?.hpPerLevel ?? 0);
  const [acBonus, setAcBonus] = useState(value.modifiers?.acBonus ?? 0);
  const [speedBonus, setSpeedBonus] = useState(value.modifiers?.speedBonus ?? 0);
  const [initiativeBonus, setInitiativeBonus] = useState(value.modifiers?.initiativeBonus ?? 0);

  const [featureRows, setFeatureRows] = useState<Array<{ level: number; name: string; description: string }>>(() => {
    const rows: Array<{ level: number; name: string; description: string }> = [];
    Object.entries(value.featuresByLevel).forEach(([lvlStr, items]) => {
      const lvl = Number(lvlStr) || 3;
      items.forEach((f) => rows.push({ level: lvl, name: f.name, description: f.description }));
    });
    return rows.length > 0 ? rows : [{ level: 3, name: '', description: '' }];
  });

  const [spellRows, setSpellRows] = useState<Array<{ level: number; spellsText: string }>>(() => {
    const rows: Array<{ level: number; spellsText: string }> = [];
    if (value.alwaysPreparedSpells) {
      Object.entries(value.alwaysPreparedSpells).forEach(([lvlStr, list]) => {
        rows.push({ level: Number(lvlStr) || 3, spellsText: list.join(', ') });
      });
    }
    return rows;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const featuresByLevel: Record<number, TraitItem[]> = {};
    featureRows
      .filter((r) => r.name.trim())
      .forEach((r) => {
        const lvl = Math.max(1, Math.min(20, r.level || 3));
        if (!featuresByLevel[lvl]) featuresByLevel[lvl] = [];
        featuresByLevel[lvl].push({ name: r.name.trim(), description: r.description.trim() });
      });

    const alwaysPreparedSpells: Record<number, string[]> = {};
    spellRows.forEach((r) => {
      const items = r.spellsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (items.length > 0) {
        const lvl = Math.max(1, Math.min(20, r.level || 3));
        alwaysPreparedSpells[lvl] = [...(alwaysPreparedSpells[lvl] ?? []), ...items];
      }
    });

    const modifiers =
      hpPerLevel || acBonus || speedBonus || initiativeBonus
        ? {
            ...(hpPerLevel ? { hpPerLevel } : {}),
            ...(acBonus ? { acBonus } : {}),
            ...(speedBonus ? { speedBonus } : {}),
            ...(initiativeBonus ? { initiativeBonus } : {}),
          }
        : undefined;

    onSave({
      ...value,
      name: name.trim(),
      classId,
      description: description.trim(),
      featuresByLevel,
      alwaysPreparedSpells:
        Object.keys(alwaysPreparedSpells).length > 0 ? alwaysPreparedSpells : undefined,
      modifiers,
      isHomebrew: true,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="sheet-box p-4 space-y-4">
      <h2 className="sheet-title text-lg border-b border-ink pb-2">Editor de Subclase (Nivel 3)</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="sheet-label block mb-1">Nombre de la Subclase *</label>
          <input
            className="paper-input"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej. Caballero Rúnico, Colegio de las Espadas..."
          />
        </div>
        <div>
          <label className="sheet-label block mb-1">Clase Padre *</label>
          <select
            className="paper-select"
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
          >
            {allClasses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="sheet-label block mb-1">Descripción</label>
        <textarea
          className="paper-textarea"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Resumen temático y mecánico de la subclase..."
        />
      </div>

      {/* Modificadores pasivos opcionales */}
      <div className="border-t border-ink-rule pt-3 space-y-2">
        <span className="sheet-label block">Modificadores Pasivos (Opcionales)</span>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <label className="text-xs">
            <span className="block font-bold mb-1">PG / Nivel</span>
            <input
              type="number"
              className="paper-input font-mono text-center"
              value={hpPerLevel}
              onChange={(e) => setHpPerLevel(Number(e.target.value) || 0)}
            />
          </label>
          <label className="text-xs">
            <span className="block font-bold mb-1">Bono CA</span>
            <input
              type="number"
              className="paper-input font-mono text-center"
              value={acBonus}
              onChange={(e) => setAcBonus(Number(e.target.value) || 0)}
            />
          </label>
          <label className="text-xs">
            <span className="block font-bold mb-1">Vel. (pies)</span>
            <input
              type="number"
              step={5}
              className="paper-input font-mono text-center"
              value={speedBonus}
              onChange={(e) => setSpeedBonus(Number(e.target.value) || 0)}
            />
          </label>
          <label className="text-xs">
            <span className="block font-bold mb-1">Iniciativa</span>
            <input
              type="number"
              className="paper-input font-mono text-center"
              value={initiativeBonus}
              onChange={(e) => setInitiativeBonus(Number(e.target.value) || 0)}
            />
          </label>
        </div>
      </div>

      {/* Rasgos por nivel */}
      <div className="space-y-2 border-t border-ink-rule pt-3">
        <div className="flex items-center justify-between">
          <label className="sheet-label">Rasgos de Subclase por Nivel</label>
          <button
            type="button"
            onClick={() =>
              setFeatureRows((prev) => [...prev, { level: 6, name: '', description: '' }])
            }
            className="btn-paper-thin text-xs"
          >
            <Plus className="w-4 h-4" /> Añadir rasgo
          </button>
        </div>

        {featureRows.map((row, idx) => (
          <div key={idx} className="p-3 border border-ink bg-paper space-y-2">
            <div className="flex gap-2">
              <input
                type="number"
                min={3}
                max={20}
                className="w-20 min-h-[44px] px-2 border-2 border-ink bg-paper-pure font-mono text-center"
                value={row.level}
                onChange={(e) =>
                  setFeatureRows((prev) =>
                    prev.map((r, i) =>
                      i === idx
                        ? { ...r, level: Math.max(1, Math.min(20, Number(e.target.value) || 3)) }
                        : r
                    )
                  )
                }
                aria-label="Nivel del rasgo"
              />
              <input
                className="paper-input flex-1"
                value={row.name}
                onChange={(e) =>
                  setFeatureRows((prev) =>
                    prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r))
                  )
                }
                placeholder="Nombre del rasgo"
              />
              <button
                type="button"
                onClick={() => setFeatureRows((prev) => prev.filter((_, i) => i !== idx))}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center border border-crimson text-crimson bg-paper-pure"
                aria-label="Quitar rasgo"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <textarea
              className="paper-textarea text-sm"
              rows={2}
              value={row.description}
              onChange={(e) =>
                setFeatureRows((prev) =>
                  prev.map((r, i) => (i === idx ? { ...r, description: e.target.value } : r))
                )
              }
              placeholder="Descripción mecánica del rasgo..."
            />
          </div>
        ))}
      </div>

      {/* Conjuros siempre preparados por nivel */}
      <div className="space-y-2 border-t border-ink-rule pt-3">
        <div className="flex items-center justify-between">
          <label className="sheet-label">Conjuros Siempre Preparados (Opcional)</label>
          <button
            type="button"
            onClick={() => setSpellRows((prev) => [...prev, { level: 3, spellsText: '' }])}
            className="btn-paper-thin text-xs"
          >
            <Plus className="w-4 h-4" /> Añadir nivel
          </button>
        </div>

        {spellRows.map((row, idx) => (
          <div key={idx} className="flex gap-2 items-center">
            <input
              type="number"
              min={3}
              max={20}
              className="w-20 min-h-[42px] px-2 border-2 border-ink bg-paper-pure font-mono text-center text-sm"
              value={row.level}
              onChange={(e) =>
                setSpellRows((prev) =>
                  prev.map((r, i) =>
                    i === idx ? { ...r, level: Math.max(1, Math.min(20, Number(e.target.value) || 3)) } : r
                  )
                )
              }
              aria-label="Nivel de desbloqueo"
            />
            <input
              className="paper-input flex-1 text-sm"
              value={row.spellsText}
              onChange={(e) =>
                setSpellRows((prev) =>
                  prev.map((r, i) => (i === idx ? { ...r, spellsText: e.target.value } : r))
                )
              }
              placeholder="Nombres o IDs separados por coma (ej. Escudo, Paso Brumoso)"
            />
            <button
              type="button"
              onClick={() => setSpellRows((prev) => prev.filter((_, i) => i !== idx))}
              className="min-w-[42px] min-h-[42px] flex items-center justify-center border border-crimson text-crimson bg-paper-pure"
              aria-label="Quitar fila"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>

      <div className="flex gap-2 pt-2">
        <button type="button" onClick={onCancel} className="btn-paper flex-1">
          Cancelar
        </button>
        <button type="submit" className="btn-primary flex-1">
          Guardar Subclase
        </button>
      </div>
    </form>
  );
};

/* =================== GESTIÓN DE COMPENDIOS JSON (INDEXEDDB) =================== */

const CompendiumsPanel: React.FC<{
  packs: CompendiumPack[];
  loaded: boolean;
  onImport: (pack: CompendiumPack) => Promise<void>;
  onToggle: (packId: string) => Promise<void>;
  onDelete: (packId: string) => Promise<void>;
  onExport: (packId: string) => void;
}> = ({ packs, loaded, onImport, onToggle, onDelete, onExport }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [preview, setPreview] = useState<{ pack: CompendiumPack; counts: CompendiumCounts } | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setSuccessMsg(null);
    const reader = new FileReader();
    reader.onload = () => {
      const res = validateCompendiumJson(String(reader.result ?? ''));
      if (res.ok) {
        setPreview({ pack: res.pack, counts: res.counts });
      } else {
        setPreview(null);
        setError(res.error);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmImport = async () => {
    if (!preview) return;
    setSaving(true);
    await onImport(preview.pack);
    setSaving(false);
    setSuccessMsg(
      `Compendio "${preview.pack.name}" guardado en IndexedDB (${formatCompendiumCounts(
        preview.counts
      )}).`
    );
    setPreview(null);
  };

  const handleDownloadTemplate = () => {
    triggerCompendiumDownload('plantilla-compendio-dnd2024.json', createCompendiumTemplate());
  };

  return (
    <div className="space-y-4">
      {/* Acciones principales: Importar + Descargar plantilla */}
      <div className="sheet-box p-4 space-y-3">
        <div className="flex items-start gap-2.5">
          <Database className="w-5 h-5 text-crimson shrink-0 mt-0.5" />
          <div>
            <h2 className="sheet-title text-base">Compendios JSON (IndexedDB)</h2>
            <p className="text-xs text-ink-secondary mt-0.5">
              Importa paquetes grandes de subclases, especies con linajes, dotes, armas y conjuros sin ocupar espacio en <code>localStorage</code>.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-primary w-full"
          >
            <Upload className="w-4 h-4" />
            <span>Importar Compendio (.json)</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="btn-paper w-full"
          >
            <FileJson className="w-4 h-4 text-crimson" />
            <span>Descargar plantilla JSON</span>
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
        />

        {error && (
          <div className="p-3 border-2 border-crimson bg-crimson-soft text-xs font-semibold text-crimson-dark">
            {error}
          </div>
        )}

        {successMsg && (
          <div className="p-3 border-2 border-ink bg-paper text-xs font-semibold flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-crimson shrink-0" />
              {successMsg}
            </span>
            <button
              type="button"
              onClick={() => setSuccessMsg(null)}
              className="underline text-[11px] shrink-0"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* Vista previa antes de confirmar importación */}
        {preview && (
          <div className="border-2 border-crimson bg-crimson-soft/30 p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="sheet-label text-crimson">Vista Previa de Importación</p>
                <h3 className="sheet-title text-base">{preview.pack.name}</h3>
                <p className="text-xs text-ink-secondary">
                  ID: <span className="font-mono">{preview.pack.id}</span> · v{preview.pack.version}
                  {preview.pack.author ? ` · por ${preview.pack.author}` : ''}
                </p>
              </div>
            </div>

            {preview.pack.description && (
              <p className="text-xs text-ink">{preview.pack.description}</p>
            )}

            <div className="bg-paper-pure border border-ink p-2.5 text-xs">
              <p className="font-bold text-ink">Contenido detectado:</p>
              <p className="font-mono text-crimson font-bold mt-0.5">
                {formatCompendiumCounts(preview.counts)}
              </p>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPreview(null)}
                className="btn-paper-thin flex-1 text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmImport}
                className="btn-primary flex-1 text-xs min-h-[42px]"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{saving ? 'Guardando...' : 'Confirmar Importación'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Lista de compendios instalados */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between border-b-2 border-ink pb-1">
          <h3 className="sheet-title text-sm uppercase tracking-wider">
            Compendios Instalados ({packs.length})
          </h3>
          {!loaded && <span className="text-xs text-ink-secondary">Cargando IndexedDB...</span>}
        </div>

        {packs.length === 0 ? (
          <div className="sheet-box p-6 text-center text-sm text-ink-secondary">
            No tienes compendios instalados. Descarga la plantilla JSON para crear tu primer paquete o importa uno existente.
          </div>
        ) : (
          packs.map((pack) => {
            const counts = getCompendiumCounts(pack);
            return (
              <div
                key={pack.id}
                className={`sheet-box p-4 space-y-2.5 transition-opacity ${
                  pack.enabled ? '' : 'opacity-75 bg-paper-muted/50'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="sheet-title text-base truncate">{pack.name}</h4>
                      <span className="font-mono text-[11px] px-1.5 py-0.5 border border-ink bg-paper">
                        v{pack.version}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase px-1.5 py-0.5 ${
                          pack.enabled ? 'bg-crimson text-white' : 'bg-ink text-white'
                        }`}
                      >
                        {pack.enabled ? 'Activo' : 'Inactivo'}
                      </span>
                    </div>
                    {pack.author && (
                      <p className="text-[11px] text-ink-secondary mt-0.5">Autor: {pack.author}</p>
                    )}
                    {pack.description && (
                      <p className="text-xs text-ink mt-1">{pack.description}</p>
                    )}
                    <p className="font-mono text-xs text-ink-secondary mt-1.5">
                      {formatCompendiumCounts(counts)}
                    </p>
                  </div>

                  {/* Interruptor Activar / Desactivar */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={pack.enabled}
                    aria-label={pack.enabled ? `Desactivar ${pack.name}` : `Activar ${pack.name}`}
                    onClick={() => void onToggle(pack.id)}
                    className={`w-12 h-7 border-2 border-ink p-0.5 flex items-center shrink-0 transition-colors ${
                      pack.enabled ? 'bg-crimson justify-end' : 'bg-paper justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 bg-paper-pure border border-ink block" />
                  </button>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-ink-rule">
                  <button
                    type="button"
                    onClick={() => onExport(pack.id)}
                    className="btn-paper-thin text-xs min-h-[38px] px-3"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Exportar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDelete(pack.id)}
                    className="min-h-[38px] px-3 border-2 border-crimson text-crimson bg-paper-pure hover:bg-crimson-soft text-xs font-bold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );
};
