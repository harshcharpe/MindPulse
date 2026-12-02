import { useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import {
  generateRuleSwitcherRound,
  type RuleShape,
  type RuleSwitcherRound,
} from './ruleSwitcherGenerator';
import type { BasePuzzleProps } from './types';

function CardShape({ shape, number }: { shape: RuleShape; number: number }) {
  return (
    <div className="relative flex h-28 w-28 items-center justify-center sm:h-32 sm:w-32">
      <svg
        viewBox="0 0 100 100"
        className="sr-accent h-full w-full drop-shadow-[0_0_16px_rgba(34,211,238,0.2)]"
        aria-hidden="true"
      >
        {shape === 'CIRCLE' && (
          <circle
            cx="50"
            cy="50"
            r="42"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeWidth="5"
          />
        )}
        {shape === 'SQUARE' && (
          <rect
            x="11"
            y="11"
            width="78"
            height="78"
            rx="12"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeWidth="5"
          />
        )}
        {shape === 'TRIANGLE' && (
          <path
            d="M50 10L90 85H10L50 10Z"
            fill="currentColor"
            fillOpacity="0.16"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinejoin="round"
          />
        )}
      </svg>
      <span
        className={`sr-ink absolute font-mono text-4xl font-black tabular-nums sm:text-5xl ${
          shape === 'TRIANGLE' ? 'translate-y-2.5' : ''
        }`}
      >
        {number}
      </span>
    </div>
  );
}

export function RuleSwitcher({ difficultyLevel, onSuccess, onFailure }: BasePuzzleProps) {
  const [round] = useState<RuleSwitcherRound>(() =>
    generateRuleSwitcherRound(difficultyLevel)
  );
  const resolvedRef = useRef(false);

  const handleAnswer = (answer: boolean) => {
    if (resolvedRef.current) return;
    resolvedRef.current = true;
    if (answer === round.expectedAnswer) {
      onSuccess();
    } else {
      onFailure();
    }
  };

  return (
    <div className="flex flex-col items-center">
      {/* Rule Prompt */}
      <div
        className={`sr-well mb-3.5 inline-flex items-center rounded-full px-4 py-1 text-xs font-extrabold uppercase tracking-[0.16em] sm:mb-4 sm:py-1.5 sm:text-sm ${
          round.prompt === 'TAP IF EVEN NUMBER' ? 'sr-accent' : 'sr-accent-2'
        }`}
      >
        {round.prompt}
      </div>

      {/* Single Stimulus Card (Number + Shape) */}
      <div className="sr-well my-1 flex w-full max-w-xs items-center justify-center rounded-3xl py-4 sm:my-2 sm:py-6">
        <CardShape shape={round.shape} number={round.number} />
      </div>

      {/* YES / NO Buttons */}
      <div className="mt-4 grid w-full grid-cols-2 gap-3 sm:mt-5 sm:gap-4">
        <button
          type="button"
          onClick={() => handleAnswer(true)}
          className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3.5 text-base font-black uppercase tracking-wider text-slate-950 shadow-lg shadow-emerald-500/25 transition-all hover:bg-emerald-400 active:scale-[0.98] sm:py-4 sm:text-lg"
        >
          <Check className="h-5 w-5 stroke-[2.75]" />
          YES
        </button>

        <button
          type="button"
          onClick={() => handleAnswer(false)}
          className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-rose-500 px-5 py-3.5 text-base font-black uppercase tracking-wider text-white shadow-lg shadow-rose-500/25 transition-all hover:bg-rose-400 active:scale-[0.98] sm:py-4 sm:text-lg"
        >
          <X className="h-5 w-5 stroke-[2.75]" />
          NO
        </button>
      </div>
    </div>
  );
}
