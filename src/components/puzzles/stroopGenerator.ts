export interface ColorOption {
  id: string;
  label: string;
  textClass: string;
  buttonClass: string;
}

const CORE_COLORS: readonly ColorOption[] = [
  {
    id: 'RED',
    label: 'RED',
    textClass: 'text-red-500 drop-shadow-[0_0_18px_rgba(239,68,68,0.35)]',
    buttonClass:
      'bg-red-500 hover:bg-red-400 text-white border-red-300/40 shadow-lg shadow-red-500/20',
  },
  {
    id: 'BLUE',
    label: 'BLUE',
    textClass: 'text-blue-500 drop-shadow-[0_0_18px_rgba(59,130,246,0.35)]',
    buttonClass:
      'bg-blue-500 hover:bg-blue-400 text-white border-blue-300/40 shadow-lg shadow-blue-500/20',
  },
  {
    id: 'GREEN',
    label: 'GREEN',
    textClass: 'text-emerald-400 drop-shadow-[0_0_18px_rgba(52,211,153,0.35)]',
    buttonClass:
      'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-200/50 shadow-lg shadow-emerald-500/20',
  },
  {
    id: 'YELLOW',
    label: 'YELLOW',
    textClass: 'text-yellow-400 drop-shadow-[0_0_18px_rgba(250,204,21,0.35)]',
    buttonClass:
      'bg-yellow-400 hover:bg-yellow-300 text-slate-950 border-yellow-200/60 shadow-lg shadow-yellow-400/20',
  },
];

const EXTENDED_COLORS: readonly ColorOption[] = [
  ...CORE_COLORS,
  {
    id: 'PURPLE',
    label: 'PURPLE',
    textClass: 'text-purple-400 drop-shadow-[0_0_18px_rgba(192,132,252,0.35)]',
    buttonClass:
      'bg-purple-500 hover:bg-purple-400 text-white border-purple-300/40 shadow-lg shadow-purple-500/20',
  },
  {
    id: 'ORANGE',
    label: 'ORANGE',
    textClass: 'text-orange-400 drop-shadow-[0_0_18px_rgba(251,146,60,0.35)]',
    buttonClass:
      'bg-orange-500 hover:bg-orange-400 text-slate-950 border-orange-200/50 shadow-lg shadow-orange-500/20',
  },
];

export type StroopPromptMode = 'INK' | 'WORD';

export interface StroopRound {
  prompt: 'TAP THE INK COLOR' | 'TAP THE WORD';
  mode: StroopPromptMode;
  wordColor: ColorOption;
  inkColor: ColorOption;
  buttons: ColorOption[];
  correctColorId: string;
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateStroopRound(
  difficultyLevel: number,
  rng: () => number = Math.random
): StroopRound {
  const clampedLevel = Math.min(10, Math.max(1, Math.round(difficultyLevel)));
  const pool = clampedLevel >= 6 ? EXTENDED_COLORS : CORE_COLORS;
  const activeColors =
    clampedLevel >= 6 ? shuffle(pool, rng).slice(0, 4) : [...CORE_COLORS];

  const wordIndex = Math.floor(rng() * activeColors.length);
  const wordColor = activeColors[wordIndex];

  const inkCandidates = activeColors.filter((c) => c.id !== wordColor.id);
  const inkColor = inkCandidates[Math.floor(rng() * inkCandidates.length)];

  const mode: StroopPromptMode = rng() < 0.5 ? 'INK' : 'WORD';
  const prompt = mode === 'INK' ? 'TAP THE INK COLOR' : 'TAP THE WORD';
  const correctColorId = mode === 'INK' ? inkColor.id : wordColor.id;

  const buttons = clampedLevel >= 3 ? shuffle(activeColors, rng) : activeColors;

  return {
    prompt,
    mode,
    wordColor,
    inkColor,
    buttons,
    correctColorId,
  };
}
