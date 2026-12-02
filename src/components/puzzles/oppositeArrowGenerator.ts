export type ArrowDirection = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type ArrowPrompt = 'TAP SAME DIRECTION' | 'TAP OPPOSITE DIRECTION';

export interface OppositeArrowRound {
  direction: ArrowDirection;
  prompt: ArrowPrompt;
  expectedDirection: ArrowDirection;
  accentClass: string;
}

const DIRECTIONS: readonly ArrowDirection[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];

const OPPOSITE_MAP: Record<ArrowDirection, ArrowDirection> = {
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
};

export function getOppositeDirection(direction: ArrowDirection): ArrowDirection {
  return OPPOSITE_MAP[direction];
}

export function generateOppositeArrowRound(
  difficultyLevel: number,
  rng: () => number = Math.random
): OppositeArrowRound {
  const level = Math.min(10, Math.max(1, Math.round(difficultyLevel)));
  const direction = DIRECTIONS[Math.floor(rng() * DIRECTIONS.length)];

  // Slightly higher chance of opposite-direction impulse trap at higher levels.
  const oppositeChance = level >= 5 ? 0.6 : 0.5;
  const isOpposite = rng() < oppositeChance;
  const prompt: ArrowPrompt = isOpposite ? 'TAP OPPOSITE DIRECTION' : 'TAP SAME DIRECTION';
  const expectedDirection = isOpposite ? getOppositeDirection(direction) : direction;

  // At high difficulty, decoy accent hue alternates so players must read the prompt text.
  const accentClass =
    level >= 7 && rng() < 0.5
      ? 'text-amber-400'
      : isOpposite
        ? 'sr-accent-2'
        : 'sr-accent';

  return {
    direction,
    prompt,
    expectedDirection,
    accentClass,
  };
}
