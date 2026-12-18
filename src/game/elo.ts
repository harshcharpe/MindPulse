export type EloRankTier = 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Grandmaster';

export interface EloRankInfo {
  tier: EloRankTier;
  badgeClass: string;
}

export interface EloState {
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  matchesPlayed: number;
}

export const INITIAL_ELO_RATING = 1200;
export const ELO_K_FACTOR = 32;
export const ELO_STORAGE_KEY = 'synapse_rush_elo_v1';

export function getRankForElo(rating: number): EloRankInfo {
  if (rating < 1100) {
    return {
      tier: 'Bronze',
      badgeClass: 'border-amber-700/60 bg-amber-800/20 text-amber-400',
    };
  }
  if (rating < 1300) {
    return {
      tier: 'Silver',
      badgeClass: 'border-slate-400/50 bg-slate-400/15 text-slate-200',
    };
  }
  if (rating < 1500) {
    return {
      tier: 'Gold',
      badgeClass: 'border-yellow-400/55 bg-yellow-500/20 text-yellow-300',
    };
  }
  if (rating < 1700) {
    return {
      tier: 'Platinum',
      badgeClass: 'border-cyan-400/55 bg-cyan-500/20 text-cyan-300',
    };
  }
  return {
    tier: 'Grandmaster',
    badgeClass: 'border-fuchsia-400/60 bg-fuchsia-500/20 text-fuchsia-300',
  };
}

export function calculateExpectedScore(playerRating: number, opponentRating: number): number {
  return 1 / (1 + Math.pow(10, (opponentRating - playerRating) / 400));
}

export function calculateNewElo(
  playerRating: number,
  opponentRating: number,
  actualScore: 0 | 0.5 | 1,
  kFactor: number = ELO_K_FACTOR
): { newRating: number; delta: number; expected: number } {
  const expected = calculateExpectedScore(playerRating, opponentRating);
  const rawNew = playerRating + kFactor * (actualScore - expected);
  const newRating = Math.max(100, Math.round(rawNew));
  return {
    newRating,
    delta: newRating - playerRating,
    expected,
  };
}

export function createDefaultEloState(): EloState {
  return {
    rating: INITIAL_ELO_RATING,
    wins: 0,
    losses: 0,
    draws: 0,
    matchesPlayed: 0,
  };
}

export function loadEloState(): EloState {
  try {
    const raw = window.localStorage.getItem(ELO_STORAGE_KEY);
    if (!raw) return createDefaultEloState();
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return createDefaultEloState();
    const r = parsed as Record<string, unknown>;
    const num = (v: unknown, fallback: number) =>
      typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : fallback;
    return {
      rating: Math.max(100, num(r.rating, INITIAL_ELO_RATING)),
      wins: num(r.wins, 0),
      losses: num(r.losses, 0),
      draws: num(r.draws, 0),
      matchesPlayed: num(r.matchesPlayed, 0),
    };
  } catch {
    return createDefaultEloState();
  }
}

export function saveEloState(state: EloState): void {
  try {
    window.localStorage.setItem(ELO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors gracefully.
  }
}
