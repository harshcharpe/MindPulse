import {
  BASE_ROUND_DURATION_MS,
  BASE_ROUND_POINTS,
  INITIAL_LIVES,
  PLACEHOLDER_INSTRUCTIONS,
  SPRINT_DURATION_MS,
  computeRoundDurationMs,
  computeSpeedMultiplier,
  computeStreakMultiplier,
  createEmptyCategoryBreakdown,
} from './constants';
import { computeUnlockedThemes, type PersistedThemeState, type ThemeId } from './themes';
import type {
  CategoryBreakdown,
  CognitiveCategory,
  GameManagerState,
  GameMode,
  HighScores,
  RoundOutcome,
} from './types';

export type GameAction =
  | { type: 'START_GAME'; mode: GameMode }
  | { type: 'PASS_ROUND'; category?: CognitiveCategory }
  | { type: 'FAIL_ROUND'; category?: CognitiveCategory }
  | {
      type: 'TICK';
      deltaMs: number;
      pauseRoundTimer?: boolean;
      category?: CognitiveCategory;
    }
  | { type: 'RETURN_TO_START' }
  | { type: 'SET_THEME'; themeId: ThemeId };

function getInstructionForRound(roundNumber: number): string {
  return PLACEHOLDER_INSTRUCTIONS[(roundNumber - 1) % PLACEHOLDER_INSTRUCTIONS.length];
}

function recordCategoryOutcome(
  stats: CategoryBreakdown,
  category: CognitiveCategory | undefined,
  passed: boolean
): CategoryBreakdown {
  if (!category) return stats;
  const current = stats[category];
  return {
    ...stats,
    [category]: {
      cleared: current.cleared + (passed ? 1 : 0),
      failed: current.failed + (passed ? 0 : 1),
    },
  };
}

function finalizeGameOver(
  state: GameManagerState,
  overrides: Partial<GameManagerState>
): GameManagerState {
  const modeKey = state.mode === 'ENDLESS' ? 'endless' : 'sprint';
  const previousBest = state.highScores[modeKey];
  const isNewHighScore = state.score > previousBest;
  const updatedHighScores: HighScores = isNewHighScore
    ? { ...state.highScores, [modeKey]: state.score }
    : state.highScores;

  return {
    ...state,
    ...overrides,
    screen: 'GAME_OVER',
    highScores: updatedHighScores,
    isNewHighScore,
  };
}

function applyMistake(
  state: GameManagerState,
  outcome: Extract<RoundOutcome, 'fail' | 'timeout'>,
  category?: CognitiveCategory
): GameManagerState {
  const nextLives = Math.max(0, state.lives - 1);
  const nextFailed = state.failedRounds + 1;
  const nextCategoryStats = recordCategoryOutcome(state.categoryStats, category, false);
  const feedbackNonce = (state.lastFeedback?.nonce ?? 0) + 1;
  const feedback = {
    type: outcome,
    nonce: feedbackNonce,
    speedUp: false,
    pointsDelta: 0,
  };

  if (nextLives <= 0) {
    return finalizeGameOver(state, {
      lives: 0,
      failedRounds: nextFailed,
      categoryStats: nextCategoryStats,
      streak: 0,
      streakMultiplier: 1.0,
      roundTimeRemainingMs: 0,
      lastFeedback: feedback,
    });
  }

  const nextRoundNumber = state.roundNumber + 1;

  return {
    ...state,
    lives: nextLives,
    failedRounds: nextFailed,
    categoryStats: nextCategoryStats,
    streak: 0,
    streakMultiplier: 1.0,
    roundNumber: nextRoundNumber,
    roundTimeRemainingMs: state.roundDurationMs,
    instructionBanner: getInstructionForRound(nextRoundNumber),
    lastFeedback: feedback,
  };
}

export function createInitialGameState(
  highScores: HighScores,
  themeState: PersistedThemeState = {
    activeTheme: 'cyber-glass',
    unlockedThemes: ['cyber-glass'],
    bestStreak: 0,
  }
): GameManagerState {
  return {
    screen: 'START',
    mode: 'ENDLESS',
    lives: INITIAL_LIVES,
    maxLives: INITIAL_LIVES,
    score: 0,
    streak: 0,
    longestStreak: 0,
    streakMultiplier: 1.0,
    clearedRounds: 0,
    failedRounds: 0,
    roundNumber: 1,
    speedMultiplier: 1.0,
    roundDurationMs: BASE_ROUND_DURATION_MS,
    roundTimeRemainingMs: BASE_ROUND_DURATION_MS,
    sprintTimeRemainingMs: null,
    instructionBanner: getInstructionForRound(1),
    lastFeedback: null,
    highScores,
    isNewHighScore: false,
    activeTheme: themeState.activeTheme,
    unlockedThemes: themeState.unlockedThemes,
    bestStreakEver: themeState.bestStreak,
    categoryStats: createEmptyCategoryBreakdown(),
  };
}

