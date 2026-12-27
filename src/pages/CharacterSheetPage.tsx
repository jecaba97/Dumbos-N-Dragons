import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpCircle,
  Backpack,
  BookOpen,
  ClipboardList,
  Pencil,
  Play,
  Printer,
  QrCode,
  Sparkles,
  Swords,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DiceRoller } from '../components/DiceRoller';
import { LevelUpWizard } from '../components/LevelUpWizard';
import { RestModal } from '../components/RestModal';
import { TabCombate } from '../components/sheet/TabCombate';
import { TabEquipo } from '../components/sheet/TabEquipo';
import { TabFicha } from '../components/sheet/TabFicha';
import { TabGrimorio } from '../components/sheet/TabGrimorio';
import { TabPerfil } from '../components/sheet/TabPerfil';
import { CharacterPortrait } from '../components/ui/CharacterPortrait';
import { ToastRoll } from '../components/ui/ToastRoll';
import { computeCharacterStats } from '../engine/rules';
import { useAppStore } from '../store/useAppStore';

type SheetTab = 'ficha' | 'combate' | 'grimorio' | 'equipo' | 'perfil';

interface CharacterSheetPageProps {
  characterId: string;
  initialMode: 'play' | 'edit';
  onBack: () => void;
  onOpenForge: () => void;
  onShare: (characterId: string) => void;
  onPrint: () => void;
}

const NAV_TABS: Array<{ id: SheetTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'ficha', label: 'Ficha', icon: ClipboardList },
  { id: 'combate', label: 'Combate', icon: Swords },
  { id: 'grimorio', label: 'Grimorio', icon: BookOpen },
  { id: 'equipo', label: 'Equipo', icon: Backpack },
  { id: 'perfil', label: 'Perfil', icon: User },
];

