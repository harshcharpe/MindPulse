import { useRef, useState } from 'react';
import { generateStroopRound, type StroopRound } from './stroopGenerator';
import type { PuzzleProps } from './types';

export function StroopColorTrap({ difficultyLevel, onSuccess, onFailure }: PuzzleProps) {
  const [round] = useState<StroopRound>(() => generateStroopRound(difficultyLevel));
  const resolvedRef = useRef(false);

  const handleSelect = (colorId: string) => {
    if (resolvedRef.current) return;
    resolvedRef.current = true;
    if (colorId === round.correctColorId) {
      onSuccess();
    } else {
      onFailure();
    }
  };

  return (
    <div className="flex flex-col items-center">
      {/* Rule Prompt */}
      <div className="mb-3 inline-flex items-center rounded-full border border-slate-700/80 bg-slate-950/80 px-4 py-1 text-xs font-extrabold uppercase tracking-[0.2em] text-slate-200 sm:mb-4 sm:py-1.5 sm:text-sm">
        {round.prompt}
      </div>

      {/* Conflicting Color Word Stimulus */}
      <div className="my-2 flex min-h-18 w-full items-center justify-center rounded-2xl border border-slate-800 bg-slate-950/80 px-4 py-3.5 sm:my-3 sm:min-h-24 sm:py-5">
        <span
          className={`select-none text-3xl font-black uppercase tracking-widest sm:text-5xl ${round.inkColor.textClass}`}
        >
          {round.wordColor.label}
        </span>
      </div>

      {/* 4 Tactile Color Buttons */}
      <div className="mt-3 grid w-full grid-cols-2 gap-2.5 sm:mt-4 sm:gap-3.5">
        {round.buttons.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => handleSelect(option.id)}
            className={`cursor-pointer rounded-2xl border px-4 py-3.5 text-sm font-black uppercase tracking-wider transition-transform hover:brightness-110 active:scale-[0.97] sm:py-4 sm:text-lg ${option.buttonClass}`}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
