import { useRef, useState } from 'react';
import {
  generateMissingSequenceRound,
  type MissingSequenceRound,
  type SequenceChoice,
  type SequenceShape,
  type SequenceSlot,
} from './missingSequenceGenerator';
import type { BasePuzzleProps } from './types';

function ShapeGlyph({ shape, className }: { shape: SequenceShape; className?: string }) {
  switch (shape) {
    case 'CIRCLE':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
        </svg>
      );
    case 'TRIANGLE':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M12 4L21 19H3L12 4Z" />
        </svg>
      );
    case 'SQUARE':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <rect x="4.5" y="4.5" width="15" height="15" rx="2.5" />
        </svg>
      );
    case 'DIAMOND':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          <path d="M12 3L21 12L12 21L3 12L12 3Z" />
        </svg>
      );
  }
}

function SlotContent({ slot }: { slot: SequenceSlot }) {
  if (slot.kind === 'number') {
    return (
      <span className="sr-ink font-mono text-2xl font-black tabular-nums sm:text-3xl">
        {slot.value}
      </span>
    );
  }
  return <ShapeGlyph shape={slot.value} className="sr-accent h-8 w-8 sm:h-9 sm:w-9" />;
}

export function MissingSequence({ difficultyLevel, onSuccess, onFailure }: BasePuzzleProps) {
  const [round] = useState<MissingSequenceRound>(() =>
    generateMissingSequenceRound(difficultyLevel)
  );
  const resolvedRef = useRef(false);

  const handleSelect = (choice: SequenceChoice) => {
    if (resolvedRef.current) return;
    resolvedRef.current = true;
    if (choice.isCorrect) {
      onSuccess();
    } else {
      onFailure();
    }
  };

  return (
    <div className="flex flex-col items-center">
      {/* Rule Prompt */}
      <div className="sr-well sr-ink mb-4 inline-flex items-center rounded-full px-4 py-1 text-xs font-extrabold uppercase tracking-[0.18em] sm:mb-5 sm:py-1.5 sm:text-sm">
        {round.prompt}
      </div>

      {/* 4-Slot Progression Row */}
      <div className="grid w-full grid-cols-4 gap-2 sm:gap-3">
        {round.items.map((item, idx) => {
          const isMissing = item === null;
          return (
            <div
              key={idx}
              className={`flex aspect-square items-center justify-center rounded-2xl border p-2 ${
                isMissing
                  ? 'sr-well sr-accent border-dashed border-[var(--sr-border-strong)]'
                  : 'sr-well'
              }`}
            >
              {isMissing ? (
                <span className="font-mono text-2xl font-black sm:text-3xl">?</span>
              ) : (
                <SlotContent slot={item} />
              )}
            </div>
          );
        })}
      </div>

      {/* 4 Multiple-Choice Answer Tiles */}
      <div className="mt-4 grid w-full grid-cols-4 gap-2 sm:mt-5 sm:gap-3">
        {round.choices.map((choice) => (
          <button
            key={choice.id}
            type="button"
            onClick={() => handleSelect(choice)}
            className="sr-well-interactive flex h-14 cursor-pointer items-center justify-center rounded-2xl px-2 shadow-md transition-all active:scale-95 sm:h-16"
          >
            <SlotContent slot={choice.slot} />
          </button>
        ))}
      </div>
    </div>
  );
}
