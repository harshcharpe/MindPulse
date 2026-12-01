import { HIGH_SCORES_STORAGE_KEY } from './constants';
import type { HighScores } from './types';

const DEFAULT_HIGH_SCORES: HighScores = {
  endless: 0,
  sprint: 0,
};

export function loadHighScores(): HighScores {
  try {
    const raw = window.localStorage.getItem(HIGH_SCORES_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_HIGH_SCORES };
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return { ...DEFAULT_HIGH_SCORES };
    }
    const record = parsed as Record<string, unknown>;
    const endless =
      typeof record.endless === 'number' && Number.isFinite(record.endless) && record.endless >= 0
        ? Math.floor(record.endless)
        : 0;
    const sprint =
      typeof record.sprint === 'number' && Number.isFinite(record.sprint) && record.sprint >= 0
        ? Math.floor(record.sprint)
        : 0;
    return { endless, sprint };
  } catch {
    return { ...DEFAULT_HIGH_SCORES };
  }
}

export function saveHighScores(scores: HighScores): void {
  try {
    window.localStorage.setItem(HIGH_SCORES_STORAGE_KEY, JSON.stringify(scores));
  } catch {
    // Ignore storage quota or private-browsing errors gracefully.
  }
}
