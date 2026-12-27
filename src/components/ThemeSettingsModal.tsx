import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Download,
  Moon,
  Share2,
  Smartphone,
  Sun,
  Type,
  Upload,
} from 'lucide-react';
import {
  DARK_THEMES,
  LIGHT_THEMES,
  type DarkThemeId,
  type LightThemeId,
  type ThemeDefinition,
  type ThemeMode,
  type ThemeSettings,
} from '../utils/themeSettings';
import {
  TEXT_SCALE_OPTIONS,
  loadTextScale,
  updateAndApplyTextScale,
  type TextScale,
} from '../utils/textScale';
import { canShareBackupFiles, getBackupStatus, validateBackupJson } from '../utils/backup';
import { MAX_CHARACTERS } from '../types/dnd';
import { useWakeLock } from '../utils/wakeLock';
import { Modal } from './ui/Modal';

interface ThemeSettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: ThemeSettings;
  onChangeMode: (mode: ThemeMode) => void;
  onSelectLightTheme: (id: LightThemeId) => void;
  onSelectDarkTheme: (id: DarkThemeId) => void;
  hasBackupData?: boolean;
  hasCharacters?: boolean;
  lastBackupAt?: string | null;
  onDownloadBackup?: () => void;
  onShareBackup?: () => Promise<'shared' | 'cancelled' | 'unsupported' | 'error'>;
  onRestoreBackup?: (rawJson: string) => { ok: boolean; message: string };
}

interface PendingRestoreState {
  filename: string;
  rawJson: string;
  characterCount: number;
  homebrewCount: number;
  hasCharactersField: boolean;
}

interface ThemeCardProps {
  theme: ThemeDefinition;
  selected: boolean;
  activeNow: boolean;
  onSelect: () => void;
}

const ThemeCard: React.FC<ThemeCardProps> = ({ theme, selected, activeNow, onSelect }) => {
  const { bg, ink, accent, border, surface } = theme.colors;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={activeNow}
      className={`group relative flex flex-col justify-between gap-2.5 p-2.5 text-left border-2 transition-transform active:translate-y-[1px] ${
        activeNow
          ? 'border-crimson bg-crimson-soft shadow-ink-red'
          : selected
            ? 'border-ink bg-paper-muted shadow-ink-sm'
            : 'border-ink-rule bg-paper-pure hover:border-ink'
      }`}
    >
      {/* 3 muestras visuales: fondo, tinta y acento */}
      <div className="flex items-center justify-between gap-2">
        <div
          className="inline-flex items-center gap-1 p-1 border"
          style={{ backgroundColor: surface, borderColor: border }}
          aria-hidden="true"
        >
          <span
            className="w-4 h-4 border"
            style={{ backgroundColor: bg, borderColor: border }}
            title="Fondo"
          />
          <span
            className="w-4 h-4 border"
            style={{ backgroundColor: ink, borderColor: border }}
            title="Tinta"
          />
          <span
            className="w-4 h-4 border"
            style={{ backgroundColor: accent, borderColor: border }}
            title="Acento"
          />
        </div>

        {(activeNow || selected) && (
          <span
            className={`w-5 h-5 inline-flex items-center justify-center border shrink-0 ${
              activeNow
                ? 'bg-crimson text-white border-ink'
                : 'bg-ink text-white border-ink'
            }`}
            title={activeNow ? 'Tema activo' : `Favorito en modo ${theme.mode === 'light' ? 'claro' : 'oscuro'}`}
          >
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </span>
        )}
      </div>

      <div>
        <span className="block text-xs font-bold leading-snug text-ink">
          {theme.name}
        </span>
        {activeNow && (
          <span className="block text-[10px] font-bold uppercase tracking-wider text-crimson mt-0.5">
            Activo
          </span>
        )}
        {!activeNow && selected && (
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-ink-muted mt-0.5">
            Elegido
          </span>
        )}
      </div>
    </button>
  );
};

