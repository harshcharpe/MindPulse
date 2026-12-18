export type ZipGridSize = 4 | 5 | 6;

export interface ZipPathPuzzle {
  size: ZipGridSize;
  totalCells: number;
  /** Valid Hamiltonian solution path (indices 0 .. size*size - 1). */
  solutionPath: number[];
  /** Map from cell index -> checkpoint number (1 .. checkpointCount). */
  checkpoints: Record<number, number>;
  checkpointCount: number;
  startCell: number;
  /** Canonical orthogonal edge keys ("minCell-maxCell") representing wall barriers between cells. */
  wallEdges: string[];
}

export function makeEdgeKey(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

export function hasWallBetween(
  wallEdges: readonly string[],
  a: number,
  b: number
): boolean {
  return wallEdges.includes(makeEdgeKey(a, b));
}

function getNeighbors(cell: number, size: number): number[] {
  const r = Math.floor(cell / size);
  const c = cell % size;
  const out: number[] = [];
  if (r > 0) out.push((r - 1) * size + c);
  if (r < size - 1) out.push((r + 1) * size + c);
  if (c > 0) out.push(r * size + (c - 1));
  if (c < size - 1) out.push(r * size + (c + 1));
  return out;
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function tryWarnsdorffPath(
  start: number,
  size: number,
  rng: () => number
): number[] | null {
  const total = size * size;
  const visited = new Uint8Array(total);
  const path: number[] = [start];
  visited[start] = 1;
  let steps = 0;
  const maxSteps = total * 12;

  function dfs(curr: number): boolean {
    if (path.length === total) return true;
    steps++;
    if (steps > maxSteps) return false;

    const candidates = shuffle(
      getNeighbors(curr, size).filter((n) => !visited[n]),
      rng
    ).sort((a, b) => {
      const degA = getNeighbors(a, size).filter((n) => !visited[n]).length;
      const degB = getNeighbors(b, size).filter((n) => !visited[n]).length;
      return degA - degB;
    });

    for (const next of candidates) {
      visited[next] = 1;
      path.push(next);
      if (dfs(next)) return true;
      path.pop();
      visited[next] = 0;
    }
    return false;
  }

  return dfs(start) ? path : null;
}

function buildFallbackSnakePath(size: number, rng: () => number): number[] {
  const coords: Array<[number, number]> = [];
  for (let r = 0; r < size; r++) {
    for (let i = 0; i < size; i++) {
      const c = r % 2 === 0 ? i : size - 1 - i;
      coords.push([r, c]);
    }
  }
  const rotate = Math.floor(rng() * 4);
  const flip = rng() < 0.5;

  return coords.map(([r, c]) => {
    let nr = r;
    let nc = flip ? size - 1 - c : c;
    for (let k = 0; k < rotate; k++) {
      const tmp = nr;
      nr = nc;
      nc = size - 1 - tmp;
    }
    return nr * size + nc;
  });
}

export function isAdjacentCell(a: number, b: number, size: number): boolean {
  const r1 = Math.floor(a / size);
  const c1 = a % size;
  const r2 = Math.floor(b / size);
  const c2 = b % size;
  return Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1;
}

export function generateZipPathPuzzle(
  size: ZipGridSize = 5,
  rng: () => number = Math.random
): ZipPathPuzzle {
  const totalCells = size * size;
  let solutionPath: number[] | null = null;

  for (let attempt = 0; attempt < 12; attempt++) {
    const start = Math.floor(rng() * totalCells);
    solutionPath = tryWarnsdorffPath(start, size, rng);
    if (solutionPath) break;
  }

  if (!solutionPath) {
    solutionPath = buildFallbackSnakePath(size, rng);
  }

  const checkpointCount = size === 4 ? 4 : size === 5 ? 5 : 6;
  const checkpoints: Record<number, number> = {};

  checkpoints[solutionPath[0]] = 1;
  for (let cp = 2; cp < checkpointCount; cp++) {
    const idealIdx = Math.round(((cp - 1) / (checkpointCount - 1)) * (totalCells - 1));
    const clampedIdx = Math.min(totalCells - 2, Math.max(1, idealIdx));
    let chosenIdx = clampedIdx;
    if (checkpoints[solutionPath[chosenIdx]] !== undefined) {
      for (let offset = 1; offset < totalCells; offset++) {
        if (
          chosenIdx + offset < totalCells - 1 &&
          checkpoints[solutionPath[chosenIdx + offset]] === undefined
        ) {
          chosenIdx = chosenIdx + offset;
          break;
        }
      }
    }
    checkpoints[solutionPath[chosenIdx]] = cp;
  }
  checkpoints[solutionPath[totalCells - 1]] = checkpointCount;

  // Build optional wall barriers only on edges NOT used by solutionPath so solvability is guaranteed.
  const solutionEdges = new Set<string>();
  for (let i = 1; i < solutionPath.length; i++) {
    solutionEdges.add(makeEdgeKey(solutionPath[i - 1], solutionPath[i]));
  }

  const nonSolutionEdges: string[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = r * size + c;
      if (c + 1 < size) {
        const rightEdge = makeEdgeKey(cell, cell + 1);
        if (!solutionEdges.has(rightEdge)) nonSolutionEdges.push(rightEdge);
      }
      if (r + 1 < size) {
        const downEdge = makeEdgeKey(cell, cell + size);
        if (!solutionEdges.has(downEdge)) nonSolutionEdges.push(downEdge);
      }
    }
  }

  const desiredWalls = size === 4 ? 2 : size === 5 ? 4 : 6;
  const wallEdges = shuffle(nonSolutionEdges, rng).slice(
    0,
    Math.min(desiredWalls, nonSolutionEdges.length)
  );

  return {
    size,
    totalCells,
    solutionPath,
    checkpoints,
    checkpointCount,
    startCell: solutionPath[0],
    wallEdges,
  };
}
