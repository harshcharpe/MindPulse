import { useCallback, useEffect, useState } from 'react';
import {
  calculateNewElo,
  getRankForElo,
  loadEloState,
  saveEloState,
  type EloState,
} from './elo';

export function useEloRating() {
  const [eloState, setEloState] = useState<EloState>(() => loadEloState());

  useEffect(() => {
    saveEloState(eloState);
  }, [eloState]);

  const recordMatchResult = useCallback(
    (opponentElo: number, outcome: 'WIN' | 'LOSS' | 'DRAW'): { newRating: number; delta: number } => {
      const score: 0 | 0.5 | 1 =
        outcome === 'WIN' ? 1 : outcome === 'DRAW' ? 0.5 : 0;

      const calc = calculateNewElo(eloState.rating, opponentElo, score);

      setEloState((prev) => {
        const updated = calculateNewElo(prev.rating, opponentElo, score);
        return {
          rating: updated.newRating,
          wins: prev.wins + (outcome === 'WIN' ? 1 : 0),
          losses: prev.losses + (outcome === 'LOSS' ? 1 : 0),
          draws: prev.draws + (outcome === 'DRAW' ? 1 : 0),
          matchesPlayed: prev.matchesPlayed + 1,
        };
      });

      return { newRating: calc.newRating, delta: calc.delta };
    },
    [eloState.rating]
  );

  const rank = getRankForElo(eloState.rating);

  return {
    eloState,
    rank,
    recordMatchResult,
  };
}
