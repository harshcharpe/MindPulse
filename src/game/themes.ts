export type ThemeId = 'cyber-glass' | 'terminal-matrix' | 'solar-paper';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  description: string;
  requiredStreak: number;
  swatches: readonly [string, string, string];
}

export interface PersistedThemeState {
  activeTheme: ThemeId;
  unlockedThemes: ThemeId[];
  bestStreak: number;
}

export const THEME_STORAGE_KEY = 'synapse_rush_themes_v1';

export const THEMES: readonly ThemeDefinition[] = [
  {
    id: 'cyber-glass',
    name: 'Cyber Glass',
    description: 'Deep obsidian + electric cyan & violet glows',
    requiredStreak: 0,
    swatches: ['#090D16', '#22d3ee', '#a78bfa'],
  },
  {
    id: 'terminal-matrix',
    name: 'Terminal Matrix',
    description: 'Monospace font, pure black + phosphor green borders',
    requiredStreak: 10,
    swatches: ['#000000', '#22c55e', '#4ade80'],
  },
  {
    id: 'solar-paper',
    name: 'Solar Paper',
    description: 'Warm off-white minimalist light theme + crisp ink borders',
    requiredStreak: 20,
    swatches: ['#f6f2e9', '#1c1917', '#0f766e'],
  },
];

const VALID_THEME_IDS = new Set<ThemeId>(THEMES.map((t) => t.id));

const DEFAULT_THEME_STATE: PersistedThemeState = {
  activeTheme: 'cyber-glass',
  unlockedThemes: ['cyber-glass'],
  bestStreak: 0,
};

export function computeUnlockedThemes(
  streak: number,
  existing: readonly ThemeId[] = ['cyber-glass']
): ThemeId[] {
  const unlocked = new Set<ThemeId>(['cyber-glass', ...existing]);
  for (const theme of THEMES) {
    if (streak >= theme.requiredStreak) {
      unlocked.add(theme.id);
    }
  }
  return THEMES.map((t) => t.id).filter((id) => unlocked.has(id));
}

export function loadThemeState(): PersistedThemeState {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_THEME_STATE, unlockedThemes: ['cyber-glass'] };
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return { ...DEFAULT_THEME_STATE, unlockedThemes: ['cyber-glass'] };
    }
    const record = parsed as Record<string, unknown>;
    const bestStreak =
      typeof record.bestStreak === 'number' && Number.isFinite(record.bestStreak) && record.bestStreak >= 0
        ? Math.floor(record.bestStreak)
        : 0;

    const rawUnlocked = Array.isArray(record.unlockedThemes)
      ? record.unlockedThemes.filter(
          (item): item is ThemeId => typeof item === 'string' && VALID_THEME_IDS.has(item as ThemeId)
        )
      : [];

    const unlockedThemes = computeUnlockedThemes(bestStreak, rawUnlocked);
    const candidateActive =
      typeof record.activeTheme === 'string' && VALID_THEME_IDS.has(record.activeTheme as ThemeId)
        ? (record.activeTheme as ThemeId)
        : 'cyber-glass';

    const activeTheme = unlockedThemes.includes(candidateActive)
      ? candidateActive
      : 'cyber-glass';

    return {
      activeTheme,
      unlockedThemes,
      bestStreak,
    };
  } catch {
    return { ...DEFAULT_THEME_STATE, unlockedThemes: ['cyber-glass'] };
  }
}

export function saveThemeState(themeState: PersistedThemeState): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(themeState));
  } catch {
    // Ignore storage errors gracefully.
  }
}

export function getThemeById(id: ThemeId): ThemeDefinition {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
