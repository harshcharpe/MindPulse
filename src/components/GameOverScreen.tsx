import { useEffect, useRef, useState } from 'react';
import {
  Brain,
  Check,
  Copy,
  Flame,
  Home,
  RotateCcw,
  Target,
  Trophy,
} from 'lucide-react';
import {
  COGNITIVE_CATEGORIES,
  buildScoreSummaryText,
  computeAccuracy,
  computeCategoryAccuracy,
} from '../game/constants';
import type { GameManagerState } from '../game/types';

interface GameOverScreenProps {
  state: GameManagerState;
  onPlayAgain: () => void;
  onReturnToStart: () => void;
}

async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy execCommand fallback.
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function GameOverScreen({ state, onPlayAgain, onReturnToStart }: GameOverScreenProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const accuracy = computeAccuracy(state.clearedRounds, state.failedRounds);
  const totalAttempts = state.clearedRounds + state.failedRounds;
  const isSprintTimeUp = state.mode === 'SPRINT' && state.sprintTimeRemainingMs === 0;

  const handleCopySummary = async () => {
    const summary = buildScoreSummaryText(state);
    const success = await copyTextToClipboard(summary);
    if (!success) return;

    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 2000);
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-3 py-2 sm:px-4 sm:py-5">
      <div className="sr-glass w-full max-w-lg rounded-3xl p-4 sm:p-7">
        {/* Header */}
        <div className="text-center">
          {state.isNewHighScore && (
            <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-widest text-amber-500">
              <Trophy className="h-3.5 w-3.5" />
              New High Score!
            </div>
          )}

          <div className="sr-muted text-[11px] font-semibold uppercase tracking-widest">
            {state.mode === 'ENDLESS' ? 'Endless Mode' : '60-Second Sprint'}
          </div>
          <h2 className="sr-ink mt-0.5 text-2xl font-black tracking-tight sm:text-3xl">
            {isSprintTimeUp ? "TIME'S UP!" : 'GAME OVER'}
          </h2>
        </div>

        {/* Score + Accuracy + Longest Streak Summary */}
        <div className="mt-3 grid grid-cols-3 gap-2 sm:mt-4 sm:gap-3">
          <div className="sr-well rounded-2xl p-2.5 text-center sm:p-3.5">
            <div className="sr-muted text-[10px] font-semibold uppercase tracking-wider sm:text-[11px]">
              Final Score
            </div>
            <div className="sr-accent mt-1 font-mono text-xl font-black tabular-nums sm:text-2xl">
              {state.score.toLocaleString()}
            </div>
            <div className="sr-muted mt-0.5 text-[10px] sm:text-[11px]">
              {state.speedMultiplier.toFixed(1)}x peak
            </div>
          </div>

          <div className="sr-well rounded-2xl p-2.5 text-center sm:p-3.5">
            <div className="flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-500 sm:text-[11px]">
              <Target className="h-3.5 w-3.5" />
              Accuracy
            </div>
            <div className="sr-ink mt-1 font-mono text-xl font-bold tabular-nums sm:text-2xl">
              {accuracy}%
            </div>
            <div className="sr-muted mt-0.5 text-[10px] sm:text-[11px]">
              {state.clearedRounds}/{totalAttempts} rounds
            </div>
          </div>

          <div className="sr-well rounded-2xl p-2.5 text-center sm:p-3.5">
            <div className="flex items-center justify-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-amber-500 sm:text-[11px]">
              <Flame className="h-3.5 w-3.5" />
              Streak
            </div>
            <div className="sr-ink mt-1 font-mono text-xl font-bold tabular-nums sm:text-2xl">
              {state.longestStreak}
            </div>
            <div className="sr-muted mt-0.5 text-[10px] sm:text-[11px]">longest run</div>
          </div>
        </div>

        {/* Cognitive Breakdown */}
        <div className="sr-well mt-3 rounded-2xl p-3.5 sm:mt-4 sm:p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <div className="sr-ink flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
              <Brain className="sr-accent h-4 w-4" />
              Cognitive Breakdown
            </div>
            <span className="sr-muted text-[11px]">Accuracy by skill</span>
          </div>

          <div className="flex flex-col gap-2.5">
            {COGNITIVE_CATEGORIES.map(({ id, label, barClass }) => {
              const { accuracy: catAcc, cleared, total } = computeCategoryAccuracy(
                state.categoryStats,
                id
              );
              const barWidth = catAcc ?? 0;

              return (
                <div key={id}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="sr-ink font-medium">{label}</span>
                    <span className="sr-muted font-mono tabular-nums">
                      {catAcc === null ? '—' : `${catAcc}%`}{' '}
                      <span className="opacity-70">({cleared}/{total})</span>
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-black/20">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${barClass}`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-3.5 flex flex-col gap-2.5 sm:mt-4">
          <button
            type="button"
            onClick={onPlayAgain}
            className="sr-primary-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-base font-bold shadow-lg transition-all hover:brightness-110 active:scale-[0.99]"
          >
            <RotateCcw className="h-5 w-5" />
            Play Again
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopySummary}
              className="sr-well-interactive sr-ink flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-xs font-semibold transition-all active:scale-[0.99] sm:text-sm"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="sr-accent h-4 w-4" />
                  Copy Score Summary
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onReturnToStart}
              className="sr-well-interactive sr-ink flex cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-3 py-2.5 text-xs font-semibold transition-all active:scale-[0.99] sm:text-sm"
            >
              <Home className="h-4 w-4" />
              Back to Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
