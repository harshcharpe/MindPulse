export type RuleShape = 'CIRCLE' | 'TRIANGLE' | 'SQUARE';

export type RulePrompt = 'TAP IF EVEN NUMBER' | 'TAP IF CIRCLE';

export interface RuleSwitcherRound {
  prompt: RulePrompt;
  number: number;
  shape: RuleShape;
  expectedAnswer: boolean;
}

const SHAPES: readonly RuleShape[] = ['CIRCLE', 'TRIANGLE', 'SQUARE'];
const NON_CIRCLE_SHAPES: readonly RuleShape[] = ['TRIANGLE', 'SQUARE'];
const EVEN_NUMBERS = [2, 4, 6, 8] as const;
const ODD_NUMBERS = [1, 3, 5, 7, 9] as const;

function pick<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)];
}

export function generateRuleSwitcherRound(
  difficultyLevel: number,
  rng: () => number = Math.random
): RuleSwitcherRound {
  const level = Math.min(10, Math.max(1, Math.round(difficultyLevel)));
  const prompt: RulePrompt = rng() < 0.5 ? 'TAP IF EVEN NUMBER' : 'TAP IF CIRCLE';

  // At higher levels, bias toward cross-dimension lures (e.g. odd + circle, or even + triangle/square).
  const useConflictLure = level >= 4 && rng() < 0.7;

  let number: number;
  let shape: RuleShape;

  if (useConflictLure) {
    const wantYes = rng() < 0.5;
    if (prompt === 'TAP IF EVEN NUMBER') {
      number = wantYes ? pick(EVEN_NUMBERS, rng) : pick(ODD_NUMBERS, rng);
      shape = wantYes ? pick(NON_CIRCLE_SHAPES, rng) : 'CIRCLE';
    } else {
      shape = wantYes ? 'CIRCLE' : pick(NON_CIRCLE_SHAPES, rng);
      number = wantYes ? pick(ODD_NUMBERS, rng) : pick(EVEN_NUMBERS, rng);
    }
  } else {
    number = 1 + Math.floor(rng() * 9);
    shape = rng() < 0.45 ? 'CIRCLE' : pick(SHAPES, rng);
  }

  const expectedAnswer =
    prompt === 'TAP IF EVEN NUMBER' ? number % 2 === 0 : shape === 'CIRCLE';

  return {
    prompt,
    number,
    shape,
    expectedAnswer,
  };
}
