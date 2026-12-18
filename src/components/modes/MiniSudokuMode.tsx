import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eraser,
  Grid3X3,
  Pencil,
  RotateCcw,
  Star,
  Timer,
  Zap,
} from 'lucide-react';
import { createSeededRng } from '../../game/prng';
import { soundEngine } from '../../game/soundEngine';
import {
  computeSudokuStars,
  findSudokuConflicts,
  generateMiniSudokuPuzzle,
  getSudokuParThresholds,
  isSudokuSolved,
  type MiniSudokuPuzzle,
  type SudokuSize,
} from './miniSudokuGenerator';

interface MiniSudokuModeProps {
  solvedCount?: number;
  initialSize?: SudokuSize;
  seed?: string;
  stageLabel?: string;
  onFinishStandalone?: (xpEarned: number) => void;
  onStageComplete?: () => void;
  onExit?: () => void;
}

function formatTimer(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function MiniSudokuMode({
  solvedCount = 0,
  initialSize = 4,
  seed,
  stageLabel,
  onFinishStandalone,
  onStageComplete,
  onExit,
}: MiniSudokuModeProps) {
  const isStageMode = Boolean(onStageComplete);
  const rng = useMemo(() => (seed ? createSeededRng(seed) : Math.random), [seed]);

  const [size, setSize] = useState<SudokuSize>(initialSize);
  const [puzzle, setPuzzle] = useState<MiniSudokuPuzzle>(() =>
    generateMiniSudokuPuzzle(initialSize, rng)
  );
  const [board, setBoard] = useState<number[]>(() => [...puzzle.givens]);
  const [notes, setNotes] = useState<Record<number, number[]>>({});
  const [selectedCell, setSelectedCell] = useState<number | null>(() => {
    const firstEmpty = puzzle.givens.findIndex((v) => v === 0);
    return firstEmpty === -1 ? null : firstEmpty;
  });
  const [notesMode, setNotesMode] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const awardedRef = useRef(false);

  const conflicts = useMemo(
    () => findSudokuConflicts(board, puzzle.size),
    [board, puzzle.size]
  );

  const solved = useMemo(
    () => isSudokuSolved(board, puzzle.size),
    [board, puzzle.size]
  );

  const starsEarned = useMemo(
    () => computeSudokuStars(elapsedMs, puzzle.size),
    [elapsedMs, puzzle.size]
  );

  const par = useMemo(() => getSudokuParThresholds(puzzle.size), [puzzle.size]);

  // Live solve timer
  useEffect(() => {
    if (solved) return;
    let frameId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(250, Math.max(0, now - last));
      last = now;
      setElapsedMs((prev) => prev + dt);
      frameId = window.requestAnimationFrame(step);
    };

    frameId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [solved]);

  // Trigger completion side-effects once when board is validly solved
  useEffect(() => {
    if (!solved || awardedRef.current) return;
    awardedRef.current = true;
    soundEngine.playSuccessChime(5);
    if (isStageMode) {
      onStageComplete?.();
    } else {
      const baseXp = puzzle.size === 4 ? 40 : 75;
      const xp = baseXp + starsEarned * 15;
      onFinishStandalone?.(xp);
    }
  }, [solved, puzzle.size, starsEarned, isStageMode, onStageComplete, onFinishStandalone]);

  const applyDigit = useCallback(
    (digit: number) => {
      if (solved || selectedCell === null) return;
      if (puzzle.givens[selectedCell] !== 0) return;

      if (notesMode) {
        setNotes((prev) => {
          const existing = prev[selectedCell] ?? [];
          const nextCellNotes = existing.includes(digit)
            ? existing.filter((d) => d !== digit)
            : [...existing, digit].sort((a, b) => a - b);
          return { ...prev, [selectedCell]: nextCellNotes };
        });
        return;
      }

      setBoard((prev) => {
        const next = [...prev];
        next[selectedCell] = digit;
        return next;
      });
      setNotes((prev) => {
        if (!prev[selectedCell]) return prev;
        const copy = { ...prev };
        delete copy[selectedCell];
        return copy;
      });

      const nextBoard = [...board];
      nextBoard[selectedCell] = digit;
      if (findSudokuConflicts(nextBoard, puzzle.size).has(selectedCell)) {
        soundEngine.playFailureBuzzer();
      }
    },
    [solved, selectedCell, puzzle.givens, puzzle.size, notesMode, board]
  );

  const clearSelectedCell = useCallback(() => {
    if (solved || selectedCell === null) return;
    if (puzzle.givens[selectedCell] !== 0) return;
    setBoard((prev) => {
      const next = [...prev];
      next[selectedCell] = 0;
      return next;
    });
    setNotes((prev) => {
      if (!prev[selectedCell]) return prev;
      const copy = { ...prev };
      delete copy[selectedCell];
      return copy;
    });
  }, [solved, selectedCell, puzzle.givens]);

  // Keyboard support: digits 1..size, N for notes, Backspace/Delete to clear
  useEffect(() => {
    if (solved) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        setNotesMode((v) => !v);
        return;
      }
      if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        e.preventDefault();
        clearSelectedCell();
        return;
      }
      const digit = Number(e.key);
      if (digit >= 1 && digit <= puzzle.size) {
        e.preventDefault();
        applyDigit(digit);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [solved, puzzle.size, applyDigit, clearSelectedCell]);

  const loadNewSudoku = (nextSize: SudokuSize) => {
    const next = generateMiniSudokuPuzzle(nextSize, Math.random);
    awardedRef.current = false;
    setSize(nextSize);
    setPuzzle(next);
    setBoard([...next.givens]);
    setNotes({});
    setElapsedMs(0);
    const firstEmpty = next.givens.findIndex((v) => v === 0);
    setSelectedCell(firstEmpty === -1 ? null : firstEmpty);
  };

  const selectedRow = selectedCell !== null ? Math.floor(selectedCell / puzzle.size) : -1;
  const selectedCol = selectedCell !== null ? selectedCell % puzzle.size : -1;
  const selectedVal = selectedCell !== null ? board[selectedCell] : 0;
  const xpReward = (puzzle.size === 4 ? 40 : 75) + starsEarned * 15;

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-3 py-2 sm:px-6 sm:py-3">
      <div className="w-full max-w-md">
        {/* Header Bar with Difficulty Selector & Live Solve Timer */}
        <div className="sr-glass mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2 sm:px-4">
          <div className="flex items-center gap-2">
            <Grid3X3 className="sr-accent h-4 w-4" />
            <span className="sr-ink text-xs font-bold uppercase tracking-wider sm:text-sm">
              {stageLabel ?? 'Mini Sudoku'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {!isStageMode && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => loadNewSudoku(4)}
                  className={`cursor-pointer rounded-lg px-2 py-0.5 font-mono text-[11px] font-bold transition-colors ${
                    size === 4
                      ? 'sr-primary-btn'
                      : 'sr-well sr-muted hover:text-[var(--sr-text)]'
                  }`}
                >
                  4×4 Blitz
                </button>
                <button
                  type="button"
                  onClick={() => loadNewSudoku(6)}
                  className={`cursor-pointer rounded-lg px-2 py-0.5 font-mono text-[11px] font-bold transition-colors ${
                    size === 6
                      ? 'sr-primary-btn'
                      : 'sr-well sr-muted hover:text-[var(--sr-text)]'
                  }`}
                >
                  6×6 Standard
                </button>
              </div>
            )}

            <span className="sr-well sr-accent inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-mono text-xs font-bold tabular-nums">
              <Timer className="h-3 w-3" />
              {formatTimer(elapsedMs)}
            </span>
          </div>
        </div>

        {/* Board Card */}
        <div className={`sr-glass rounded-3xl p-3.5 sm:p-5 ${solved ? 'animate-flash-green' : ''}`}>
          {/* Live Par Threshold & Star Pace Pill */}
          <div className="mb-2.5 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-1">
              {[1, 2, 3].map((starIdx) => (
                <Star
                  key={starIdx}
                  className={`h-3.5 w-3.5 ${
                    starIdx <= starsEarned
                      ? 'fill-amber-400 text-amber-400'
                      : 'sr-muted opacity-30'
                  }`}
                />
              ))}
              <span className="sr-muted ml-1 font-mono">
                ★★★ ≤ {par.threeStarsSec}s
              </span>
            </div>
            <span className="sr-muted font-mono">Solved: {solvedCount}</span>
          </div>

          {/* Sudoku Grid */}
          <div
            className="mx-auto grid aspect-square w-full max-w-[285px] overflow-hidden rounded-xl border-2 border-[var(--sr-border-strong)] sm:max-w-[325px]"
            style={{
              gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))`,
            }}
          >
            {board.map((val, idx) => {
              const r = Math.floor(idx / puzzle.size);
              const c = idx % puzzle.size;
              const isGiven = puzzle.givens[idx] !== 0;
              const isSelected = idx === selectedCell;
              const isConflict = conflicts.has(idx);
              const isPeer =
                !isSelected &&
                selectedCell !== null &&
                (r === selectedRow || c === selectedCol);
              const isMatchingDigit =
                !isSelected && selectedVal > 0 && val === selectedVal;

              const rightBoxBorder =
                (c + 1) % puzzle.boxCols === 0 && c + 1 < puzzle.size
                  ? 'border-r-2 border-r-[var(--sr-border-strong)]'
                  : 'border-r border-r-[var(--sr-border)]';
              const bottomBoxBorder =
                (r + 1) % puzzle.boxRows === 0 && r + 1 < puzzle.size
                  ? 'border-b-2 border-b-[var(--sr-border-strong)]'
                  : 'border-b border-b-[var(--sr-border)]';

              const cellNotes = notes[idx] ?? [];

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedCell(idx)}
                  aria-label={`Row ${r + 1} Column ${c + 1}`}
                  className={`relative flex aspect-square cursor-pointer items-center justify-center font-mono transition-colors ${rightBoxBorder} ${bottomBoxBorder} ${
                    isConflict
                      ? 'bg-rose-500/30 text-rose-400 ring-1 ring-inset ring-rose-400/80'
                      : isSelected
                        ? 'bg-cyan-500/25 ring-2 ring-inset ring-cyan-400'
                        : isMatchingDigit
                          ? 'bg-cyan-500/15'
                          : isPeer
                            ? 'bg-white/5'
                            : 'bg-black/15'
                  }`}
                >
                  {val > 0 ? (
                    <span
                      className={`${
                        puzzle.size === 4 ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl'
                      } font-black ${
                        isConflict
                          ? 'text-rose-400'
                          : isGiven
                            ? 'sr-ink'
                            : 'sr-accent'
                      }`}
                    >
                      {val}
                    </span>
                  ) : cellNotes.length > 0 ? (
                    <div
                      className={`grid h-full w-full p-0.5 ${
                        puzzle.size === 4 ? 'grid-cols-2' : 'grid-cols-3'
                      }`}
                    >
                      {Array.from({ length: puzzle.size }, (_, dIdx) => {
                        const d = dIdx + 1;
                        return (
                          <span
                            key={d}
                            className="sr-muted flex items-center justify-center text-[9px] font-bold leading-none sm:text-[10px]"
                          >
                            {cellNotes.includes(d) ? d : ''}
                          </span>
                        );
                      })}
                    </div>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Conflict / Solved Banner */}
          <div className="mt-2.5 flex min-h-6 items-center justify-center text-center text-xs">
            {solved ? (
              <span className="inline-flex items-center gap-1.5 font-bold text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                {starsEarned}★ in {formatTimer(elapsedMs)} · +{xpReward} Brain XP!
              </span>
            ) : conflicts.size > 0 ? (
              <span className="font-semibold text-rose-400">
                Row, column, or box rule conflict!
              </span>
            ) : (
              <span className="sr-muted">
                {notesMode
                  ? 'Pencil Notes ON — tap digits to toggle candidates'
                  : 'Fill every row, column & box without repeats'}
              </span>
            )}
          </div>

          {/* Digit Pad + Pencil Notes / Erase Controls */}
          {!solved ? (
            <>
              <div
                className="mt-2.5 grid gap-1.5 sm:gap-2"
                style={{
                  gridTemplateColumns: `repeat(${puzzle.size}, minmax(0, 1fr))`,
                }}
              >
                {Array.from({ length: puzzle.size }, (_, i) => i + 1).map((digit) => (
                  <button
                    key={digit}
                    type="button"
                    onClick={() => applyDigit(digit)}
                    className="sr-well-interactive sr-ink flex h-11 cursor-pointer items-center justify-center rounded-xl font-mono text-lg font-black transition-all active:scale-95 sm:h-12"
                  >
                    {digit}
                  </button>
                ))}
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setNotesMode((v) => !v)}
                  className={`flex cursor-pointer items-center justify-center gap-1 rounded-xl border py-2 text-[11px] font-bold transition-all sm:text-xs ${
                    notesMode
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300'
                      : 'sr-well-interactive sr-ink'
                  }`}
                >
                  <Pencil className="h-3.5 w-3.5 shrink-0" />
                  <span>Pencil Notes</span>
                </button>

                <button
                  type="button"
                  onClick={clearSelectedCell}
                  className="sr-well-interactive sr-ink flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  Erase
                </button>

                {!isStageMode ? (
                  <button
                    type="button"
                    onClick={() => loadNewSudoku(size)}
                    className="sr-well-interactive sr-accent flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    New
                  </button>
                ) : (
                  <div className="sr-well sr-muted flex items-center justify-center rounded-xl py-2 text-[11px] font-medium">
                    [N] Pencil
                  </div>
                )}
              </div>
            </>
          ) : (
            !isStageMode && (
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => loadNewSudoku(size)}
                  className="sr-primary-btn flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-bold"
                >
                  <Zap className="h-4 w-4" />
                  Next Board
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
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
