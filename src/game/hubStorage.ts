import { getTodayDateKey, getYesterdayDateKey } from './prng';

export interface HubProgressState {
  totalBrainXp: number;
  dailyStreak: number;
  lastActiveDate: string | null;
  dailyChallengeCompletedDate: string | null;
  bestMatiksScore: number;
  bestQuizScore: number;
  zipSolvedCount: number;
  sudokuSolvedCount: number;
  dailyMixCompletedCount: number;
}

export const HUB_PROGRESS_STORAGE_KEY = 'synapse_rush_hub_progress_v1';

const DEFAULT_HUB_PROGRESS: HubProgressState = {
  totalBrainXp: 0,
  dailyStreak: 0,
  lastActiveDate: null,
  dailyChallengeCompletedDate: null,
  bestMatiksScore: 0,
  bestQuizScore: 0,
  zipSolvedCount: 0,
  sudokuSolvedCount: 0,
  dailyMixCompletedCount: 0,
};

function safeNonNegInt(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : 0;
}

export function loadHubProgress(): HubProgressState {
  try {
    const raw = window.localStorage.getItem(HUB_PROGRESS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_HUB_PROGRESS };
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) {
      return { ...DEFAULT_HUB_PROGRESS };
    }
    const r = parsed as Record<string, unknown>;
    const lastActiveDate = typeof r.lastActiveDate === 'string' ? r.lastActiveDate : null;
    const dailyChallengeCompletedDate =
      typeof r.dailyChallengeCompletedDate === 'string' ? r.dailyChallengeCompletedDate : null;

    // Reset visible streak if player missed yesterday and hasn't played today.
    const today = getTodayDateKey();
    const yesterday = getYesterdayDateKey();
    const rawStreak = safeNonNegInt(r.dailyStreak);
    const activeStreak =
      lastActiveDate === today || lastActiveDate === yesterday ? rawStreak : 0;

    return {
      totalBrainXp: safeNonNegInt(r.totalBrainXp),
      dailyStreak: activeStreak,
      lastActiveDate,
      dailyChallengeCompletedDate,
      bestMatiksScore: safeNonNegInt(r.bestMatiksScore),
      bestQuizScore: safeNonNegInt(r.bestQuizScore),
      zipSolvedCount: safeNonNegInt(r.zipSolvedCount),
      sudokuSolvedCount: safeNonNegInt(r.sudokuSolvedCount),
      dailyMixCompletedCount: safeNonNegInt(r.dailyMixCompletedCount),
    };
  } catch {
    return { ...DEFAULT_HUB_PROGRESS };
  }
}

export function saveHubProgress(progress: HubProgressState): void {
  try {
    window.localStorage.setItem(HUB_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage errors gracefully.
  }
}

export function applyDailyStreakActivity(
  progress: HubProgressState,
  todayKey: string = getTodayDateKey(),
  yesterdayKey: string = getYesterdayDateKey()
): HubProgressState {
  if (progress.lastActiveDate === todayKey) {
    return progress;
  }
  const nextStreak =
    progress.lastActiveDate === yesterdayKey ? progress.dailyStreak + 1 : 1;
  return {
    ...progress,
    dailyStreak: nextStreak,
    lastActiveDate: todayKey,
  };
}

export function awardHubXp(
  progress: HubProgressState,
  xpEarned: number,
  options?: {
    markDailyActivity?: boolean;
    completeDailyChallenge?: boolean;
    matiksScore?: number;
    quizScore?: number;
    incrementZip?: boolean;
    incrementSudoku?: boolean;
    incrementDailyMix?: boolean;
  }
): HubProgressState {
  const safeXp = Math.max(0, Math.round(xpEarned));
  const today = getTodayDateKey();

  let next: HubProgressState = {
    ...progress,
    totalBrainXp: progress.totalBrainXp + safeXp,
    bestMatiksScore:
      options?.matiksScore !== undefined
        ? Math.max(progress.bestMatiksScore, options.matiksScore)
        : progress.bestMatiksScore,
    bestQuizScore:
      options?.quizScore !== undefined
        ? Math.max(progress.bestQuizScore, options.quizScore)
        : progress.bestQuizScore,
    zipSolvedCount: progress.zipSolvedCount + (options?.incrementZip ? 1 : 0),
    sudokuSolvedCount: progress.sudokuSolvedCount + (options?.incrementSudoku ? 1 : 0),
    dailyMixCompletedCount:
      progress.dailyMixCompletedCount + (options?.incrementDailyMix ? 1 : 0),
    dailyChallengeCompletedDate: options?.completeDailyChallenge
      ? today
      : progress.dailyChallengeCompletedDate,
  };

  if (options?.markDailyActivity || options?.completeDailyChallenge) {
    next = applyDailyStreakActivity(next, today);
  }

  return next;
}
