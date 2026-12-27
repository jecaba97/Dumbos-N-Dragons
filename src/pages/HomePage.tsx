import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Download,
  Hammer,
  Heart,
  Moon,
  Palette,
  Plus,
  Shield,
  Sparkles,
  Sun,
  Upload,
} from 'lucide-react';
import { CharacterActionModal } from '../components/CharacterActionModal';
import { ThemeSettingsModal } from '../components/ThemeSettingsModal';
import { CharacterPortrait } from '../components/ui/CharacterPortrait';
import { computeCharacterStats } from '../engine/rules';
import { useAppStore } from '../store/useAppStore';
import { MAX_CHARACTERS, type Character } from '../types/dnd';
import {
  getActiveTheme,
  loadThemeSettings,
  updateAndApplyThemeSettings,
  type DarkThemeId,
  type LightThemeId,
  type ThemeMode,
  type ThemeSettings,
} from '../utils/themeSettings';

interface HomePageProps {
  onCreateNew: () => void;
  onOpenForge: () => void;
  onOpenCharacter: (id: string, mode: 'play' | 'edit') => void;
  onLevelUpCharacter: (id: string) => void;
  onShareCharacter: (id: string) => void;
  onPrintCharacter: (id: string) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  onCreateNew,
  onOpenForge,
  onOpenCharacter,
  onLevelUpCharacter,
  onShareCharacter,
  onPrintCharacter,
}) => {
  const {
    characters,
    homebrew,
    allClasses,
    allSubclasses,
    allSpecies,
    allFeats,
    allSpells,
    canCreateCharacter,
    deleteCharacter,
    exportCharacterJson,
    exportFullBackupJson,
    shareFullBackupJson,
    restoreFullBackupJson,
    lastBackupAt,
    importFromJson,
  } = useAppStore();

  const [selectedChar, setSelectedChar] = useState<Character | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [themeSettings, setThemeSettings] = useState<ThemeSettings>(() => loadThemeSettings());
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeTheme = getActiveTheme(themeSettings);

  const handleToggleMode = () => {
    setThemeSettings((prev) =>
      updateAndApplyThemeSettings({
        ...prev,
        mode: prev.mode === 'light' ? 'dark' : 'light',
      })
    );
  };

  const handleChangeMode = (mode: ThemeMode) => {
    setThemeSettings((prev) => updateAndApplyThemeSettings({ ...prev, mode }));
  };

  const handleSelectLightTheme = (lightTheme: LightThemeId) => {
    setThemeSettings((prev) =>
      updateAndApplyThemeSettings({ ...prev, lightTheme, mode: 'light' })
    );
  };

  const handleSelectDarkTheme = (darkTheme: DarkThemeId) => {
    setThemeSettings((prev) =>
      updateAndApplyThemeSettings({ ...prev, darkTheme, mode: 'dark' })
    );
  };

  const homebrewTotal =
    homebrew.classes.length +
    homebrew.subclasses.length +
    homebrew.species.length +
    homebrew.feats.length +
    homebrew.weapons.length;

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const res = importFromJson(content);
      setFeedback({ ok: res.ok, text: res.message });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="min-h-screen bg-paper pb-12">
      {/* Cabecera estilo hoja impresa */}
      <header className="bg-paper-pure border-b-2 border-ink px-4 py-5">
        <div className="max-w-xl mx-auto">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-crimson">
                D&amp;D 5e · Reglas 2024
              </p>
              <h1 className="sheet-title text-2xl sm:text-3xl leading-none mt-1">
                Dumbos N&apos; Dragons
              </h1>
              <p className="text-xs text-ink-secondary mt-1.5">
                Cuaderno de fichas de personaje offline · Papel y Tinta
              </p>
            </div>
            <div className="flex flex-col items-end gap-2 shrink-0">
              <div className="border-2 border-ink bg-paper px-2.5 py-1.5 text-center shrink-0">
                <span className="sheet-label block text-[10px]">Fichas</span>
                <span className="font-mono font-bold text-lg num">
                  {characters.length}/{MAX_CHARACTERS}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleMode}
                  aria-label={
                    themeSettings.mode === 'light'
                      ? 'Cambiar a modo oscuro'
                      : 'Cambiar a modo claro'
                  }
                  title={
                    themeSettings.mode === 'light'
                      ? 'Cambiar a modo oscuro'
                      : 'Cambiar a modo claro'
                  }
                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center border-2 border-ink bg-paper-pure text-ink hover:bg-paper-muted active:translate-y-[1px] shadow-ink-sm transition-colors"
                >
                  {themeSettings.mode === 'light' ? (
                    <Moon className="w-4 h-4" />
                  ) : (
                    <Sun className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setAppearanceOpen(true)}
                  aria-label="Apariencia y temas"
                  title={`Apariencia (${activeTheme.name})`}
                  className="min-h-[40px] px-2.5 inline-flex items-center gap-1.5 border-2 border-ink bg-paper-pure text-ink text-xs font-bold hover:bg-paper-muted active:translate-y-[1px] shadow-ink-sm transition-colors"
                >
                  <Palette className="w-4 h-4 text-crimson" />
                  <span className="hidden sm:inline">Apariencia</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 pt-5 space-y-5">
        {/* Mensaje de importación */}
        {feedback && (
          <div
            className={`p-3 border-2 text-sm flex items-start justify-between gap-2 ${feedback.ok
                ? 'border-ink bg-paper-pure text-ink'
                : 'border-crimson bg-crimson-soft text-crimson-dark font-semibold'
              }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-bold underline shrink-0 px-1"
            >
              Cerrar
            </button>
          </div>
        )}

        {/* Acciones principales y control de límite de 12 personajes */}
        {canCreateCharacter ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button type="button" onClick={onCreateNew} className="btn-primary w-full shadow-ink">
              <Plus className="w-5 h-5" />
              <span>Crear Personaje</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="btn-paper w-full shadow-ink"
            >
              <Upload className="w-5 h-5" />
              <span>Importar JSON</span>
            </button>
          </div>
        ) : (
          <div className="border-2 border-crimson bg-crimson-soft p-4 space-y-2">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-crimson shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-sm text-crimson-dark">
                  Límite máximo alcanzado ({MAX_CHARACTERS}/{MAX_CHARACTERS} personajes)
                </p>
                <p className="text-xs text-ink mt-0.5">
                  Para crear o importar un nuevo personaje, primero exporta o elimina uno de tus personajes actuales.
                </p>
              </div>
            </div>
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileImport}
          className="hidden"
        />

        {/* Acceso directo a la Forja + Copia completa */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onOpenForge}
            className="btn-paper justify-between w-full px-4"
          >
            <span className="flex items-center gap-2">
              <Hammer className="w-5 h-5 text-crimson" />
              <span>Forja (Homebrew)</span>
            </span>
            <span className="font-mono text-xs px-2 py-0.5 border border-ink bg-paper-muted">
              {homebrewTotal}
            </span>
          </button>

          <button
            type="button"
            onClick={exportFullBackupJson}
            disabled={characters.length === 0 && homebrewTotal === 0}
            className="btn-paper-thin justify-center w-full"
          >
            <Download className="w-4 h-4" />
            <span>Exportar Copia Completa</span>
          </button>
        </div>

        {/* Listado de personajes */}
        <section className="space-y-3">
          <div className="flex items-center justify-between border-b-2 border-ink pb-1.5">
            <h2 className="sheet-title text-base uppercase tracking-wider">Tus Personajes</h2>
            <span className="text-xs text-ink-secondary">Pulsa una ficha para elegir modo</span>
          </div>

          {characters.length === 0 ? (
            <div className="sheet-box p-8 text-center space-y-3">
              <BookOpen className="w-10 h-10 mx-auto text-ink-muted" />
              <div>
                <p className="sheet-title text-lg">Tu cuaderno está en blanco</p>
                <p className="text-sm text-ink-secondary mt-1">
                  Crea tu primer aventurero con el asistente guiado de D&amp;D 2024 o en modo edición libre.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {characters.map((char) => {
                const stats = computeCharacterStats(
                  char,
                  allClasses,
                  allSpecies,
                  allFeats,
                  allSubclasses,
                  allSpells
                );
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => setSelectedChar(char)}
                    className="w-full text-left sheet-box p-4 shadow-ink hover:bg-paper-muted active:translate-y-[1px] transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <CharacterPortrait
                          src={char.portrait}
                          name={char.name}
                          classId={char.classId}
                          size="md"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="sheet-title text-xl truncate">{char.name || 'Sin nombre'}</h3>
                            {char.heroicInspiration && (
                              <span
                                title="Inspiración Heroica activa"
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-bold uppercase bg-crimson text-white shrink-0"
                              >
                                <Sparkles className="w-3 h-3" />
                                IH
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-ink-secondary mt-0.5 truncate">
                            {char.speciesName}
                            {char.lineageName ? ` (${char.lineageName})` : ''} ·{' '}
                            <span className="font-semibold text-ink">{char.className}</span>
                            {char.subclassName ? ` · ${char.subclassName}` : ''}
                          </p>
                          <p className="text-xs text-ink-muted mt-0.5 truncate">
                            Trasfondo: {char.backgroundName || 'Personalizado'}
                          </p>
                        </div>
                      </div>

                      <div className="border-2 border-ink bg-ink text-white px-2.5 py-1 text-center shrink-0">
                        <span className="block text-[9px] uppercase tracking-wider">Nivel</span>
                        <span className="font-mono font-bold text-lg leading-none num">{char.level}</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-ink-rule font-mono text-xs num">
                      <div className="flex items-center gap-1.5">
                        <Heart className="w-4 h-4 text-crimson shrink-0" />
                        <span>
                          <strong>{char.hpCurrent}</strong>/{stats.hpMax} PG
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Shield className="w-4 h-4 shrink-0" />
                        <span>
                          CA <strong>{stats.armorClass}</strong>
                        </span>
                      </div>
                      <div className="text-right text-ink-secondary">
                        Inic. <strong className="text-ink">{stats.initiative >= 0 ? `+${stats.initiative}` : stats.initiative}</strong>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Modal sin modo por defecto al pulsar tarjeta */}
      <CharacterActionModal
        character={selectedChar}
        onClose={() => setSelectedChar(null)}
        onPlay={(id) => onOpenCharacter(id, 'play')}
        onEdit={(id) => onOpenCharacter(id, 'edit')}
        onLevelUp={(id) => onLevelUpCharacter(id)}
        onShare={(id) => onShareCharacter(id)}
        onPrint={(id) => onPrintCharacter(id)}
        onExport={(id) => exportCharacterJson(id)}
        onDelete={(id) => deleteCharacter(id)}
      />
      <ThemeSettingsModal
        open={appearanceOpen}
        onClose={() => setAppearanceOpen(false)}
        settings={themeSettings}
        onChangeMode={handleChangeMode}
        onSelectLightTheme={handleSelectLightTheme}
        onSelectDarkTheme={handleSelectDarkTheme}
        hasBackupData={characters.length > 0 || homebrewTotal > 0}
        hasCharacters={characters.length > 0}
        lastBackupAt={lastBackupAt}
        onDownloadBackup={exportFullBackupJson}
        onShareBackup={shareFullBackupJson}
        onRestoreBackup={restoreFullBackupJson}
      />
    </div>
  );
};
