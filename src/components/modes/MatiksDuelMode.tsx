import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calculator,
  Delete,
  Flame,
  Gauge,
  RotateCcw,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import { createSeededRng } from '../../game/prng';
import { soundEngine } from '../../game/soundEngine';
import {
  computeMatiksTier,
  evaluateMatiksInput,
  generateMatiksQuestion,
  getMatiksTierLabel,
  type MatiksQuestion,
} from './matiksGenerator';

const SPRINT_MS = 60000;

interface MatiksDuelModeProps {
  bestScore?: number;
  /** When set, switches from 60s sprint into a fixed-count stage (for Daily Mix / Daily Challenge). */
  targetQuestions?: number;
  seed?: string;
  stageLabel?: string;
  onFinishStandalone?: (result: { score: number; solved: number; xpEarned: number }) => void;
  onStageComplete?: (result: { score: number; solved: number; total: number }) => void;
  onExit?: () => void;
}

export function MatiksDuelMode({
  bestScore = 0,
  targetQuestions,
  seed,
  stageLabel,
  onFinishStandalone,
  onStageComplete,
  onExit,
}: MatiksDuelModeProps) {
  const isStageMode = targetQuestions !== undefined;
  const rng = useMemo(() => (seed ? createSeededRng(seed) : Math.random), [seed]);

  const [questionIndex, setQuestionIndex] = useState(0);
  const [question, setQuestion] = useState<MatiksQuestion>(() =>
    generateMatiksQuestion(0, rng, true)
  );
  const [typedInput, setTypedInput] = useState('');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [solved, setSolved] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [timeLeftMs, setTimeLeftMs] = useState(SPRINT_MS);
  const [stageElapsedMs, setStageElapsedMs] = useState(0);
  const [finished, setFinished] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'pass' | 'fail'; nonce: number } | null>(
    null
  );
  const awardedRef = useRef(false);

  const multiplier = Math.min(5.0, Number((1 + Math.floor(streak / 3) * 0.5).toFixed(1)));
  const currentTier = computeMatiksTier(solved);
  const tierLabel = getMatiksTierLabel(currentTier);

  // 60s sprint countdown (or elapsed stopwatch in stage mode for PPM)
  useEffect(() => {
    if (finished) return;

    let frameId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - last));
      last = now;

      if (isStageMode) {
        setStageElapsedMs((prev) => prev + dt);
      } else {
        setTimeLeftMs((prev) => {
          const next = Math.max(0, prev - dt);
          if (next <= 0) {
            setFinished(true);
          }
          return next;
        });
      }

      frameId = window.requestAnimationFrame(step);
    };

    frameId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [isStageMode, finished]);

  // Low-timer tick under 25%
  useEffect(() => {
    if (!isStageMode && !finished && timeLeftMs > 0 && timeLeftMs < SPRINT_MS * 0.25) {
      soundEngine.playTimerTick();
    }
  }, [isStageMode, finished, timeLeftMs]);

  // Award XP once sprint ends
  useEffect(() => {
    if (!finished || isStageMode || awardedRef.current) return;
    awardedRef.current = true;
    const xpEarned = Math.max(15, Math.round(score / 4));
    onFinishStandalone?.({ score, solved, xpEarned });
  }, [finished, isStageMode, score, solved, onFinishStandalone]);

  const elapsedMs = isStageMode ? stageElapsedMs : SPRINT_MS - timeLeftMs;
  const livePpm =
    solved === 0 ? 0 : Math.round((solved / Math.max(elapsedMs, 3000)) * 60000);

  const processInputCandidate = useCallback(
    (nextInput: string) => {
      if (finished) return;
      const status = evaluateMatiksInput(nextInput, question.answer);

      if (status === 'PARTIAL') {
        setTypedInput(nextInput);
        return;
      }

      if (status === 'EXACT_MATCH') {
        const nextStreak = streak + 1;
        const nextMult = Math.min(5.0, Number((1 + Math.floor(nextStreak / 3) * 0.5).toFixed(1)));
        const pts = Math.round(50 * nextMult);
        const nextScore = score + pts;
        const nextSolved = solved + 1;

        setScore(nextScore);
        setStreak(nextStreak);
        setSolved(nextSolved);
        setTypedInput('');
        setFeedback((prev) => ({ type: 'pass', nonce: (prev?.nonce ?? 0) + 1 }));
        soundEngine.playSuccessChime(nextStreak);

        const nextIndex = questionIndex + 1;
        if (isStageMode && targetQuestions !== undefined && nextIndex >= targetQuestions) {
          setFinished(true);
          onStageComplete?.({
            score: nextScore,
            solved: nextSolved,
            total: targetQuestions,
          });
          return;
        }

        setQuestionIndex(nextIndex);
        setQuestion(generateMatiksQuestion(nextSolved, rng, true));
        return;
      }

      // MISMATCH: wrong digit / impossible value -> reset streak, buzzer, clear input cleanly
      setStreak(0);
      setMistakes((m) => m + 1);
      setTypedInput('');
      setFeedback((prev) => ({ type: 'fail', nonce: (prev?.nonce ?? 0) + 1 }));
      soundEngine.playFailureBuzzer();
    },
    [
      finished,
      question.answer,
      streak,
      score,
      solved,
      questionIndex,
      isStageMode,
      targetQuestions,
      onStageComplete,
      rng,
    ]
  );

  const handleDigitPress = useCallback(
    (digit: string) => {
      if (finished) return;
      if (typedInput.replace('-', '').length >= 5) return;
      processInputCandidate(`${typedInput}${digit}`);
    },
    [finished, typedInput, processInputCandidate]
  );

  const handleToggleNegative = useCallback(() => {
    if (finished) return;
    const nextInput = typedInput.startsWith('-') ? typedInput.slice(1) : `-${typedInput}`;
    processInputCandidate(nextInput);
  }, [finished, typedInput, processInputCandidate]);

  const handleClear = useCallback(() => {
    if (finished) return;
    setTypedInput('');
  }, [finished]);

  const handleBackspace = useCallback(() => {
    if (finished || typedInput.length === 0) return;
    setTypedInput((prev) => prev.slice(0, -1));
  }, [finished, typedInput]);

  // Physical keyboard support (0-9, -, Backspace, Escape/C for Clear) — no Enter required!
  useEffect(() => {
    if (finished) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigitPress(e.key);
        return;
      }
      if (e.key === '-') {
        e.preventDefault();
        handleToggleNegative();
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
        return;
      }
      if (e.key === 'Escape' || e.key === 'c' || e.key === 'C' || e.key === 'Delete') {
        e.preventDefault();
        handleClear();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, handleDigitPress, handleToggleNegative, handleBackspace, handleClear]);

  const handleRestart = () => {
    awardedRef.current = false;
    setQuestionIndex(0);
    setQuestion(generateMatiksQuestion(0, rng, true));
    setTypedInput('');
    setScore(0);
    setStreak(0);
    setSolved(0);
    setMistakes(0);
    setTimeLeftMs(SPRINT_MS);
    setStageElapsedMs(0);
    setFeedback(null);
    setFinished(false);
  };

  if (finished && !isStageMode) {
    const totalTries = solved + mistakes;
    const accuracy = totalTries > 0 ? Math.round((solved / totalTries) * 100) : 0;
    const finalPpm = solved; // 60-second sprint -> solved count == problems per minute!
    const xpEarned = Math.max(15, Math.round(score / 4));

    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-4">
        <div className="sr-glass w-full max-w-md rounded-3xl p-6 text-center sm:p-8">
          <div className="sr-well sr-accent mb-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-widest">
            <Calculator className="h-3.5 w-3.5" />
            Matiks Duel Complete
          </div>
          <div className="sr-accent font-mono text-4xl font-black tabular-nums sm:text-5xl">
            {score.toLocaleString()}
          </div>
          <div className="sr-muted mt-1 text-xs">
            {solved} solved · {finalPpm} PPM · {accuracy}% accuracy · Best:{' '}
            {Math.max(bestScore, score).toLocaleString()}
          </div>

          <div className="sr-well mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold text-amber-400">
            <Zap className="h-3.5 w-3.5" />+{xpEarned} Brain XP Earned
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleRestart}
              className="sr-primary-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold shadow-lg transition-all hover:brightness-110"
            >
              <RotateCcw className="h-4 w-4" />
              Duel Again (60s)
            </button>
            {onExit && (
              <button
                type="button"
                onClick={onExit}
                className="sr-well-interactive sr-ink w-full cursor-pointer rounded-2xl px-5 py-3 text-sm font-semibold"
              >
                Back to Hub
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const timePct = (timeLeftMs / SPRINT_MS) * 100;
  const tierProgress = solved % 5;

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-3 py-2 sm:px-6 sm:py-3">
      <div className="w-full max-w-md">
        {/* Top Mode HUD: Score, Combo Multiplier, Live PPM, Timer */}
        <div className="sr-glass mb-2.5 flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2 sm:mb-3 sm:px-5 sm:py-2.5">
          <div className="flex flex-col">
            <span className="sr-muted text-[10px] font-semibold uppercase tracking-wider">
              {stageLabel ?? 'Matiks Duel'}
            </span>
            <span className="sr-ink font-mono text-lg font-black leading-tight tabular-nums sm:text-xl">
              {score.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center gap-3 font-mono text-xs sm:gap-4">
            <div className="flex flex-col items-center">
              <span className="sr-muted flex items-center gap-0.5 text-[10px] font-semibold uppercase">
                <Gauge className="h-3 w-3 text-cyan-400" />
                PPM
              </span>
              <span className="sr-accent font-black tabular-nums">{livePpm}</span>
            </div>

            <div className="flex flex-col items-center">
              <span className="sr-muted flex items-center gap-0.5 text-[10px] font-semibold uppercase">
                <Flame className="h-3 w-3 text-amber-400" />
                Combo
              </span>
              <span className="font-black tabular-nums text-amber-400">
                {multiplier.toFixed(1)}x
              </span>
            </div>

            {isStageMode && targetQuestions !== undefined ? (
              <div className="flex flex-col items-end">
                <span className="sr-muted text-[10px] font-semibold uppercase">Goal</span>
                <span className="sr-accent-2 font-black tabular-nums">
                  {questionIndex + 1}/{targetQuestions}
                </span>
              </div>
            ) : (
              <div className="flex flex-col items-end">
                <span className="sr-muted flex items-center gap-0.5 text-[10px] font-semibold uppercase">
                  <Timer className="h-3 w-3" />
                  Time
                </span>
                <span className="sr-accent-2 font-black tabular-nums">
                  {(timeLeftMs / 1000).toFixed(1)}s
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Central Equation + Typed Answer Display */}
        <div
          key={feedback?.nonce ?? 0}
          className={`sr-glass rounded-3xl p-3.5 text-center sm:p-5 ${
            feedback?.type === 'pass'
              ? 'animate-flash-green'
              : feedback?.type === 'fail'
                ? 'sr-glow-error animate-shake'
                : 'sr-glow-cyan'
          }`}
        >
          <div className="mb-2 flex items-center justify-between gap-2 text-[11px]">
            <span className="sr-well sr-accent rounded-full px-2.5 py-0.5 font-bold uppercase tracking-wider">
              {tierLabel} ({tierProgress}/5)
            </span>
            <span className="sr-muted flex items-center gap-1 font-medium">
              {!isStageMode && <Trophy className="h-3 w-3 text-amber-400" />}
              {question.typeLabel}
            </span>
          </div>

          {/* Equation */}
          <div className="sr-well rounded-2xl px-3 py-3 sm:py-4">
            <div className="sr-ink font-mono text-2xl font-black tracking-tight tabular-nums sm:text-4xl">
              {question.prompt}
            </div>

            {/* Live Auto-Submit Answer Slot */}
            <div className="mt-2 flex items-center justify-center gap-2">
              <span className="sr-muted text-xs font-semibold uppercase tracking-wider">
                Ans:
              </span>
              <div className="sr-glass min-w-24 rounded-xl px-4 py-1 font-mono text-2xl font-black tabular-nums">
                {typedInput ? (
                  <span className="sr-accent">{typedInput}</span>
                ) : (
                  <span className="sr-muted opacity-40">_</span>
                )}
              </div>
            </div>
          </div>

          {/* Custom Auto-Submit Numeric Keypad (0-9, Clear, Negative) */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => handleDigitPress(digit)}
                className="sr-well-interactive sr-ink flex h-11 cursor-pointer items-center justify-center rounded-xl font-mono text-xl font-black transition-all active:scale-95 sm:h-12"
              >
                {digit}
              </button>
            ))}

            <button
              type="button"
              onClick={handleToggleNegative}
              aria-label="Negative sign"
              className="sr-well-interactive sr-accent-2 flex h-11 cursor-pointer items-center justify-center rounded-xl font-mono text-sm font-extrabold uppercase tracking-wider transition-all active:scale-95 sm:h-12"
            >
              − Neg
            </button>

            <button
              type="button"
              onClick={() => handleDigitPress('0')}
              className="sr-well-interactive sr-ink flex h-11 cursor-pointer items-center justify-center rounded-xl font-mono text-xl font-black transition-all active:scale-95 sm:h-12"
            >
              0
            </button>

            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear input"
              className="sr-well-interactive flex h-11 cursor-pointer items-center justify-center gap-1 rounded-xl font-mono text-xs font-extrabold uppercase tracking-wider text-rose-400 transition-all active:scale-95 sm:h-12"
            >
              <Delete className="h-4 w-4" />
              Clear
            </button>
          </div>
        </div>

        {/* 60-Second Sprint Progress Bar */}
        {!isStageMode && (
          <div className="sr-well mt-2.5 h-3 w-full overflow-hidden rounded-full p-0.5 sm:mt-3">
            <div
              className={`h-full rounded-full ${
                timePct > 25
                  ? 'bg-gradient-to-r from-cyan-400 to-emerald-400'
                  : 'bg-gradient-to-r from-rose-500 to-red-500'
              }`}
              style={{ width: `${timePct}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