export const CharacterSheetPage: React.FC<CharacterSheetPageProps> = ({
  characterId,
  initialMode,
  onBack,
  onOpenForge,
  onShare,
  onPrint,
}) => {
  const {
    characters,
    allClasses,
    allSubclasses,
    allSpecies,
    allFeats,
    allSpells,
    updateCharacter,
    soundMuted,
    toggleSoundMuted,
  } = useAppStore();
  const [mode, setMode] = useState<'play' | 'edit'>(initialMode);
  const [activeTab, setActiveTab] = useState<SheetTab>('ficha');
  const [restOpen, setRestOpen] = useState(false);
  const [levelUpOpen, setLevelUpOpen] = useState(false);

  const character = characters.find((c) => c.id === characterId);

  const stats = useMemo(
    () =>
      character
        ? computeCharacterStats(
            character,
            allClasses,
            allSpecies,
            allFeats,
            allSubclasses,
            allSpells
          )
        : null,
    [character, allClasses, allSpecies, allFeats, allSubclasses, allSpells]
  );

  if (!character || !stats) {
    return (
      <div className="min-h-screen bg-paper flex flex-col items-center justify-center p-6 text-center space-y-3">
        <p className="sheet-title text-xl">Personaje no encontrado</p>
        <button type="button" onClick={onBack} className="btn-primary">
          Volver al inicio
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper pb-24">
      {/* Cabecera fija con Nombre, Inspiración Heroica, Modo Jugar/Editar y Subir Nivel */}
      <header className="sticky top-0 z-30 bg-paper-pure border-b-2 border-ink">
        <div className="max-w-2xl mx-auto px-3 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onBack}
                aria-label="Volver a personajes"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center border-2 border-ink bg-paper-pure shrink-0 active:bg-paper-muted"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <CharacterPortrait
                src={character.portrait}
                name={character.name}
                classId={character.classId}
                size="sm"
              />
              <div className="min-w-0">
                <h1 className="sheet-title text-lg leading-tight truncate">
                  {character.name || 'Sin nombre'}
                </h1>
                <p className="text-xs text-ink-secondary truncate">
                  {character.speciesName}
                  {character.lineageName ? ` (${character.lineageName})` : ''} · {character.className}
                  {character.subclassName ? ` · ${character.subclassName}` : ''} · Nv.{character.level}
                </p>
              </div>
            </div>

            {/* Casilla rápida de Inspiración Heroica (Reglas 2024) */}
            <button
              type="button"
              onClick={() =>
                updateCharacter({
                  ...character,
                  heroicInspiration: !character.heroicInspiration,
                })
              }
              title="Inspiración Heroica (D&D 2024)"
              aria-pressed={character.heroicInspiration}
              className={`min-h-[44px] px-2.5 border-2 flex items-center gap-1.5 text-xs font-bold shrink-0 transition-colors ${
                character.heroicInspiration
                  ? 'bg-crimson text-white border-ink'
                  : 'bg-paper-pure text-ink border-ink hover:bg-paper-muted'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Inspiración</span>
              <span className="sm:hidden">IH</span>
            </button>
          </div>

          {/* Barra de modo Jugar / Editar + Compartir QR + Imprimir PDF + Subir de nivel */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="grid grid-cols-2 border-2 border-ink flex-1 min-w-0">
              <button
                type="button"
                onClick={() => setMode('play')}
                className={`min-h-[40px] flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wide ${
                  mode === 'play' ? 'bg-crimson text-white' : 'bg-paper-pure text-ink'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                <span>Partida</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('edit')}
                className={`min-h-[40px] border-l border-ink flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wide ${
                  mode === 'edit' ? 'bg-ink text-white' : 'bg-paper-pure text-ink'
                }`}
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edición</span>
              </button>
            </div>

            {mode === 'play' && (
              <button
                type="button"
                onClick={toggleSoundMuted}
                aria-pressed={!soundMuted}
                className={`min-h-[40px] min-w-[40px] px-2.5 border-2 border-ink flex items-center justify-center gap-1 text-xs font-bold shrink-0 ${
                  soundMuted
                    ? 'bg-paper text-ink-muted hover:bg-paper-muted'
                    : 'bg-paper-pure text-ink hover:bg-paper-muted'
                }`}
                title={soundMuted ? 'Activar sonidos de dados y daño' : 'Silenciar sonidos'}
                aria-label={soundMuted ? 'Activar sonido' : 'Silenciar sonido'}
              >
                {soundMuted ? (
                  <VolumeX className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4 text-crimson" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => onShare(character.id)}
              className="min-h-[40px] min-w-[40px] px-2.5 border-2 border-ink bg-paper-pure hover:bg-paper-muted flex items-center justify-center gap-1 text-xs font-bold shrink-0"
              title="Compartir / QR"
              aria-label="Compartir / QR"
            >
              <QrCode className="w-4 h-4 text-crimson" />
              <span className="hidden sm:inline">QR</span>
            </button>

            <button
              type="button"
              onClick={onPrint}
              className="min-h-[40px] min-w-[40px] px-2.5 border-2 border-ink bg-paper-pure hover:bg-paper-muted flex items-center justify-center gap-1 text-xs font-bold shrink-0"
              title="Imprimir / PDF"
              aria-label="Imprimir / PDF"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">PDF</span>
            </button>

            {character.level < 20 && (
              <button
                type="button"
                onClick={() => setLevelUpOpen(true)}
                className="min-h-[40px] px-2.5 border-2 border-ink bg-paper-pure hover:bg-paper-muted flex items-center gap-1 text-xs font-bold shrink-0"
                title={`Subir a nivel ${character.level + 1}`}
              >
                <ArrowUpCircle className="w-4 h-4 text-crimson" />
                <span>Nv.{character.level + 1}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Banner de resultado de tirada */}
      {mode === 'play' && <ToastRoll />}

      {/* Contenido de la pestaña activa */}
      <main className="max-w-2xl mx-auto px-3.5 pt-4">
        {activeTab === 'ficha' && (
          <TabFicha character={character} stats={stats} mode={mode} onChange={updateCharacter} />
        )}
        {activeTab === 'combate' && (
          <TabCombate
            character={character}
            stats={stats}
            mode={mode}
            onChange={updateCharacter}
            onOpenRest={() => setRestOpen(true)}
          />
        )}
        {activeTab === 'grimorio' && (
          <TabGrimorio character={character} stats={stats} mode={mode} onChange={updateCharacter} />
        )}
        {activeTab === 'equipo' && (
          <TabEquipo character={character} stats={stats} mode={mode} onChange={updateCharacter} />
        )}
        {activeTab === 'perfil' && (
          <TabPerfil
            character={character}
            stats={stats}
            mode={mode}
            onChange={updateCharacter}
            onOpenForge={onOpenForge}
          />
        )}
      </main>

      {/* Lanzador de dados flotante accesible desde cualquier pestaña en Modo Partida */}
      {mode === 'play' && <DiceRoller character={character} />}

      {/* Navegación inferior fija de 5 pestañas */}
      <nav
        aria-label="Secciones de la ficha"
        className="fixed bottom-0 inset-x-0 z-30 bg-paper-pure border-t-2 border-ink pb-safe"
      >
        <div className="max-w-2xl mx-auto grid grid-cols-5">
          {NAV_TABS.map((t, idx) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[58px] py-1.5 flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors ${
                  idx > 0 ? 'border-l border-ink-rule' : ''
                } ${
                  active
                    ? 'bg-ink text-white border-t-2 border-t-crimson -mt-[2px]'
                    : 'bg-paper-pure text-ink hover:bg-paper-muted'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-crimson' : 'text-ink'}`} />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modales de Descanso y Subida de Nivel */}
      <RestModal
        open={restOpen}
        onClose={() => setRestOpen(false)}
        character={character}
        stats={stats}
        onApply={updateCharacter}
      />

      <LevelUpWizard
        character={levelUpOpen ? character : null}
        onClose={() => setLevelUpOpen(false)}
        onConfirm={updateCharacter}
      />
    </div>
  );
};
