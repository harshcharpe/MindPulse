import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, EyeOff, Play, RotateCcw, Timer, Trophy, Zap } from 'lucide-react';
import { MiniSudokuMode } from '../modes/MiniSudokuMode';
import { ZipPathMode } from '../modes/ZipPathMode';

export type PassAndPlayMode = 'ZIP_PATH' | 'MINI_SUDOKU';

type TurnPhase = 'P1_PLAYING' | 'HANDOFF' | 'P2_PLAYING' | 'RESULTS';

interface TimedPassAndPlayDuelProps {
  mode: PassAndPlayMode;
  onAwardXp: (xpEarned: number) => void;
  onBackToLobby: () => void;
}

function formatSec(ms: number): string {
  return `${(ms / 1000).toFixed(2)}s`;
}

export function TimedPassAndPlayDuel({
  mode,
  onAwardXp,
  onBackToLobby,
}: TimedPassAndPlayDuelProps) {
  const [matchNonce, setMatchNonce] = useState(0);
  const [sessionToken] = useState(() => Math.floor(Math.random() * 1_000_000));
  const boardSeed = useMemo(
    () => `pnp-${mode}-${sessionToken}-${matchNonce}`,
    [mode, sessionToken, matchNonce]
  );

  const [phase, setPhase] = useState<TurnPhase>('P1_PLAYING');
  const [p1TimeMs, setP1TimeMs] = useState(0);
  const [p2TimeMs, setP2TimeMs] = useState(0);

  const transitionTimerRef = useRef<number | null>(null);
  const awardedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  // Stopwatch for P1 or P2
  useEffect(() => {
    if (phase !== 'P1_PLAYING' && phase !== 'P2_PLAYING') return;

    let frameId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(250, Math.max(0, now - last));
      last = now;
      if (phase === 'P1_PLAYING') {
        setP1TimeMs((t) => t + dt);
      } else {
        setP2TimeMs((t) => t + dt);
      }
      frameId = window.requestAnimationFrame(step);
    };

    frameId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frameId);
  }, [phase]);

  const handleP1Complete = useCallback(() => {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }
    transitionTimerRef.current = window.setTimeout(() => {
      setPhase('HANDOFF');
      transitionTimerRef.current = null;
    }, 350);
  }, []);

  const handleP2Complete = useCallback(() => {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }
    transitionTimerRef.current = window.setTimeout(() => {
      setPhase('RESULTS');
      if (!awardedRef.current) {
        awardedRef.current = true;
        onAwardXp(75);
      }
      transitionTimerRef.current = null;
    }, 350);
  }, [onAwardXp]);

  const handleRematch = () => {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }
    awardedRef.current = false;
    setMatchNonce((n) => n + 1);
    setP1TimeMs(0);
    setP2TimeMs(0);
    setPhase('P1_PLAYING');
  };

  if (phase === 'HANDOFF') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-4">
        <div className="sr-glass w-full max-w-md rounded-3xl p-6 text-center sm:p-8">
          <div className="sr-well sr-accent mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl">
            <EyeOff className="h-7 w-7" />
          </div>

          <div className="sr-muted text-xs font-bold uppercase tracking-widest">
            Privacy Handoff
          </div>
          <h2 className="sr-ink mt-1 text-2xl font-black tracking-tight sm:text-3xl">
            Pass device to Player 2
          </h2>
          <p className="sr-muted mt-2 text-xs leading-relaxed sm:text-sm">
            Player 1 completed the seeded {mode === 'ZIP_PATH' ? 'Zip Path' : 'Mini Sudoku'}{' '}
            board in <strong className="sr-accent font-mono">{formatSec(p1TimeMs)}</strong>.
          </p>
          <p className="sr-muted mt-1 text-xs">
            Player 2 will race the exact same board seed to beat that time.
          </p>

          <button
            type="button"
            onClick={() => setPhase('P2_PLAYING')}
            className="sr-primary-btn mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold uppercase tracking-wider shadow-lg"
          >
            <Play className="h-4 w-4" />
            Start Player 2&apos;s Turn
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'RESULTS') {
    const p1Won = p1TimeMs < p2TimeMs;
    const p2Won = p2TimeMs < p1TimeMs;
    const diffMs = Math.abs(p1TimeMs - p2TimeMs);

    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-4">
        <div className="sr-glass w-full max-w-md rounded-3xl p-6 text-center sm:p-8">
          <div className="sr-well sr-accent mb-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-widest">
            {mode === 'ZIP_PATH' ? 'Zip Path' : 'Mini Sudoku'} · Pass &amp; Play
          </div>

          <Trophy className="mx-auto mb-2 h-9 w-9 text-amber-400" />
          <h2 className="sr-ink text-3xl font-black tracking-tight">
            {p1Won ? 'PLAYER 1 WINS!' : p2Won ? 'PLAYER 2 WINS!' : 'EXACT TIE!'}
          </h2>
          <p className="sr-muted mt-1 text-xs">
            {diffMs > 10 ? `Won by ${formatSec(diffMs)} on the identical seed` : 'Photo finish!'}
          </p>

          <div className="sr-well mt-4 grid grid-cols-2 gap-3 rounded-2xl p-4">
            <div className={`rounded-xl p-2 ${p1Won ? 'bg-emerald-500/15 ring-1 ring-emerald-400/40' : ''}`}>
              <div className="sr-muted text-xs font-bold uppercase">Player 1</div>
              <div className="sr-accent mt-1 font-mono text-2xl font-black tabular-nums">
                {formatSec(p1TimeMs)}
              </div>
            </div>
            <div className={`rounded-xl p-2 ${p2Won ? 'bg-emerald-500/15 ring-1 ring-emerald-400/40' : ''}`}>
              <div className="sr-muted text-xs font-bold uppercase">Player 2</div>
              <div className="sr-accent-2 mt-1 font-mono text-2xl font-black tabular-nums">
                {formatSec(p2TimeMs)}
              </div>
            </div>
          </div>

          <div className="sr-well mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-bold text-amber-400">
            <Zap className="h-3.5 w-3.5" />+75 Brain XP
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleRematch}
              className="sr-primary-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold"
            >
              <RotateCcw className="h-4 w-4" />
              Rematch (New Seed)
            </button>
            <button
              type="button"
              onClick={onBackToLobby}
              className="sr-well-interactive sr-ink w-full cursor-pointer rounded-2xl py-3 text-sm font-semibold"
            >
              Back to Duel Lobby
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isP1Turn = phase === 'P1_PLAYING';
  const activeElapsed = isP1Turn ? p1TimeMs : p2TimeMs;

  return (
    <div className="flex flex-1 flex-col items-center px-3 py-2 sm:px-6">
      {/* Turn & Stopwatch Banner */}
      <div className="sr-glass mb-2 flex w-full max-w-md items-center justify-between rounded-2xl px-4 py-2">
        <span
          className={`text-xs font-extrabold uppercase tracking-wider ${
            isP1Turn ? 'sr-accent' : 'sr-accent-2'
          }`}
        >
          {isP1Turn ? "Player 1's Turn" : "Player 2's Turn"}
        </span>

        <div className="flex items-center gap-3 font-mono text-xs">
          {!isP1Turn && (
            <span className="sr-muted">Beat: {formatSec(p1TimeMs)}</span>
          )}
          <span className="sr-ink inline-flex items-center gap-1 font-black tabular-nums">
            <Timer className="h-3.5 w-3.5" />
            {formatSec(activeElapsed)}
          </span>
        </div>
      </div>

      {mode === 'ZIP_PATH' ? (
        <ZipPathMode
          key={`${phase}-${boardSeed}`}
          initialSize={5}
          seed={boardSeed}
          stageLabel={isP1Turn ? 'P1 · Zip Path' : 'P2 · Zip Path'}
          onStageComplete={isP1Turn ? handleP1Complete : handleP2Complete}
        />
      ) : (
        <MiniSudokuMode
          key={`${phase}-${boardSeed}`}
          initialSize={4}
          seed={boardSeed}
          stageLabel={isP1Turn ? 'P1 · Mini Sudoku' : 'P2 · Mini Sudoku'}
          onStageComplete={isP1Turn ? handleP1Complete : handleP2Complete}
        />
      )}
    </div>
  );
}