export function gameReducer(state: GameManagerState, action: GameAction): GameManagerState {
  switch (action.type) {
    case 'START_GAME': {
      const sprintTimeRemainingMs = action.mode === 'SPRINT' ? SPRINT_DURATION_MS : null;
      return {
        ...createInitialGameState(state.highScores, {
          activeTheme: state.activeTheme,
          unlockedThemes: state.unlockedThemes,
          bestStreak: state.bestStreakEver,
        }),
        screen: 'PLAYING',
        mode: action.mode,
        sprintTimeRemainingMs,
      };
    }

    case 'RETURN_TO_START': {
      return createInitialGameState(state.highScores, {
        activeTheme: state.activeTheme,
        unlockedThemes: state.unlockedThemes,
        bestStreak: state.bestStreakEver,
      });
    }

    case 'SET_THEME': {
      if (!state.unlockedThemes.includes(action.themeId)) return state;
      return {
        ...state,
        activeTheme: action.themeId,
      };
    }

    case 'PASS_ROUND': {
      if (state.screen !== 'PLAYING') return state;

      const nextCleared = state.clearedRounds + 1;
      const nextStreak = state.streak + 1;
      const nextLongestStreak = Math.max(state.longestStreak, nextStreak);
      const nextBestStreakEver = Math.max(state.bestStreakEver, nextStreak);
      const nextUnlockedThemes = computeUnlockedThemes(nextBestStreakEver, state.unlockedThemes);
      const unlockedTheme = nextUnlockedThemes.find(
        (id) => !state.unlockedThemes.includes(id)
      );

      const nextStreakMultiplier = computeStreakMultiplier(nextStreak);
      const pointsDelta = Math.round(BASE_ROUND_POINTS * nextStreakMultiplier);
      const nextScore = state.score + pointsDelta;
      const nextSpeed = computeSpeedMultiplier(nextCleared);
      const speedUp = nextSpeed > state.speedMultiplier;
      const nextRoundDuration = computeRoundDurationMs(nextSpeed);
      const nextRoundNumber = state.roundNumber + 1;
      const feedbackNonce = (state.lastFeedback?.nonce ?? 0) + 1;

      return {
        ...state,
        score: nextScore,
        streak: nextStreak,
        longestStreak: nextLongestStreak,
        bestStreakEver: nextBestStreakEver,
        unlockedThemes: nextUnlockedThemes,
        streakMultiplier: nextStreakMultiplier,
        clearedRounds: nextCleared,
        categoryStats: recordCategoryOutcome(state.categoryStats, action.category, true),
        roundNumber: nextRoundNumber,
        speedMultiplier: nextSpeed,
        roundDurationMs: nextRoundDuration,
        roundTimeRemainingMs: nextRoundDuration,
        instructionBanner: getInstructionForRound(nextRoundNumber),
        lastFeedback: {
          type: 'pass',
          nonce: feedbackNonce,
          speedUp,
          pointsDelta,
          unlockedTheme,
        },
      };
    }

    case 'FAIL_ROUND': {
      if (state.screen !== 'PLAYING') return state;
      return applyMistake(state, 'fail', action.category);
    }

    case 'TICK': {
      if (state.screen !== 'PLAYING' || action.deltaMs <= 0) return state;

      let nextSprintRemaining = state.sprintTimeRemainingMs;
      if (nextSprintRemaining !== null) {
        nextSprintRemaining = Math.max(0, nextSprintRemaining - action.deltaMs);
        if (nextSprintRemaining <= 0) {
          return finalizeGameOver(state, {
            sprintTimeRemainingMs: 0,
            roundTimeRemainingMs: 0,
          });
        }
      }

      const nextRoundRemaining = action.pauseRoundTimer
        ? state.roundTimeRemainingMs
        : state.roundTimeRemainingMs - action.deltaMs;
      if (!action.pauseRoundTimer && nextRoundRemaining <= 0) {
        return applyMistake(
          {
            ...state,
            sprintTimeRemainingMs: nextSprintRemaining,
          },
          'timeout',
          action.category
        );
      }

      return {
        ...state,
        sprintTimeRemainingMs: nextSprintRemaining,
        roundTimeRemainingMs: nextRoundRemaining,
      };
    }

    default:
      return state;
  }
}
