export type ThemeMode = 'light' | 'dark';

export type LightThemeId =
  | 'pen-n-paper'
  | 'tavern-parchment'
  | 'field-journal'
  | 'sea-chart'
  | 'sacred-vellum'
  | 'feywild-sketch'
  | 'sandstone-scroll';

export type DarkThemeId =
  | 'dungeon-nights'
  | 'arcane-grimoire'
  | 'obsidian-forge'
  | 'alchemists-lab'
  | 'underdark-glow'
  | 'shadowfell-mist'
  | 'gilded-vault';

export type ThemeId = LightThemeId | DarkThemeId;

export interface ThemeSettings {
  mode: ThemeMode; // por defecto 'light'
  lightTheme: LightThemeId; // por defecto 'pen-n-paper'
  darkTheme: DarkThemeId; // por defecto 'dungeon-nights'
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  mode: ThemeMode;
  colors: {
    bg: string;
    surface: string;
    subtle: string;
    ink: string;
    inkMuted: string;
    border: string;
    accent: string;
    accentFg: string;
    shadow: string;
  };
}

export const THEME_STORAGE_KEY = 'dumbos_n_dragons_theme_v1';

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  mode: 'light',
  lightTheme: 'pen-n-paper',
  darkTheme: 'dungeon-nights',
};

export const LIGHT_THEMES: ThemeDefinition[] = [
  {
    id: 'pen-n-paper',
    name: "Pen N' Paper",
    mode: 'light',
    colors: {
      bg: '#FFFFFF',
      surface: '#FFFFFF',
      subtle: '#F5F5F5',
      ink: '#111111',
      inkMuted: '#525252',
      border: '#111111',
      accent: '#DC2626',
      accentFg: '#FFFFFF',
      shadow: 'rgba(17, 17, 17, 1)',
    },
  },
  {
    id: 'tavern-parchment',
    name: 'Tavern Parchment',
    mode: 'light',
    colors: {
      bg: '#EADBC2',
      surface: '#F7EFE1',
      subtle: '#E0CEB0',
      ink: '#2A1F16',
      inkMuted: '#634F3D',
      border: '#3E2F23',
      accent: '#991B1B',
      accentFg: '#FFFFFF',
      shadow: 'rgba(62, 47, 35, 0.9)',
    },
  },
  {
    id: 'field-journal',
    name: 'Field Journal',
    mode: 'light',
    colors: {
      bg: '#DAE6DA',
      surface: '#EFF5EF',
      subtle: '#CADBC9',
      ink: '#14261B',
      inkMuted: '#3F5948',
      border: '#1F3828',
      accent: '#1F6E43',
      accentFg: '#FFFFFF',
      shadow: 'rgba(31, 56, 40, 0.9)',
    },
  },
  {
    id: 'sea-chart',
    name: 'Sea Chart',
    mode: 'light',
    colors: {
      bg: '#D6ECF0',
      surface: '#EEF8FA',
      subtle: '#C2E2E8',
      ink: '#0E2436',
      inkMuted: '#3B5A70',
      border: '#163852',
      accent: '#0369A1',
      accentFg: '#FFFFFF',
      shadow: 'rgba(22, 56, 82, 0.9)',
    },
  },
  {
    id: 'sacred-vellum',
    name: 'Sacred Vellum',
    mode: 'light',
    colors: {
      bg: '#F7F1DE',
      surface: '#FFFDF7',
      subtle: '#ECE3C8',
      ink: '#221E18',
      inkMuted: '#5C5343',
      border: '#383024',
      accent: '#B45309',
      accentFg: '#FFFFFF',
      shadow: 'rgba(56, 48, 36, 0.9)',
    },
  },
  {
    id: 'feywild-sketch',
    name: 'Feywild Sketch',
    mode: 'light',
    colors: {
      bg: '#E8DFF5',
      surface: '#F7F2FC',
      subtle: '#DACCEB',
      ink: '#251630',
      inkMuted: '#58426B',
      border: '#3B244D',
      accent: '#A21CAF',
      accentFg: '#FFFFFF',
      shadow: 'rgba(59, 36, 77, 0.9)',
    },
  },
  {
    id: 'sandstone-scroll',
    name: 'Sandstone Scroll',
    mode: 'light',
    colors: {
      bg: '#F0D9C5',
      surface: '#FBF1E8',
      subtle: '#E5C7AD',
      ink: '#2E1C13',
      inkMuted: '#6B4C3B',
      border: '#472D1F',
      accent: '#C2410C',
      accentFg: '#FFFFFF',
      shadow: 'rgba(71, 45, 31, 0.9)',
    },
  },
];

