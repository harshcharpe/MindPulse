import { useCallback, useEffect, useRef, useState } from 'react';
import { Columns2, Delete, Lock, RotateCcw, Smartphone, Trophy, Zap } from 'lucide-react';
import { soundEngine } from '../../game/soundEngine';
import {
  evaluateMatiksInput,
  generateMatiksQuestion,
  type MatiksQuestion,
} from '../modes/matiksGenerator';
import { generateDuelRound, type DuelRound } from './duelRoundGenerator';

const WIN_TARGET = 10;

const P1_KEYS = ['A', 'S', 'D', 'F'] as const;
const P2_KEYS = ['J', 'K', 'L', ';'] as const;

export type SplitScreenMode = 'REFLEX_RUSH' | 'MATIKS';

interface LocalSplitScreenDuelProps {
  mode: SplitScreenMode;
  onAwardXp: (xpEarned: number) => void;
  onBackToLobby: () => void;
}

export function LocalSplitScreenDuel({
  mode,
  onAwardXp,
  onBackToLobby,
}: LocalSplitScreenDuelProps) {
  // Default to Tabletop 180° on mobile/tablets (< 768px) and Side-by-Side on desktop, toggleable anytime.
  const [tabletopMode, setTabletopMode] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : true
  );

  const [roundIndex, setRoundIndex] = useState(0);
  const [reflexRound, setReflexRound] = useState<DuelRound>(() => generateDuelRound(0, 4));
  const [matiksQuestion, setMatiksQuestion] = useState<MatiksQuestion>(() =>
    generateMatiksQuestion(1)
  );

  const [p1Score, setP1Score] = useState(0);
  const [p2Score, setP2Score] = useState(0);
  const [p1Locked, setP1Locked] = useState(false);
  const [p2Locked, setP2Locked] = useState(false);

  const [p1Typed, setP1Typed] = useState('');
  const [p2Typed, setP2Typed] = useState('');
  const [p1ErrorFlash, setP1ErrorFlash] = useState(false);
  const [p2ErrorFlash, setP2ErrorFlash] = useState(false);

  const [roundWinner, setRoundWinner] = useState<'P1' | 'P2' | 'NONE' | null>(null);
  const [matchWinner, setMatchWinner] = useState<'P1' | 'P2' | null>(null);

  const advanceTimerRef = useRef<number | null>(null);
  const awardedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  const advanceRound = useCallback(
    (nextP1: number, nextP2: number, currentIdx: number) => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
      advanceTimerRef.current = window.setTimeout(() => {
        if (nextP1 >= WIN_TARGET || nextP2 >= WIN_TARGET) {
          setMatchWinner(nextP1 >= WIN_TARGET ? 'P1' : 'P2');
          if (!awardedRef.current) {
            awardedRef.current = true;
            onAwardXp(75);
          }
          return;
        }

        const nextIdx = currentIdx + 1;
        setRoundIndex(nextIdx);
        if (mode === 'REFLEX_RUSH') {
          setReflexRound(generateDuelRound(nextIdx, Math.min(9, 3 + Math.floor(nextIdx / 2))));
        } else {
          const tier = 1 + Math.floor(Math.max(nextP1, nextP2) / 3);
          setMatiksQuestion(generateMatiksQuestion(tier));
        }
        setP1Locked(false);
        setP2Locked(false);
        setP1Typed('');
        setP2Typed('');
        setP1ErrorFlash(false);
        setP2ErrorFlash(false);
        setRoundWinner(null);
      }, 450);
    },
    [mode, onAwardXp]
  );

  // Reflex Rush answer handler
  const handleReflexPick = useCallback(
    (player: 'P1' | 'P2', optionIdx: number) => {
      if (mode !== 'REFLEX_RUSH' || matchWinner || roundWinner !== null) return;
      if (player === 'P1' && p1Locked) return;
      if (player === 'P2' && p2Locked) return;
      const option = reflexRound.options[optionIdx];
      if (!option) return;

      if (option.isCorrect) {
        soundEngine.playSuccessChime(roundIndex + 1);
        const nextP1 = player === 'P1' ? p1Score + 1 : p1Score;
        const nextP2 = player === 'P2' ? p2Score + 1 : p2Score;
        setP1Score(nextP1);
        setP2Score(nextP2);
        setRoundWinner(player);
        advanceRound(nextP1, nextP2, roundIndex);
        return;
      }

      soundEngine.playFailureBuzzer();
      const nextP1Locked = player === 'P1' ? true : p1Locked;
      const nextP2Locked = player === 'P2' ? true : p2Locked;
      setP1Locked(nextP1Locked);
      setP2Locked(nextP2Locked);

      if (nextP1Locked && nextP2Locked) {
        setRoundWinner('NONE');
        advanceRound(p1Score, p2Score, roundIndex);
      }
    },
    [
      mode,
      matchWinner,
      roundWinner,
      p1Locked,
      p2Locked,
      reflexRound.options,
      roundIndex,
      p1Score,
      p2Score,
      advanceRound,
    ]
  );

  // Matiks auto-submit keypad handler per player
  const evaluatePlayerMatiks = useCallback(
    (player: 'P1' | 'P2', candidate: string) => {
      if (mode !== 'MATIKS' || matchWinner || roundWinner !== null) return;
      const status = evaluateMatiksInput(candidate, matiksQuestion.answer);

      if (status === 'PARTIAL') {
        if (player === 'P1') {
          setP1Typed(candidate);
          setP1ErrorFlash(false);
        } else {
          setP2Typed(candidate);
          setP2ErrorFlash(false);
        }
        return;
      }

      if (status === 'EXACT_MATCH') {
        soundEngine.playSuccessChime(roundIndex + 1);
        const nextP1 = player === 'P1' ? p1Score + 1 : p1Score;
        const nextP2 = player === 'P2' ? p2Score + 1 : p2Score;
        setP1Score(nextP1);
        setP2Score(nextP2);
        setRoundWinner(player);
        advanceRound(nextP1, nextP2, roundIndex);
        return;
      }

      // MISMATCH -> clear that player's buffer with brief red flash
      soundEngine.playFailureBuzzer();
      if (player === 'P1') {
        setP1Typed('');
        setP1ErrorFlash(true);
      } else {
        setP2Typed('');
        setP2ErrorFlash(true);
      }
    },
    [mode, matchWinner, roundWinner, matiksQuestion.answer, roundIndex, p1Score, p2Score, advanceRound]
  );

  // Dual-player keyboard listener for Reflex Rush (P1: A/S/D/F, P2: J/K/L/;)
  useEffect(() => {
    if (mode !== 'REFLEX_RUSH' || matchWinner || roundWinner !== null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const upper = e.key.toUpperCase();
      const p1Idx = P1_KEYS.indexOf(upper as (typeof P1_KEYS)[number]);
      if (p1Idx !== -1 && p1Idx < reflexRound.options.length) {
        e.preventDefault();
        handleReflexPick('P1', p1Idx);
        return;
      }
      const p2Idx = P2_KEYS.indexOf(upper as (typeof P2_KEYS)[number]);
      if (p2Idx !== -1 && p2Idx < reflexRound.options.length) {
        e.preventDefault();
        handleReflexPick('P2', p2Idx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, matchWinner, roundWinner, reflexRound.options.length, handleReflexPick]);

  const handleRematch = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
    }
    awardedRef.current = false;
    setRoundIndex(0);
    setReflexRound(generateDuelRound(0, 4));
    setMatiksQuestion(generateMatiksQuestion(1));
    setP1Score(0);
    setP2Score(0);
    setP1Locked(false);
    setP2Locked(false);
    setP1Typed('');
    setP2Typed('');
    setP1ErrorFlash(false);
    setP2ErrorFlash(false);
    setRoundWinner(null);
    setMatchWinner(null);
  };

  if (matchWinner) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-4">
        <div className="sr-glass w-full max-w-md rounded-3xl p-6 text-center sm:p-8">
          <div className="sr-well sr-accent mb-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-widest">
            {mode === 'REFLEX_RUSH' ? 'Reflex Rush' : 'Matiks'} · 2P Split-Screen
          </div>

          <Trophy className="mx-auto mb-2 h-9 w-9 text-amber-400" />
          <h2 className="sr-ink text-3xl font-black tracking-tight">
            {matchWinner === 'P1' ? 'PLAYER 1 WINS!' : 'PLAYER 2 WINS!'}
          </h2>

          <div className="sr-well mt-4 grid grid-cols-3 items-center rounded-2xl p-4">
            <div>
              <div className="sr-muted text-xs font-bold uppercase">P1</div>
              <div className="sr-accent font-mono text-3xl font-black">{p1Score}</div>
            </div>
            <div className="sr-muted font-mono text-xs font-bold">FIRST TO {WIN_TARGET}</div>
            <div>
              <div className="sr-muted text-xs font-bold uppercase">P2</div>
              <div className="sr-accent-2 font-mono text-3xl font-black">{p2Score}</div>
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
              Play Rematch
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

  const renderPlayerPanel = (player: 'P1' | 'P2') => {
    const isP1 = player === 'P1';
    const score = isP1 ? p1Score : p2Score;
    const locked = isP1 ? p1Locked : p2Locked;
    const typed = isP1 ? p1Typed : p2Typed;
    const errFlash = isP1 ? p1ErrorFlash : p2ErrorFlash;
    const wonRound = roundWinner === player;
    const keys = isP1 ? P1_KEYS : P2_KEYS;
    const shouldRotate = isP1 && tabletopMode;

    return (
      <section
        className={`sr-glass flex flex-col justify-between rounded-3xl p-3.5 transition-all sm:p-5 ${
          shouldRotate ? 'rotate-180' : ''
        } ${
          wonRound
            ? 'animate-flash-green'
            : locked || errFlash
              ? 'sr-glow-error'
              : ''
        }`}
      >
        {/* Player Header */}
        <div className="mb-2 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span
              className={`font-extrabold uppercase tracking-wider ${
                isP1 ? 'sr-accent' : 'sr-accent-2'
              }`}
            >
              Player {isP1 ? '1' : '2'}
            </span>
            <span className="sr-well sr-ink rounded-full px-2.5 py-0.5 font-mono text-xs font-black">
              {score} / {WIN_TARGET}
            </span>
          </div>

          {wonRound ? (
            <span className="font-bold text-emerald-400">+1 Point!</span>
          ) : locked ? (
            <span className="inline-flex items-center gap-1 font-bold text-rose-400">
              <Lock className="h-3.5 w-3.5" />
              Locked
            </span>
          ) : mode === 'REFLEX_RUSH' ? (
            <span className="sr-muted hidden font-mono text-[11px] sm:inline">
              Keys: {keys.slice(0, reflexRound.options.length).join(' ')}
            </span>
          ) : (
            <span className="sr-muted font-mono text-[11px]">{matiksQuestion.typeLabel}</span>
          )}
        </div>

        {/* Prompt & Controls */}
        {mode === 'REFLEX_RUSH' ? (
          <div>
            <div className="sr-muted text-center text-[10px] font-extrabold uppercase tracking-[0.16em]">
              {reflexRound.badge} · {reflexRound.prompt}
            </div>
            <div className="sr-well my-2 flex min-h-14 items-center justify-center rounded-2xl px-3 py-2">
              <span
                className={`font-mono text-2xl font-black sm:text-3xl ${
                  reflexRound.stimulusClass ?? 'sr-ink'
                }`}
              >
                {reflexRound.stimulus}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {reflexRound.options.map((opt, idx) => (
                <button
                  key={`${player}-${roundIndex}-${idx}`}
                  type="button"
                  disabled={locked || roundWinner !== null}
                  onClick={() => handleReflexPick(player, idx)}
                  className={`flex h-11 items-center justify-center gap-1.5 rounded-xl border px-2 text-sm font-black transition-all sm:h-12 ${
                    roundWinner !== null && opt.isCorrect
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                      : opt.buttonClass
                        ? `cursor-pointer ${opt.buttonClass}`
                        : 'sr-well-interactive sr-ink cursor-pointer active:scale-95'
                  } disabled:cursor-not-allowed`}
                >
                  <span className="hidden text-[11px] opacity-60 sm:inline">
                    [{keys[idx]}]
                  </span>
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <div className="sr-well mb-2 flex items-center justify-between rounded-2xl px-3.5 py-2">
              <span className="sr-ink font-mono text-lg font-black tabular-nums sm:text-2xl">
                {matiksQuestion.prompt}
              </span>
              <span className="sr-glass min-w-16 rounded-xl px-2.5 py-1 text-center font-mono text-lg font-black tabular-nums">
                {typed ? (
                  <span className={isP1 ? 'sr-accent' : 'sr-accent-2'}>{typed}</span>
                ) : (
                  <span className="sr-muted opacity-40">_</span>
                )}
              </span>
            </div>

            {/* Compact Auto-Submit Numeric Keypad */}
            <div className="grid grid-cols-4 gap-1.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={roundWinner !== null}
                  onClick={() => {
                    if (typed.replace('-', '').length < 5) {
                      evaluatePlayerMatiks(player, `${typed}${d}`);
                    }
                  }}
                  className="sr-well-interactive sr-ink flex h-9 cursor-pointer items-center justify-center rounded-xl font-mono text-base font-black active:scale-95 sm:h-10"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                disabled={roundWinner !== null}
                onClick={() => {
                  const next = typed.startsWith('-') ? typed.slice(1) : `-${typed}`;
                  evaluatePlayerMatiks(player, next);
                }}
                className="sr-well-interactive sr-accent-2 flex h-9 cursor-pointer items-center justify-center rounded-xl font-mono text-xs font-extrabold uppercase sm:h-10"
              >
                − Neg
              </button>
              <button
                type="button"
                disabled={roundWinner !== null}
                onClick={() => {
                  if (player === 'P1') {
                    setP1Typed('');
                    setP1ErrorFlash(false);
                  } else {
                    setP2Typed('');
                    setP2ErrorFlash(false);
                  }
                }}
                aria-label="Clear"
                className="sr-well-interactive flex h-9 cursor-pointer items-center justify-center gap-1 rounded-xl font-mono text-xs font-extrabold uppercase text-rose-400 sm:h-10"
              >
                <Delete className="h-3.5 w-3.5" />
                Clr
              </button>
            </div>
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-3 py-2 sm:px-6">
      {/* Center Control / Layout Toggle Strip */}
      <div className="sr-glass mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2">
        <div className="flex items-center gap-2 font-mono text-xs font-bold">
          <span className="sr-accent">P1: {p1Score}</span>
          <span className="sr-muted">· First to {WIN_TARGET} ·</span>
          <span className="sr-accent-2">P2: {p2Score}</span>
        </div>

        <button
          type="button"
          onClick={() => setTabletopMode((v) => !v)}
          className="sr-well-interactive sr-ink inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
        >
          {tabletopMode ? (
            <>
              <Columns2 className="sr-accent h-3.5 w-3.5" />
              Switch to Side-by-Side
            </>
          ) : (
            <>
              <Smartphone className="sr-accent h-3.5 w-3.5" />
              Switch to Tabletop 180°
            </>
          )}
        </button>
      </div>

      {/* Adaptive Split Viewport: Tabletop Stacked (P1 180°) vs Desktop Side-by-Side */}
      <div
        className={
          tabletopMode
            ? 'mx-auto flex w-full max-w-lg flex-col gap-3'
            : 'grid grid-cols-1 gap-3 md:grid-cols-2'
        }
      >
        {renderPlayerPanel('P1')}
        {renderPlayerPanel('P2')}
      </div>
    </div>
  );
}
