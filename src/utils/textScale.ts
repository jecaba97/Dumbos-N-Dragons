export type TextScale = 'compact' | 'normal' | 'comfortable';

export interface TextScaleOption {
  id: TextScale;
  label: string;
  fontSizePx: number;
}

export const TEXT_SCALE_STORAGE_KEY = 'dumbos_n_dragons_textscale_v1';

export const DEFAULT_TEXT_SCALE: TextScale = 'normal';

export const TEXT_SCALE_OPTIONS: TextScaleOption[] = [
  { id: 'compact', label: 'Compacto', fontSizePx: 14.5 },
  { id: 'normal', label: 'Normal', fontSizePx: 16 },
  { id: 'comfortable', label: 'Cómodo', fontSizePx: 17.5 },
];

export function isTextScale(value: unknown): value is TextScale {
  return value === 'compact' || value === 'normal' || value === 'comfortable';
}

export function loadTextScale(): TextScale {
  try {
    const raw = window.localStorage.getItem(TEXT_SCALE_STORAGE_KEY);
    return isTextScale(raw) ? raw : DEFAULT_TEXT_SCALE;
  } catch {
    return DEFAULT_TEXT_SCALE;
  }
}

export function saveTextScale(scale: TextScale): void {
  try {
    window.localStorage.setItem(TEXT_SCALE_STORAGE_KEY, scale);
  } catch {
    // Ignorar errores de cuota o modo privado
  }
}

export function applyTextScale(scale: TextScale): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-text-scale', scale);
}

export function updateAndApplyTextScale(scale: TextScale): TextScale {
  const normalized: TextScale = isTextScale(scale) ? scale : DEFAULT_TEXT_SCALE;
  saveTextScale(normalized);
  applyTextScale(normalized);
  return normalized;
}
