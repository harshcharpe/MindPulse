export type SudokuSize = 4 | 6;

export interface MiniSudokuPuzzle {
  size: SudokuSize;
  boxRows: number;
  boxCols: number;
  /** 0 represents an empty editable cell; 1..size represents a fixed given clue. */
  givens: number[];
  solution: number[];
}

const BASE_4X4: readonly number[] = [
  1, 2, 3, 4,
  3, 4, 1, 2,
  2, 1, 4, 3,
  4, 3, 2, 1,
];

const BASE_6X6: readonly number[] = [
  1, 2, 3, 4, 5, 6,
  4, 5, 6, 1, 2, 3,
  2, 3, 1, 5, 6, 4,
  5, 6, 4, 2, 3, 1,
  3, 1, 2, 6, 4, 5,
  6, 4, 5, 3, 1, 2,
];

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getBoxDimensions(size: SudokuSize): { boxRows: number; boxCols: number } {
  return size === 4 ? { boxRows: 2, boxCols: 2 } : { boxRows: 2, boxCols: 3 };
}

export interface SudokuParThresholds {
  threeStarsSec: number;
  twoStarsSec: number;
}

export function getSudokuParThresholds(size: SudokuSize): SudokuParThresholds {
  return size === 4
    ? { threeStarsSec: 25, twoStarsSec: 45 }
    : { threeStarsSec: 75, twoStarsSec: 120 };
}

export function computeSudokuStars(elapsedMs: number, size: SudokuSize): 1 | 2 | 3 {
  const sec = elapsedMs / 1000;
  const par = getSudokuParThresholds(size);
  if (sec <= par.threeStarsSec) return 3;
  if (sec <= par.twoStarsSec) return 2;
  return 1;
}

export function findSudokuConflicts(board: readonly number[], size: SudokuSize): Set<number> {
  const conflicts = new Set<number>();
  const { boxRows, boxCols } = getBoxDimensions(size);

  // Check rows & columns
  for (let i = 0; i < size; i++) {
    const rowMap = new Map<number, number[]>();
    const colMap = new Map<number, number[]>();

    for (let j = 0; j < size; j++) {
      const rIdx = i * size + j;
      const rVal = board[rIdx];
      if (rVal > 0) {
        const list = rowMap.get(rVal) ?? [];
        list.push(rIdx);
        rowMap.set(rVal, list);
      }

      const cIdx = j * size + i;
      const cVal = board[cIdx];
      if (cVal > 0) {
        const list = colMap.get(cVal) ?? [];
        list.push(cIdx);
        colMap.set(cVal, list);
      }
    }

    for (const indices of rowMap.values()) {
      if (indices.length > 1) indices.forEach((idx) => conflicts.add(idx));
    }
    for (const indices of colMap.values()) {
      if (indices.length > 1) indices.forEach((idx) => conflicts.add(idx));
    }
  }

  // Check sub-boxes
  for (let br = 0; br < size; br += boxRows) {
    for (let bc = 0; bc < size; bc += boxCols) {
      const boxMap = new Map<number, number[]>();
      for (let dr = 0; dr < boxRows; dr++) {
        for (let dc = 0; dc < boxCols; dc++) {
          const idx = (br + dr) * size + (bc + dc);
          const val = board[idx];
          if (val > 0) {
            const list = boxMap.get(val) ?? [];
            list.push(idx);
            boxMap.set(val, list);
          }
        }
      }
      for (const indices of boxMap.values()) {
        if (indices.length > 1) indices.forEach((idx) => conflicts.add(idx));
      }
    }
  }

  return conflicts;
}

function isPlacementValid(
  board: readonly number[],
  index: number,
  digit: number,
  size: SudokuSize
): boolean {
  const r = Math.floor(index / size);
  const c = index % size;
  const { boxRows, boxCols } = getBoxDimensions(size);

  for (let i = 0; i < size; i++) {
    if (board[r * size + i] === digit) return false;
    if (board[i * size + c] === digit) return false;
  }

  const boxStartRow = Math.floor(r / boxRows) * boxRows;
  const boxStartCol = Math.floor(c / boxCols) * boxCols;
  for (let dr = 0; dr < boxRows; dr++) {
    for (let dc = 0; dc < boxCols; dc++) {
      if (board[(boxStartRow + dr) * size + (boxStartCol + dc)] === digit) {
        return false;
      }
    }
  }
  return true;
}

function countSolutions(board: number[], size: SudokuSize, limit: number): number {
  let emptyIndex = -1;
  for (let i = 0; i < board.length; i++) {
    if (board[i] === 0) {
      emptyIndex = i;
      break;
    }
  }
  if (emptyIndex === -1) return 1;

  let count = 0;
  for (let d = 1; d <= size; d++) {
    if (isPlacementValid(board, emptyIndex, d, size)) {
      board[emptyIndex] = d;
      count += countSolutions(board, size, limit - count);
      board[emptyIndex] = 0;
      if (count >= limit) return count;
    }
  }
  return count;
}

export function isSudokuSolved(board: readonly number[], size: SudokuSize): boolean {
  if (board.length !== size * size) return false;
  if (board.some((v) => v < 1 || v > size)) return false;
  return findSudokuConflicts(board, size).size === 0;
}

export function generateMiniSudokuPuzzle(
  size: SudokuSize = 4,
  rng: () => number = Math.random
): MiniSudokuPuzzle {
  const { boxRows, boxCols } = getBoxDimensions(size);
  const base = size === 4 ? BASE_4X4 : BASE_6X6;

  // Digit permutation
  const digits = shuffle(
    Array.from({ length: size }, (_, i) => i + 1),
    rng
  );

  // Row permutation preserving bands
  const bandCount = size / boxRows;
  const bands = shuffle(
    Array.from({ length: bandCount }, (_, b) => b),
    rng
  );
  const rowOrder: number[] = [];
  for (const band of bands) {
    const inner = shuffle(
      Array.from({ length: boxRows }, (_, dr) => band * boxRows + dr),
      rng
    );
    rowOrder.push(...inner);
  }

  // Column permutation preserving stacks
  const stackCount = size / boxCols;
  const stacks = shuffle(
    Array.from({ length: stackCount }, (_, s) => s),
    rng
  );
  const colOrder: number[] = [];
  for (const stack of stacks) {
    const inner = shuffle(
      Array.from({ length: boxCols }, (_, dc) => stack * boxCols + dc),
      rng
    );
    colOrder.push(...inner);
  }

  const solution: number[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const origDigit = base[rowOrder[r] * size + colOrder[c]];
      solution.push(digits[origDigit - 1]);
    }
  }

  const givens = [...solution];
  const targetBlanks = size === 4 ? 8 : 18;
  const candidates = shuffle(
    Array.from({ length: size * size }, (_, i) => i),
    rng
  );

  let removed = 0;
  for (const idx of candidates) {
    if (removed >= targetBlanks) break;
    const backup = givens[idx];
    givens[idx] = 0;
    if (countSolutions([...givens], size, 2) === 1) {
      removed++;
    } else {
      givens[idx] = backup;
    }
  }

  return {
    size,
    boxRows,
    boxCols,
    givens,
    solution,
  };
}
