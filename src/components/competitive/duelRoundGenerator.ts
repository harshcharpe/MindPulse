import { createSeededRng } from '../../game/prng';
import {
  computeMatiksTier,
  generateMatiksQuestion,
  type MatiksQuestion,
} from '../modes/matiksGenerator';
import { generateMathCompareRound } from '../puzzles/mathGenerator';
import { generateMissingSequenceRound } from '../puzzles/missingSequenceGenerator';
import { generateOppositeArrowRound, type ArrowDirection } from '../puzzles/oppositeArrowGenerator';
import { generateRuleSwitcherRound } from '../puzzles/ruleSwitcherGenerator';
import { generateStroopRound } from '../puzzles/stroopGenerator';

export type DuelDiscipline = 'REFLEX_RUSH' | 'MATIKS_DUEL';

export interface DuelOption {
  label: string;
  isCorrect: boolean;
  buttonClass?: string;
}

export interface DuelRound {
  badge: string;
  prompt: string;
  stimulus: string;
  stimulusClass?: string;
  options: DuelOption[];
  isHard: boolean;
}

const ARROW_SYMBOL: Record<ArrowDirection, string> = {
  UP: '↑',
  DOWN: '↓',
  LEFT: '←',
  RIGHT: '→',
};

const SHAPE_SYMBOL = {
  CIRCLE: '●',
  TRIANGLE: '▲',
  SQUARE: '■',
  DIAMOND: '◆',
} as const;

export function generateDuelRound(
  roundIndex: number,
  difficulty: number = 4,
  rng: () => number = Math.random
): DuelRound {
  const kind = roundIndex % 5;

  if (kind === 0) {
    const s = generateStroopRound(difficulty, rng);
    return {
      badge: 'COLOR TRAP',
      prompt: s.prompt,
      stimulus: s.wordColor.label,
      stimulusClass: s.inkColor.textClass,
      options: s.buttons.map((b) => ({
        label: b.label,
        isCorrect: b.id === s.correctColorId,
        buttonClass: b.buttonClass,
      })),
      isHard: difficulty >= 6,
    };
  }

  if (kind === 1) {
    const m = generateMathCompareRound(difficulty, rng);
    return {
      badge: 'MATH COMPARE',
      prompt: m.prompt,
      stimulus: `${m.left.label}  vs  ${m.right.label}`,
      options: [
        { label: m.left.label, isCorrect: m.correctSide === 'LEFT' },
        { label: m.right.label, isCorrect: m.correctSide === 'RIGHT' },
      ],
      isHard: true,
    };
  }

  if (kind === 2) {
    const a = generateOppositeArrowRound(difficulty, rng);
    const dirs: readonly ArrowDirection[] = ['UP', 'LEFT', 'DOWN', 'RIGHT'];
    return {
      badge: 'ARROW TRAP',
      prompt: a.prompt,
      stimulus: ARROW_SYMBOL[a.direction],
      options: dirs.map((d) => ({
        label: ARROW_SYMBOL[d],
        isCorrect: d === a.expectedDirection,
      })),
      isHard: a.prompt === 'TAP OPPOSITE DIRECTION',
    };
  }

  if (kind === 3) {
    const seq = generateMissingSequenceRound(difficulty, rng);
    const formatted = seq.items
      .map((slot) => {
        if (!slot) return '?';
        return slot.kind === 'number' ? String(slot.value) : SHAPE_SYMBOL[slot.value];
      })
      .join('  ,  ');
    return {
      badge: 'PATTERN LOCK',
      prompt: seq.prompt,
      stimulus: formatted,
      options: seq.choices.map((c) => ({
        label:
          c.slot.kind === 'number'
            ? String(c.slot.value)
            : SHAPE_SYMBOL[c.slot.value],
        isCorrect: c.isCorrect,
      })),
      isHard: true,
    };
  }

  const rule = generateRuleSwitcherRound(difficulty, rng);
  return {
    badge: 'RULE SWITCH',
    prompt: rule.prompt,
    stimulus: `${SHAPE_SYMBOL[rule.shape]}  ${rule.number}`,
    options: [
      { label: 'YES', isCorrect: rule.expectedAnswer },
      { label: 'NO', isCorrect: !rule.expectedAnswer },
    ],
    isHard: difficulty >= 5,
  };
}

/**
 * Pre-generates an identical sequence of Reflex Rush rounds from a shared seed
 * so Player and AI Bot compete on the exact same puzzles.
 */
export function buildSharedReflexSequence(
  seed: string,
  count: number = 60
): DuelRound[] {
  const rng = createSeededRng(seed);
  return Array.from({ length: count }, (_, idx) => {
    const difficulty = Math.min(10, 1 + Math.floor(idx / 3));
    return generateDuelRound(idx, difficulty, rng);
  });
}

/**
 * Pre-generates an identical sequence of Matiks Duel equations from a shared seed
 * so Player and AI Bot solve the exact same progressive-tier math problems.
 */
export function buildSharedMatiksSequence(
  seed: string,
  count: number = 60
): MatiksQuestion[] {
  const rng = createSeededRng(seed);
  return Array.from({ length: count }, (_, idx) => {
    const tier = computeMatiksTier(idx);
    return generateMatiksQuestion(tier, rng, false);
  });
}
