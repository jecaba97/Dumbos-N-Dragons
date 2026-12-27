import React from 'react';
import { Check, Moon, Sun, Smartphone } from 'lucide-react';
import {
  DARK_THEMES,
  LIGHT_THEMES,
  type DarkThemeId,
  type LightThemeId,
  type ThemeDefinition,
  type ThemeMode,
  type ThemeSettings,
} from '../utils/themeSettings';
import { useWakeLock } from '../utils/wakeLock';
import { Modal } from './ui/Modal';

interface ThemeSettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: ThemeSettings;
  onChangeMode: (mode: ThemeMode) => void;
  onSelectLightTheme: (id: LightThemeId) => void;
  onSelectDarkTheme: (id: DarkThemeId) => void;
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
}) => {
  const { supported: wakeLockSupported, enabled: wakeLockEnabled, toggle: toggleWakeLock } =
    useWakeLock();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Apariencia"
      subtitle="Elige tu modo y tu paleta favorita (14 temas)"
      variant="center"
    >
      <div className="space-y-5">
        {/* Interruptor superior Modo Claro / Modo Oscuro */}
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

        <button type="button" onClick={onClose} className="btn-paper w-full">
          Listo
        </button>
      </div>
    </Modal>
  );
};
