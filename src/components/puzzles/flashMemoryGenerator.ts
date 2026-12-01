export const FLASH_REVEAL_DURATION_MS = 1500;

export interface FlashMemorySlot {
  index: number;
  /** 1..N for active numbered tiles, null for empty scattered grid spaces. */
  number: number | null;
}

export interface FlashMemoryRound {
  prompt: string;
  tileCount: 4 | 5 | 6;
  cols: 3 | 4;
  rows: 3 | 4;
  slots: FlashMemorySlot[];
}

function shuffleIndices(total: number, rng: () => number): number[] {
  const indices = Array.from({ length: total }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices;
}

export function generateFlashMemoryRound(
  difficultyLevel: number,
  rng: () => number = Math.random
): FlashMemoryRound {
  const level = Math.min(10, Math.max(1, Math.round(difficultyLevel)));
  const tileCount: 4 | 5 | 6 = level <= 3 ? 4 : level <= 7 ? 5 : 6;
  const cols: 3 | 4 = level <= 3 ? 3 : 4;
  const rows: 3 | 4 = level <= 7 ? 3 : 4;
  const totalSlots = cols * rows;

  const chosenIndices = shuffleIndices(totalSlots, rng).slice(0, tileCount);
  const numberBySlot = new Map<number, number>();
  chosenIndices.forEach((slotIndex, orderIdx) => {
    numberBySlot.set(slotIndex, orderIdx + 1);
  });

  const slots: FlashMemorySlot[] = Array.from({ length: totalSlots }, (_, index) => ({
    index,
    number: numberBySlot.get(index) ?? null,
  }));

  return {
    prompt: `TAP IN ORDER (1 → ${tileCount})`,
    tileCount,
    cols,
    rows,
    slots,
  };
}
