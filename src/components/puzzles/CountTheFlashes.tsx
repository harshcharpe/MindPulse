import { useEffect, useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import {
  COUNT_FLASHES_DURATION_MS,
  generateCountFlashesRound,
  type CountFlashesRound,
} from './countFlashesGenerator';
import type { BasePuzzleProps } from './types';

export function CountTheFlashes({
  difficultyLevel,
  onSuccess,
  onFailure,
  onTimerPauseChange,
}: BasePuzzleProps) {
  const [round] = useState<CountFlashesRound>(() =>
    generateCountFlashesRound(difficultyLevel)
  );
  const [phase, setPhase] = useState<'WATCH' | 'ANSWER'>('WATCH');
  const [isLit, setIsLit] = useState(false);
  const resolvedRef = useRef(false);

  // Drive the 1.8s blink sequence via a single rAF loop while pausing the round countdown.
  useEffect(() => {
    onTimerPauseChange?.(true);

    let frameId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      if (elapsed >= COUNT_FLASHES_DURATION_MS) {
        setIsLit(false);
        setPhase('ANSWER');
        onTimerPauseChange?.(false);
        return;
      }

      const active = round.pulseIntervals.some(
        ([start, end]) => elapsed >= start && elapsed < end
      );
      setIsLit(active);
      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frameId);
      onTimerPauseChange?.(false);
    };
  }, [round.pulseIntervals, onTimerPauseChange]);

  const handleSelect = (choice: number) => {
    if (phase !== 'ANSWER' || resolvedRef.current) return;
    resolvedRef.current = true;
    if (choice === round.flashCount) {
      onSuccess();
    } else {
      onFailure();
    }
  };

  return (
    <div className="flex flex-col items-center">
      {/* Rule Prompt & Status Pill */}
      <div className="mb-3.5 flex flex-wrap items-center justify-center gap-2 sm:mb-4">
        <span className="sr-well sr-ink inline-flex items-center rounded-full px-4 py-1 text-xs font-extrabold uppercase tracking-[0.18em] sm:py-1.5 sm:text-sm">
          {round.prompt}
        </span>

        {phase === 'WATCH' && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-500">
            <Eye className="h-3.5 w-3.5" />
            Watch Dot
          </span>
        )}
      </div>

      {/* Central Blinking Dot Arena */}
      <div className="sr-well my-1 flex h-28 w-full max-w-xs items-center justify-center rounded-3xl sm:my-2 sm:h-32">
        <div
          className={`h-14 w-14 rounded-full transition-all duration-75 sm:h-16 sm:w-16 ${
            phase === 'WATCH' && isLit
              ? 'scale-110 bg-cyan-400 shadow-[0_0_32px_rgba(34,211,238,0.95),0_0_64px_rgba(34,211,238,0.5)]'
              : 'scale-95 border border-[var(--sr-border)] bg-black/25 opacity-35'
          }`}
        />
      </div>

      {/* 4 Number Buttons (Shown after 1.8s blink sequence finishes) */}
      {phase === 'ANSWER' ? (
        <div className="mt-4 grid w-full grid-cols-4 gap-2.5 sm:mt-5 sm:gap-3.5">
          {round.options.map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => handleSelect(value)}
              className="sr-well-interactive sr-ink flex h-14 cursor-pointer items-center justify-center rounded-2xl font-mono text-2xl font-black shadow-md transition-all active:scale-95 sm:h-16 sm:text-3xl"
            >
              {value}
            </button>
          ))}
        </div>
      ) : (
        <div className="sr-muted mt-4 flex h-14 items-center justify-center text-xs font-semibold uppercase tracking-widest sm:mt-5 sm:h-16">
          Count every flash...
        </div>
      )}
    </div>
  );
}
