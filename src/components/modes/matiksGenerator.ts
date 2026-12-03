export type MatiksProblemType =
  | 'ADDITION'
  | 'SUBTRACTION'
  | 'MULTIPLICATION'
  | 'TWO_DIGIT_MULT'
  | 'PERCENTAGE'
  | 'MISSING_OPERAND'
  | 'SQUARE_ROOT'
  | 'ORDER_OF_OPS';

export interface MatiksQuestion {
  type: MatiksProblemType;
  typeLabel: string;
  tier: number;
  prompt: string;
  answer: number;
}

function randInt(min: number, max: number, rng: () => number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

const CLEAN_PERCENTAGES = [
  { pct: 10, step: 10 },
  { pct: 20, step: 5 },
  { pct: 25, step: 4 },
  { pct: 50, step: 2 },
  { pct: 75, step: 4 },
  { pct: 15, step: 20 },
] as const;

export function computeMatiksTier(solvedCount: number): number {
  return 1 + Math.floor(Math.max(0, solvedCount) / 5);
}

export function getMatiksTierLabel(tier: number): string {
  if (tier <= 1) return 'Tier 1 · Warmup';
  if (tier === 2) return 'Tier 2 · 2-Digit ×';
  if (tier === 3) return 'Tier 3 · √Roots';
  return `Tier ${tier} · Order of Ops`;
}

export function generateMatiksQuestion(
  tierOrSolved: number = 1,
  rng: () => number = Math.random,
  isSolvedCount = false
): MatiksQuestion {
  const tier = isSolvedCount
    ? computeMatiksTier(tierOrSolved)
    : Math.max(1, Math.round(tierOrSolved));

  const availableTypes: MatiksProblemType[] = [
    'ADDITION',
    'SUBTRACTION',
    'MULTIPLICATION',
    'PERCENTAGE',
    'MISSING_OPERAND',
  ];

  if (tier >= 2) {
    availableTypes.push('TWO_DIGIT_MULT');
  }
  if (tier >= 3) {
    availableTypes.push('SQUARE_ROOT');
  }
  if (tier >= 4) {
    availableTypes.push('ORDER_OF_OPS');
  }

  // Bias slightly toward newly unlocked harder types so players experience each tier immediately.
  let type: MatiksProblemType;
  if (tier >= 4 && rng() < 0.35) {
    type = 'ORDER_OF_OPS';
  } else if (tier === 3 && rng() < 0.35) {
    type = 'SQUARE_ROOT';
  } else if (tier === 2 && rng() < 0.35) {
    type = 'TWO_DIGIT_MULT';
  } else {
    type = availableTypes[Math.floor(rng() * availableTypes.length)];
  }

  switch (type) {
    case 'ADDITION': {
      const cap = Math.min(180, 45 + tier * 20);
      const a = randInt(12, cap, rng);
      const b = randInt(11, cap, rng);
      return {
        type,
        typeLabel: 'Addition',
        tier,
        prompt: `${a} + ${b} = ?`,
        answer: a + b,
      };
    }

    case 'SUBTRACTION': {
      const allowNegative = tier >= 2 && rng() < 0.4;
      if (allowNegative) {
        const a = randInt(8, 35, rng);
        const diff = randInt(3, 18 + tier * 3, rng);
        const b = a + diff;
        return {
          type,
          typeLabel: 'Signed Difference',
          tier,
          prompt: `${a} - ${b} = ?`,
          answer: -diff,
        };
      }
      const b = randInt(9, 25 + tier * 8, rng);
      const ans = randInt(8, 35 + tier * 12, rng);
      return {
        type,
        typeLabel: 'Subtraction',
        tier,
        prompt: `${b + ans} - ${b} = ?`,
        answer: ans,
      };
    }

    case 'MULTIPLICATION': {
      const a = randInt(3, Math.min(15, 9 + tier * 2), rng);
      const b = randInt(3, 9, rng);
      return {
        type,
        typeLabel: 'Multiplication',
        tier,
        prompt: `${a} × ${b} = ?`,
        answer: a * b,
      };
    }

    case 'TWO_DIGIT_MULT': {
      const a = randInt(11, Math.min(29, 16 + tier * 2), rng);
      const b = randInt(11, Math.min(19, 12 + tier), rng);
      return {
        type,
        typeLabel: '2-Digit Product',
        tier,
        prompt: `${a} × ${b} = ?`,
        answer: a * b,
      };
    }

    case 'PERCENTAGE': {
      const rule = CLEAN_PERCENTAGES[Math.floor(rng() * CLEAN_PERCENTAGES.length)];
      const mult = randInt(2, Math.min(20, 6 + tier * 2), rng);
      const base = rule.step * mult;
      return {
        type,
        typeLabel: 'Percentage',
        tier,
        prompt: `${rule.pct}% of ${base} = ?`,
        answer: Math.round((rule.pct * base) / 100),
      };
    }

    case 'MISSING_OPERAND': {
      const roll = rng();
      if (roll < 0.4) {
        const x = randInt(8, 25 + tier * 6, rng);
        const b = randInt(11, 30 + tier * 5, rng);
        return {
          type,
          typeLabel: 'Missing Operand',
          tier,
          prompt: `? + ${b} = ${x + b}`,
          answer: x,
        };
      }
      if (roll < 0.75) {
        const a = randInt(4, 12, rng);
        const x = randInt(4, Math.min(16, 8 + tier * 2), rng);
        return {
          type,
          typeLabel: 'Missing Operand',
          tier,
          prompt: `? × ${a} = ${a * x}`,
          answer: x,
        };
      }
      const x = randInt(7, 25 + tier * 5, rng);
      const res = randInt(12, 35 + tier * 6, rng);
      return {
        type,
        typeLabel: 'Missing Operand',
        tier,
        prompt: `${x + res} - ? = ${res}`,
        answer: x,
      };
    }

    case 'SQUARE_ROOT': {
      const root = randInt(4, Math.min(25, 14 + tier * 2), rng);
      if (rng() < 0.65) {
        return {
          type,
          typeLabel: 'Square Root',
          tier,
          prompt: `√${root * root} = ?`,
          answer: root,
        };
      }
      const add = randInt(3, 18, rng);
      return {
        type,
        typeLabel: 'Root + Sum',
        tier,
        prompt: `√${root * root} + ${add} = ?`,
        answer: root + add,
      };
    }

    case 'ORDER_OF_OPS': {
      const roll = rng();
      if (roll < 0.35) {
        const a = randInt(4, 18, rng);
        const b = randInt(3, 9, rng);
        const c = randInt(3, 9, rng);
        return {
          type,
          typeLabel: 'Order of Ops',
          tier,
          prompt: `${a} + ${b} × ${c} = ?`,
          answer: a + b * c,
        };
      }
      if (roll < 0.7) {
        const a = randInt(4, 11, rng);
        const b = randInt(4, 11, rng);
        const c = randInt(3, 16, rng);
        return {
          type,
          typeLabel: 'Order of Ops',
          tier,
          prompt: `${a} × ${b} - ${c} = ?`,
          answer: a * b - c,
        };
      }
      const a = randInt(4, 14, rng);
      const b = randInt(3, 12, rng);
      const c = randInt(2, 8, rng);
      return {
        type,
        typeLabel: 'Order of Ops',
        tier,
        prompt: `(${a} + ${b}) × ${c} = ?`,
        answer: (a + b) * c,
      };
    }
  }
}

export type InputValidationResult = 'EXACT_MATCH' | 'PARTIAL' | 'MISMATCH';

/**
 * Evaluates typed numeric input against the expected integer answer
 * without requiring an Enter keypress.
 */
export function evaluateMatiksInput(
  typedInput: string,
  expectedAnswer: number
): InputValidationResult {
  if (typedInput === '' || typedInput === '-') {
    return 'PARTIAL';
  }
  const expectedStr = String(expectedAnswer);
  if (typedInput === expectedStr) {
    return 'EXACT_MATCH';
  }
  if (typedInput.length >= expectedStr.length) {
    return 'MISMATCH';
  }
  return expectedStr.startsWith(typedInput) ? 'PARTIAL' : 'MISMATCH';
}
