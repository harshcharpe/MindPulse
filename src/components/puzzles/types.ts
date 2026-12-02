import type { ComponentType } from 'react';
import type { CognitiveCategory } from '../../game/types';

export interface PuzzleProps {
  /** Scaled difficulty from 1 (easiest) to 10 (hardest). */
  difficultyLevel: number;
  onSuccess: () => void;
  onFailure: () => void;
  /** Optional hook allowing multi-phase puzzles (e.g., Flash Memory / Count Flashes) to pause the round timer. */
  onTimerPauseChange?: (paused: boolean) => void;
}

export type BasePuzzleProps = PuzzleProps;

export interface PuzzleDefinition {
  id: string;
  name: string;
  /** Bold 2-word instruction banner displayed above the arena. */
  banner: string;
  category: CognitiveCategory;
  Component: ComponentType<PuzzleProps>;
}
