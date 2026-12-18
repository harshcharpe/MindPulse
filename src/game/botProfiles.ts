export interface BotProfile {
  id: string;
  name: string;
  title: string;
  elo: number;
  avatar: string;
  minSolveMs: number;
  maxSolveMs: number;
  /** Probability [0..1] that the bot makes a human-like error on a round (5-15% on lower tiers). */
  errorRate: number;
  tagline: string;
}

export const BOT_PROFILES: readonly BotProfile[] = [
  {
    id: 'rookie-bot',
    name: 'Rookie Bot',
    title: 'Circuit Novice',
    elo: 1000,
    avatar: '🤖',
    minSolveMs: 2400,
    maxSolveMs: 3900,
    errorRate: 0.15,
    tagline: 'Steady pace with occasional misreads (15% miss rate).',
  },
  {
    id: 'pulse-apprentice',
    name: 'Pulse Apprentice',
    title: 'Reflex Contender',
    elo: 1200,
    avatar: '⚡',
    minSolveMs: 1850,
    maxSolveMs: 3200,
    errorRate: 0.11,
    tagline: 'Balanced challenger tuned for 1200-Elo skirmishes.',
  },
  {
    id: 'synapse-tactician',
    name: 'Synapse Tactician',
    title: 'Logic Specialist',
    elo: 1400,
    avatar: '🧠',
    minSolveMs: 1450,
    maxSolveMs: 2550,
    errorRate: 0.08,
    tagline: 'Sharp mental arithmetic and strong impulse control.',
  },
  {
    id: 'apex-cipher',
    name: 'Apex Cipher',
    title: 'Speed Predatory AI',
    elo: 1600,
    avatar: '🦊',
    minSolveMs: 1080,
    maxSolveMs: 1950,
    errorRate: 0.05,
    tagline: 'Fast-twitch pattern matcher with rare mistakes.',
  },
  {
    id: 'neural-grandmaster',
    name: 'Neural Grandmaster',
    title: 'Apex Cognition',
    elo: 1800,
    avatar: '👑',
    minSolveMs: 780,
    maxSolveMs: 1520,
    errorRate: 0.03,
    tagline: 'Sub-second reflex precision. Only slips 3% of the time.',
  },
];

export function autoMatchBot(playerElo: number): BotProfile {
  let closest = BOT_PROFILES[0];
  let bestDiff = Math.abs(playerElo - closest.elo);
  for (const bot of BOT_PROFILES) {
    const diff = Math.abs(playerElo - bot.elo);
    if (diff < bestDiff) {
      bestDiff = diff;
      closest = bot;
    }
  }
  return closest;
}

export function simulateBotRoundOutcome(
  bot: BotProfile,
  rng: () => number = Math.random,
  extraThinkingMs: number = 0
): { solveMs: number; isCorrect: boolean } {
  // Sample bell-like reaction interval by averaging two uniform draws, plus thinking pause for harder items.
  const u = (rng() + rng()) / 2;
  const baseMs = bot.minSolveMs + u * (bot.maxSolveMs - bot.minSolveMs);
  const solveMs = Math.round(baseMs + extraThinkingMs);
  const isCorrect = rng() >= bot.errorRate;
  return { solveMs, isCorrect };
}
