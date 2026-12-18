import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calculator,
  Delete,
  Flame,
  RotateCcw,
  Swords,
  Timer,
  TrendingDown,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { simulateBotRoundOutcome, type BotProfile } from '../../game/botProfiles';
import { getRankForElo } from '../../game/elo';
import { soundEngine } from '../../game/soundEngine';
import { evaluateMatiksInput, getMatiksTierLabel } from '../modes/matiksGenerator';
import {
  buildSharedMatiksSequence,
  buildSharedReflexSequence,
  type DuelDiscipline,
} from './duelRoundGenerator';

const DUEL_DURATION_MS = 45000;
const SEQUENCE_SIZE = 80;

interface RankedBotDuelProps {
  playerElo: number;
  bot: BotProfile;
  discipline: DuelDiscipline;
  onRecordMatch: (
    opponentElo: number,
    outcome: 'WIN' | 'LOSS' | 'DRAW'
  ) => { newRating: number; delta: number };
  onAwardXp: (xpEarned: number) => void;
  onBackToLobby: () => void;
}

function computeAverageSec(timesMs: readonly number[]): string {
  if (timesMs.length === 0) return '—';
  const sum = timesMs.reduce((acc, v) => acc + v, 0);
  return `${(sum / timesMs.length / 1000).toFixed(2)}s`;
}

