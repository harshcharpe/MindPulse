export const COUNT_FLASHES_DURATION_MS = 1800;

export interface CountFlashesRound {
  prompt: 'HOW MANY FLASHES?';
  flashCount: number;
  pulseDurationMs: number;
  pulseIntervals: Array<readonly [number, number]>;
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

export function generateCountFlashesRound(
  difficultyLevel: number,
  rng: () => number = Math.random
): CountFlashesRound {
  const level = Math.min(10, Math.max(1, Math.round(difficultyLevel)));

  const minFlashes = level <= 3 ? 3 : level <= 7 ? 4 : 5;
  const maxFlashes = level <= 3 ? 4 : level <= 7 ? 6 : 7;
  const flashCount = randInt(minFlashes, maxFlashes, rng);

  // Pulse length tightens as difficulty rises (175ms down to 85ms).
  const pulseDurationMs = Math.round(175 - ((level - 1) / 9) * 90);
  const startPad = 90;
  const endPad = 80;
  const minGapMs = 65;
  const usableSpan = COUNT_FLASHES_DURATION_MS - startPad - endPad;
  const slotSize = usableSpan / flashCount;
  const slack = Math.max(0, slotSize - pulseDurationMs - minGapMs);

  const pulseIntervals: Array<readonly [number, number]> = Array.from(
    { length: flashCount },
    (_, i) => {
      const jitter = level >= 4 ? rng() * slack : slack * 0.5;
      const start = Math.round(startPad + i * slotSize + jitter);
      const end = Math.min(
        COUNT_FLASHES_DURATION_MS - endPad,
        start + pulseDurationMs
      );
      return [start, end] as const;
    }
  );

  // Build 4 distinct numeric options containing flashCount, sorted ascending.
  const optionSet = new Set<number>([flashCount]);
  const offsets = shuffle([-2, -1, 1, 2, 3, -3], rng);
  for (const offset of offsets) {
    const candidate = flashCount + offset;
    if (candidate >= 1 && candidate <= 9) {
      optionSet.add(candidate);
    }
    if (optionSet.size >= 4) break;
  }
  let nextVal = 1;
  while (optionSet.size < 4) {
    optionSet.add(nextVal);
    nextVal++;
  }

  const options = Array.from(optionSet).sort((a, b) => a - b);

  return {
    prompt: 'HOW MANY FLASHES?',
    flashCount,
    pulseDurationMs,
    pulseIntervals,
    options,
  };
}
