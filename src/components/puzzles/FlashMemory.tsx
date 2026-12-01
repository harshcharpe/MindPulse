import { useEffect, useRef, useState } from 'react';
import { Eye, HelpCircle } from 'lucide-react';
import {
  FLASH_REVEAL_DURATION_MS,
  generateFlashMemoryRound,
  type FlashMemoryRound,
} from './flashMemoryGenerator';
import type { PuzzleProps } from './types';

export function FlashMemory({
  difficultyLevel,
  onSuccess,
  onFailure,
  onTimerPauseChange,
}: PuzzleProps) {
  const [round] = useState<FlashMemoryRound>(() => generateFlashMemoryRound(difficultyLevel));
  const [isRevealing, setIsRevealing] = useState(true);
  const [nextExpected, setNextExpected] = useState(1);
  const [solvedNumbers, setSolvedNumbers] = useState<number[]>([]);
  const resolvedRef = useRef(false);

  // Pause the round countdown during the 1.5s memorization phase, then flip face-down.
  useEffect(() => {
    onTimerPauseChange?.(true);

    const timerId = window.setTimeout(() => {
      setIsRevealing(false);
      onTimerPauseChange?.(false);
    }, FLASH_REVEAL_DURATION_MS);

    return () => {
      window.clearTimeout(timerId);
      onTimerPauseChange?.(false);
    };
  }, [onTimerPauseChange]);

  const handleTileTap = (tileNumber: number) => {
    if (isRevealing || resolvedRef.current) return;
    if (solvedNumbers.includes(tileNumber)) return;

    if (tileNumber === nextExpected) {
      const updatedSolved = [...solvedNumbers, tileNumber];
      setSolvedNumbers(updatedSolved);
      if (nextExpected === round.tileCount) {
        resolvedRef.current = true;
        onSuccess();
      } else {
        setNextExpected(nextExpected + 1);
      }
      return;
    }

    // Immediate failure when tapped out of ascending order.
    resolvedRef.current = true;
    onFailure();
  };

  const gridColsClass =
    round.cols === 3
      ? 'grid-cols-3 max-w-[225px] sm:max-w-[270px] gap-2.5 sm:gap-3'
      : 'grid-cols-4 max-w-[250px] sm:max-w-[290px] gap-2 sm:gap-2.5';

  return (
    <div className="flex flex-col items-center">
      {/* Rule Prompt & Phase Status */}
      <div className="mb-3 flex flex-wrap items-center justify-center gap-2 sm:mb-4">
        <span className="inline-flex items-center rounded-full border border-slate-700/80 bg-slate-950/80 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-slate-200 sm:px-4 sm:py-1.5 sm:text-sm">
          {round.prompt}
        </span>

        {isRevealing ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-300">
            <Eye className="h-3.5 w-3.5" />
            Memorize (1.5s)
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full border border-cyan-400/40 bg-cyan-400/15 px-3 py-1 font-mono text-xs font-bold text-cyan-300">
            Next: {nextExpected}
          </span>
        )}
      </div>

      {/* Scattered Tile Grid */}
      <div className={`grid w-full ${gridColsClass}`}>
        {round.slots.map((slot) => {
          if (slot.number === null) {
            return (
              <div
                key={slot.index}
                aria-hidden="true"
                className="aspect-square rounded-2xl border border-slate-900/80 bg-slate-950/35"
              />
            );
          }

          const tileNumber = slot.number;
          const isSolved = solvedNumbers.includes(tileNumber);
          const showFaceUp = isRevealing || isSolved;

          return (
            <button
              key={slot.index}
              type="button"
              disabled={isRevealing || isSolved}
              onClick={() => handleTileTap(tileNumber)}
              aria-label={showFaceUp ? `Tile ${tileNumber}` : 'Hidden memory tile'}
              className={`flex aspect-square items-center justify-center rounded-2xl border font-mono text-2xl font-black transition-all duration-200 sm:text-3xl ${
                isSolved
                  ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-300 shadow-[0_0_14px_rgba(16,185,129,0.25)]'
                  : isRevealing
                    ? 'cursor-default border-cyan-400/60 bg-slate-900 text-cyan-200 shadow-lg shadow-cyan-500/10'
                    : 'cursor-pointer border-slate-700 bg-slate-800/90 text-slate-400 shadow-md hover:border-cyan-400/70 hover:bg-slate-800 active:scale-95'
              }`}
            >
              {showFaceUp ? (
                <span>{tileNumber}</span>
              ) : (
                <HelpCircle className="h-6 w-6 text-slate-500" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