export function RankedBotDuel({
  playerElo,
  bot,
  discipline,
  onRecordMatch,
  onAwardXp,
  onBackToLobby,
}: RankedBotDuelProps) {
  const [matchNonce, setMatchNonce] = useState(0);
  const sharedSeed = useMemo(
    () => `ranked-${discipline}-${bot.id}-${matchNonce}`,
    [discipline, bot.id, matchNonce]
  );

  const sharedMatiks = useMemo(
    () =>
      discipline === 'MATIKS_DUEL'
        ? buildSharedMatiksSequence(sharedSeed, SEQUENCE_SIZE)
        : [],
    [discipline, sharedSeed]
  );

  const sharedReflex = useMemo(
    () =>
      discipline === 'REFLEX_RUSH'
        ? buildSharedReflexSequence(sharedSeed, SEQUENCE_SIZE)
        : [],
    [discipline, sharedSeed]
  );

  const [timeLeftMs, setTimeLeftMs] = useState(DUEL_DURATION_MS);
  const [finished, setFinished] = useState(false);

  // Player state
  const [playerIndex, setPlayerIndex] = useState(0);
  const [playerScore, setPlayerScore] = useState(0);
  const [playerStreak, setPlayerStreak] = useState(0);
  const [playerSolved, setPlayerSolved] = useState(0);
  const [playerAttempts, setPlayerAttempts] = useState(0);
  const [playerSolveTimes, setPlayerSolveTimes] = useState<number[]>([]);
  const [typedInput, setTypedInput] = useState('');
  const [playerFeedback, setPlayerFeedback] = useState<{
    type: 'pass' | 'fail';
    nonce: number;
  } | null>(null);

  // Bot state
  const [botIndex, setBotIndex] = useState(0);
  const [botRetryNonce, setBotRetryNonce] = useState(0);
  const [botScore, setBotScore] = useState(0);
  const [botStreak, setBotStreak] = useState(0);
  const [botSolved, setBotSolved] = useState(0);
  const [botAttempts, setBotAttempts] = useState(0);
  const [botSolveTimes, setBotSolveTimes] = useState<number[]>([]);
  const [botPulseNonce, setBotPulseNonce] = useState(0);

  // Match summary & animated Elo state
  const [matchSummary, setMatchSummary] = useState<{
    outcome: 'WIN' | 'LOSS' | 'DRAW';
    oldRating: number;
    newRating: number;
    delta: number;
    xpEarned: number;
  } | null>(null);
  const [animatedElo, setAnimatedElo] = useState(playerElo);

  const questionStartRef = useRef<number>(0);
  const recordedRef = useRef(false);

  useEffect(() => {
    questionStartRef.current = performance.now();
  }, [playerIndex, matchNonce]);

  // 45s parallel duel clock
  useEffect(() => {
    if (finished) return;

    let frameId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - last));
      last = now;
      setTimeLeftMs((prev) => {
        const next = Math.max(0, prev - dt);
        if (next <= 0) {
          setFinished(true);
        }
        return next;
      });
      frameId = window.requestAnimationFrame(step);
    };

    frameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frameId);
  }, [finished]);

  // Low-timer tick under 25%
  useEffect(() => {
    if (!finished && timeLeftMs > 0 && timeLeftMs < DUEL_DURATION_MS * 0.25) {
      soundEngine.playTimerTick();
    }
  }, [finished, timeLeftMs]);

  // Realistic background Bot simulation along the exact same shared sequence
  useEffect(() => {
    if (finished) return;

    let extraThinkingMs = 0;
    if (discipline === 'MATIKS_DUEL') {
      const q = sharedMatiks[botIndex % sharedMatiks.length];
      if (
        q &&
        (q.type === 'TWO_DIGIT_MULT' ||
          q.type === 'SQUARE_ROOT' ||
          q.type === 'ORDER_OF_OPS')
      ) {
        extraThinkingMs = Math.round(250 + Math.random() * 350);
      }
    } else {
      const r = sharedReflex[botIndex % sharedReflex.length];
      if (r?.isHard) {
        extraThinkingMs = Math.round(180 + Math.random() * 320);
      }
    }

    const { solveMs, isCorrect } = simulateBotRoundOutcome(
      bot,
      Math.random,
      extraThinkingMs
    );

    const timerId = window.setTimeout(() => {
      setBotAttempts((a) => a + 1);
      if (isCorrect) {
        const nextStreak = botStreak + 1;
        const mult = Math.min(4, 1 + Math.floor(nextStreak / 3) * 0.5);
        const basePts = discipline === 'MATIKS_DUEL' ? 50 : 100;
        const pts = Math.round(basePts * mult);

        setBotStreak(nextStreak);
        setBotSolved((s) => s + 1);
        setBotScore((sc) => sc + pts);
        setBotSolveTimes((times) => [...times, solveMs]);
        setBotIndex((idx) => idx + 1);
        setBotPulseNonce((n) => n + 1);
        soundEngine.playBotSolvePing();
      } else {
        setBotStreak(0);
        setBotRetryNonce((n) => n + 1);
      }
    }, solveMs);

    return () => window.clearTimeout(timerId);
  }, [
    finished,
    discipline,
    sharedMatiks,
    sharedReflex,
    bot,
    botIndex,
    botRetryNonce,
    botStreak,
  ]);

  // Finalize Elo & XP once clock expires
  useEffect(() => {
    if (!finished || recordedRef.current) return;
    recordedRef.current = true;

    const outcome: 'WIN' | 'LOSS' | 'DRAW' =
      playerScore > botScore ? 'WIN' : playerScore < botScore ? 'LOSS' : 'DRAW';
    const eloRes = onRecordMatch(bot.elo, outcome);
    const xpEarned = outcome === 'WIN' ? 90 : outcome === 'DRAW' ? 60 : 40;
    onAwardXp(xpEarned);

    const timerId = window.setTimeout(() => {
      setMatchSummary({
        outcome,
        oldRating: playerElo,
        newRating: eloRes.newRating,
        delta: eloRes.delta,
        xpEarned,
      });
    }, 0);

    return () => window.clearTimeout(timerId);
  }, [finished, playerScore, botScore, bot.elo, playerElo, onRecordMatch, onAwardXp]);

  // Animate Elo delta smoothly on Post-Match Breakdown
  useEffect(() => {
    if (!matchSummary) return;
    const startVal = matchSummary.oldRating;
    const endVal = matchSummary.newRating;
    const startTime = performance.now();
    const duration = 700;
    let frameId = 0;

    const animate = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimatedElo(Math.round(startVal + (endVal - startVal) * eased));
      if (t < 1) {
        frameId = window.requestAnimationFrame(animate);
      }
    };

    frameId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(frameId);
  }, [matchSummary]);

  const currentMatiks =
    discipline === 'MATIKS_DUEL'
      ? sharedMatiks[playerIndex % sharedMatiks.length]
      : null;
  const currentReflex =
    discipline === 'REFLEX_RUSH'
      ? sharedReflex[playerIndex % sharedReflex.length]
      : null;

  const recordPlayerSolve = useCallback(() => {
    const elapsed = Math.max(80, Math.round(performance.now() - questionStartRef.current));
    const nextStreak = playerStreak + 1;
    const mult = Math.min(4, 1 + Math.floor(nextStreak / 3) * 0.5);
    const basePts = discipline === 'MATIKS_DUEL' ? 50 : 100;
    const pts = Math.round(basePts * mult);

    setPlayerAttempts((a) => a + 1);
    setPlayerSolved((s) => s + 1);
    setPlayerStreak(nextStreak);
    setPlayerScore((sc) => sc + pts);
    setPlayerSolveTimes((times) => [...times, elapsed]);
    setPlayerIndex((idx) => idx + 1);
    setTypedInput('');
    setPlayerFeedback((prev) => ({ type: 'pass', nonce: (prev?.nonce ?? 0) + 1 }));
    soundEngine.playSuccessChime(nextStreak);
  }, [playerStreak, discipline]);

  const recordPlayerMistake = useCallback(() => {
    setPlayerAttempts((a) => a + 1);
    setPlayerStreak(0);
    setTypedInput('');
    setPlayerFeedback((prev) => ({ type: 'fail', nonce: (prev?.nonce ?? 0) + 1 }));
    soundEngine.playFailureBuzzer();
  }, []);

  // Matiks auto-submit keypad evaluation
  const evaluateMatiksCandidate = useCallback(
    (candidate: string) => {
      if (finished || !currentMatiks) return;
      const status = evaluateMatiksInput(candidate, currentMatiks.answer);
      if (status === 'PARTIAL') {
        setTypedInput(candidate);
        return;
      }
      if (status === 'EXACT_MATCH') {
        recordPlayerSolve();
        return;
      }
      recordPlayerMistake();
    },
    [finished, currentMatiks, recordPlayerSolve, recordPlayerMistake]
  );

  // Reflex option pick
  const handleReflexPick = useCallback(
    (isCorrect: boolean) => {
      if (finished) return;
      if (isCorrect) {
        recordPlayerSolve();
      } else {
        recordPlayerMistake();
        setPlayerIndex((idx) => idx + 1);
      }
    },
    [finished, recordPlayerSolve, recordPlayerMistake]
  );

  // Keyboard bindings for both Matiks & Reflex
  useEffect(() => {
    if (finished) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (discipline === 'MATIKS_DUEL') {
        if (e.key >= '0' && e.key <= '9') {
          e.preventDefault();
          if (typedInput.replace('-', '').length < 5) {
            evaluateMatiksCandidate(`${typedInput}${e.key}`);
          }
          return;
        }
        if (e.key === '-') {
          e.preventDefault();
          const next = typedInput.startsWith('-') ? typedInput.slice(1) : `-${typedInput}`;
          evaluateMatiksCandidate(next);
          return;
        }
        if (e.key === 'Backspace') {
          e.preventDefault();
          setTypedInput((prev) => prev.slice(0, -1));
          return;
        }
        if (e.key === 'Escape' || e.key === 'c' || e.key === 'C' || e.key === 'Delete') {
          e.preventDefault();
          setTypedInput('');
        }
        return;
      }

      if (currentReflex) {
        const optIdx = Number(e.key) - 1;
        if (optIdx >= 0 && optIdx < currentReflex.options.length) {
          e.preventDefault();
          handleReflexPick(currentReflex.options[optIdx].isCorrect);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    finished,
    discipline,
    typedInput,
    evaluateMatiksCandidate,
    currentReflex,
    handleReflexPick,
  ]);

  const handleRematch = () => {
    recordedRef.current = false;
    setMatchNonce((n) => n + 1);
    setTimeLeftMs(DUEL_DURATION_MS);
    setFinished(false);
    setPlayerIndex(0);
    setPlayerScore(0);
    setPlayerStreak(0);
    setPlayerSolved(0);
    setPlayerAttempts(0);
    setPlayerSolveTimes([]);
    setTypedInput('');
    setPlayerFeedback(null);
    setBotIndex(0);
    setBotRetryNonce(0);
    setBotScore(0);
    setBotStreak(0);
    setBotSolved(0);
    setBotAttempts(0);
    setBotSolveTimes([]);
    setBotPulseNonce(0);
    setMatchSummary(null);
  };

  const botRank = useMemo(() => getRankForElo(bot.elo), [bot.elo]);
  const playerRank = useMemo(
    () => getRankForElo(matchSummary?.newRating ?? playerElo),
    [matchSummary?.newRating, playerElo]
  );

  // Post-Match Breakdown
  if (matchSummary) {
    const playerAcc =
      playerAttempts > 0 ? Math.round((playerSolved / playerAttempts) * 100) : 0;
    const botAcc = botAttempts > 0 ? Math.round((botSolved / botAttempts) * 100) : 0;
    const playerAvgSec = computeAverageSec(playerSolveTimes);
    const botAvgSec = computeAverageSec(botSolveTimes);

    return (
      <div className="flex flex-1 flex-col items-center justify-center px-3 py-3 sm:px-6">
        <div className="sr-glass w-full max-w-lg rounded-3xl p-5 text-center sm:p-7">
          <div className="sr-well sr-accent mb-2 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-widest">
            <Swords className="h-3.5 w-3.5" />
            {discipline === 'MATIKS_DUEL' ? 'Matiks Duel' : 'Reflex Rush'} · Post-Match
          </div>

          <h2 className="sr-ink text-3xl font-black tracking-tight">
            {matchSummary.outcome === 'WIN'
              ? 'VICTORY!'
              : matchSummary.outcome === 'DRAW'
                ? 'DRAW MATCH'
                : 'DEFEAT'}
          </h2>

          {/* Animated Elo Rating Delta */}
          <div className="sr-well mt-4 flex items-center justify-between rounded-2xl px-4 py-3">
            <div className="text-left">
              <div className="sr-muted text-[11px] font-semibold uppercase tracking-wider">
                Ranked Elo Rating
              </div>
              <div className="mt-0.5 flex items-center gap-2">
                <span className="sr-ink font-mono text-2xl font-black tabular-nums">
                  {animatedElo}
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${playerRank.badgeClass}`}
                >
                  {playerRank.tier}
                </span>
              </div>
            </div>

            <div
              className={`animate-pulse-ring inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-sm font-black ${
                matchSummary.delta >= 0
                  ? 'bg-emerald-500/20 text-emerald-400 ring-1 ring-emerald-400/40'
                  : 'bg-rose-500/20 text-rose-400 ring-1 ring-rose-400/40'
              }`}
            >
              {matchSummary.delta >= 0 ? (
                <TrendingUp className="h-4 w-4" />
              ) : (
                <TrendingDown className="h-4 w-4" />
              )}
              {matchSummary.delta >= 0 ? `+${matchSummary.delta}` : matchSummary.delta} Elo
            </div>
          </div>

          {/* Side-by-Side Breakdown */}
          <div className="sr-well mt-3.5 rounded-2xl p-3.5 text-xs sm:p-4">
            <div className="mb-2 grid grid-cols-3 border-b border-[var(--sr-border)] pb-2 font-bold uppercase tracking-wider">
              <span className="sr-accent text-left">You ({matchSummary.newRating})</span>
              <span className="sr-muted text-center">Stat</span>
              <span className="sr-accent-2 text-right">
                {bot.avatar} {bot.name}
              </span>
            </div>

            <div className="flex flex-col gap-2 font-mono">
              <div className="grid grid-cols-3 items-center">
                <span className="sr-ink text-left text-sm font-black">{playerScore}</span>
                <span className="sr-muted font-sans text-[11px]">Score</span>
                <span className="sr-ink text-right text-sm font-black">{botScore}</span>
              </div>
              <div className="grid grid-cols-3 items-center">
                <span className="sr-ink text-left font-bold">{playerAcc}%</span>
                <span className="sr-muted font-sans text-[11px]">Accuracy</span>
                <span className="sr-ink text-right font-bold">{botAcc}%</span>
              </div>
              <div className="grid grid-cols-3 items-center">
                <span className="sr-ink text-left font-bold">{playerAvgSec}</span>
                <span className="sr-muted font-sans text-[11px]">Avg Solve</span>
                <span className="sr-ink text-right font-bold">{botAvgSec}</span>
              </div>
              <div className="grid grid-cols-3 items-center">
                <span className="sr-ink text-left font-bold">{playerSolved}</span>
                <span className="sr-muted font-sans text-[11px]">Total Solved</span>
                <span className="sr-ink text-right font-bold">{botSolved}</span>
              </div>
            </div>
          </div>

          <div className="sr-well mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-bold text-amber-400">
            <Zap className="h-3.5 w-3.5" />+{matchSummary.xpEarned} Brain XP
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleRematch}
              className="sr-primary-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold"
            >
              <RotateCcw className="h-4 w-4" />
              Rematch {bot.name}
            </button>
            <button
              type="button"
              onClick={onBackToLobby}
              className="sr-well-interactive sr-ink w-full cursor-pointer rounded-2xl py-2.5 text-sm font-semibold"
            >
              Back to Duel Lobby
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Live horizontal tug-of-war bar percentage (50% = tied)
  const scoreDiff = playerScore - botScore;
  const tugPct = Math.max(8, Math.min(92, 50 + (scoreDiff / 500) * 42));
  const timePct = (timeLeftMs / DUEL_DURATION_MS) * 100;

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-3 py-2 sm:px-6">
      <div className="w-full max-w-xl">
        {/* Split Progress HUD + Horizontal Tug-of-War Bar */}
        <div className="sr-glass mb-3 rounded-2xl px-3.5 py-2.5 sm:px-5 sm:py-3">
          <div className="grid grid-cols-3 items-center gap-2">
            {/* You */}
            <div>
              <div className="flex items-center gap-1.5">
                <span className="sr-ink text-xs font-extrabold uppercase">You</span>
                <span
                  className={`rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-bold ${playerRank.badgeClass}`}
                >
                  {playerElo}
                </span>
              </div>
              <div className="mt-0.5 flex items-baseline gap-1.5">
                <span className="sr-accent font-mono text-xl font-black tabular-nums sm:text-2xl">
                  {playerScore}
                </span>
                <span className="sr-muted font-mono text-[11px]">({playerSolved})</span>
              </div>
            </div>

            {/* Center Match Clock */}
            <div className="text-center">
              <div className="sr-muted text-[10px] font-bold uppercase tracking-widest">
                {discipline === 'MATIKS_DUEL' ? 'Matiks Duel' : 'Reflex Rush'}
              </div>
              <div
                className={`mt-0.5 inline-flex items-center gap-1 font-mono text-sm font-black tabular-nums ${
                  timePct < 25 ? 'text-rose-400' : 'sr-ink'
                }`}
              >
                <Timer className="h-3.5 w-3.5" />
                {(timeLeftMs / 1000).toFixed(1)}s
              </div>
            </div>

            {/* Bot (Flashes on solve!) */}
            <div className="text-right">
              <div className="flex items-center justify-end gap-1.5">
                <span
                  className={`rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-bold ${botRank.badgeClass}`}
                >
                  {bot.elo}
                </span>
                <span className="sr-ink truncate text-xs font-extrabold">
                  {bot.avatar} {bot.name}
                </span>
              </div>
              <div className="mt-0.5 flex items-baseline justify-end gap-1.5">
                <span className="sr-muted font-mono text-[11px]">({botSolved})</span>
                <span
                  key={botPulseNonce}
                  className={`font-mono text-xl font-black tabular-nums sm:text-2xl ${
                    botPulseNonce > 0
                      ? 'animate-pulse-ring text-amber-400'
                      : 'sr-accent-2'
                  }`}
                >
                  {botScore}
                </span>
              </div>
            </div>
          </div>

          {/* Horizontal Tug-of-War Bar */}
          <div className="relative mt-2.5 h-3 w-full overflow-hidden rounded-full bg-rose-500/35">
            <div
              className="h-full rounded-l-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${tugPct}%` }}
            />
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-white/60"
            />
          </div>
        </div>

        {/* Active Duel Stage (Matiks Duel OR Reflex Rush) */}
        {discipline === 'MATIKS_DUEL' && currentMatiks && (
          <div
            key={playerFeedback?.nonce ?? 0}
            className={`sr-glass rounded-3xl p-4 text-center sm:p-5 ${
              playerFeedback?.type === 'pass'
                ? 'animate-flash-green'
                : playerFeedback?.type === 'fail'
                  ? 'sr-glow-error animate-shake'
                  : 'sr-glow-cyan'
            }`}
          >
            <div className="mb-2 flex items-center justify-between text-[11px]">
              <span className="sr-well sr-accent inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold uppercase">
                <Calculator className="h-3 w-3" />
                {getMatiksTierLabel(currentMatiks.tier)}
              </span>
              <span className="sr-muted font-mono">
                <Flame className="mr-1 inline h-3 w-3 text-amber-400" />
                Streak: {playerStreak} · #{playerIndex + 1}
              </span>
            </div>

            <div className="sr-well rounded-2xl px-3 py-3 sm:py-4">
              <div className="sr-ink font-mono text-2xl font-black tracking-tight tabular-nums sm:text-4xl">
                {currentMatiks.prompt}
              </div>
              <div className="mt-2 flex items-center justify-center gap-2">
                <span className="sr-muted text-xs font-semibold uppercase">Ans:</span>
                <div className="sr-glass min-w-24 rounded-xl px-4 py-1 font-mono text-2xl font-black tabular-nums">
                  {typedInput ? (
                    <span className="sr-accent">{typedInput}</span>
                  ) : (
                    <span className="sr-muted opacity-40">_</span>
                  )}
                </div>
              </div>
            </div>

            {/* Auto-Submit Numeric Keypad */}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => {
                    if (typedInput.replace('-', '').length < 5) {
                      evaluateMatiksCandidate(`${typedInput}${digit}`);
                    }
                  }}
                  className="sr-well-interactive sr-ink flex h-11 cursor-pointer items-center justify-center rounded-xl font-mono text-xl font-black transition-all active:scale-95"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  const next = typedInput.startsWith('-')
                    ? typedInput.slice(1)
                    : `-${typedInput}`;
                  evaluateMatiksCandidate(next);
                }}
                className="sr-well-interactive sr-accent-2 flex h-11 cursor-pointer items-center justify-center rounded-xl font-mono text-sm font-extrabold uppercase"
              >
                − Neg
              </button>
              <button
                type="button"
                onClick={() => {
                  if (typedInput.replace('-', '').length < 5) {
                    evaluateMatiksCandidate(`${typedInput}0`);
                  }
                }}
                className="sr-well-interactive sr-ink flex h-11 cursor-pointer items-center justify-center rounded-xl font-mono text-xl font-black transition-all active:scale-95"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => setTypedInput('')}
                className="sr-well-interactive flex h-11 cursor-pointer items-center justify-center gap-1 rounded-xl font-mono text-xs font-extrabold uppercase text-rose-400"
              >
                <Delete className="h-4 w-4" />
                Clear
              </button>
            </div>
          </div>
        )}

        {discipline === 'REFLEX_RUSH' && currentReflex && (
          <div
            key={playerFeedback?.nonce ?? 0}
            className={`sr-glass rounded-3xl p-4 text-center sm:p-6 ${
              playerFeedback?.type === 'pass'
                ? 'animate-flash-green'
                : playerFeedback?.type === 'fail'
                  ? 'sr-glow-error animate-shake'
                  : 'sr-glow-cyan'
            }`}
          >
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="sr-well sr-accent rounded-full px-3 py-0.5 font-bold uppercase tracking-wider">
                {currentReflex.badge}
              </span>
              <span className="sr-muted font-mono">
                <Flame className="mr-1 inline h-3.5 w-3.5 text-amber-400" />
                Streak: {playerStreak} · #{playerIndex + 1}
              </span>
            </div>

            <div className="sr-muted text-xs font-extrabold uppercase tracking-[0.18em]">
              {currentReflex.prompt}
            </div>

            <div className="sr-well my-3 flex min-h-24 items-center justify-center rounded-2xl px-4 py-4">
              <span
                className={`font-mono text-3xl font-black tracking-wide sm:text-4xl ${
                  currentReflex.stimulusClass ?? 'sr-ink'
                }`}
              >
                {currentReflex.stimulus}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              {currentReflex.options.map((opt, idx) => (
                <button
                  key={`${playerIndex}-${idx}`}
                  type="button"
                  onClick={() => handleReflexPick(opt.isCorrect)}
                  className={`flex h-13 items-center justify-center gap-2 rounded-2xl border px-3 text-base font-black transition-all active:scale-95 sm:h-14 ${
                    opt.buttonClass
                      ? `cursor-pointer ${opt.buttonClass}`
                      : 'sr-well-interactive sr-ink cursor-pointer'
                  }`}
                >
                  <span className="hidden text-xs opacity-60 sm:inline">[{idx + 1}]</span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
