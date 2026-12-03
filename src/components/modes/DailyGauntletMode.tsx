import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Award, CheckCircle2, Flame, RotateCcw, Sparkles, Zap } from 'lucide-react';
import { createSeededRng, getTodayDateKey } from '../../game/prng';
import { soundEngine } from '../../game/soundEngine';
import { PUZZLE_POOL, selectNextPuzzle } from '../puzzles/puzzlePool';
import { MatiksDuelMode } from './MatiksDuelMode';
import { MiniSudokuMode } from './MiniSudokuMode';
import { ZipPathMode } from './ZipPathMode';

export type GauntletKind = 'DAILY_MIX' | 'DAILY_CHALLENGE';

interface DailyGauntletModeProps {
  kind: GauntletKind;
  alreadyEarnedBadgeToday: boolean;
  onComplete: (result: { xpEarned: number; isDailyChallenge: boolean }) => void;
  onExit: () => void;
}

const STAGE_TITLES = [
  '1. Reflex Rush',
  '2. Matiks Duel',
  '3. Zip Path',
  '4. Mini Sudoku',
] as const;

export function DailyGauntletMode({
  kind,
  alreadyEarnedBadgeToday,
  onComplete,
  onExit,
}: DailyGauntletModeProps) {
  const todayKey = useMemo(() => getTodayDateKey(), []);
  const isDailyChallenge = kind === 'DAILY_CHALLENGE';
  const [runNonce, setRunNonce] = useState(0);

  const [stageIndex, setStageIndex] = useState(0);
  const [reflexCleared, setReflexCleared] = useState(0);
  const [reflexRoundKey, setReflexRoundKey] = useState(0);
  const [reflexFeedback, setReflexFeedback] = useState<'pass' | 'fail' | null>(null);
  const [reflexPuzzleId, setReflexPuzzleId] = useState<string>(() => {
    const rng = isDailyChallenge
      ? createSeededRng(`${todayKey}-reflex-init`)
      : Math.random;
    return selectNextPuzzle(PUZZLE_POOL, null, rng).id;
  });

  const [matiksStats, setMatiksStats] = useState<{ solved: number; total: number } | null>(
    null
  );
  const [completed, setCompleted] = useState(false);
  const awardedRef = useRef(false);

  const reflexTarget = isDailyChallenge ? 2 : 3;

  const activeReflexPuzzle = useMemo(
    () => PUZZLE_POOL.find((p) => p.id === reflexPuzzleId) ?? PUZZLE_POOL[0],
    [reflexPuzzleId]
  );

  // Brief stage-advance helper with clean cleanup
  const advanceTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (advanceTimerRef.current !== null) {
        window.clearTimeout(advanceTimerRef.current);
      }
    };
  }, []);

  const advanceToStage = useCallback((nextStage: number, delayMs = 450) => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
    }
    advanceTimerRef.current = window.setTimeout(() => {
      setStageIndex(nextStage);
      advanceTimerRef.current = null;
    }, delayMs);
  }, []);

  const handleReflexSuccess = useCallback(() => {
    soundEngine.playSuccessChime(reflexCleared + 1);
    setReflexFeedback('pass');
    const nextCleared = reflexCleared + 1;
    setReflexCleared(nextCleared);

    if (nextCleared >= reflexTarget) {
      advanceToStage(1, 350);
      return;
    }

    const rng = isDailyChallenge
      ? createSeededRng(`${todayKey}-reflex-${nextCleared}`)
      : Math.random;
    const nextPuzzle = selectNextPuzzle(PUZZLE_POOL, reflexPuzzleId, rng);
    setReflexPuzzleId(nextPuzzle.id);
    setReflexRoundKey((k) => k + 1);
  }, [reflexCleared, reflexTarget, isDailyChallenge, todayKey, reflexPuzzleId, advanceToStage]);

  const handleReflexFailure = useCallback(() => {
    soundEngine.playFailureBuzzer();
    setReflexFeedback('fail');
    const nextPuzzle = selectNextPuzzle(PUZZLE_POOL, reflexPuzzleId, Math.random);
    setReflexPuzzleId(nextPuzzle.id);
    setReflexRoundKey((k) => k + 1);
  }, [reflexPuzzleId]);

  const handleMatiksComplete = useCallback(
    (res: { score: number; solved: number; total: number }) => {
      setMatiksStats({ solved: res.solved, total: res.total });
      advanceToStage(2, 400);
    },
    [advanceToStage]
  );

  const handleZipComplete = useCallback(() => {
    advanceToStage(3, 550);
  }, [advanceToStage]);

  const handleSudokuComplete = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
    }
    advanceTimerRef.current = window.setTimeout(() => {
      setCompleted(true);
      if (!awardedRef.current) {
        awardedRef.current = true;
        const xpEarned = isDailyChallenge
          ? alreadyEarnedBadgeToday
            ? 100
            : 200
          : 120;
        onComplete({ xpEarned, isDailyChallenge });
      }
      advanceTimerRef.current = null;
    }, 550);
  }, [isDailyChallenge, alreadyEarnedBadgeToday, onComplete]);

  const handleRestartMix = () => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
    }
    awardedRef.current = false;
    setRunNonce((n) => n + 1);
    setStageIndex(0);
    setReflexCleared(0);
    setReflexRoundKey(0);
    setReflexFeedback(null);
    setMatiksStats(null);
    setCompleted(false);
    setReflexPuzzleId(selectNextPuzzle(PUZZLE_POOL, null, Math.random).id);
  };

  if (completed) {
    const xpEarned = isDailyChallenge
      ? alreadyEarnedBadgeToday
        ? 100
        : 200
      : 120;

    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-4">
        <div className="sr-glass w-full max-w-md rounded-3xl p-6 text-center sm:p-8">
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-4 py-1 text-xs font-bold uppercase tracking-widest text-amber-400">
            {isDailyChallenge ? (
              <>
                <Award className="h-4 w-4" />
                Daily Badge Earned!
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Daily Mix Complete!
              </>
            )}
          </div>

          <h2 className="sr-ink text-2xl font-black tracking-tight sm:text-3xl">
            {isDailyChallenge ? `${todayKey} Cleared` : '4-Stage Mix Complete'}
          </h2>
          <p className="sr-muted mt-1.5 text-xs sm:text-sm">
            Completed Reflex Rush, Matiks Duel ({matiksStats?.solved ?? 0}/
            {matiksStats?.total ?? 0}), Zip Path, and Mini Sudoku.
          </p>

          <div className="sr-well mt-5 flex flex-col items-center gap-2 rounded-2xl p-4">
            <div className="flex items-center gap-1.5 font-mono text-xl font-black text-amber-400">
              <Zap className="h-5 w-5" />+{xpEarned} Brain XP
            </div>
            {isDailyChallenge && (
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <Flame className="h-4 w-4" />
                Daily Streak updated!
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            {!isDailyChallenge && (
              <button
                type="button"
                onClick={handleRestartMix}
                className="sr-primary-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold shadow-lg"
              >
                <RotateCcw className="h-4 w-4" />
                Play Another Mix
              </button>
            )}
            <button
              type="button"
              onClick={onExit}
              className={`${
                isDailyChallenge ? 'sr-primary-btn' : 'sr-well-interactive sr-ink'
              } w-full cursor-pointer rounded-2xl px-5 py-3.5 text-sm font-bold`}
            >
              Back to Hub
            </button>
          </div>
        </div>
      </div>
    );
  }

  const ActiveReflexComponent = activeReflexPuzzle.Component;

  return (
    <div className="flex flex-1 flex-col items-center px-3 py-2 sm:px-6">
      {/* Stage Stepper */}
      <div className="sr-glass mb-2 flex w-full max-w-2xl flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2">
        <span className="sr-accent text-xs font-extrabold uppercase tracking-wider">
          {isDailyChallenge ? `Daily Challenge · ${todayKey}` : 'Daily Mix'}
        </span>
        <div className="flex items-center gap-1.5">
          {STAGE_TITLES.map((label, idx) => {
            const done = idx < stageIndex;
            const current = idx === stageIndex;
            return (
              <span
                key={label}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold sm:text-[11px] ${
                  done
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : current
                      ? 'sr-primary-btn'
                      : 'sr-well sr-muted opacity-70'
                }`}
              >
                {done && <CheckCircle2 className="h-3 w-3" />}
                {label}
              </span>
            );
          })}
        </div>
      </div>

      {/* Stage Content */}
      {stageIndex === 0 && (
        <div className="flex flex-1 flex-col items-center justify-center w-full max-w-xl">
          <div className="sr-glass w-full rounded-3xl p-4 sm:p-7">
            <div className="mb-3 flex items-center justify-between text-xs">
              <span className="sr-well sr-accent rounded-full px-3 py-0.5 font-bold uppercase tracking-wider">
                {activeReflexPuzzle.banner}
              </span>
              <span className="sr-muted font-mono font-bold">
                Reflex {reflexCleared}/{reflexTarget}
              </span>
            </div>

            {reflexFeedback === 'fail' && (
              <div className="mb-3 text-center text-xs font-semibold text-rose-400">
                Missed — stay sharp and clear {reflexTarget - reflexCleared} more!
              </div>
            )}

            <ActiveReflexComponent
              key={`${runNonce}-${reflexRoundKey}-${activeReflexPuzzle.id}`}
              difficultyLevel={isDailyChallenge ? 4 : 3}
              onSuccess={handleReflexSuccess}
              onFailure={handleReflexFailure}
            />
          </div>
        </div>
      )}

      {stageIndex === 1 && (
        <MatiksDuelMode
          key={`matiks-${runNonce}`}
          targetQuestions={isDailyChallenge ? 4 : 5}
          seed={isDailyChallenge ? `${todayKey}-matiks` : undefined}
          stageLabel={isDailyChallenge ? 'Daily · Matiks Duel' : 'Mix · Matiks Duel'}
          onStageComplete={handleMatiksComplete}
        />
      )}

      {stageIndex === 2 && (
        <ZipPathMode
          key={`zip-${runNonce}`}
          initialSize={isDailyChallenge ? 5 : 4}
          seed={isDailyChallenge ? `${todayKey}-zip` : undefined}
          stageLabel={isDailyChallenge ? 'Daily · Zip Path' : 'Mix · Zip Path'}
          onStageComplete={handleZipComplete}
        />
      )}

      {stageIndex === 3 && (
        <MiniSudokuMode
          key={`sudoku-${runNonce}`}
          initialSize={4}
          seed={isDailyChallenge ? `${todayKey}-sudoku` : undefined}
          stageLabel={isDailyChallenge ? 'Daily · Mini Sudoku' : 'Mix · Mini Sudoku'}
          onStageComplete={handleSudokuComplete}
        />
      )}
    </div>
  );
}
