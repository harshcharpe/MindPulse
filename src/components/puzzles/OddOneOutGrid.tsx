import { useRef, useState } from 'react';
import {
  generateOddOneOutRound,
  type OddOneOutCell,
  type OddOneOutRound,
  type OddShapeId,
} from './oddOneOutGenerator';
import type { PuzzleProps } from './types';

function GeometricIcon({
  shape,
  useAltShape,
  className,
}: {
  shape: OddShapeId;
  useAltShape: boolean;
  className?: string;
}) {
  switch (shape) {
    case 'ARROW_DART':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          {useAltShape ? (
            <path d="M12 3L21 19H3L12 3Z" />
          ) : (
            <path d="M12 3L21 19L12 15L3 19L12 3Z" />
          )}
        </svg>
      );

    case 'PAC_WEDGE':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          {useAltShape ? (
            <circle cx="12" cy="12" r="8.5" />
          ) : (
            <path d="M12 12L20.5 12A8.5 8.5 0 1 1 12 3.5V12Z" />
          )}
        </svg>
      );

    case 'NOTCHED_SQUARE':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
          {useAltShape ? (
            <rect x="4" y="4" width="16" height="16" rx="2.5" />
          ) : (
            <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H15L20 9V17.5A2.5 2.5 0 0 1 17.5 20H6.5A2.5 2.5 0 0 1 4 17.5V6.5Z" />
          )}
        </svg>
      );

    case 'HEX_CORE':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
          <path
            d="M12 2.5L20 7.25V16.75L12 21.5L4 16.75V7.25L12 2.5Z"
            fill="currentColor"
          />
          {useAltShape ? (
            <rect x="9" y="9" width="6" height="6" rx="1" fill="#020617" />
          ) : (
            <circle cx="12" cy="12" r="3.2" fill="#020617" />
          )}
        </svg>
      );
  }
}

export function OddOneOutGrid({ difficultyLevel, onSuccess, onFailure }: PuzzleProps) {
  const [round] = useState<OddOneOutRound>(() => generateOddOneOutRound(difficultyLevel));
  const resolvedRef = useRef(false);

  const handleCellClick = (cell: OddOneOutCell) => {
    if (resolvedRef.current) return;
    resolvedRef.current = true;
    if (cell.isOdd) {
      onSuccess();
    } else {
      onFailure();
    }
  };

  const gridColsClass =
    round.gridSize === 3
      ? 'grid-cols-3 max-w-[225px] sm:max-w-[270px] gap-2.5 sm:gap-3'
      : round.gridSize === 4
        ? 'grid-cols-4 max-w-[244px] sm:max-w-[285px] gap-2 sm:gap-2.5'
        : 'grid-cols-5 max-w-[255px] sm:max-w-[295px] gap-1.5 sm:gap-2';

  const iconSizeClass =
    round.gridSize === 3
      ? 'h-9 w-9 sm:h-11 sm:w-11'
      : round.gridSize === 4
        ? 'h-7 w-7 sm:h-9 sm:w-9'
        : 'h-6 w-6 sm:h-7 sm:w-7';

  return (
    <div className="flex flex-col items-center">
      {/* Rule Prompt */}
      <div className="mb-3.5 inline-flex items-center rounded-full border border-slate-700/80 bg-slate-950/80 px-4 py-1 text-xs font-extrabold uppercase tracking-[0.2em] text-slate-200 sm:mb-4 sm:py-1.5 sm:text-sm">
        {round.prompt}
      </div>

      {/* Geometric SVG Grid */}
      <div className={`grid w-full ${gridColsClass}`}>
        {round.cells.map((cell) => (
          <button
            key={cell.index}
            type="button"
            onClick={() => handleCellClick(cell)}
            aria-label={`Grid item ${cell.index + 1}`}
            className="flex aspect-square cursor-pointer items-center justify-center rounded-xl border border-slate-800 bg-slate-950/85 p-1.5 shadow-md transition-all hover:border-cyan-400/60 hover:bg-slate-900 active:scale-95 sm:rounded-2xl sm:p-2"
          >
            <div
              className={`flex items-center justify-center ${round.colorClass}`}
              style={{
                transform: `rotate(${cell.rotationDeg}deg)`,
                opacity: cell.opacity,
              }}
            >
              <GeometricIcon
                shape={cell.shape}
                useAltShape={cell.useAltShape}
                className={iconSizeClass}
              />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
