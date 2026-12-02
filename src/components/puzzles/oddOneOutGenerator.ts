export type OddShapeId = 'ARROW_DART' | 'PAC_WEDGE' | 'NOTCHED_SQUARE' | 'HEX_CORE';

export type OddVariantType = 'ROTATION' | 'SHADE' | 'SHAPE';

export interface OddOneOutCell {
  index: number;
  shape: OddShapeId;
  useAltShape: boolean;
  rotationDeg: number;
  opacity: number;
  isOdd: boolean;
}

export interface OddOneOutRound {
  prompt: 'FIND THE ODD ONE';
  gridSize: 3 | 4 | 5;
  colorClass: string;
  oddIndex: number;
  variantType: OddVariantType;
  cells: OddOneOutCell[];
}

const DIRECTIONAL_SHAPES: readonly OddShapeId[] = [
  'ARROW_DART',
  'PAC_WEDGE',
  'NOTCHED_SQUARE',
];

const ALL_SHAPES: readonly OddShapeId[] = [
  'ARROW_DART',
  'PAC_WEDGE',
  'NOTCHED_SQUARE',
  'HEX_CORE',
];

const COLOR_CLASSES = [
  'text-cyan-400 sr-icon-cyan',
  'text-emerald-400 sr-icon-emerald',
  'text-amber-400 sr-icon-amber',
  'text-violet-400 sr-icon-violet',
  'text-sky-400 sr-icon-sky',
] as const;

const BASE_ROTATIONS = [0, 90, 180, 270] as const;

function pick<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)];
}

export function generateOddOneOutRound(
  difficultyLevel: number,
  rng: () => number = Math.random
): OddOneOutRound {
  const level = Math.min(10, Math.max(1, Math.round(difficultyLevel)));
  const gridSize: 3 | 4 | 5 = level <= 3 ? 3 : level <= 7 ? 4 : 5;
  const totalCells = gridSize * gridSize;
  const oddIndex = Math.floor(rng() * totalCells);

  const variantRoll = rng();
  const variantType: OddVariantType =
    variantRoll < 0.4 ? 'ROTATION' : variantRoll < 0.7 ? 'SHAPE' : 'SHADE';

  const shape =
    variantType === 'ROTATION'
      ? pick(DIRECTIONAL_SHAPES, rng)
      : pick(ALL_SHAPES, rng);
  const colorClass = pick(COLOR_CLASSES, rng);
  const baseRotation = pick(BASE_ROTATIONS, rng);

  let oddRotation = baseRotation;
  let oddOpacity = 1;
  let oddAltShape = false;

  if (variantType === 'ROTATION') {
    const delta =
      level <= 3
        ? 180
        : level <= 6
          ? rng() < 0.5
            ? 90
            : 180
          : rng() < 0.5
            ? 45
            : 90;
    oddRotation = (baseRotation + delta) % 360;
  } else if (variantType === 'SHADE') {
    oddOpacity = level <= 3 ? 0.42 : level <= 6 ? 0.54 : 0.66;
  } else {
    oddAltShape = true;
  }

  const cells: OddOneOutCell[] = Array.from({ length: totalCells }, (_, index) => {
    const isOdd = index === oddIndex;
    return {
      index,
      shape,
      useAltShape: isOdd ? oddAltShape : false,
      rotationDeg: isOdd ? oddRotation : baseRotation,
      opacity: isOdd ? oddOpacity : 1,
      isOdd,
    };
  });

  return {
    prompt: 'FIND THE ODD ONE',
    gridSize,
    colorClass,
    oddIndex,
    variantType,
    cells,
  };
}
