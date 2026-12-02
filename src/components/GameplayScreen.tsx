import { useEffect } from 'react';
import { Flame, Heart, Timer } from 'lucide-react';
import { computeDifficultyLevel } from '../game/constants';
import { soundEngine } from '../game/soundEngine';
import type { CognitiveCategory, GameManagerState } from '../game/types';
import { PuzzlePoolManager } from './puzzles/PuzzlePoolManager';

interface GameplayScreenProps {
  state: GameManagerState;
  isRoundTimerPaused: boolean;
  onTimerPauseChange: (paused: boolean) => void;
  onCategoryChange: (category: CognitiveCategory) => void;
  onPass: () => void;
  onFail: () => void;
}

export function GameplayScreen({
  state,
  isRoundTimerPaused,
  onTimerPauseChange,
  onCategoryChange,
  onPass,
  onFail,
}: GameplayScreenProps) {
  const progressRatio =
    state.roundDurationMs > 0
      ? Math.min(1, Math.max(0, state.roundTimeRemainingMs / state.roundDurationMs))
      : 0;
  const progressPercent = progressRatio * 100;

  // Ticking audio pulse when timer drops below 25% (and not paused during transitions/reveal).
  useEffect(() => {
    if (!isRoundTimerPaused && progressRatio > 0 && progressRatio < 0.25) {
      soundEngine.playTimerTick();
    }
  }, [isRoundTimerPaused, progressRatio]);

  const barColorClass =
    progressRatio > 0.5
      ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 shadow-[0_0_16px_rgba(34,211,238,0.55)]'
      : progressRatio > 0.25
        ? 'bg-gradient-to-r from-amber-400 to-orange-400 shadow-[0_0_16px_rgba(251,191,36,0.55)]'
        : 'bg-gradient-to-r from-rose-500 to-red-500 shadow-[0_0_18px_rgba(244,63,94,0.7)]';

  const difficultyLevel = computeDifficultyLevel(state.clearedRounds);

  const sprintSeconds =
    state.sprintTimeRemainingMs !== null
      ? (state.sprintTimeRemainingMs / 1000).toFixed(1)
      : null;

  return (
    <div className="flex flex-1 flex-col justify-between px-3 pb-3 pt-1 sm:px-6 sm:pb-5 sm:pt-1.5">
      {/* Top HUD */}
      <header className="sr-glass mx-auto flex w-full max-w-3xl items-center justify-between gap-2 rounded-2xl px-3.5 py-2 sm:gap-3 sm:px-6 sm:py-2.5">
        {/* Lives / Hearts */}
        <div
          className="flex items-center gap-1 sm:gap-1.5"
          aria-label={`Lives: ${state.lives} of ${state.maxLives}`}
        >
          {Array.from({ length: state.maxLives }, (_, index) => {
            const alive = index < state.lives;
            return (
              <Heart
                key={index}
                className={`h-5 w-5 transition-all duration-200 sm:h-6 sm:w-6 ${
                  alive
                    ? 'fill-rose-500 text-rose-400 drop-shadow-[0_0_8px_rgba(244,63,94,0.5)]'
                    : 'sr-muted opacity-25'
                }`}
              />
            );
          })}
        </div>

        {/* Current Score & Mode / Sprint Clock */}
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2">
            <span className="sr-muted text-[10px] font-semibold uppercase tracking-widest sm:text-[11px]">
              Score
            </span>
            {sprintSeconds !== null && (
              <span className="sr-well sr-accent-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums sm:text-[11px]">
                <Timer className="h-3 w-3" />
                {sprintSeconds}s
              </span>
            )}
          </div>
          <div className="sr-ink font-mono text-xl font-black leading-tight tabular-nums sm:text-3xl">
            {state.score.toLocaleString()}
          </div>
        </div>

        {/* Streak Multiplier */}
        <div className="flex flex-col items-end">
          <div className="sr-muted flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider sm:text-[11px]">
            <Flame
              className={`h-3.5 w-3.5 ${
                state.streak >= 3 ? 'text-amber-500' : 'opacity-50'
              }`}
            />
            Streak
          </div>
          <div className="flex items-baseline gap-1">
            <span className="font-mono text-base font-extrabold tabular-nums text-amber-500 sm:text-xl">
              {state.streakMultiplier.toFixed(1)}x
            </span>
            <span className="sr-muted font-mono text-[11px] sm:text-xs">({state.streak})</span>
          </div>
        </div>
      </header>

      {/* Modular Puzzle Pool Arena */}
      <PuzzlePoolManager
        roundNumber={state.roundNumber}
        difficultyLevel={difficultyLevel}
        speedMultiplier={state.speedMultiplier}
        roundDurationMs={state.roundDurationMs}
        lastFeedback={state.lastFeedback}
        onSuccess={onPass}
        onFailure={onFail}
        onTimerPauseChange={onTimerPauseChange}
        onCategoryChange={onCategoryChange}
      />

      {/* Smooth Shrinking Countdown Progress Bar */}
      <footer className="mx-auto w-full max-w-3xl">
        <div className="sr-muted mb-1.5 flex items-center justify-between px-1 text-xs font-medium">
          <span>{isRoundTimerPaused ? 'Round Timer (Paused)' : 'Round Timer'}</span>
          <span className="font-mono tabular-nums">
            {(state.roundTimeRemainingMs / 1000).toFixed(2)}s /{' '}
            {(state.roundDurationMs / 1000).toFixed(2)}s
          </span>
        </div>
        <div
          className="sr-well h-3.5 w-full overflow-hidden rounded-full p-0.5"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progressPercent)}
        >
          <div
            className={`h-full rounded-full ${barColorClass}`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </footer>
    </div>
  );
}
