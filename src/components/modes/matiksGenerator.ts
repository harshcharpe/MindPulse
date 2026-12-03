export type MatiksProblemType =
  | 'ADDITION'
  | 'MULTIPLICATION'
  | 'PERCENTAGE'
  | 'MISSING_OPERAND';

export interface MatiksQuestion {
  type: MatiksProblemType;
  typeLabel: string;
  prompt: string;
  answer: number;
  options: number[];
}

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

function buildOptions(answer: number, rng: () => number): number[] {
  const candidates = new Set<number>([answer]);
  const offsets = shuffle([-10, 10, -4, 4, -3, 3, -2, 2, -1, 1, 6, -6, 12, -12], rng);

  for (const offset of offsets) {
    const val = answer + offset;
    if (val > 0 && val !== answer) {
      candidates.add(val);
    }
    if (candidates.size >= 4) break;
  }

  let fallback = 1;
  while (candidates.size < 4) {
    if (answer + fallback > 0) candidates.add(answer + fallback);
    fallback++;
  }

  return shuffle(Array.from(candidates).slice(0, 4), rng);
}

const CLEAN_PERCENTAGES = [
  { pct: 10, step: 10 },
  { pct: 20, step: 5 },
  { pct: 25, step: 4 },
  { pct: 50, step: 2 },
  { pct: 75, step: 4 },
  { pct: 15, step: 20 },
] as const;

export function generateMatiksQuestion(
  difficulty: number = 1,
  rng: () => number = Math.random
): MatiksQuestion {
  const level = Math.min(10, Math.max(1, Math.round(difficulty)));
  const types: readonly MatiksProblemType[] = [
    'ADDITION',
    'MULTIPLICATION',
    'PERCENTAGE',
    'MISSING_OPERAND',
  ];
  const type = types[Math.floor(rng() * types.length)];

  let prompt = '';
  let answer = 0;
  let typeLabel = '';

  if (type === 'ADDITION') {
    typeLabel = 'Rapid Sum';
    const maxVal = 25 + level * 12;
    const a = randInt(12, maxVal, rng);
    const b = randInt(9, maxVal, rng);
    prompt = `${a} + ${b} = ?`;
    answer = a + b;
  } else if (type === 'MULTIPLICATION') {
    typeLabel = 'Speed Product';
    const maxA = Math.min(22, 9 + level);
    const maxB = Math.min(14, 7 + Math.floor(level / 2));
    const a = randInt(4, maxA, rng);
    const b = randInt(3, maxB, rng);
    prompt = `${a} × ${b} = ?`;
    answer = a * b;
  } else if (type === 'PERCENTAGE') {
    typeLabel = 'Percentage';
    const rule = CLEAN_PERCENTAGES[Math.floor(rng() * CLEAN_PERCENTAGES.length)];
    const mult = randInt(2, Math.min(16, 6 + level), rng);
    const base = rule.step * mult;
    prompt = `${rule.pct}% of ${base} = ?`;
    answer = Math.round((rule.pct * base) / 100);
  } else {
    typeLabel = 'Missing Operand';
    const subRoll = rng();
    if (subRoll < 0.4) {
      const x = randInt(8, 20 + level * 6, rng);
      const b = randInt(11, 25 + level * 5, rng);
      const total = x + b;
      prompt = `? + ${b} = ${total}`;
      answer = x;
    } else if (subRoll < 0.75) {
      const a = randInt(4, 12, rng);
      const x = randInt(4, 9 + Math.floor(level / 2), rng);
      const product = a * x;
      prompt = `${a} × ? = ${product}`;
      answer = x;
    } else {
      const x = randInt(9, 25 + level * 4, rng);
      const result = randInt(12, 30 + level * 5, rng);
      const start = x + result;
      prompt = `${start} - ? = ${result}`;
      answer = x;
    }
  }

  return {
    type,
    typeLabel,
    prompt,
    answer,
    options: buildOptions(answer, rng),
  };
}
