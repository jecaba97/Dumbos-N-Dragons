import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  Database,
  Download,
  FileJson,
  Globe,
  Hammer,
  Layers,
  Link2,
  Loader2,
  Pencil,
  Plus,
  QrCode,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Modal } from '../components/ui/Modal';
import { ABILITY_KEYS, ABILITY_LABELS, DAMAGE_TYPES, SKILLS_LIST, WEAPON_MASTERIES } from '../data/constants';
import {
  buildCompendiumMagicLink,
  createCompendiumTemplate,
  extractCompendiumUrl,
  fetchCompendiumFromUrl,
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
    importCompendiumPacks,
    toggleCompendiumPack,
    deleteCompendiumPack,
    exportCompendiumPack,
    exportUnifiedCompendium,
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
            onImportMany={importCompendiumPacks}
            onToggle={toggleCompendiumPack}
            onDelete={deleteCompendiumPack}
            onExport={exportCompendiumPack}
            onExportUnified={exportUnifiedCompendium}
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

interface PreviewPackEntry {
  pack: CompendiumPack;
  counts: CompendiumCounts;
}

const CompendiumsPanel: React.FC<{
  packs: CompendiumPack[];
  loaded: boolean;
  onImport: (pack: CompendiumPack) => Promise<void>;
  onImportMany: (packs: CompendiumPack[]) => Promise<void>;
  onToggle: (packId: string) => Promise<void>;
  onDelete: (packId: string) => Promise<void>;
  onExport: (packId: string) => void;
  onExportUnified: () => boolean;
}> = ({
  packs,
  loaded,
  onImport,
  onImportMany,
  onToggle,
  onDelete,
  onExport,
  onExportUnified,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previews, setPreviews] = useState<PreviewPackEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Importar desde URL / enlace mágico
  const [urlInput, setUrlInput] = useState('');
  const [fetchingUrl, setFetchingUrl] = useState(false);

  // Modal Pegar JSON
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [pasteJsonText, setPasteJsonText] = useState('');
  const [pasteError, setPasteError] = useState<string | null>(null);

  // Actualización individual de compendios con sourceUrl
  const [updatingPackId, setUpdatingPackId] = useState<string | null>(null);

  // Sección / Generador de Enlace Mágico y QR
  const [qrSectionOpen, setQrSectionOpen] = useState(false);
  const [qrRawUrl, setQrRawUrl] = useState('');
  const [qrCopied, setQrCopied] = useState(false);
  const [qrCopyError, setQrCopyError] = useState<string | null>(null);

  const activePacksCount = useMemo(
    () => packs.filter((p) => p.enabled).length,
    [packs]
  );

  const normalizedQrUrl = useMemo(() => extractCompendiumUrl(qrRawUrl), [qrRawUrl]);
  const generatedMagicLink = useMemo(
    () => (normalizedQrUrl ? buildCompendiumMagicLink(normalizedQrUrl) : ''),
    [normalizedQrUrl]
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    e.target.value = '';
    setError(null);
    setSuccessMsg(null);

    const validEntries: PreviewPackEntry[] = [];
    const errors: string[] = [];

    const contents = await Promise.all(
      files.map(async (file) => {
        try {
          const text = await file.text();
          return { name: file.name, text, readError: null as string | null };
        } catch {
          return { name: file.name, text: '', readError: 'No se pudo leer el archivo.' };
        }
      })
    );

    for (const item of contents) {
      if (item.readError) {
        errors.push(`${item.name}: ${item.readError}`);
        continue;
      }
      const res = validateCompendiumJson(item.text);
      if (res.ok) {
        validEntries.push({ pack: res.pack, counts: res.counts });
      } else {
        errors.push(files.length > 1 ? `${item.name}: ${res.error}` : res.error);
      }
    }

    setPreviews(validEntries);
    if (errors.length > 0) {
      setError(errors.join(' | '));
    }
  };

  const handleLoadFromUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setError(null);
    setSuccessMsg(null);
    setFetchingUrl(true);

    const res = await fetchCompendiumFromUrl(urlInput);
    setFetchingUrl(false);

    if (res.ok) {
      setPreviews([{ pack: res.pack, counts: res.counts }]);
      setUrlInput('');
    } else {
      setPreviews([]);
      setError(res.error);
    }
  };

  const handleReadClipboardForPaste = async () => {
    setPasteError(null);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
        const text = await navigator.clipboard.readText();
        if (text.trim()) {
          setPasteJsonText(text);
        } else {
          setPasteError('El portapapeles está vacío.');
        }
      } else {
        setPasteError('Tu navegador no permite leer el portapapeles automáticamente. Pega el JSON manualmente abajo.');
      }
    } catch {
      setPasteError('No se pudo acceder al portapapeles. Pega el bloque JSON manualmente en el cuadro.');
    }
  };

  const handleValidatePastedJson = () => {
    setPasteError(null);
    if (!pasteJsonText.trim()) {
      setPasteError('Pega un bloque JSON válido antes de continuar.');
      return;
    }
    const res = validateCompendiumJson(pasteJsonText);
    if (res.ok) {
      setError(null);
      setSuccessMsg(null);
      setPreviews([{ pack: res.pack, counts: res.counts }]);
      setPasteModalOpen(false);
      setPasteJsonText('');
    } else {
      setPasteError(res.error);
    }
  };

  const handleConfirmImport = async () => {
    if (previews.length === 0) return;
    setSaving(true);
    if (previews.length === 1) {
      await onImport(previews[0].pack);
      setSuccessMsg(
        `Compendio "${previews[0].pack.name}" guardado en IndexedDB (${formatCompendiumCounts(
          previews[0].counts
        )}).`
      );
    } else {
      await onImportMany(previews.map((p) => p.pack));
      setSuccessMsg(
        `${previews.length} compendios guardados en IndexedDB: ${previews
          .map((p) => p.pack.name)
          .join(', ')}.`
      );
    }
    setSaving(false);
    setPreviews([]);
  };

  const handleUpdateFromSource = async (pack: CompendiumPack) => {
    if (!pack.sourceUrl) return;
    setError(null);
    setSuccessMsg(null);
    setUpdatingPackId(pack.id);

    const res = await fetchCompendiumFromUrl(pack.sourceUrl);
    setUpdatingPackId(null);

    if (res.ok) {
      const updatedPack: CompendiumPack = {
        ...res.pack,
        enabled: pack.enabled,
      };
      await onImport(updatedPack);
      setSuccessMsg(
        `Compendio "${updatedPack.name}" actualizado (v${updatedPack.version} · ${formatCompendiumCounts(
          res.counts
        )}).`
      );
    } else {
      setError(`Error al actualizar "${pack.name}": ${res.error}`);
    }
  };

  const handleExportUnified = () => {
    setError(null);
    setSuccessMsg(null);
    const ok = onExportUnified();
    if (ok) {
      setSuccessMsg('Compendio unificado exportado como "compendio-unificado-dnd2024.json".');
    } else {
      setError('No hay compendios activos con contenido para exportar.');
    }
  };

  const handleCopyMagicLink = async () => {
    if (!generatedMagicLink) return;
    setQrCopyError(null);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(generatedMagicLink);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = generatedMagicLink;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setQrCopied(true);
      window.setTimeout(() => setQrCopied(false), 2500);
    } catch {
      setQrCopyError('No se pudo copiar automáticamente. Selecciona el enlace manualmente abajo.');
    }
  };

  const handleOpenQrForPack = (sourceUrl: string) => {
    setQrRawUrl(sourceUrl);
    setQrCopied(false);
    setQrCopyError(null);
    setQrSectionOpen(true);
  };

  const handleDownloadTemplate = () => {
    triggerCompendiumDownload('plantilla-compendio-dnd2024.json', createCompendiumTemplate());
  };

  return (
    <div className="space-y-4">
      {/* Acciones principales de importación y herramientas */}
      <div className="sheet-box p-4 space-y-3.5">
        <div className="flex items-start gap-2.5">
          <Database className="w-5 h-5 text-crimson shrink-0 mt-0.5" />
          <div>
            <h2 className="sheet-title text-base">Compendios JSON (IndexedDB)</h2>
            <p className="text-xs text-ink-secondary mt-0.5">
              Importa paquetes de subclases, especies con linajes, dotes, armas y conjuros desde archivo, URL remota, enlace mágico o portapapeles sin ocupar espacio en <code>localStorage</code>.
            </p>
          </div>
        </div>

        {/* Importar desde URL o enlace mágico */}
        <form onSubmit={handleLoadFromUrl} className="space-y-1.5 pt-1">
          <label className="sheet-label flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-crimson" />
            Importar desde URL o Enlace Mágico
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://gist.githubusercontent.com/.../compendio.json o #compendium=..."
              className="paper-input flex-1 text-xs font-mono"
              disabled={fetchingUrl}
            />
            <button
              type="submit"
              disabled={fetchingUrl || !urlInput.trim()}
              className="btn-primary sm:w-auto shrink-0 text-xs min-h-[44px] px-4"
            >
              {fetchingUrl ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Cargando...</span>
                </>
              ) : (
                <>
                  <Link2 className="w-4 h-4" />
                  <span>Cargar URL</span>
                </>
              )}
            </button>
          </div>
          <p className="text-[11px] text-ink-muted">
            Acepta enlaces directos a JSON (ej. GitHub Gist Raw) o enlaces mágicos completos <code>#compendium=...</code> (ideal para PWA instalada en iOS).
          </p>
        </form>

        {/* Botonera rápida */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-primary w-full text-xs"
          >
            <Upload className="w-4 h-4" />
            <span>Importar Archivos (.json)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setPasteError(null);
              setPasteModalOpen(true);
            }}
            className="btn-paper w-full text-xs"
          >
            <ClipboardPaste className="w-4 h-4 text-crimson" />
            <span>Pegar JSON</span>
          </button>

          <button
            type="button"
            onClick={handleExportUnified}
            disabled={activePacksCount === 0}
            className="btn-paper w-full text-xs disabled:opacity-50"
            title={
              activePacksCount === 0
                ? 'Activa al menos un compendio para exportar la fusión'
                : 'Fusiona todos los compendios activos sin duplicados'
            }
          >
            <Layers className="w-4 h-4 text-crimson" />
            <span>Exportar Compendio Unificado</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="btn-paper w-full text-xs"
          >
            <FileJson className="w-4 h-4 text-crimson" />
            <span>Descargar plantilla JSON</span>
          </button>
        </div>

        {/* Botón para desplegar/ocultar generador de Enlace Mágico / QR */}
        <button
          type="button"
          onClick={() => setQrSectionOpen((prev) => !prev)}
          className={`w-full text-xs ${qrSectionOpen ? 'btn-ink' : 'btn-paper'}`}
        >
          <QrCode className={`w-4 h-4 ${qrSectionOpen ? 'text-crimson' : 'text-crimson'}`} />
          <span>{qrSectionOpen ? 'Ocultar Generador de Enlace Mágico / QR' : 'Crear Enlace Mágico / QR'}</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          multiple
          onChange={(e) => void handleFileChange(e)}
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

        {/* Vista previa antes de confirmar importación (uno o varios compendios) */}
        {previews.length > 0 && (
          <div className="border-2 border-crimson bg-crimson-soft/30 p-3.5 space-y-3">
            <div>
              <p className="sheet-label text-crimson">
                Vista Previa de Importación ({previews.length}{' '}
                {previews.length === 1 ? 'compendio' : 'compendios'})
              </p>
            </div>

            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {previews.map((entry) => (
                <div key={entry.pack.id} className="bg-paper-pure border border-ink p-3 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="sheet-title text-base break-words">{entry.pack.name}</h3>
                      <p className="text-xs text-ink-secondary">
                        ID: <span className="font-mono">{entry.pack.id}</span> · v{entry.pack.version}
                        {entry.pack.author ? ` · por ${entry.pack.author}` : ''}
                      </p>
                    </div>
                  </div>
                  {entry.pack.description && (
                    <p className="text-xs text-ink">{entry.pack.description}</p>
                  )}
                  <p className="font-mono text-crimson font-bold text-xs">
                    {formatCompendiumCounts(entry.counts)}
                  </p>
                  {entry.pack.sourceUrl && (
                    <p className="text-[11px] font-mono text-ink-muted truncate" title={entry.pack.sourceUrl}>
                      Origen: {entry.pack.sourceUrl}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPreviews([])}
                className="btn-paper-thin flex-1 text-xs"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleConfirmImport()}
                className="btn-primary flex-1 text-xs min-h-[42px]"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {saving
                    ? 'Guardando...'
                    : previews.length === 1
                      ? 'Confirmar Importación'
                      : `Importar ${previews.length} Compendios`}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Sección Generador de Enlace Mágico / QR para DMs */}
      {qrSectionOpen && (
        <section className="sheet-box p-4 space-y-3.5 border-2 border-ink">
          <div className="flex items-start justify-between gap-2 border-b border-ink pb-2">
            <div>
              <h3 className="sheet-title text-base flex items-center gap-1.5">
                <QrCode className="w-4 h-4 text-crimson" />
                Crear Enlace Mágico / QR
              </h3>
              <p className="text-xs text-ink-secondary mt-0.5">
                Pega la URL Raw de tu GitHub Gist o servidor público para que tus jugadores escaneen e importen el compendio al instante.
              </p>
            </div>
          </div>

          <div>
            <label className="sheet-label block mb-1">URL Raw del JSON del compendio</label>
            <input
              type="url"
              value={qrRawUrl}
              onChange={(e) => {
                setQrRawUrl(e.target.value);
                setQrCopied(false);
                setQrCopyError(null);
              }}
              placeholder="https://gist.githubusercontent.com/usuario/id/raw/compendio.json"
              className="paper-input font-mono text-xs"
            />
          </div>

          {qrRawUrl.trim() && !normalizedQrUrl && (
            <p className="text-xs font-bold text-crimson">
              Introduce una URL válida que empiece por <code>https://</code> o <code>http://</code>.
            </p>
          )}

          {generatedMagicLink && (
            <div className="space-y-3 pt-1">
              <div className="bg-paper-pure border-2 border-ink p-4 flex flex-col items-center justify-center shadow-ink">
                <div className="bg-white qr-keep-light p-2">
                  <QRCodeSVG
                    value={generatedMagicLink}
                    size={216}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#000000"
                    includeMargin={false}
                  />
                </div>
                <div className="mt-3 pt-2 border-t border-ink-rule w-full flex items-center justify-between text-[11px] font-mono text-ink-secondary">
                  <span className="inline-flex items-center gap-1 font-bold text-ink">
                    <QrCode className="w-3.5 h-3.5 text-crimson" />
                    Enlace Mágico de Compendio
                  </span>
                  <span>{generatedMagicLink.length} car.</span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="sheet-label block">Enlace mágico generado</label>
                <input
                  type="text"
                  readOnly
                  value={generatedMagicLink}
                  onFocus={(e) => e.currentTarget.select()}
                  className="paper-input font-mono text-[11px]"
                />
              </div>

              <button
                type="button"
                onClick={() => void handleCopyMagicLink()}
                className={`w-full shadow-ink ${qrCopied ? 'btn-ink' : 'btn-primary'}`}
              >
                {qrCopied ? (
                  <>
                    <Check className="w-4 h-4 text-crimson" />
                    <span>¡Enlace copiado al portapapeles!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copiar enlace</span>
                  </>
                )}
              </button>

              {qrCopyError && (
                <p className="text-xs font-bold text-crimson">{qrCopyError}</p>
              )}
            </div>
          )}
        </section>
      )}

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
            No tienes compendios instalados. Descarga la plantilla JSON para crear tu primer paquete, importa archivos o pega una URL remota arriba.
          </div>
        ) : (
          packs.map((pack) => {
            const counts = getCompendiumCounts(pack);
            const isUpdating = updatingPackId === pack.id;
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
                      {pack.sourceUrl && (
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 border border-ink bg-paper-pure text-ink">
                          Remoto
                        </span>
                      )}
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
                    {pack.sourceUrl && (
                      <p
                        className="font-mono text-[11px] text-ink-muted truncate mt-1"
                        title={pack.sourceUrl}
                      >
                        URL: {pack.sourceUrl}
                      </p>
                    )}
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

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-ink-rule">
                  {pack.sourceUrl && (
                    <>
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => void handleUpdateFromSource(pack)}
                        className="btn-paper-thin text-xs min-h-[38px] px-3"
                        title="Volver a descargar y sobrescribir desde su URL remota"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 text-crimson ${isUpdating ? 'animate-spin' : ''}`}
                        />
                        <span>{isUpdating ? 'Actualizando...' : 'Actualizar'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenQrForPack(pack.sourceUrl!)}
                        className="btn-paper-thin text-xs min-h-[38px] px-3"
                        title="Generar Enlace Mágico y código QR"
                      >
                        <QrCode className="w-3.5 h-3.5 text-crimson" />
                        <span>QR</span>
                      </button>
                    </>
                  )}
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

      {/* Modal rápido: Pegar bloque JSON */}
      <Modal
        open={pasteModalOpen}
        onClose={() => {
          setPasteModalOpen(false);
          setPasteError(null);
        }}
        title="Pegar Compendio JSON"
        subtitle="Importa directamente sin crear archivos"
      >
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label className="sheet-label">Contenido JSON (compendiumSchemaVersion: 1)</label>
            <button
              type="button"
              onClick={() => void handleReadClipboardForPaste()}
              className="btn-paper-thin text-[11px] min-h-[34px] px-2.5"
            >
              <ClipboardPaste className="w-3.5 h-3.5 text-crimson" />
              <span>Pegar del portapapeles</span>
            </button>
          </div>

          <textarea
            rows={10}
            value={pasteJsonText}
            onChange={(e) => {
              setPasteJsonText(e.target.value);
              setPasteError(null);
            }}
            placeholder='{"compendiumSchemaVersion": 1, "id": "mi-compendio", "name": "Mi Compendio", ...}'
            className="paper-textarea font-mono text-xs"
          />

          {pasteError && (
            <div className="p-2.5 border-2 border-crimson bg-crimson-soft text-xs font-semibold text-crimson-dark">
              {pasteError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setPasteModalOpen(false);
                setPasteError(null);
              }}
              className="btn-paper"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleValidatePastedJson}
              className="btn-primary shadow-ink"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Validar JSON</span>
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
