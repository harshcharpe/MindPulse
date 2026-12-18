import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { CheckCircle2, RotateCcw, Route, Undo2, Zap } from 'lucide-react';
import { createSeededRng } from '../../game/prng';
import { soundEngine } from '../../game/soundEngine';
import {
  generateZipPathPuzzle,
  hasWallBetween,
  isAdjacentCell,
  type ZipGridSize,
  type ZipPathPuzzle,
} from './zipPathGenerator';

interface ZipPathModeProps {
  solvedCount?: number;
  initialSize?: ZipGridSize;
  seed?: string;
  stageLabel?: string;
  onFinishStandalone?: (xpEarned: number) => void;
  onStageComplete?: () => void;
  onExit?: () => void;
}

export function ZipPathMode({
  solvedCount = 0,
  initialSize = 5,
  seed,
  stageLabel,
  onFinishStandalone,
  onStageComplete,
  onExit,
}: ZipPathModeProps) {
  const isStageMode = Boolean(onStageComplete);
  const rng = useMemo(() => (seed ? createSeededRng(seed) : Math.random), [seed]);

  const [gridSize, setGridSize] = useState<ZipGridSize>(initialSize);
  const [puzzle, setPuzzle] = useState<ZipPathPuzzle>(() =>
    generateZipPathPuzzle(initialSize, rng)
  );
  const [path, setPath] = useState<number[]>(() => [puzzle.startCell]);
  const [isDragging, setIsDragging] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const awardedRef = useRef(false);

  const visitedCheckpointMax = useMemo(() => {
    let maxCp = 0;
    for (const cell of path) {
      const cp = puzzle.checkpoints[cell];
      if (cp && cp > maxCp) maxCp = cp;
    }
    return maxCp;
  }, [path, puzzle.checkpoints]);

  const solved =
    path.length === puzzle.totalCells &&
    visitedCheckpointMax === puzzle.checkpointCount;

  const fillPercent = Math.round((path.length / puzzle.totalCells) * 100);
  const nextExpectedCheckpoint = Math.min(
    puzzle.checkpointCount,
    visitedCheckpointMax + 1
  );

  // Trigger completion side-effects once when 1 -> N connected and 100% grid cells visited
  useEffect(() => {
    if (!solved || awardedRef.current) return;
    awardedRef.current = true;
    soundEngine.playSuccessChime(4);
    if (isStageMode) {
      onStageComplete?.();
    } else {
      const xp = gridSize === 4 ? 45 : gridSize === 5 ? 65 : 90;
      onFinishStandalone?.(xp);
    }
  }, [solved, isStageMode, gridSize, onStageComplete, onFinishStandalone]);

  const stepOntoCell = useCallback(
    (targetCell: number, isTap: boolean) => {
      if (solved) return;

      setPath((prev) => {
        const existingIdx = prev.indexOf(targetCell);
        if (existingIdx !== -1) {
          // Dragging backward onto the previous cell cleanly undoes 1 step.
          if (prev.length >= 2 && existingIdx === prev.length - 2) {
            setHint(null);
            return prev.slice(0, -1);
          }
          // Tapping any numbered node on the path resets the path back to that node.
          if (isTap && puzzle.checkpoints[targetCell] !== undefined && existingIdx < prev.length - 1) {
            setHint(null);
            return prev.slice(0, existingIdx + 1);
          }
          if (isTap && existingIdx < prev.length - 1) {
            setHint(null);
            return prev.slice(0, existingIdx + 1);
          }
          return prev;
        }

        const head = prev[prev.length - 1];
        if (!isAdjacentCell(head, targetCell, puzzle.size)) {
          return prev;
        }

        if (hasWallBetween(puzzle.wallEdges, head, targetCell)) {
          setHint('Blocked by wall barrier');
          return prev;
        }

        let currentMaxCp = 0;
        for (const c of prev) {
          const cp = puzzle.checkpoints[c];
          if (cp && cp > currentMaxCp) currentMaxCp = cp;
        }
        const targetCp = puzzle.checkpoints[targetCell];
        if (targetCp !== undefined && targetCp !== currentMaxCp + 1) {
          setHint(`Connect node ${currentMaxCp + 1} before ${targetCp}`);
          soundEngine.playFailureBuzzer();
          return prev;
        }

        const nextPath = [...prev, targetCell];
        if (
          targetCp === puzzle.checkpointCount &&
          nextPath.length < puzzle.totalCells
        ) {
          setHint(`Cover 100% of cells (${puzzle.totalCells - nextPath.length} remaining)`);
        } else {
          setHint(null);
        }
        return nextPath;
      });
    },
    [solved, puzzle]
  );

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDragging || solved) return;
    const el = document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null;
    const cellAttr = el?.closest<HTMLElement>('[data-zip-cell]')?.dataset.zipCell;
    if (cellAttr === undefined) return;
    const cellIndex = Number(cellAttr);
    if (!Number.isNaN(cellIndex)) {
      stepOntoCell(cellIndex, false);
    }
  };

  useEffect(() => {
    const stopDrag = () => setIsDragging(false);
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);
    return () => {
      window.removeEventListener('pointerup', stopDrag);
      window.removeEventListener('pointercancel', stopDrag);
    };
  }, []);

  const loadNewPuzzle = (size: ZipGridSize) => {
    const next = generateZipPathPuzzle(size, Math.random);
    awardedRef.current = false;
    setGridSize(size);
    setPuzzle(next);
    setPath([next.startCell]);
    setHint(null);
  };

  const handleResetPath = () => {
    if (solved) return;
    setPath([puzzle.startCell]);
    setHint(null);
  };

  const handleUndo = () => {
    if (solved || path.length <= 1) return;
    setPath((prev) => prev.slice(0, -1));
    setHint(null);
  };

  // Compute SVG polyline coordinates in normalized 0..size*100 viewBox
  const polylinePoints = path
    .map((cell) => {
      const r = Math.floor(cell / puzzle.size);
      const c = cell % puzzle.size;
      return `${c * 100 + 50},${r * 100 + 50}`;
    })
    .join(' ');

  // Convert wall edge keys into SVG barrier line segments in 0..size*100 viewBox
  const wallLines = useMemo(() => {
    return puzzle.wallEdges.map((edge) => {
      const [aStr, bStr] = edge.split('-');
      const a = Number(aStr);
      const b = Number(bStr);
      const r1 = Math.floor(a / puzzle.size);
      const c1 = a % puzzle.size;
      const r2 = Math.floor(b / puzzle.size);
      const c2 = b % puzzle.size;

      // Vertical wall between horizontally adjacent cells
      if (r1 === r2) {
        const x = Math.max(c1, c2) * 100;
        const y1 = r1 * 100 + 8;
        const y2 = (r1 + 1) * 100 - 8;
        return { key: edge, x1: x, y1, x2: x, y2 };
      }

      // Horizontal wall between vertically adjacent cells
      const y = Math.max(r1, r2) * 100;
      const x1 = c1 * 100 + 8;
      const x2 = (c1 + 1) * 100 - 8;
      return { key: edge, x1, y1: y, x2, y2: y };
    });
  }, [puzzle.wallEdges, puzzle.size]);

  const xpReward = gridSize === 4 ? 45 : gridSize === 5 ? 65 : 90;
  const availableSizes: readonly ZipGridSize[] = [5, 6];

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-3 py-2 sm:px-6 sm:py-4">
      <div className="w-full max-w-md">
        {/* Header Bar */}
        <div className="sr-glass mb-3 flex items-center justify-between rounded-2xl px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Route className="sr-accent h-4 w-4" />
            <span className="sr-ink text-xs font-bold uppercase tracking-wider sm:text-sm">
              {stageLabel ?? 'Zip Path'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {!isStageMode && (
              <div className="flex items-center gap-1">
                {availableSizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => loadNewPuzzle(sz)}
                    className={`cursor-pointer rounded-lg px-2.5 py-0.5 font-mono text-xs font-bold transition-colors ${
                      gridSize === sz
                        ? 'sr-primary-btn'
                        : 'sr-well sr-muted hover:text-[var(--sr-text)]'
                    }`}
                  >
                    {sz}×{sz}
                  </button>
                ))}
              </div>
            )}
            <span className="sr-muted font-mono text-xs tabular-nums">
              {path.length}/{puzzle.totalCells}
            </span>
          </div>
        </div>

        {/* Main Puzzle Card */}
        <div className={`sr-glass rounded-3xl p-4 sm:p-5 ${solved ? 'animate-flash-green' : ''}`}>
          {/* % Grid Filled Progress Pill & Next Node Pill above the board */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-bold ${
                solved
                  ? 'bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-400/40'
                  : 'sr-well sr-accent'
              }`}
            >
              {fillPercent}% Grid Filled
            </span>

            <span className="sr-well sr-ink rounded-full px-3 py-1 font-mono text-xs font-bold">
              {solved
                ? `1 → ${puzzle.checkpointCount} Complete`
                : `Next Node: #${nextExpectedCheckpoint} / ${puzzle.checkpointCount}`}
            </span>
          </div>

          {/* Interactive Grid with Glowing SVG Path + Wall Barriers */}
          <div
            onPointerMove={handlePointerMove}
            className="sr-well relative mx-auto aspect-square w-full max-w-[300px] touch-none select-none rounded-2xl p-2 sm:max-w-[335px]"
          >
            {/* Glowing Continuous Path & Wall Barriers SVG Overlay */}
            <svg
              viewBox={`0 0 ${puzzle.size * 100} ${puzzle.size * 100}`}
              className="pointer-events-none absolute inset-2 z-20 h-[calc(100%-1rem)] w-[calc(100%-1rem)]"
              aria-hidden="true"
            >
              {path.length > 1 && (
                <>
                  <polyline
                    points={polylinePoints}
                    fill="none"
                    stroke={solved ? '#34d399' : 'var(--sr-accent)'}
                    strokeWidth="28"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeOpacity="0.28"
                  />
                  <polyline
                    points={polylinePoints}
                    fill="none"
                    stroke={solved ? '#34d399' : 'var(--sr-accent)'}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeOpacity="0.85"
                  />
                </>
              )}

              {/* Wall Barriers between cells */}
              {wallLines.map((w) => (
                <line
                  key={w.key}
                  x1={w.x1}
                  y1={w.y1}
                  x2={w.x2}
                  y2={w.y2}
                  stroke="#f43f5e"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
              ))}
            </svg>

            <div
              className="relative z-10 grid h-full w-full gap-1"
              style={{
                gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))`,
              }}
            >
              {Array.from({ length: puzzle.totalCells }, (_, cell) => {
                const pathIdx = path.indexOf(cell);
                const inPath = pathIdx !== -1;
                const isHead = pathIdx === path.length - 1;
                const checkpoint = puzzle.checkpoints[cell];

                return (
                  <button
                    key={cell}
                    type="button"
                    data-zip-cell={cell}
                    onPointerDown={() => {
                      setIsDragging(true);
                      stepOntoCell(cell, true);
                    }}
                    aria-label={
                      checkpoint ? `Node ${checkpoint}` : `Grid cell ${cell + 1}`
                    }
                    className={`flex cursor-pointer items-center justify-center rounded-xl border text-sm font-black transition-all ${
                      isHead
                        ? 'border-cyan-300 bg-cyan-400/25 shadow-[0_0_16px_rgba(34,211,238,0.5)]'
                        : inPath
                          ? 'border-cyan-400/45 bg-cyan-500/15'
                          : 'border-[var(--sr-border)] bg-black/15 hover:border-[var(--sr-border-strong)]'
                    }`}
                  >
                    {checkpoint !== undefined ? (
                      <span
                        className={`relative z-30 flex h-7 w-7 items-center justify-center rounded-full font-mono text-xs font-black shadow-md sm:h-8 sm:w-8 sm:text-sm ${
                          inPath
                            ? 'bg-emerald-400 text-slate-950'
                            : 'sr-primary-btn'
                        }`}
                      >
                        {checkpoint}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Feedback / Solved Banner */}
          <div className="mt-3 flex min-h-7 items-center justify-center text-center text-xs">
            {solved ? (
              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                100% Grid Solved! +{xpReward} Brain XP (Total: {solvedCount + 1})
              </span>
            ) : hint ? (
              <span className="font-semibold text-rose-400">{hint}</span>
            ) : (
              <span className="sr-muted">
                Drag from node 1 through every cell · Tap any node to reset to it
              </span>
            )}
          </div>

          {/* Controls */}
          <div className="mt-3 flex items-center justify-between gap-2">
            {!solved ? (
              <>
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={path.length <= 1}
                  className="sr-well-interactive sr-ink flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  Undo
                </button>
                <button
                  type="button"
                  onClick={handleResetPath}
                  disabled={path.length <= 1}
                  className="sr-well-interactive sr-ink flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
                {!isStageMode && (
                  <button
                    type="button"
                    onClick={() => loadNewPuzzle(gridSize)}
                    className="sr-well-interactive sr-accent flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    New Grid
                  </button>
                )}
              </>
            ) : (
              !isStageMode && (
                <>
                  <button
                    type="button"
                    onClick={() => loadNewPuzzle(gridSize)}
                    className="sr-primary-btn flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-bold"
                  >
                    Next Puzzle
                  </button>
                  {onExit && (
                    <button
                      type="button"
                      onClick={onExit}
                      className="sr-well-interactive sr-ink flex-1 cursor-pointer rounded-xl py-2.5 text-sm font-semibold"
                    >
                      Back to Hub
                    </button>
                  )}
                </>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
