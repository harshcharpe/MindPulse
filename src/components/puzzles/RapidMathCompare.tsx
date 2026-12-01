import { useRef, useState } from 'react';
import { generateMathCompareRound, type MathCompareRound } from './mathGenerator';
import type { PuzzleProps } from './types';

export function RapidMathCompare({ difficultyLevel, onSuccess, onFailure }: PuzzleProps) {
  const [round] = useState<MathCompareRound>(() => generateMathCompareRound(difficultyLevel));
  const resolvedRef = useRef(false);

  const handlePick = (side: 'LEFT' | 'RIGHT') => {
    if (resolvedRef.current) return;
    resolvedRef.current = true;
    if (side === round.correctSide) {
      onSuccess();
    } else {
      onFailure();
    }
  };

  return (
    <div className="flex flex-col items-center">
      {/* Rule Prompt */}
      <div
        className={`mb-4 inline-flex items-center rounded-full border px-4 py-1 text-xs font-extrabold uppercase tracking-[0.2em] sm:mb-5 sm:py-1.5 sm:text-sm ${
          round.prompt === 'TAP LARGER'
            ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
            : 'border-violet-500/40 bg-violet-500/15 text-violet-200'
        }`}
      >
        {round.prompt}
      </div>

      {/* Side-by-Side Arithmetic Expressions */}
      <div className="grid w-full grid-cols-2 gap-2.5 sm:gap-4">
        <button
          type="button"
          onClick={() => handlePick('LEFT')}
          className="group flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-2xl border border-slate-700/90 bg-slate-950/85 px-2.5 py-5 shadow-lg transition-all hover:border-cyan-400/70 hover:bg-slate-900 active:scale-[0.98] sm:min-h-36 sm:px-4 sm:py-6"
        >
          <span className="font-mono text-xl font-black tracking-tight tabular-nums text-white transition-colors group-hover:text-cyan-300 sm:text-3xl">
            {round.left.label}
          </span>
        </button>

        <button
          type="button"
          onClick={() => handlePick('RIGHT')}
          className="group flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-2xl border border-slate-700/90 bg-slate-950/85 px-2.5 py-5 shadow-lg transition-all hover:border-cyan-400/70 hover:bg-slate-900 active:scale-[0.98] sm:min-h-36 sm:px-4 sm:py-6"
        >
          <span className="font-mono text-xl font-black tracking-tight tabular-nums text-white transition-colors group-hover:text-cyan-300 sm:text-3xl">
            {round.right.label}
          </span>
        </button>
      </div>
    </div>
  );
}
