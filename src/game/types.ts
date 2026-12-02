import type { ThemeId } from './themes';

export type GameState = 'START' | 'PLAYING' | 'GAME_OVER';

export type GameMode = 'ENDLESS' | 'SPRINT';

export type RoundOutcome = 'pass' | 'fail' | 'timeout';

export type CognitiveCategory = 'impulse' | 'visual' | 'memory' | 'logic';

export interface CategoryStat {
  cleared: number;
  failed: number;
}

export type CategoryBreakdown = Record<CognitiveCategory, CategoryStat>;

export interface HighScores {
  endless: number;
  sprint: number;
}

export interface RoundFeedback {
  type: RoundOutcome;
  nonce: number;
  speedUp: boolean;
  pointsDelta: number;
  unlockedTheme?: ThemeId;
}

export interface GameManagerState {
  screen: GameState;
  mode: GameMode;
  lives: number;
  maxLives: number;
  score: number;
  streak: number;
  longestStreak: number;
  streakMultiplier: number;
  clearedRounds: number;
  failedRounds: number;
  roundNumber: number;
  speedMultiplier: number;
  roundDurationMs: number;
  roundTimeRemainingMs: number;
  sprintTimeRemainingMs: number | null;
  instructionBanner: string;
  lastFeedback: RoundFeedback | null;
  highScores: HighScores;
  isNewHighScore: boolean;
  activeTheme: ThemeId;
  unlockedThemes: ThemeId[];
  bestStreakEver: number;
  categoryStats: CategoryBreakdown;
}
