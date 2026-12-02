import { CountTheFlashes } from './CountTheFlashes';
import { FlashMemory } from './FlashMemory';
import { MissingSequence } from './MissingSequence';
import { OddOneOutGrid } from './OddOneOutGrid';
import { OppositeArrow } from './OppositeArrow';
import { RapidMathCompare } from './RapidMathCompare';
import { RuleSwitcher } from './RuleSwitcher';
import { StroopColorTrap } from './StroopColorTrap';
import type { PuzzleDefinition } from './types';

export const PUZZLE_POOL: readonly PuzzleDefinition[] = [
  {
    id: 'stroop-color-trap',
    name: 'Stroop Color Trap',
    banner: 'COLOR TRAP',
    category: 'impulse',
    Component: StroopColorTrap,
  },
  {
    id: 'rapid-math-compare',
    name: 'Rapid Math Compare',
    banner: 'MATH COMPARE',
    category: 'logic',
    Component: RapidMathCompare,
  },
  {
    id: 'odd-one-out-grid',
    name: 'Odd-One-Out Grid',
    banner: 'ODD ONE',
    category: 'visual',
    Component: OddOneOutGrid,
  },
  {
    id: 'flash-memory',
    name: 'Flash Memory',
    banner: 'FLASH MEMORY',
    category: 'memory',
    Component: FlashMemory,
  },
  {
    id: 'opposite-arrow',
    name: 'Opposite Arrow',
    banner: 'ARROW TRAP',
    category: 'impulse',
    Component: OppositeArrow,
  },
  {
    id: 'missing-sequence',
    name: 'Missing Sequence',
    banner: 'PATTERN LOCK',
    category: 'logic',
    Component: MissingSequence,
  },
  {
    id: 'rule-switcher',
    name: 'Rule Switcher',
    banner: 'RULE SWITCH',
    category: 'visual',
    Component: RuleSwitcher,
  },
  {
    id: 'count-the-flashes',
    name: 'Count the Flashes',
    banner: 'COUNT FLASH',
    category: 'memory',
    Component: CountTheFlashes,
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
