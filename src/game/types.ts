export type GameState = 'START' | 'PLAYING' | 'GAME_OVER';

export type GameMode = 'ENDLESS' | 'SPRINT';

export type RoundOutcome = 'pass' | 'fail' | 'timeout';

export interface HighScores {
  endless: number;
  sprint: number;
}

export interface RoundFeedback {
  type: RoundOutcome;
  nonce: number;
  speedUp: boolean;
  pointsDelta: number;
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
}
