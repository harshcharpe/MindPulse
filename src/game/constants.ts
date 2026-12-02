import type { CategoryBreakdown, CognitiveCategory, GameManagerState } from './types';

export const BASE_ROUND_DURATION_MS = 4000;
export const SPRINT_DURATION_MS = 60000;
export const INITIAL_LIVES = 3;

export const ROUNDS_PER_SPEED_TIER = 5;
export const SPEED_STEP = 0.1;

export const BASE_ROUND_POINTS = 100;
export const STREAK_STEP_ROUNDS = 3;
export const MAX_STREAK_MULTIPLIER = 5.0;

export const MIN_DIFFICULTY_LEVEL = 1;
export const MAX_DIFFICULTY_LEVEL = 10;
export const ROUNDS_PER_DIFFICULTY_LEVEL = 2;

export const HIGH_SCORES_STORAGE_KEY = 'synapse_rush_high_scores_v1';

/** Bold 2-word instruction prompts cycled across rounds for the arena banner. */
export const PLACEHOLDER_INSTRUCTIONS = [
  'TEST REFLEX',
  'REACT FAST',
  'SYNC SIGNAL',
  'TAP CHOICE',
  'PULSE CHECK',
  'LOCK TARGET',
] as const;

export function computeSpeedMultiplier(clearedRounds: number): number {
  const tier = Math.floor(clearedRounds / ROUNDS_PER_SPEED_TIER);
  return Number((1 + tier * SPEED_STEP).toFixed(1));
}

export function computeRoundDurationMs(speedMultiplier: number): number {
  return Math.round(BASE_ROUND_DURATION_MS / speedMultiplier);
}

export function computeStreakMultiplier(streak: number): number {
  const steps = Math.floor(streak / STREAK_STEP_ROUNDS);
  return Math.min(MAX_STREAK_MULTIPLIER, Number((1 + steps * 0.5).toFixed(1)));
}

export function computeAccuracy(clearedRounds: number, failedRounds: number): number {
  const total = clearedRounds + failedRounds;
  if (total === 0) return 0;
  return Math.round((clearedRounds / total) * 100);
}

export function computeDifficultyLevel(clearedRounds: number): number {
  const level = MIN_DIFFICULTY_LEVEL + Math.floor(Math.max(0, clearedRounds) / ROUNDS_PER_DIFFICULTY_LEVEL);
  return Math.min(MAX_DIFFICULTY_LEVEL, Math.max(MIN_DIFFICULTY_LEVEL, level));
}

export interface CognitiveCategoryMeta {
  id: CognitiveCategory;
  label: string;
  barClass: string;
}

export const COGNITIVE_CATEGORIES: readonly CognitiveCategoryMeta[] = [
  { id: 'impulse', label: 'Impulse Control', barClass: 'bg-cyan-400' },
  { id: 'visual', label: 'Visual Speed', barClass: 'bg-violet-400' },
  { id: 'memory', label: 'Working Memory', barClass: 'bg-amber-400' },
  { id: 'logic', label: 'Logic & Math', barClass: 'bg-emerald-400' },
];

export function createEmptyCategoryBreakdown(): CategoryBreakdown {
  return {
    impulse: { cleared: 0, failed: 0 },
    visual: { cleared: 0, failed: 0 },
    memory: { cleared: 0, failed: 0 },
    logic: { cleared: 0, failed: 0 },
  };
}

export function computeCategoryAccuracy(
  stats: CategoryBreakdown,
  category: CognitiveCategory
): { accuracy: number | null; cleared: number; total: number } {
  const { cleared, failed } = stats[category];
  const total = cleared + failed;
  if (total === 0) {
    return { accuracy: null, cleared: 0, total: 0 };
  }
  return {
    accuracy: Math.round((cleared / total) * 100),
    cleared,
    total,
  };
}

export function buildScoreSummaryText(state: GameManagerState): string {
  const modeLabel = state.mode === 'ENDLESS' ? 'Endless Mode' : '60-Second Sprint';
  const overallAccuracy = computeAccuracy(state.clearedRounds, state.failedRounds);

  const lines = [
    `⚡ SYNAPSE RUSH — ${modeLabel}`,
    `🏆 Score: ${state.score.toLocaleString()} | 🎯 Accuracy: ${overallAccuracy}% | 🔥 Best Streak: ${state.longestStreak}`,
    `🚀 Peak Speed: ${state.speedMultiplier.toFixed(1)}x (${state.clearedRounds} rounds cleared)`,
    '',
    '🧠 Cognitive Breakdown:',
    ...COGNITIVE_CATEGORIES.map(({ id, label }) => {
      const { accuracy, cleared, total } = computeCategoryAccuracy(state.categoryStats, id);
      const pctText = accuracy === null ? '—' : `${accuracy}%`;
      return `• ${label}: ${pctText} (${cleared}/${total})`;
    }),
  ];

  return lines.join('\n');
}
