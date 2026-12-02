import { useCallback, useEffect, useRef, useState } from 'react';
import { Gauge, Sparkles, Zap } from 'lucide-react';
import { getThemeById } from '../../game/themes';
import type { CognitiveCategory, RoundFeedback } from '../../game/types';
import { PUZZLE_POOL, selectNextPuzzle } from './puzzlePool';
import type { PuzzleDefinition } from './types';

export const GET_READY_DURATION_MS = 400;

interface PuzzlePoolManagerProps {
  roundNumber: number;
  difficultyLevel: number;
  speedMultiplier: number;
  roundDurationMs: number;
  lastFeedback: RoundFeedback | null;
  onSuccess: () => void;
  onFailure: () => void;
  onTimerPauseChange?: (paused: boolean) => void;
  onCategoryChange?: (category: CognitiveCategory) => void;
  puzzles?: readonly PuzzleDefinition[];
}

export function PuzzlePoolManager({
  roundNumber,
  difficultyLevel,
  speedMultiplier,
  roundDurationMs,
  lastFeedback,
  onSuccess,
  onFailure,
  onTimerPauseChange,
  onCategoryChange,
  puzzles = PUZZLE_POOL,
}: PuzzlePoolManagerProps) {
  const [selection, setSelection] = useState<{
    roundNumber: number;
    puzzle: PuzzleDefinition;
  }>(() => ({
    roundNumber,
    puzzle: selectNextPuzzle(puzzles, null),
  }));

  const [readyRoundNumber, setReadyRoundNumber] = useState(roundNumber);
  const [puzzleTimerPaused, setPuzzleTimerPaused] = useState(false);
  const resolvedRoundRef = useRef<number | null>(null);

  if (selection.roundNumber !== roundNumber) {
    setSelection({
      roundNumber,
      puzzle: selectNextPuzzle(puzzles, selection.puzzle.id),
    });
  }

  const isTransitioning = readyRoundNumber !== roundNumber;

  // Guard at pool-manager level so rapid double-taps cannot resolve the same round twice.
  const handleSuccess = useCallback(() => {
    if (isTransitioning || resolvedRoundRef.current === roundNumber) return;
    resolvedRoundRef.current = roundNumber;
    onSuccess();
  }, [isTransitioning, roundNumber, onSuccess]);

  const handleFailure = useCallback(() => {
    if (isTransitioning || resolvedRoundRef.current === roundNumber) return;
    resolvedRoundRef.current = roundNumber;
    onFailure();
  }, [isTransitioning, roundNumber, onFailure]);

  // 0.4-second 'Get Ready' flash between puzzles.
  useEffect(() => {
    if (readyRoundNumber === roundNumber) return;

    const timerId = window.setTimeout(() => {
      setReadyRoundNumber(roundNumber);
    }, GET_READY_DURATION_MS);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [readyRoundNumber, roundNumber]);

  // Keep round countdown paused during 'Get Ready' transitions and Flash Memory reveal.
  useEffect(() => {
    onTimerPauseChange?.(isTransitioning || puzzleTimerPaused);
  }, [isTransitioning, puzzleTimerPaused, onTimerPauseChange]);

  // Sync the active puzzle's cognitive category for Pass/Fail/Timeout telemetry.
  useEffect(() => {
    onCategoryChange?.(selection.puzzle.category);
  }, [selection.puzzle.category, onCategoryChange]);

  const isErrorFeedback =
    lastFeedback?.type === 'fail' || lastFeedback?.type === 'timeout';
  const isPassFeedback = lastFeedback?.type === 'pass';

  const arenaGlowClass = isErrorFeedback
    ? 'sr-glow-error'
    : isPassFeedback
      ? 'animate-flash-green'
      : 'sr-glow-cyan';

  const ActivePuzzle = selection.puzzle.Component;
  const unlockedThemeName = lastFeedback?.unlockedTheme
    ? getThemeById(lastFeedback.unlockedTheme).name
    : null;

  return (
    <main className="mx-auto my-2 flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-2.5 sm:my-4 sm:gap-4">
      {/* Bold 2-Word Instruction Banner */}
      <div className="text-center">
        <div className="sr-glass sr-muted inline-flex flex-wrap items-center justify-center gap-2 rounded-full px-3 py-0.5 text-[11px] font-medium sm:px-3.5 sm:py-1 sm:text-xs">
          <span>Round {roundNumber}</span>
          <span className="opacity-40">•</span>
          <span className="sr-accent inline-flex items-center gap-1 font-mono">
            <Gauge className="h-3.5 w-3.5" />
            {speedMultiplier.toFixed(1)}x Speed
          </span>
          <span className="opacity-40">•</span>
          <span className="sr-accent-2 font-mono">Lv. {difficultyLevel}/10</span>
        </div>

        <h2 className="sr-ink mt-1.5 text-2xl font-black uppercase tracking-wider sm:mt-2 sm:text-4xl">
          {selection.puzzle.banner}
        </h2>
      </div>

      {/* Central Puzzle Arena */}
      <section
        key={lastFeedback?.nonce ?? 0}
        className={`sr-glass relative w-full rounded-3xl p-3.5 transition-colors sm:p-6 ${arenaGlowClass}`}
      >
        {/* Floating Score Popup on Success */}
        {isPassFeedback && lastFeedback && (
          <div
            key={`score-${lastFeedback.nonce}`}
            className="animate-float-score pointer-events-none absolute left-1/2 top-2 z-20 font-mono text-2xl font-black text-emerald-400 drop-shadow-[0_0_12px_rgba(16,185,129,0.8)] sm:text-3xl"
          >
            +{lastFeedback.pointsDelta}
          </div>
        )}

        {/* Round Window & Outcome Feedback Pill */}
        <div className="mb-3 flex min-h-6 flex-wrap items-center justify-between gap-2 sm:mb-4 sm:min-h-7">
          <span className="sr-well sr-muted rounded-lg px-2.5 py-0.5 font-mono text-[11px] sm:py-1 sm:text-xs">
            Window: {(roundDurationMs / 1000).toFixed(2)}s
          </span>

          <div className="flex items-center gap-2">
            {unlockedThemeName && (
              <span className="animate-pulse-ring inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-400 ring-1 ring-amber-400/40">
                <Sparkles className="h-3 w-3" />
                {unlockedThemeName} Unlocked!
              </span>
            )}

            {lastFeedback ? (
              <span
                className={`animate-pulse-ring rounded-full px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider sm:text-xs ${
                  lastFeedback.type === 'pass'
                    ? lastFeedback.speedUp
                      ? 'bg-cyan-500/20 text-cyan-400 ring-1 ring-cyan-400/40'
                      : 'bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-400/40'
                    : 'bg-rose-500/20 text-rose-400 ring-1 ring-rose-400/40'
                }`}
              >
                {lastFeedback.type === 'pass'
                  ? lastFeedback.speedUp
                    ? `Speed Up! ${speedMultiplier.toFixed(1)}x (+${lastFeedback.pointsDelta})`
                    : `Pass +${lastFeedback.pointsDelta}`
                  : lastFeedback.type === 'timeout'
                    ? 'Timeout! -1 Life'
                    : 'Fail! -1 Life'}
              </span>
            ) : (
              <span className="sr-muted text-[11px] font-medium sm:text-xs">
                {selection.puzzle.name}
              </span>
            )}
          </div>
        </div>

        {/* 0.4s 'Get Ready' Transition or Active Micro-Puzzle */}
        {isTransitioning ? (
          <div className="sr-well animate-get-ready flex min-h-48 flex-col items-center justify-center rounded-2xl px-4 py-6 text-center sm:min-h-56 sm:py-8">
            <div className="sr-glass sr-accent inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-[0.2em]">
              <Zap className="h-3.5 w-3.5" />
              Get Ready
            </div>
            <div className="sr-ink mt-3 text-2xl font-black uppercase tracking-wider sm:mt-4 sm:text-4xl">
              {selection.puzzle.banner}
            </div>
            <div className="sr-muted mt-1 text-xs font-medium">
              Next up: {selection.puzzle.name}
            </div>
          </div>
        ) : (
          <ActivePuzzle
            key={roundNumber}
            difficultyLevel={difficultyLevel}
            onSuccess={handleSuccess}
            onFailure={handleFailure}
            onTimerPauseChange={setPuzzleTimerPaused}
          />
        )}
      </section>
    </main>
  );
}
