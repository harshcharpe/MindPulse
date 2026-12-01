import { Flame, Home, RotateCcw, Target, Trophy } from 'lucide-react';
import { computeAccuracy } from '../game/constants';
import type { GameManagerState } from '../game/types';

interface GameOverScreenProps {
  state: GameManagerState;
  onPlayAgain: () => void;
  onReturnToStart: () => void;
}

export function GameOverScreen({ state, onPlayAgain, onReturnToStart }: GameOverScreenProps) {
  const accuracy = computeAccuracy(state.clearedRounds, state.failedRounds);
  const totalAttempts = state.clearedRounds + state.failedRounds;
  const isSprintTimeUp = state.mode === 'SPRINT' && state.sprintTimeRemainingMs === 0;

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-3 sm:py-6">
      <div className="w-full max-w-lg rounded-3xl border border-slate-800/90 bg-slate-900/80 p-5 shadow-2xl shadow-cyan-950/20 backdrop-blur-xl sm:p-8">
        <div className="text-center">
          {state.isNewHighScore && (
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/15 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-amber-300">
              <Trophy className="h-3.5 w-3.5" />
              New High Score!
            </div>
          )}

          <div className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            {state.mode === 'ENDLESS' ? 'Endless Mode' : '60-Second Sprint'}
          </div>
          <h2 className="mt-1 text-3xl font-black tracking-tight text-white sm:text-4xl">
            {isSprintTimeUp ? "TIME'S UP!" : 'GAME OVER'}
          </h2>
        </div>

        {/* Final Score Hero */}
        <div className="my-4 rounded-2xl border border-slate-800 bg-slate-950/75 p-4 text-center sm:my-5 sm:p-5">
          <div className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            Final Score
          </div>
          <div className="mt-1 font-mono text-4xl font-black tabular-nums text-cyan-300 sm:text-5xl">
            {state.score.toLocaleString()}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            Cleared {state.clearedRounds} {state.clearedRounds === 1 ? 'round' : 'rounds'} · Peak Speed {state.speedMultiplier.toFixed(1)}x
          </div>
        </div>

        {/* Accuracy & Longest Streak */}
        <div className="mb-5 grid grid-cols-2 gap-3 sm:mb-6 sm:gap-3.5">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-emerald-400">
              <Target className="h-4 w-4" />
              Accuracy
            </div>
            <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-white">
              {accuracy}%
            </div>
            <div className="mt-0.5 text-xs text-slate-500">
              {state.clearedRounds} / {totalAttempts} rounds
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
              <Flame className="h-4 w-4" />
              Longest Streak
            </div>
            <div className="mt-1.5 font-mono text-2xl font-bold tabular-nums text-white">
              {state.longestStreak}
            </div>
            <div className="mt-0.5 text-xs text-slate-500">consecutive passes</div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-4 text-base font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition-all hover:brightness-110 active:scale-[0.99]"
          >
            <RotateCcw className="h-5 w-5" />
            Play Again
          </button>

          <button
            type="button"
            onClick={onReturnToStart}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800/70 px-6 py-3 text-sm font-semibold text-slate-200 transition-all hover:bg-slate-800 active:scale-[0.99]"
          >
            <Home className="h-4 w-4" />
            Back to Menu
          </button>
        </div>
      </div>
    </div>
  );
}
