import { useCallback, useEffect, useRef, useState, type TouchEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import {
  generateOppositeArrowRound,
  type ArrowDirection,
  type OppositeArrowRound,
} from './oppositeArrowGenerator';
import type { BasePuzzleProps } from './types';

const SWIPE_THRESHOLD_PX = 26;

function DirectionGlyph({
  direction,
  className,
}: {
  direction: ArrowDirection;
  className?: string;
}) {
  switch (direction) {
    case 'UP':
      return <ArrowUp className={className} />;
    case 'DOWN':
      return <ArrowDown className={className} />;
    case 'LEFT':
      return <ArrowLeft className={className} />;
    case 'RIGHT':
      return <ArrowRight className={className} />;
  }
}

export function OppositeArrow({ difficultyLevel, onSuccess, onFailure }: BasePuzzleProps) {
  const [round] = useState<OppositeArrowRound>(() =>
    generateOppositeArrowRound(difficultyLevel)
  );
  const resolvedRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const submitDirection = useCallback(
    (chosen: ArrowDirection) => {
      if (resolvedRef.current) return;
      resolvedRef.current = true;
      if (chosen === round.expectedDirection) {
        onSuccess();
      } else {
        onFailure();
      }
    },
    [round.expectedDirection, onSuccess, onFailure]
  );

  // Keyboard Arrow support
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const keyMap: Record<string, ArrowDirection | undefined> = {
        ArrowUp: 'UP',
        ArrowDown: 'DOWN',
        ArrowLeft: 'LEFT',
        ArrowRight: 'RIGHT',
      };
      const mapped = keyMap[event.key];
      if (!mapped) return;
      event.preventDefault();
      submitDirection(mapped);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [submitDirection]);

  // Mobile touch swipe support on the central arena
  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.changedTouches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const touch = event.changedTouches[0];
    if (!start || !touch) return;

    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD_PX) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      submitDirection(dx > 0 ? 'RIGHT' : 'LEFT');
    } else {
      submitDirection(dy > 0 ? 'DOWN' : 'UP');
    }
  };

  const buttonClass =
    'sr-well-interactive sr-ink flex h-12 w-full cursor-pointer items-center justify-center rounded-2xl shadow-md transition-all active:scale-95 sm:h-14';

  return (
    <div
      className="flex flex-col items-center touch-none"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Rule Prompt */}
      <div
        className={`sr-well mb-3 inline-flex items-center rounded-full px-4 py-1 text-xs font-extrabold uppercase tracking-[0.16em] sm:mb-4 sm:py-1.5 sm:text-sm ${
          round.prompt === 'TAP OPPOSITE DIRECTION' ? 'sr-accent-2' : 'sr-accent'
        }`}
      >
        {round.prompt}
      </div>

      {/* Central Large Directional Arrow */}
      <div className="sr-well mb-3.5 flex h-24 w-24 items-center justify-center rounded-3xl sm:mb-4 sm:h-28 sm:w-28">
        <DirectionGlyph
          direction={round.direction}
          className={`h-14 w-14 stroke-[2.75] sm:h-16 sm:w-16 ${round.accentClass}`}
        />
      </div>

      {/* Tactile 4-Direction D-Pad */}
      <div className="grid w-full max-w-[240px] grid-cols-3 gap-2 sm:max-w-[270px] sm:gap-2.5">
        <div aria-hidden="true" />
        <button
          type="button"
          onClick={() => submitDirection('UP')}
          aria-label="Up"
          className={buttonClass}
        >
          <ArrowUp className="h-6 w-6 stroke-[2.5]" />
        </button>
        <div aria-hidden="true" />

        <button
          type="button"
          onClick={() => submitDirection('LEFT')}
          aria-label="Left"
          className={buttonClass}
        >
          <ArrowLeft className="h-6 w-6 stroke-[2.5]" />
        </button>
        <button
          type="button"
          onClick={() => submitDirection('DOWN')}
          aria-label="Down"
          className={buttonClass}
        >
          <ArrowDown className="h-6 w-6 stroke-[2.5]" />
        </button>
        <button
          type="button"
          onClick={() => submitDirection('RIGHT')}
          aria-label="Right"
          className={buttonClass}
        >
          <ArrowRight className="h-6 w-6 stroke-[2.5]" />
        </button>
      </div>

      <p className="sr-muted mt-2 hidden text-[11px] sm:block">
        Tap a direction or press keyboard Arrow keys
      </p>
    </div>
  );
}
