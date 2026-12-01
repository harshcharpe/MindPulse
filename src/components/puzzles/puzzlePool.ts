import { FlashMemory } from './FlashMemory';
import { OddOneOutGrid } from './OddOneOutGrid';
import { RapidMathCompare } from './RapidMathCompare';
import { StroopColorTrap } from './StroopColorTrap';
import type { PuzzleDefinition } from './types';

export const PUZZLE_POOL: readonly PuzzleDefinition[] = [
  {
    id: 'stroop-color-trap',
    name: 'Stroop Color Trap',
    banner: 'COLOR TRAP',
    Component: StroopColorTrap,
  },
  {
    id: 'rapid-math-compare',
    name: 'Rapid Math Compare',
    banner: 'MATH COMPARE',
    Component: RapidMathCompare,
  },
  {
    id: 'odd-one-out-grid',
    name: 'Odd-One-Out Grid',
    banner: 'ODD ONE',
    Component: OddOneOutGrid,
  },
  {
    id: 'flash-memory',
    name: 'Flash Memory',
    banner: 'FLASH MEMORY',
    Component: FlashMemory,
  },
];

/**
 * Selects a random mini-game from the pool without repeating the previous one
 * back-to-back (when the pool has at least 2 entries).
 */
export function selectNextPuzzle(
  pool: readonly PuzzleDefinition[],
  previousPuzzleId: string | null,
  rng: () => number = Math.random
): PuzzleDefinition {
  if (pool.length === 0) {
    throw new Error('PuzzlePoolManager requires at least one registered mini-game.');
  }
  if (pool.length === 1) {
    return pool[0];
  }

  const candidates =
    previousPuzzleId !== null ? pool.filter((item) => item.id !== previousPuzzleId) : pool;
  const source = candidates.length > 0 ? candidates : pool;
  const index = Math.min(source.length - 1, Math.floor(rng() * source.length));
  return source[index];
}
