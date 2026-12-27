import React, { useState } from 'react';
import { Award, BookText, Hammer, Plus, ScrollText, Trash2, User } from 'lucide-react';
import { PortraitUploader } from '../ui/CharacterPortrait';
import { ABILITY_LABELS, ALIGNMENTS } from '../../data/constants';
import { generateId, getAverageHpGain } from '../../engine/rules';
import { useAppStore } from '../../store/useAppStore';
import type { AbilityKey, Character, DerivedCharacterStats, FeatureEntry } from '../../types/dnd';

interface TabPerfilProps {
  character: Character;
  stats: DerivedCharacterStats;
  mode: 'play' | 'edit';
  onChange: (updated: Character) => void;
  onOpenForge: () => void;
}

export const TabPerfil: React.FC<TabPerfilProps> = ({
  character,
  stats,
  mode,
  onChange,
  onOpenForge,
}) => {
  const { allClasses, allSubclasses, allSpecies, allBackgrounds, allFeats } = useAppStore();
  const isPlay = mode === 'play';

  const selectedSpeciesDef = allSpecies.find((s) => s.id === character.speciesId);
  const availableLineages = selectedSpeciesDef?.lineages ?? [];
  const availableSubclasses = allSubclasses.filter((sc) => sc.classId === character.classId);

  const [selectedFeatToAdd, setSelectedFeatToAdd] = useState(allFeats[0]?.id ?? '');
  const [featAbilityChoice, setFeatAbilityChoice] = useState<AbilityKey>('fue');
  const [newFeatureName, setNewFeatureName] = useState('');
  const [newFeatureDesc, setNewFeatureDesc] = useState('');

  const addFeat = () => {
    const def = allFeats.find((f) => f.id === selectedFeatToAdd);
    if (!def) return;
    const bonusChoice = def.abilityIncreaseChoices?.length
      ? {
          [def.abilityIncreaseChoices.includes(featAbilityChoice)
            ? featAbilityChoice
            : def.abilityIncreaseChoices[0]]: def.abilityIncreaseAmount ?? 1,
        }
      : undefined;

    onChange({
      ...character,
      selectedFeats: [
        ...character.selectedFeats,
        {
          id: generateId('sfeat'),
          featId: def.id,
          source: 'libre',
          levelAcquired: character.level,
          abilityBonuses: bonusChoice,
          saveProficiencyChoice:
            def.id === 'resistente' && def.abilityIncreaseChoices?.length
              ? featAbilityChoice
              : undefined,
        },
      ],
    });
  };

  const removeFeat = (id: string) => {
    onChange({
      ...character,
      selectedFeats: character.selectedFeats.filter((sf) => sf.id !== id),
    });
  };

  const addCustomFeature = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFeatureName.trim()) return;
    const entry: FeatureEntry = {
      id: generateId('cfeat'),
      name: newFeatureName.trim(),
      source: 'personalizado',
      description: newFeatureDesc.trim(),
    };
    onChange({
      ...character,
      customFeatures: [...character.customFeatures, entry],
    });
    setNewFeatureName('');
    setNewFeatureDesc('');
  };

  const removeCustomFeature = (id: string) => {
    onChange({
      ...character,
      customFeatures: character.customFeatures.filter((cf) => cf.id !== id),
    });
  };

  const chosenFeatDef = allFeats.find((f) => f.id === selectedFeatToAdd);

  return (
    <div className="space-y-4">
      {/* Identidad del Personaje (desbloqueado en Modo Edición) */}
      <section className="sheet-box p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-ink pb-1.5">
          <h2 className="sheet-title text-base uppercase tracking-wider flex items-center gap-1.5">
            <User className="w-4 h-4 text-crimson" /> Identidad
          </h2>
          {!isPlay && (
            <button
              type="button"
              onClick={onOpenForge}
              className="inline-flex items-center gap-1 text-xs font-bold text-crimson border border-crimson px-2.5 min-h-[34px] hover:bg-crimson-soft"
            >
              <Hammer className="w-3.5 h-3.5" />
              Abrir Forja
            </button>
          )}
        </div>

        {/* Retrato del personaje en Modo Tinta */}
        <div className="pb-3 border-b border-ink-rule">
          <PortraitUploader
            portrait={character.portrait}
            name={character.name}
            onChange={(portrait) => onChange({ ...character, portrait })}
          />
        </div>

        {isPlay ? (
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2 border border-ink-rule bg-paper">
              <span className="sheet-label block text-[10px]">Especie y Linaje</span>
              <strong className="text-sm">
                {character.speciesName}
                {character.lineageName ? ` (${character.lineageName})` : ''}
              </strong>
            </div>
            <div className="p-2 border border-ink-rule bg-paper">
              <span className="sheet-label block text-[10px]">Clase y Nivel</span>
              <strong className="text-sm">
                {character.className} Nv.{character.level}
              </strong>
            </div>
            <div className="p-2 border border-ink-rule bg-paper">
              <span className="sheet-label block text-[10px]">Trasfondo</span>
              <strong className="text-sm">{character.backgroundName || '—'}</strong>
            </div>
            <div className="p-2 border border-ink-rule bg-paper">
              <span className="sheet-label block text-[10px]">Alineamiento / Tamaño</span>
              <strong className="text-sm">
                {character.alignment} · {character.size}
              </strong>
            </div>
            {character.subclassName && (
              <div className="p-2 border border-ink-rule bg-paper col-span-2">
                <span className="sheet-label block text-[10px]">Subclase</span>
                <strong className="text-sm">{character.subclassName}</strong>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label>
                <span className="sheet-label block mb-1">Nombre</span>
                <input
                  className="paper-input text-sm"
                  value={character.name}
                  onChange={(e) => onChange({ ...character, name: e.target.value })}
                />
              </label>
              <label>
                <span className="sheet-label block mb-1">Jugador</span>
                <input
                  className="paper-input text-sm"
                  value={character.playerName}
                  onChange={(e) => onChange({ ...character, playerName: e.target.value })}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label>
                <span className="sheet-label block mb-1">Especie (Catálogo Unificado)</span>
                <select
                  className="paper-select text-sm"
                  value={character.speciesId}
                  onChange={(e) => {
                    const sp = allSpecies.find((s) => s.id === e.target.value);
                    const firstLineage = sp?.lineages?.[0];
                    onChange({
                      ...character,
                      speciesId: e.target.value,
                      speciesName: sp?.name ?? character.speciesName,
                      lineageId: firstLineage?.id,
                      lineageName: firstLineage?.name,
                      size: sp?.size ?? character.size,
                    });
                  }}
                >
                  <option value="">Personalizada</option>
                  {allSpecies.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.isHomebrew ? '[Forja]' : ''}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span className="sheet-label block mb-1">Clase (Catálogo Unificado)</span>
                <select
                  className="paper-select text-sm"
                  value={character.classId}
                  onChange={(e) => {
                    const cls = allClasses.find((c) => c.id === e.target.value);
                    onChange({
                      ...character,
                      classId: e.target.value,
                      className: cls?.name ?? character.className,
                      subclassId: undefined,
                      subclassName: '',
                      unarmoredDefense: cls?.unarmoredDefense ?? character.unarmoredDefense,
                    });
                  }}
                >
                  <option value="">Personalizada</option>
                  {allClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (d{c.hitDie}) {c.isHomebrew ? '[Forja]' : ''}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {availableLineages.length > 0 && (
              <label className="block">
                <span className="sheet-label block mb-1 text-crimson">
                  Linaje de {selectedSpeciesDef?.name} (D&amp;D 2024)
                </span>
                <select
                  className="paper-select text-sm"
                  value={character.lineageId ?? ''}
                  onChange={(e) => {
                    const lin = availableLineages.find((l) => l.id === e.target.value);
                    onChange({
                      ...character,
                      lineageId: lin?.id,
                      lineageName: lin?.name,
                    });
                  }}
                >
                  <option value="">-- Sin linaje seleccionado --</option>
                  {availableLineages.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                      {l.speedOverride ? ` (${l.speedOverride} pies)` : ''}
                      {l.darkvisionOverride ? ` (Vis. Osc. ${l.darkvisionOverride} pies)` : ''}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <label>
                <span className="sheet-label block mb-1">Subclase (Nivel 3+)</span>
                {availableSubclasses.length > 0 ? (
                  <select
                    className="paper-select text-sm"
                    value={character.subclassId ?? ''}
                    onChange={(e) => {
                      const sc = availableSubclasses.find((x) => x.id === e.target.value);
                      onChange({
                        ...character,
                        subclassId: sc?.id,
                        subclassName: sc?.name ?? '',
                      });
                    }}
                  >
                    <option value="">-- Sin subclase --</option>
                    {availableSubclasses.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.name} {sc.isHomebrew ? '[Forja]' : ''}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    className="paper-input text-sm"
                    placeholder="Ej. Campeón"
                    value={character.subclassName}
                    onChange={(e) =>
                      onChange({ ...character, subclassId: undefined, subclassName: e.target.value })
                    }
                  />
                )}
              </label>
              <label>
                <span className="sheet-label block mb-1">Nivel (1-20)</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  className="paper-input font-mono text-sm"
                  value={character.level}
                  onChange={(e) => {
                    const lvl = Math.max(1, Math.min(20, Number(e.target.value) || 1));
                    const cls = allClasses.find((c) => c.id === character.classId);
                    const hd = cls?.hitDie ?? 8;
                    const avg = getAverageHpGain(hd);
                    const rolls = [...character.hpRolls];
                    while (rolls.length < lvl) rolls.push(rolls.length === 0 ? hd : avg);
                    onChange({ ...character, level: lvl, hpRolls: rolls.slice(0, lvl) });
                  }}
                />
              </label>
              <label className="col-span-2 sm:col-span-1">
                <span className="sheet-label block mb-1">Trasfondo</span>
                <select
                  className="paper-select text-sm"
                  value={character.backgroundId}
                  onChange={(e) => {
                    const bg = allBackgrounds.find((b) => b.id === e.target.value);
                    onChange({
                      ...character,
                      backgroundId: e.target.value,
                      backgroundName: bg?.name ?? character.backgroundName,
                    });
                  }}
                >
                  <option value="">Personalizado</option>
                  {allBackgrounds.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.sourcePackId ? '[Compendio]' : b.isHomebrew ? '[Forja]' : ''}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label>
                <span className="sheet-label block mb-1">Alineamiento</span>
                <select
                  className="paper-select text-sm"
                  value={character.alignment}
                  onChange={(e) => onChange({ ...character, alignment: e.target.value })}
                >
                  {ALIGNMENTS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="sheet-label block mb-1">Tamaño</span>
                <input
                  className="paper-input text-sm"
                  value={character.size}
                  onChange={(e) => onChange({ ...character, size: e.target.value })}
                />
              </label>
            </div>
          </div>
        )}
      </section>

      {/* Dotes (Origen y Generales - aplica bonos automáticos) */}
      <section className="sheet-box p-4 space-y-3">
        <h2 className="sheet-title text-base uppercase tracking-wider border-b border-ink pb-1.5 flex items-center gap-1.5">
          <Award className="w-4 h-4 text-crimson" /> Dotes ({character.selectedFeats.length})
        </h2>

        {character.selectedFeats.length === 0 ? (
          <p className="text-xs text-ink-secondary">Sin dotes asignadas.</p>
        ) : (
          <div className="space-y-2">
            {character.selectedFeats.map((sf) => {
              const def = allFeats.find((f) => f.id === sf.featId);
              return (
                <div key={sf.id} className="p-2.5 border border-ink bg-paper flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <strong className="text-sm">{def?.name ?? sf.featId}</strong>
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 border border-ink bg-paper-pure">
                        {def?.category === 'origen' ? 'Origen' : 'General'} · Nv.{sf.levelAcquired}
                      </span>
                    </div>
                    {def && <p className="text-xs text-ink-secondary mt-1">{def.description}</p>}
                  </div>
                  {!isPlay && (
                    <button
                      type="button"
                      onClick={() => removeFeat(sf.id)}
                      className="min-w-[38px] min-h-[38px] flex items-center justify-center border border-crimson text-crimson shrink-0"
                      aria-label="Quitar dote"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {!isPlay && (
          <div className="pt-2 border-t border-ink-rule space-y-2">
            <span className="sheet-label block">Añadir Dote (SRD 2024 + Forja)</span>
            <div className="flex gap-2">
              <select
                className="paper-select flex-1 text-sm"
                value={selectedFeatToAdd}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedFeatToAdd(id);
                  const found = allFeats.find((f) => f.id === id);
                  if (found?.abilityIncreaseChoices?.length) {
                    setFeatAbilityChoice(found.abilityIncreaseChoices[0]);
                  }
                }}
              >
                {allFeats.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.category === 'origen' ? 'Origen' : 'General'}){f.isHomebrew ? ' [Forja]' : ''}
                  </option>
                ))}
              </select>
              <button type="button" onClick={addFeat} className="btn-primary shrink-0">
                <Plus className="w-4 h-4" /> Añadir
              </button>
            </div>

            {chosenFeatDef?.abilityIncreaseChoices && chosenFeatDef.abilityIncreaseChoices.length > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold">Atributo +{chosenFeatDef.abilityIncreaseAmount ?? 1}:</span>
                <select
                  className="paper-select w-40 min-h-[38px] py-1 text-xs"
                  value={featAbilityChoice}
                  onChange={(e) => setFeatAbilityChoice(e.target.value as AbilityKey)}
                >
                  {chosenFeatDef.abilityIncreaseChoices.map((k) => (
                    <option key={k} value={k}>
                      {ABILITY_LABELS[k].name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Rasgos de Clase, Especie y Personalizados */}
      <section className="sheet-box p-4 space-y-3">
        <h2 className="sheet-title text-base uppercase tracking-wider border-b border-ink pb-1.5 flex items-center gap-1.5">
          <ScrollText className="w-4 h-4 text-crimson" /> Rasgos y Capacidades
        </h2>

        <div className="space-y-2">
          {stats.resolvedFeatures
            .filter((f) => f.source !== 'dote')
            .map((feat) => (
              <div key={feat.id} className="p-2.5 border-l-2 border-ink bg-paper flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <strong className="text-sm">{feat.name}</strong>
                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 border border-ink-rule bg-paper-pure text-ink-secondary">
                      {feat.source}
                      {feat.level ? ` · Nv.${feat.level}` : ''}
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary mt-0.5 leading-relaxed">{feat.description}</p>
                </div>
                {!isPlay && feat.source === 'personalizado' && (
                  <button
                    type="button"
                    onClick={() => removeCustomFeature(feat.id)}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center border border-crimson text-crimson shrink-0"
                    aria-label="Eliminar rasgo personalizado"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
        </div>

        {!isPlay && (
          <form onSubmit={addCustomFeature} className="pt-2 border-t border-ink-rule space-y-2">
            <span className="sheet-label block">Añadir Rasgo Personalizado</span>
            <input
              className="paper-input text-sm"
              required
              placeholder="Nombre del rasgo o bendición"
              value={newFeatureName}
              onChange={(e) => setNewFeatureName(e.target.value)}
            />
            <textarea
              className="paper-textarea text-xs"
              rows={2}
              placeholder="Descripción..."
              value={newFeatureDesc}
              onChange={(e) => setNewFeatureDesc(e.target.value)}
            />
            <button type="submit" className="btn-paper-thin w-full text-xs">
              <Plus className="w-4 h-4" /> Añadir Rasgo
            </button>
          </form>
        )}
      </section>

      {/* Competencias e Idiomas */}
      <section className="sheet-box p-4 space-y-3">
        <h2 className="sheet-title text-base uppercase tracking-wider border-b border-ink pb-1.5">
          Competencias e Idiomas
        </h2>

        {/* Retrato del personaje en Modo Tinta */}
        <div className="pb-3 border-b border-ink-rule">
          <PortraitUploader
            portrait={character.portrait}
            name={character.name}
            onChange={(portrait) => onChange({ ...character, portrait })}
          />
        </div>

        {isPlay ? (
          <div className="space-y-2 text-xs">
            <p>
              <strong>Armaduras:</strong> {character.armorProficiencies.join(', ') || 'Ninguna'}
            </p>
            <p>
              <strong>Armas:</strong> {character.weaponProficiencies.join(', ') || 'Ninguna'}
            </p>
            <p>
              <strong>Herramientas:</strong> {character.toolProficiencies.join(', ') || 'Ninguna'}
            </p>
            <p>
              <strong>Idiomas:</strong> {character.languages.join(', ') || 'Común'}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 text-xs">
            <label className="block">
              <span className="sheet-label block mb-1">Armaduras (separadas por coma)</span>
              <input
                className="paper-input text-sm"
                value={character.armorProficiencies.join(', ')}
                onChange={(e) =>
                  onChange({
                    ...character,
                    armorProficiencies: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
              />
            </label>
            <label className="block">
              <span className="sheet-label block mb-1">Armas (separadas por coma)</span>
              <input
                className="paper-input text-sm"
                value={character.weaponProficiencies.join(', ')}
                onChange={(e) =>
                  onChange({
                    ...character,
                    weaponProficiencies: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
              />
            </label>
            <label className="block">
              <span className="sheet-label block mb-1">Herramientas (separadas por coma)</span>
              <input
                className="paper-input text-sm"
                value={character.toolProficiencies.join(', ')}
                onChange={(e) =>
                  onChange({
                    ...character,
                    toolProficiencies: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
              />
            </label>
            <label className="block">
              <span className="sheet-label block mb-1">Idiomas (separados por coma)</span>
              <input
                className="paper-input text-sm"
                value={character.languages.join(', ')}
                onChange={(e) =>
                  onChange({
                    ...character,
                    languages: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                  })
                }
              />
            </label>
          </div>
        )}
      </section>

      {/* Notas de Campaña */}
      <section className="sheet-box p-4 space-y-2.5">
        <h2 className="sheet-title text-base uppercase tracking-wider border-b border-ink pb-1.5 flex items-center gap-1.5">
          <BookText className="w-4 h-4 text-crimson" /> Notas de Campaña
        </h2>
        <textarea
          className="paper-textarea text-sm leading-relaxed"
          rows={5}
          placeholder="Apunta aquí PNJs, misiones, pistas, historia del personaje o notas de la sesión..."
          value={character.notes}
          onChange={(e) => onChange({ ...character, notes: e.target.value })}
        />
      </section>
    </div>
  );
};
