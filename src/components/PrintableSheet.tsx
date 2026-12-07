import React from 'react';
import {
  ABILITY_KEYS,
  ABILITY_LABELS,
  SKILLS_LIST,
  WEAPON_MASTERIES,
} from '../data/constants';
import { formatSigned, getWeaponCombatStats } from '../engine/rules';
import type {
  Character,
  CurrencyPurse,
  DerivedCharacterStats,
  ProficiencyLevel,
} from '../types/dnd';

interface PrintableSheetProps {
  character: Character;
  stats: DerivedCharacterStats;
}

const PROF_SYMBOLS: Record<ProficiencyLevel, string> = {
  none: '○',
  half: '◐',
  proficient: '●',
  expertise: '★',
};

const COIN_ITEMS: Array<{ key: keyof CurrencyPurse; label: string }> = [
  { key: 'pc', label: 'PC' },
  { key: 'pp', label: 'PP' },
  { key: 'pe', label: 'PE' },
  { key: 'po', label: 'PO' },
  { key: 'ppt', label: 'PPT' },
];

export const PrintableSheet: React.FC<PrintableSheetProps> = ({ character, stats }) => {
  const slotLevels = Object.keys(stats.spellSlotsMax)
    .map(Number)
    .filter((lvl) => (stats.spellSlotsMax[lvl] ?? 0) > 0)
    .sort((a, b) => a - b);

  const hasSpellcasting =
    stats.spellcastingAbility !== null ||
    slotLevels.length > 0 ||
    stats.pactSlotsMax > 0 ||
    character.spells.length > 0 ||
    stats.grantedSpells.length > 0;

  type PrintableSpellRow = {
    id: string;
    name: string;
    level: number;
    castingTime: string;
    concentration: boolean;
    ritual: boolean;
    prepared: boolean;
    badge?: 'Siempre prep.' | 'Innato';
  };

  const mergedSpellRows: PrintableSpellRow[] = [];
  const seenKeys = new Set<string>();

  for (const gs of stats.grantedSpells) {
    const key = (gs.spellId ?? gs.name).toLowerCase();
    seenKeys.add(key);
    mergedSpellRows.push({
      id: gs.id,
      name: gs.name,
      level: gs.level,
      castingTime: gs.castingTime,
      concentration: gs.concentration,
      ritual: gs.ritual,
      prepared: true,
      badge: gs.origin === 'always-prepared' ? 'Siempre prep.' : 'Innato',
    });
  }

  for (const sp of character.spells) {
    const key = (sp.spellId ?? sp.name).toLowerCase();
    if (seenKeys.has(key)) continue;
    mergedSpellRows.push({
      id: sp.id,
      name: sp.name,
      level: sp.level,
      castingTime: sp.castingTime,
      concentration: sp.concentration,
      ritual: sp.ritual,
      prepared: sp.prepared,
    });
  }

  const groupedSpells = new Map<number, PrintableSpellRow[]>();
  mergedSpellRows
    .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))
    .forEach((sp) => {
      const list = groupedSpells.get(sp.level) ?? [];
      list.push(sp);
      groupedSpells.set(sp.level, list);
    });

  const featFeatures = stats.resolvedFeatures.filter((f) => f.source === 'dote');
  const otherFeatures = stats.resolvedFeatures.filter((f) => f.source !== 'dote');

  return (
    <article
      aria-label={`Hoja imprimible de ${character.name || 'Personaje'}`}
      className="hidden print:block bg-white text-black font-sans text-[10px] leading-tight"
      style={{ printColorAdjust: 'exact', WebkitPrintColorAdjust: 'exact' }}
    >
      {/* CABECERA PRINCIPAL A4 */}
      <header className="border-2 border-black p-2.5 mb-3 flex items-stretch gap-3 bg-white">
        {character.portrait && (
          <div className="w-[68px] h-[68px] shrink-0 border-2 border-black overflow-hidden bg-white">
            <img
              src={character.portrait}
              alt={`Retrato de ${character.name}`}
              className="w-full h-full object-cover grayscale contrast-150"
            />
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-2 border-b-2 border-black pb-1">
            <div className="min-w-0">
              <p className="text-[8px] font-bold uppercase tracking-[0.18em] text-crimson">
                Dumbos N&apos; Dragons · D&amp;D 5e (Reglas 2024)
              </p>
              <h1 className="font-serif font-bold text-xl leading-none text-black truncate mt-0.5">
                {character.name || 'Sin nombre'}
              </h1>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div className="border-2 border-black px-2 py-0.5 text-center bg-white">
                <span className="block text-[7px] font-bold uppercase tracking-wider">Nivel</span>
                <span className="font-mono font-bold text-sm leading-none num">
                  {character.level}
                </span>
              </div>
              <div className="border-2 border-crimson bg-crimson text-white px-2 py-0.5 text-center">
                <span className="block text-[7px] font-bold uppercase tracking-wider">Comp.</span>
                <span className="font-mono font-bold text-sm leading-none num">
                  +{stats.proficiencyBonus}
                </span>
              </div>
              <div className="border-2 border-black px-2 py-0.5 text-center bg-white">
                <span className="block text-[7px] font-bold uppercase tracking-wider">Perc. Pas.</span>
                <span className="font-mono font-bold text-sm leading-none num">
                  {stats.passivePerception}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2 pt-1 text-[9px]">
            <div>
              <span className="block text-[7px] font-bold uppercase text-ink-secondary">Especie / Linaje</span>
              <strong className="truncate block">
                {character.speciesName || '—'}
                {character.lineageName ? ` (${character.lineageName})` : ''}
              </strong>
            </div>
            <div>
              <span className="block text-[7px] font-bold uppercase text-ink-secondary">Clase / Subclase</span>
              <strong className="truncate block">
                {character.className || '—'}
                {character.subclassName ? ` (${character.subclassName})` : ''}
              </strong>
            </div>
            <div>
              <span className="block text-[7px] font-bold uppercase text-ink-secondary">Trasfondo</span>
              <strong className="truncate block">{character.backgroundName || '—'}</strong>
            </div>
            <div>
              <span className="block text-[7px] font-bold uppercase text-ink-secondary">Alineamiento / Tam.</span>
              <strong className="truncate block">
                {character.alignment || '—'} · {character.size || 'Mediano'}
              </strong>
            </div>
            <div className="flex items-center justify-between gap-1">
              <div className="min-w-0">
                <span className="block text-[7px] font-bold uppercase text-ink-secondary">Jugador</span>
                <strong className="truncate block">{character.playerName || '—'}</strong>
              </div>
              <div
                className={`border border-black px-1 py-0.5 text-[8px] font-bold uppercase shrink-0 ${
                  character.heroicInspiration ? 'bg-crimson text-white border-crimson' : 'bg-white text-black'
                }`}
              >
                IH {character.heroicInspiration ? '✓' : '☐'}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* REJILLA PRINCIPAL DE 3 COLUMNAS */}
      <div className="grid grid-cols-12 gap-2.5 items-start">
        {/* === COLUMNA IZQUIERDA (4 cols): ATRIBUTOS, SALVACIONES Y HABILIDADES === */}
        <div className="col-span-4 space-y-2.5">
          {/* 6 Atributos */}
          <section className="border-2 border-black p-2 break-inside-avoid">
            <h2 className="font-serif font-bold text-[10px] uppercase tracking-wider border-b border-black pb-0.5 mb-1.5 flex items-center justify-between">
              <span>Atributos</span>
              <span className="text-[8px] font-sans text-crimson font-bold">Mod / Val</span>
            </h2>
            <div className="grid grid-cols-3 gap-1.5">
              {ABILITY_KEYS.map((key) => {
                const info = stats.abilities[key];
                return (
                  <div
                    key={key}
                    className="border border-black p-1 text-center bg-white flex flex-col items-center"
                  >
                    <span className="text-[8px] font-bold uppercase">{ABILITY_LABELS[key].short}</span>
                    <span className="font-mono font-bold text-base leading-tight text-black num">
                      {formatSigned(info.mod)}
                    </span>
                    <span className="font-mono text-[9px] border-t border-black w-full pt-0.5 mt-0.5 num">
                      {info.score}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Tiradas de Salvación */}
          <section className="border-2 border-black p-2 break-inside-avoid">
            <h2 className="font-serif font-bold text-[10px] uppercase tracking-wider border-b border-black pb-0.5 mb-1.5">
              Tiradas de Salvación
            </h2>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1">
              {ABILITY_KEYS.map((key) => {
                const save = stats.savingThrows[key];
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between border-b border-ink-rule pb-0.5 text-[9px]"
                  >
                    <span className="flex items-center gap-1 min-w-0">
                      <span
                        className={`inline-block w-2.5 text-center font-bold ${
                          save.proficient ? 'text-crimson' : 'text-ink-muted'
                        }`}
                      >
                        {save.proficient ? '●' : '○'}
                      </span>
                      <span className={save.proficient ? 'font-bold' : ''}>
                        {ABILITY_LABELS[key].short}
                      </span>
                    </span>
                    <span
                      className={`font-mono font-bold num ${
                        save.proficient ? 'text-crimson' : 'text-black'
                      }`}
                    >
                      {formatSigned(save.total)}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 18 Habilidades */}
          <section className="border-2 border-black p-2 break-inside-avoid">
            <h2 className="font-serif font-bold text-[10px] uppercase tracking-wider border-b border-black pb-0.5 mb-1">
              Habilidades (18)
            </h2>
            <div className="divide-y divide-ink-rule">
              {SKILLS_LIST.map((skill) => {
                const sk = stats.skills[skill.key];
                const isHighlight = sk.level === 'proficient' || sk.level === 'expertise';
                return (
                  <div
                    key={skill.key}
                    className="flex items-center justify-between py-[2px] text-[9px]"
                  >
                    <span className="flex items-center gap-1 min-w-0">
                      <span
                        className={`w-3 text-center font-bold shrink-0 ${
                          sk.level === 'expertise'
                            ? 'text-crimson'
                            : sk.level === 'proficient'
                            ? 'text-black'
                            : 'text-ink-muted'
                        }`}
                      >
                        {PROF_SYMBOLS[sk.level]}
                      </span>
                      <span className={`truncate ${isHighlight ? 'font-bold' : ''}`}>
                        {skill.name}
                      </span>
                      <span className="text-[7px] font-mono text-ink-muted uppercase">
                        ({ABILITY_LABELS[skill.ability].short})
                      </span>
                    </span>
                    <span
                      className={`font-mono font-bold shrink-0 num ${
                        sk.level === 'expertise' ? 'text-crimson' : 'text-black'
                      }`}
                    >
                      {formatSigned(sk.total)}
                    </span>
                  </div>
                );
              })}
            </div>
            <p className="text-[7px] text-ink-secondary mt-1 pt-1 border-t border-black text-center">
              ○ Sin comp. · ◐ Media · ● Comp. · ★ Pericia
            </p>
          </section>
        </div>

        {/* === COLUMNA CENTRAL (4 cols): COMBATE, PG, ARMAS Y EQUIPO === */}
        <div className="col-span-4 space-y-2.5">
          {/* Cuadro de Combate: CA, Iniciativa, Velocidad */}
          <section className="grid grid-cols-3 gap-1.5 break-inside-avoid">
            <div className="border-2 border-black p-1.5 text-center bg-white">
              <span className="block text-[8px] font-bold uppercase tracking-wider">CA</span>
              <span className="font-mono font-bold text-xl leading-none block my-0.5 num">
                {stats.armorClass}
              </span>
              <span className="block text-[7px] text-ink-secondary truncate" title={stats.acBreakdown}>
                {character.hasShield ? 'Con escudo' : 'Armadura'}
              </span>
            </div>

            <div className="border-2 border-crimson p-1.5 text-center bg-white">
              <span className="block text-[8px] font-bold uppercase tracking-wider text-crimson">
                Iniciativa
              </span>
              <span className="font-mono font-bold text-xl leading-none block my-0.5 text-crimson num">
                {formatSigned(stats.initiative)}
              </span>
              <span className="block text-[7px] text-ink-secondary">d20</span>
            </div>

            <div className="border-2 border-black p-1.5 text-center bg-white">
              <span className="block text-[8px] font-bold uppercase tracking-wider">Velocidad</span>
              <span className="font-mono font-bold text-xl leading-none block my-0.5 num">
                {stats.speed}
              </span>
              <span className="block text-[7px] text-ink-secondary">pies</span>
            </div>
          </section>

          {/* Puntos de Golpe, Dados de Golpe y Salvaciones contra Muerte */}
          <section className="border-2 border-black p-2 space-y-1.5 break-inside-avoid">
            <div className="flex items-center justify-between border-b border-black pb-1">
              <span className="font-serif font-bold text-[10px] uppercase tracking-wider">
                Vitalidad y Puntos de Golpe
              </span>
              <span className="font-mono font-bold text-xs text-crimson num">
                {character.hpCurrent} / {stats.hpMax} PG
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="border border-black p-1">
                <span className="block text-[7px] font-bold uppercase text-ink-secondary">PG Máx.</span>
                <span className="font-mono font-bold text-sm num">{stats.hpMax}</span>
              </div>
              <div className="border border-black p-1">
                <span className="block text-[7px] font-bold uppercase text-ink-secondary">PG Temp.</span>
                <span className="font-mono font-bold text-sm num">{character.hpTemp}</span>
              </div>
              <div className="border border-black p-1">
                <span className="block text-[7px] font-bold uppercase text-ink-secondary">
                  Dados (d{stats.hitDie})
                </span>
                <span className="font-mono font-bold text-sm num">
                  {stats.hitDiceRemaining}/{stats.hitDiceTotal}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-ink-rule text-[8px]">
              <div className="flex items-center justify-between border border-black px-1.5 py-0.5">
                <span className="font-bold uppercase">Muerte Éxitos</span>
                <span className="font-mono tracking-widest">
                  {[0, 1, 2].map((i) => (character.deathSaves.successes > i ? '■' : '□')).join(' ')}
                </span>
              </div>
              <div className="flex items-center justify-between border border-crimson px-1.5 py-0.5 text-crimson">
                <span className="font-bold uppercase">Fallos</span>
                <span className="font-mono tracking-widest">
                  {[0, 1, 2].map((i) => (character.deathSaves.failures > i ? '■' : '□')).join(' ')}
                </span>
              </div>
            </div>
          </section>

          {/* Armas y Ataques */}
          <section className="border-2 border-black p-2 space-y-1.5 break-inside-avoid">
            <h2 className="font-serif font-bold text-[10px] uppercase tracking-wider border-b border-black pb-0.5">
              Armas y Ataques
            </h2>

            {character.weapons.length === 0 ? (
              <p className="text-[9px] text-ink-secondary italic">Sin armas equipadas.</p>
            ) : (
              <table className="w-full border-collapse text-[8.5px]">
                <thead>
                  <tr className="border-b border-black text-left uppercase text-[7.5px]">
                    <th className="py-0.5 pr-1">Arma</th>
                    <th className="py-0.5 px-1 text-center">Atq.</th>
                    <th className="py-0.5 pl-1 text-right">Daño</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-rule">
                  {character.weapons.map((wpn) => {
                    const combat = getWeaponCombatStats(wpn, stats);
                    const masteryName = wpn.mastery ? WEAPON_MASTERIES[wpn.mastery]?.name : null;
                    return (
                      <tr key={wpn.id}>
                        <td className="py-1 pr-1 align-top">
                          <strong className="block">{wpn.name}</strong>
                          <span className="text-[7.5px] text-ink-secondary block">
                            {wpn.damageType}
                            {wpn.range ? ` · ${wpn.range}` : ''}
                            {masteryName ? ` · Maestría: ${masteryName}` : ''}
                          </span>
                        </td>
                        <td className="py-1 px-1 text-center font-mono font-bold text-crimson align-top num">
                          {formatSigned(combat.attackBonus)}
                        </td>
                        <td className="py-1 pl-1 text-right font-mono font-bold align-top num whitespace-nowrap">
                          {combat.damageFormula}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </section>

          {/* Monedas y Equipo */}
          <section className="border-2 border-black p-2 space-y-1.5 break-inside-avoid">
            <div className="flex items-center justify-between border-b border-black pb-0.5">
              <h2 className="font-serif font-bold text-[10px] uppercase tracking-wider">
                Equipo y Monedas
              </h2>
              <span className="font-mono text-[8px] num">
                {stats.totalWeight}/{stats.carryingCapacity} lb
              </span>
            </div>

            <div className="grid grid-cols-5 gap-1 text-center">
              {COIN_ITEMS.map((c) => (
                <div key={c.key} className="border border-black py-0.5 px-1">
                  <span className="block text-[7px] font-bold uppercase text-ink-secondary">
                    {c.label}
                  </span>
                  <span className="font-mono font-bold text-[10px] num">
                    {character.coins[c.key] ?? 0}
                  </span>
                </div>
              ))}
            </div>

            {character.inventory.length === 0 ? (
              <p className="text-[9px] text-ink-secondary italic">Inventario vacío.</p>
            ) : (
              <ul className="divide-y divide-ink-rule text-[8.5px]">
                {character.inventory.map((item) => (
                  <li key={item.id} className="py-0.5 flex items-baseline justify-between gap-2">
                    <span className="min-w-0">
                      <strong>{item.quantity}×</strong> {item.name}
                      {item.notes ? (
                        <span className="text-[7.5px] text-ink-secondary"> ({item.notes})</span>
                      ) : null}
                    </span>
                    <span className="font-mono text-[8px] text-ink-secondary shrink-0 num">
                      {Math.round(item.weight * item.quantity * 10) / 10} lb
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* === COLUMNA DERECHA (4 cols): GRIMORIO, COMPETENCIAS, DOTES Y RASGOS === */}
        <div className="col-span-4 space-y-2.5">
          {/* Grimorio y Espacios de Conjuro */}
          {hasSpellcasting && (
            <section className="border-2 border-black p-2 space-y-1.5 break-inside-avoid">
              <h2 className="font-serif font-bold text-[10px] uppercase tracking-wider border-b border-black pb-0.5 text-crimson">
                Grimorio y Conjuros
              </h2>

              <div className="grid grid-cols-3 gap-1 text-center">
                <div className="border border-black p-1">
                  <span className="block text-[7px] font-bold uppercase text-ink-secondary">Atrib.</span>
                  <span className="font-mono font-bold text-xs">
                    {stats.spellcastingAbility ? ABILITY_LABELS[stats.spellcastingAbility].short : '—'}
                  </span>
                </div>
                <div className="border border-black p-1">
                  <span className="block text-[7px] font-bold uppercase text-ink-secondary">CD Salv.</span>
                  <span className="font-mono font-bold text-xs num">{stats.spellSaveDC ?? '—'}</span>
                </div>
                <div className="border border-crimson p-1 text-crimson">
                  <span className="block text-[7px] font-bold uppercase">Ataque</span>
                  <span className="font-mono font-bold text-xs num">
                    {stats.spellAttackBonus !== null ? formatSigned(stats.spellAttackBonus) : '—'}
                  </span>
                </div>
              </div>

              {/* Magia de Pacto */}
              {stats.pactSlotsMax > 0 && (
                <div className="border border-black px-1.5 py-1 flex items-center justify-between text-[8.5px]">
                  <strong>Pacto (Nv.{stats.pactSlotLevel})</strong>
                  <span className="font-mono tracking-widest">
                    {Array.from({ length: stats.pactSlotsMax })
                      .map((_, i) => (i < character.pactSlotsSpent ? '■' : '□'))
                      .join(' ')}
                  </span>
                </div>
              )}

              {/* Espacios de Conjuro por Nivel */}
              {slotLevels.length > 0 && (
                <div className="grid grid-cols-3 gap-1 text-[8px]">
                  {slotLevels.map((lvl) => {
                    const max = stats.spellSlotsMax[lvl] ?? 0;
                    const spent = Math.min(max, character.spellSlotsSpent[lvl] ?? 0);
                    return (
                      <div key={lvl} className="border border-black px-1 py-0.5 text-center">
                        <span className="font-bold block">Nv.{lvl}</span>
                        <span className="font-mono text-[9px] tracking-tight">
                          {Array.from({ length: max })
                            .map((_, i) => (i < spent ? '■' : '□'))
                            .join('')}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Lista de Conjuros */}
              {groupedSpells.size > 0 && (
                <div className="space-y-1 pt-1 border-t border-black">
                  {Array.from(groupedSpells.entries()).map(([lvl, spells]) => (
                    <div key={lvl}>
                      <p className="text-[8px] font-bold uppercase text-crimson">
                        {lvl === 0 ? 'Trucos (Nv.0)' : `Nivel ${lvl}`}
                      </p>
                      <ul className="space-y-0.5 text-[8.5px]">
                        {spells.map((sp) => (
                          <li key={sp.id} className="flex items-baseline justify-between gap-1">
                            <span className="truncate">
                              {sp.level > 0 ? (sp.prepared ? '● ' : '○ ') : '• '}
                              <strong>{sp.name}</strong>
                              {sp.badge ? ` [${sp.badge}]` : ''}
                              {sp.concentration ? ' (C)' : ''}
                              {sp.ritual ? ' (R)' : ''}
                            </span>
                            <span className="text-[7.5px] text-ink-secondary shrink-0">
                              {sp.castingTime}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Dotes */}
          <section className="border-2 border-black p-2 space-y-1 break-inside-avoid">
            <h2 className="font-serif font-bold text-[10px] uppercase tracking-wider border-b border-black pb-0.5">
              Dotes ({featFeatures.length})
            </h2>
            {featFeatures.length === 0 ? (
              <p className="text-[9px] text-ink-secondary italic">Sin dotes asignadas.</p>
            ) : (
              <div className="space-y-1.5">
                {featFeatures.map((f) => (
                  <div key={f.id} className="text-[8.5px]">
                    <strong className="text-black">{f.name}</strong>
                    {f.description && (
                      <p className="text-[8px] text-ink-secondary leading-snug">{f.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Rasgos de Clase, Especie y Personalizados */}
          <section className="border-2 border-black p-2 space-y-1">
            <h2 className="font-serif font-bold text-[10px] uppercase tracking-wider border-b border-black pb-0.5">
              Rasgos y Capacidades
            </h2>
            {otherFeatures.length === 0 ? (
              <p className="text-[9px] text-ink-secondary italic">Sin rasgos registrados.</p>
            ) : (
              <div className="space-y-1">
                {otherFeatures.map((feat) => (
                  <div key={feat.id} className="border-l-2 border-black pl-1.5 text-[8.5px] break-inside-avoid">
                    <div className="flex items-baseline justify-between gap-1">
                      <strong>{feat.name}</strong>
                      <span className="text-[7px] uppercase text-ink-secondary shrink-0">
                        {feat.source}
                        {feat.level ? ` Nv.${feat.level}` : ''}
                      </span>
                    </div>
                    {feat.description && (
                      <p className="text-[7.5px] text-ink-secondary leading-snug">
                        {feat.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Competencias e Idiomas */}
          <section className="border-2 border-black p-2 space-y-1 break-inside-avoid text-[8.5px]">
            <h2 className="font-serif font-bold text-[10px] uppercase tracking-wider border-b border-black pb-0.5">
              Competencias e Idiomas
            </h2>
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
          </section>
        </div>
      </div>

      {/* NOTAS DE CAMPAÑA (si existen) */}
      {character.notes.trim() && (
        <section className="border-2 border-black p-2 mt-2.5 break-inside-avoid">
          <h2 className="font-serif font-bold text-[10px] uppercase tracking-wider border-b border-black pb-0.5 mb-1">
            Notas de Campaña
          </h2>
          <p className="text-[8.5px] whitespace-pre-wrap leading-relaxed text-ink">
            {character.notes}
          </p>
        </section>
      )}
    </article>
  );
};
