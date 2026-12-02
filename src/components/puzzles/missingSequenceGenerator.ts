export type SequenceShape = 'CIRCLE' | 'TRIANGLE' | 'SQUARE' | 'DIAMOND';

export type SequenceSlot =
  | { kind: 'number'; value: number }
  | { kind: 'shape'; value: SequenceShape };

export interface SequenceChoice {
  id: string;
  slot: SequenceSlot;
  isCorrect: boolean;
}

export interface MissingSequenceRound {
  prompt: 'COMPLETE THE PATTERN';
  items: (SequenceSlot | null)[];
  missingIndex: number;
  choices: SequenceChoice[];
}

const ALL_SHAPES: readonly SequenceShape[] = ['CIRCLE', 'TRIANGLE', 'SQUARE', 'DIAMOND'];

function randInt(min: number, max: number, rng: () => number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildNumberDistractors(
  answer: number,
  stepHint: number,
  rng: () => number
): number[] {
  const candidates = new Set<number>();
  const offsets = [
    -Math.abs(stepHint || 2),
    Math.abs(stepHint || 2),
    -1,
    1,
    -2,
    2,
    -3,
    3,
    4,
    -4,
    5,
    -5,
  ];

  for (const offset of shuffle(offsets, rng)) {
    const val = answer + offset;
    if (val !== answer && val >= 0) {
      candidates.add(val);
    }
    if (candidates.size >= 3) break;
  }

  let fallback = 1;
  while (candidates.size < 3) {
    const val = answer + fallback;
    if (val !== answer) candidates.add(val);
    fallback++;
  }

  return Array.from(candidates).slice(0, 3);
}

export function generateMissingSequenceRound(
  difficultyLevel: number,
  rng: () => number = Math.random
): MissingSequenceRound {
  const level = Math.min(10, Math.max(1, Math.round(difficultyLevel)));

  // ~25% alternating shape patterns at low/mid levels; numbers dominate higher levels.
  const useShapePattern = rng() < (level <= 4 ? 0.3 : 0.2);

  if (useShapePattern) {
    const shuffledShapes = shuffle(ALL_SHAPES, rng);
    const a = shuffledShapes[0];
    const b = shuffledShapes[1];
    // Alternating A, B, A, B is unambiguous regardless of which slot is hidden.
    const full: SequenceShape[] = [a, b, a, b];
    const missingIndex = level <= 3 ? 3 : randInt(1, 3, rng);
    const answer = full[missingIndex];

    const items: (SequenceSlot | null)[] = full.map((shape, idx) =>
      idx === missingIndex ? null : { kind: 'shape', value: shape }
    );

    const choices: SequenceChoice[] = shuffle(
      ALL_SHAPES.map((shape) => ({
        id: `shape-${shape}`,
        slot: { kind: 'shape', value: shape },
        isCorrect: shape === answer,
      })),
      rng
    );

    return {
      prompt: 'COMPLETE THE PATTERN',
      items,
      missingIndex,
      choices,
    };
  }

  // Number progressions scaled by difficultyLevel
  let values: number[];
  let stepHint = 2;

  if (level <= 3) {
    const start = randInt(1, 9, rng);
    const step = randInt(2, 5, rng);
    stepHint = step;
    values = [start, start + step, start + step * 2, start + step * 3];
  } else if (level <= 6) {
    if (rng() < 0.4) {
      // Geometric x2 (e.g. 3, 6, 12, 24)
      const start = randInt(2, 5, rng);
      values = [start, start * 2, start * 4, start * 8];
      stepHint = start * 2;
    } else {
      const descending = rng() < 0.35;
      const step = randInt(3, 9, rng) * (descending ? -1 : 1);
      stepHint = Math.abs(step);
      const start = descending ? randInt(28, 45, rng) : randInt(2, 18, rng);
      values = [start, start + step, start + step * 2, start + step * 3];
    }
  } else {
    const roll = rng();
    if (roll < 0.34) {
      // Geometric x2 or x3
      const ratio = rng() < 0.65 ? 2 : 3;
      const start = ratio === 3 ? randInt(1, 3, rng) : randInt(3, 7, rng);
      values = [start, start * ratio, start * ratio ** 2, start * ratio ** 3];
      stepHint = start * ratio;
    } else if (roll < 0.68) {
      // Squares progression (e.g. 1, 4, 9, 16 or 4, 9, 16, 25)
      const base = randInt(1, 5, rng);
      values = [base ** 2, (base + 1) ** 2, (base + 2) ** 2, (base + 3) ** 2];
      stepHint = base * 2 + 3;
    } else {
      // Challenging arithmetic step (positive or negative)
      const descending = rng() < 0.45;
      const step = randInt(6, 14, rng) * (descending ? -1 : 1);
      stepHint = Math.abs(step);
      const start = descending ? randInt(48, 72, rng) : randInt(4, 24, rng);
      values = [start, start + step, start + step * 2, start + step * 3];
    }
  }

  const missingIndex = level <= 3 ? 3 : randInt(1, 3, rng);
  const answer = values[missingIndex];
  const distractors = buildNumberDistractors(answer, stepHint, rng);

  const items: (SequenceSlot | null)[] = values.map((val, idx) =>
    idx === missingIndex ? null : { kind: 'number', value: val }
  );

  const rawOptions = [answer, ...distractors];
  const choices: SequenceChoice[] = shuffle(
    rawOptions.map((val) => ({
      id: `num-${val}`,
      slot: { kind: 'number', value: val },
      isCorrect: val === answer,
    })),
    rng
  );

  return {
    prompt: 'COMPLETE THE PATTERN',
    items,
    missingIndex,
    choices,
  };
}