export const DARK_THEMES: ThemeDefinition[] = [
  {
    id: 'dungeon-nights',
    name: 'Dungeon Nights',
    mode: 'dark',
    colors: {
      bg: '#121215',
      surface: '#1B1B20',
      subtle: '#26262D',
      ink: '#ECEAE4',
      inkMuted: '#A1A1AA',
      border: '#3F3F46',
      accent: '#EF4444',
      accentFg: '#FFFFFF',
      shadow: 'rgba(0, 0, 0, 0.85)',
    },
  },
  {
    id: 'arcane-grimoire',
    name: 'Arcane Grimoire',
    mode: 'dark',
    colors: {
      bg: '#0F172E',
      surface: '#182447',
      subtle: '#233361',
      ink: '#E2E8F0',
      inkMuted: '#94A3B8',
      border: '#364B7A',
      accent: '#8B5CF6',
      accentFg: '#FFFFFF',
      shadow: 'rgba(6, 10, 22, 0.9)',
    },
  },
  {
    id: 'obsidian-forge',
    name: 'Obsidian Forge',
    mode: 'dark',
    colors: {
      bg: '#1A1412',
      surface: '#271F1C',
      subtle: '#362B27',
      ink: '#F2ECE4',
      inkMuted: '#B0A397',
      border: '#52443E',
      accent: '#F59E0B',
      accentFg: '#1A1412',
      shadow: 'rgba(10, 7, 6, 0.9)',
    },
  },
  {
    id: 'alchemists-lab',
    name: "Alchemist's Lab",
    mode: 'dark',
    colors: {
      bg: '#0C1F1A',
      surface: '#132E27',
      subtle: '#1C4037',
      ink: '#E5F2EC',
      inkMuted: '#8FB5A6',
      border: '#2A594C',
      accent: '#10B981',
      accentFg: '#081C15',
      shadow: 'rgba(4, 14, 11, 0.9)',
    },
  },
  {
    id: 'underdark-glow',
    name: 'Underdark Glow',
    mode: 'dark',
    colors: {
      bg: '#170F24',
      surface: '#231736',
      subtle: '#32224C',
      ink: '#EFEAF7',
      inkMuted: '#A99BC2',
      border: '#4A346E',
      accent: '#2DD4BF',
      accentFg: '#120B1C',
      shadow: 'rgba(10, 6, 18, 0.9)',
    },
  },
  {
    id: 'shadowfell-mist',
    name: 'Shadowfell Mist',
    mode: 'dark',
    colors: {
      bg: '#151D24',
      surface: '#1F2A34',
      subtle: '#2B3946',
      ink: '#E5EBF0',
      inkMuted: '#94A6B8',
      border: '#3F5263',
      accent: '#38BDF8',
      accentFg: '#0D1821',
      shadow: 'rgba(7, 11, 15, 0.9)',
    },
  },
  {
    id: 'gilded-vault',
    name: 'Gilded Vault',
    mode: 'dark',
    colors: {
      bg: '#210F16',
      surface: '#301620',
      subtle: '#42202D',
      ink: '#F5EFE6',
      inkMuted: '#C2A6AF',
      border: '#5E3041',
      accent: '#EAB308',
      accentFg: '#1F0E14',
      shadow: 'rgba(14, 5, 9, 0.9)',
    },
  },
];

export const ALL_THEMES: ThemeDefinition[] = [...LIGHT_THEMES, ...DARK_THEMES];

const LIGHT_THEME_IDS = new Set<string>(LIGHT_THEMES.map((t) => t.id));
const DARK_THEME_IDS = new Set<string>(DARK_THEMES.map((t) => t.id));

const THEME_BY_ID: Record<ThemeId, ThemeDefinition> = ALL_THEMES.reduce(
  (acc, theme) => {
    acc[theme.id] = theme;
    return acc;
  },
  {} as Record<ThemeId, ThemeDefinition>
);

export function isLightThemeId(value: unknown): value is LightThemeId {
  return typeof value === 'string' && LIGHT_THEME_IDS.has(value);
}

export function isDarkThemeId(value: unknown): value is DarkThemeId {
  return typeof value === 'string' && DARK_THEME_IDS.has(value);
}

export function normalizeThemeSettings(raw: unknown): ThemeSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_THEME_SETTINGS };
  }
  const obj = raw as Partial<ThemeSettings>;
  return {
    mode: obj.mode === 'dark' ? 'dark' : 'light',
    lightTheme: isLightThemeId(obj.lightTheme)
      ? obj.lightTheme
      : DEFAULT_THEME_SETTINGS.lightTheme,
    darkTheme: isDarkThemeId(obj.darkTheme)
      ? obj.darkTheme
      : DEFAULT_THEME_SETTINGS.darkTheme,
  };
}

export function loadThemeSettings(): ThemeSettings {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_THEME_SETTINGS };
    return normalizeThemeSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_THEME_SETTINGS };
  }
}

export function saveThemeSettings(settings: ThemeSettings): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignorar errores de cuota o modo privado
  }
}

export function getActiveThemeId(settings: ThemeSettings): ThemeId {
  return settings.mode === 'dark' ? settings.darkTheme : settings.lightTheme;
}

export function getThemeDefinition(id: ThemeId): ThemeDefinition {
  return THEME_BY_ID[id] ?? THEME_BY_ID['pen-n-paper'];
}

export function getActiveTheme(settings: ThemeSettings): ThemeDefinition {
  return getThemeDefinition(getActiveThemeId(settings));
}

export function applyThemeSettings(settings: ThemeSettings): void {
  if (typeof document === 'undefined') return;
  const active = getActiveTheme(settings);
  const root = document.documentElement;
  root.setAttribute('data-theme', active.id);
  root.setAttribute('data-mode', active.mode);

  const metaThemeColor = document.querySelector('meta[name="theme-color"]');
  if (metaThemeColor) {
    metaThemeColor.setAttribute('content', active.colors.bg);
  }
}

export function updateAndApplyThemeSettings(settings: ThemeSettings): ThemeSettings {
  const normalized = normalizeThemeSettings(settings);
  saveThemeSettings(normalized);
  applyThemeSettings(normalized);
  return normalized;
}