export const ThemeSettingsModal: React.FC<ThemeSettingsModalProps> = ({
  open,
  onClose,
  settings,
  onChangeMode,
  onSelectLightTheme,
  onSelectDarkTheme,
  hasBackupData = false,
  hasCharacters = false,
  lastBackupAt = null,
  onDownloadBackup,
  onShareBackup,
  onRestoreBackup,
}) => {
  const { supported: wakeLockSupported, enabled: wakeLockEnabled, toggle: toggleWakeLock } =
    useWakeLock();
  const [textScale, setTextScale] = useState<TextScale>(() => loadTextScale());
  const [backupFeedback, setBackupFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [pendingRestore, setPendingRestore] = useState<PendingRestoreState | null>(null);
  const [sharing, setSharing] = useState(false);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  const supportsFileShare = useMemo(() => canShareBackupFiles(), []);
  const backupStatus = useMemo(
    () => getBackupStatus(lastBackupAt, hasCharacters),
    [lastBackupAt, hasCharacters]
  );

  const handleSelectTextScale = (next: TextScale) => {
    setTextScale(updateAndApplyTextScale(next));
  };

  const handleDownload = () => {
    setBackupFeedback(null);
    setPendingRestore(null);
    onDownloadBackup?.();
  };

  const handleShare = async () => {
    if (!onShareBackup || sharing) return;
    setSharing(true);
    setBackupFeedback(null);
    setPendingRestore(null);
    const result = await onShareBackup();
    setSharing(false);
    if (result === 'shared') {
      setBackupFeedback({ ok: true, text: 'Copia compartida correctamente.' });
    } else if (result === 'error') {
      setBackupFeedback({ ok: false, text: 'No se pudo compartir la copia en este dispositivo.' });
    }
  };

  const handleRestoreFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBackupFeedback(null);
    const reader = new FileReader();
    reader.onload = () => {
      const rawJson = String(reader.result ?? '');
      const validation = validateBackupJson(rawJson);
      if (!validation.ok) {
        setPendingRestore(null);
        setBackupFeedback({ ok: false, text: validation.error });
        return;
      }
      setPendingRestore({
        filename: file.name,
        rawJson,
        characterCount: validation.characterCount,
        homebrewCount: validation.homebrewCount,
        hasCharactersField: validation.hasCharactersField,
      });
    };
    reader.onerror = () => {
      setPendingRestore(null);
      setBackupFeedback({ ok: false, text: 'No se pudo leer el archivo seleccionado.' });
    };
    reader.readAsText(file);
  };

  const handleConfirmRestore = () => {
    if (!pendingRestore || !onRestoreBackup) return;
    const res = onRestoreBackup(pendingRestore.rawJson);
    setPendingRestore(null);
    setBackupFeedback({ ok: res.ok, text: res.message });
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        setPendingRestore(null);
        onClose();
      }}
      title="Configuración"
      subtitle="Copia de seguridad, accesibilidad y 14 temas"
      variant="center"
    >
      <div className="space-y-5">
        {/* Tamaño de texto / Densidad */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between border-b border-ink-rule pb-1">
            <h3 className="sheet-label flex items-center gap-1.5">
              <Type className="w-3.5 h-3.5" />
              <span>Tamaño de texto</span>
            </h3>
          </div>
          <div
            className="grid grid-cols-3 border-2 border-ink bg-paper-pure"
            role="group"
            aria-label="Tamaño de texto"
          >
            {TEXT_SCALE_OPTIONS.map((option, idx) => {
              const active = textScale === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleSelectTextScale(option.id)}
                  aria-pressed={active}
                  className={`min-h-[44px] px-2 py-2 flex flex-col items-center justify-center leading-tight transition-colors ${
                    idx < TEXT_SCALE_OPTIONS.length - 1 ? 'border-r border-ink' : ''
                  } ${
                    active
                      ? 'bg-crimson text-white font-bold'
                      : 'bg-paper-pure text-ink font-semibold hover:bg-paper-muted'
                  }`}
                >
                  <span className="text-xs sm:text-sm">{option.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Comodidad en mesa: Screen Wake Lock */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between border-b border-ink-rule pb-1">
            <h3 className="sheet-label flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5" />
              <span>Comodidad en mesa</span>
            </h3>
          </div>
          <div className="flex items-center justify-between gap-3 p-3 border-2 border-ink bg-paper-pure">
            <div className="min-w-0">
              <span className="block text-sm font-bold text-ink">
                Mantener pantalla encendida
              </span>
              <span className="block text-xs text-ink-muted mt-0.5">
                {wakeLockSupported
                  ? 'Evita que el móvil se apague mientras juegas'
                  : 'No compatible en este navegador'}
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={wakeLockSupported ? wakeLockEnabled : false}
              aria-label="Mantener pantalla encendida"
              disabled={!wakeLockSupported}
              onClick={toggleWakeLock}
              className={`relative shrink-0 w-12 h-7 border-2 border-ink transition-colors ${
                !wakeLockSupported
                  ? 'bg-paper-muted opacity-50 cursor-not-allowed'
                  : wakeLockEnabled
                    ? 'bg-crimson'
                    : 'bg-paper-muted'
              }`}
            >
              <span
                className={`block w-5 h-5 bg-paper-pure border border-ink transition-transform ${
                  wakeLockSupported && wakeLockEnabled ? 'translate-x-[22px]' : 'translate-x-[2px]'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Copia de seguridad */}
        {(onDownloadBackup || onShareBackup || onRestoreBackup) && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 border-b border-ink-rule pb-1">
              <h3 className="sheet-label flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5" />
                <span>Copia de seguridad</span>
              </h3>
              <span className="text-xs text-ink-muted text-right">{backupStatus.label}</span>
            </div>

            {hasCharacters && backupStatus.isOverdue && (
              <div
                className="flex items-start gap-2 p-2.5 border bg-crimson-soft text-xs text-ink"
                style={{ borderColor: 'var(--theme-accent)' }}
              >
                <AlertTriangle
                  className="w-4 h-4 shrink-0 mt-0.5"
                  style={{ color: 'var(--theme-accent)' }}
                />
                <span style={{ color: 'var(--theme-accent)' }} className="font-semibold">
                  {backupStatus.daysSince === null
                    ? 'Aún no has guardado una copia de seguridad de tus personajes.'
                    : `Han pasado ${backupStatus.daysSince} días desde tu última copia. Conviene guardar una nueva.`}
                </span>
              </div>
            )}

            <div className={`grid gap-2 ${supportsFileShare && onShareBackup ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
              {onDownloadBackup && (
                <button
                  type="button"
                  onClick={handleDownload}
                  disabled={!hasBackupData}
                  className="btn-paper w-full text-xs sm:text-sm"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Descargar copia (.json)</span>
                </button>
              )}

              {supportsFileShare && onShareBackup && (
                <button
                  type="button"
                  onClick={handleShare}
                  disabled={!hasBackupData || sharing}
                  className="btn-paper-thin w-full text-xs sm:text-sm"
                >
                  <Share2 className="w-4 h-4 shrink-0" />
                  <span>{sharing ? 'Preparando...' : 'Compartir copia'}</span>
                </button>
              )}
            </div>

            {onRestoreBackup && (
              <>
                <button
                  type="button"
                  onClick={() => restoreInputRef.current?.click()}
                  className="btn-paper-thin w-full text-xs sm:text-sm"
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  <span>Restaurar copia (.json)</span>
                </button>
                <input
                  ref={restoreInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleRestoreFileChange}
                  className="hidden"
                />
              </>
            )}

            {pendingRestore && (
              <div className="p-3 border-2 border-crimson bg-crimson-soft space-y-2.5 text-xs">
                <p className="font-bold text-ink">
                  Confirmar restauración: <span className="font-mono break-all">{pendingRestore.filename}</span>
                </p>
                <p className="text-ink-secondary">
                  {pendingRestore.hasCharactersField
                    ? `Se restaurarán ${pendingRestore.characterCount} personaje${pendingRestore.characterCount === 1 ? '' : 's'}${
                        pendingRestore.characterCount > MAX_CHARACTERS
                          ? ` (limitado a los primeros ${MAX_CHARACTERS})`
                          : ''
                      }, reemplazando tus personajes actuales.`
                    : 'Este archivo no incluye lista de personajes; solo actualizará contenido de Forja.'}
                  {pendingRestore.homebrewCount > 0
                    ? ` También incluye ${pendingRestore.homebrewCount} elemento${pendingRestore.homebrewCount === 1 ? '' : 's'} de Forja.`
                    : ''}
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingRestore(null)}
                    className="btn-paper-thin w-full text-xs"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmRestore}
                    className="btn-primary w-full text-xs"
                  >
                    Confirmar
                  </button>
                </div>
              </div>
            )}

            {backupFeedback && (
              <p
                className={`text-xs p-2 border ${
                  backupFeedback.ok
                    ? 'border-ink bg-paper-pure text-ink'
                    : 'border-crimson bg-crimson-soft text-crimson font-semibold'
                }`}
              >
                {backupFeedback.text}
              </p>
            )}
          </section>
        )}

        {/* Interruptor Modo Claro / Modo Oscuro */}
        <div
          className="grid grid-cols-2 border-2 border-ink bg-paper-pure"
          role="group"
          aria-label="Modo de color"
        >
          <button
            type="button"
            onClick={() => onChangeMode('light')}
            aria-pressed={settings.mode === 'light'}
            className={`min-h-[44px] px-3 py-2 flex items-center justify-center gap-2 text-xs sm:text-sm font-bold border-r border-ink transition-colors ${
              settings.mode === 'light'
                ? 'bg-crimson text-white'
                : 'bg-paper-pure text-ink hover:bg-paper-muted'
            }`}
          >
            <Sun className="w-4 h-4 shrink-0" />
            <span>Modo Claro</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('dark')}
            aria-pressed={settings.mode === 'dark'}
            className={`min-h-[44px] px-3 py-2 flex items-center justify-center gap-2 text-xs sm:text-sm font-bold transition-colors ${
              settings.mode === 'dark'
                ? 'bg-crimson text-white'
                : 'bg-paper-pure text-ink hover:bg-paper-muted'
            }`}
          >
            <Moon className="w-4 h-4 shrink-0" />
            <span>Modo Oscuro</span>
          </button>
        </div>

        {/* Temas Claros (7) */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between border-b border-ink-rule pb-1">
            <h3 className="sheet-label flex items-center gap-1.5">
              <Sun className="w-3.5 h-3.5" />
              <span>Temas Claros (7)</span>
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {LIGHT_THEMES.map((theme) => (
              <ThemeCard
                key={theme.id}
                theme={theme}
                selected={settings.lightTheme === theme.id}
                activeNow={settings.mode === 'light' && settings.lightTheme === theme.id}
                onSelect={() => onSelectLightTheme(theme.id as LightThemeId)}
              />
            ))}
          </div>
        </section>

        {/* Temas Oscuros (7) */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between border-b border-ink-rule pb-1">
            <h3 className="sheet-label flex items-center gap-1.5">
              <Moon className="w-3.5 h-3.5" />
              <span>Temas Oscuros (7)</span>
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {DARK_THEMES.map((theme) => (
              <ThemeCard
                key={theme.id}
                theme={theme}
                selected={settings.darkTheme === theme.id}
                activeNow={settings.mode === 'dark' && settings.darkTheme === theme.id}
                onSelect={() => onSelectDarkTheme(theme.id as DarkThemeId)}
              />
            ))}
          </div>
        </section>

        <button
          type="button"
          onClick={() => {
            setPendingRestore(null);
            onClose();
          }}
          className="btn-paper w-full"
        >
          Listo
        </button>
      </div>
    </Modal>
  );
};
