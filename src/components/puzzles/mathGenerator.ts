export interface MathExpression {
  label: string;
  value: number;
}

export type MathComparePrompt = 'TAP LARGER' | 'TAP SMALLER';

export interface MathCompareRound {
  prompt: MathComparePrompt;
  left: MathExpression;
  right: MathExpression;
  correctSide: 'LEFT' | 'RIGHT';
}

function randInt(min: number, max: number, rng: () => number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function buildExpressionForLevel(level: number, rng: () => number): MathExpression {
  if (level <= 2) {
    if (rng() < 0.65) {
      const a = randInt(2, 14, rng);
      const b = randInt(2, 12, rng);
      return { label: `${a} + ${b}`, value: a + b };
    }
    const b = randInt(2, 9, rng);
    const result = randInt(2, 14, rng);
    const a = b + result;
    return { label: `${a} - ${b}`, value: result };
  }

  if (level <= 4) {
    const roll = rng();
    if (roll < 0.4) {
      const a = randInt(2, 9, rng);
      const b = randInt(2, 9, rng);
      return { label: `${a} × ${b}`, value: a * b };
    }
    if (roll < 0.72) {
      const a = randInt(8, 28, rng);
      const b = randInt(5, 22, rng);
      return { label: `${a} + ${b}`, value: a + b };
    }
    const b = randInt(4, 18, rng);
    const result = randInt(6, 32, rng);
    return { label: `${b + result} - ${b}`, value: result };
  }

  if (level <= 6) {
    const roll = rng();
    if (roll < 0.45) {
      const a = randInt(3, 12, rng);
      const b = randInt(3, 10, rng);
      return { label: `${a} × ${b}`, value: a * b };
    }
    if (roll < 0.75) {
      const a = randInt(14, 52, rng);
      const b = randInt(11, 39, rng);
      return { label: `${a} + ${b}`, value: a + b };
    }
    const b = randInt(12, 34, rng);
    const result = randInt(12, 58, rng);
    return { label: `${b + result} - ${b}`, value: result };
  }

  if (level <= 8) {
    const roll = rng();
    if (roll < 0.4) {
      const a = randInt(6, 15, rng);
      const b = randInt(4, 11, rng);
      return { label: `${a} × ${b}`, value: a * b };
    }
    if (roll < 0.65) {
      const a = randInt(4, 9, rng);
      const b = randInt(4, 9, rng);
      const c = randInt(3, 15, rng);
      if (rng() < 0.5) {
        return { label: `(${a} × ${b}) + ${c}`, value: a * b + c };
      }
      return { label: `(${a} × ${b}) - ${c}`, value: a * b - c };
    }
    if (roll < 0.85) {
      const a = randInt(24, 78, rng);
      const b = randInt(17, 56, rng);
      return { label: `${a} + ${b}`, value: a + b };
    }
    const b = randInt(18, 49, rng);
    const result = randInt(24, 88, rng);
    return { label: `${b + result} - ${b}`, value: result };
  }

  // Levels 9-10
  const roll = rng();
  if (roll < 0.42) {
    const a = randInt(11, 18, rng);
    const b = randInt(5, 12, rng);
    return { label: `${a} × ${b}`, value: a * b };
  }
  if (roll < 0.72) {
    const a = randInt(5, 12, rng);
    const b = randInt(5, 11, rng);
    const c = randInt(4, 24, rng);
    if (rng() < 0.5) {
      return { label: `(${a} × ${b}) + ${c}`, value: a * b + c };
    }
    return { label: `(${a} × ${b}) - ${c}`, value: a * b - c };
  }
  if (roll < 0.88) {
    const a = randInt(34, 98, rng);
    const b = randInt(27, 79, rng);
    return { label: `${a} + ${b}`, value: a + b };
  }
  const b = randInt(23, 68, rng);
  const result = randInt(32, 115, rng);
  return { label: `${b + result} - ${b}`, value: result };
}

function synthesizeNearExpression(
  targetValue: number,
  level: number,
  maxDelta: number,
  rng: () => number
): MathExpression {
  const sign = targetValue > maxDelta + 3 && rng() < 0.5 ? -1 : 1;
  const delta = randInt(1, maxDelta, rng);
  const desired = Math.max(2, targetValue + sign * delta);

  const splitMin = level <= 2 ? 1 : Math.max(2, Math.floor(desired * 0.25));
  const splitMax = Math.max(splitMin, Math.floor(desired * 0.65));

  if (rng() < 0.5 && desired >= 6) {
    const b = randInt(splitMin, splitMax, rng);
    const a = desired - b;
    return { label: `${a} + ${b}`, value: desired };
  }

  const b = randInt(level <= 2 ? 2 : 6, level <= 4 ? 18 : 35, rng);
  return { label: `${desired + b} - ${b}`, value: desired };
}

export function generateMathCompareRound(
  difficultyLevel: number,
  rng: () => number = Math.random
): MathCompareRound {
  const level = Math.min(10, Math.max(1, Math.round(difficultyLevel)));
  const maxDelta = level <= 2 ? 10 : level <= 4 ? 7 : level <= 6 ? 5 : level <= 8 ? 4 : 3;
  const minDelta = level <= 2 ? 2 : 1;

  const left = buildExpressionForLevel(level, rng);
  let right: MathExpression | null = null;

  for (let attempt = 0; attempt < 40; attempt++) {
    const candidate = buildExpressionForLevel(level, rng);
    const diff = Math.abs(candidate.value - left.value);
    if (diff >= minDelta && diff <= maxDelta && candidate.label !== left.label) {
      right = candidate;
      break;
    }
  }

  if (right === null) {
    right = synthesizeNearExpression(left.value, level, maxDelta, rng);
  }

  const prompt: MathComparePrompt = rng() < 0.5 ? 'TAP LARGER' : 'TAP SMALLER';
  const leftIsLarger = left.value > right.value;
  const correctSide: 'LEFT' | 'RIGHT' =
    prompt === 'TAP LARGER'
      ? leftIsLarger
        ? 'LEFT'
        : 'RIGHT'
      : leftIsLarger
        ? 'RIGHT'
        : 'LEFT';

  return {
    prompt,
    left,
    right,
    correctSide,
  };
}
