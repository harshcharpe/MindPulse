import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Calculator, Flame, RotateCcw, Timer, Trophy, Zap } from 'lucide-react';
import { createSeededRng } from '../../game/prng';
import { soundEngine } from '../../game/soundEngine';
import { generateMatiksQuestion, type MatiksQuestion } from './matiksGenerator';

const SPRINT_MS = 45000;

interface MatiksDuelModeProps {
  bestScore?: number;
  /** When set, switches from 45s sprint into a fixed-count stage (for Daily Mix / Daily Challenge). */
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
    generateMatiksQuestion(1, rng)
  );
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [solved, setSolved] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [timeLeftMs, setTimeLeftMs] = useState(SPRINT_MS);
  const [finished, setFinished] = useState(false);
  const [feedback, setFeedback] = useState<'pass' | 'fail' | null>(null);
  const awardedRef = useRef(false);

  // 45s countdown loop in standalone sprint mode
  useEffect(() => {
    if (isStageMode || finished) return;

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

  // Award XP / notify parent once finished
  useEffect(() => {
    if (!finished || awardedRef.current) return;
    awardedRef.current = true;
    const xpEarned = Math.max(15, Math.round(score / 4));
    onFinishStandalone?.({ score, solved, xpEarned });
  }, [finished, score, solved, onFinishStandalone]);

  const handleAnswer = useCallback(
    (chosen: number) => {
      if (finished) return;
      const isCorrect = chosen === question.answer;
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);

      let nextScore = score;
      let nextSolved = solved;

      if (isCorrect) {
        const nextStreak = streak + 1;
        const mult = Math.min(3, 1 + Math.floor(nextStreak / 3) * 0.5);
        const pts = Math.round(50 * mult);
        nextScore = score + pts;
        nextSolved = solved + 1;
        setScore(nextScore);
        setStreak(nextStreak);
        setSolved(nextSolved);
        setFeedback('pass');
        soundEngine.playSuccessChime(nextStreak);
      } else {
        setStreak(0);
        setFeedback('fail');
        soundEngine.playFailureBuzzer();
      }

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

      const difficulty = Math.min(10, 1 + Math.floor(nextSolved / 3));
      setQuestionIndex(nextIndex);
      setQuestion(generateMatiksQuestion(difficulty, rng));
    },
    [
      finished,
      question.answer,
      attempts,
      score,
      solved,
      streak,
      questionIndex,
      isStageMode,
      targetQuestions,
      onStageComplete,
      rng,
    ]
  );

  // Number keys 1-4 for rapid desktop play
  useEffect(() => {
    if (finished) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < question.options.length) {
        e.preventDefault();
        handleAnswer(question.options[idx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, question.options, handleAnswer]);

  const handleRestart = () => {
    awardedRef.current = false;
    setQuestionIndex(0);
    setQuestion(generateMatiksQuestion(1, rng));
    setScore(0);
    setStreak(0);
    setSolved(0);
    setAttempts(0);
    setTimeLeftMs(SPRINT_MS);
    setFeedback(null);
    setFinished(false);
  };

  if (finished && !isStageMode) {
    const accuracy = attempts > 0 ? Math.round((solved / attempts) * 100) : 0;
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
            {solved} solved · {accuracy}% accuracy · Best: {Math.max(bestScore, score).toLocaleString()}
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
              Duel Again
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

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-3 py-3 sm:px-6">
      <div className="w-full max-w-xl">
        {/* Mode HUD */}
        <div className="sr-glass mb-4 flex items-center justify-between rounded-2xl px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-2">
            <Calculator className="sr-accent h-4 w-4" />
            <span className="sr-ink text-xs font-bold uppercase tracking-wider sm:text-sm">
              {stageLabel ?? 'Matiks Duel'}
            </span>
          </div>

          <div className="flex items-center gap-4 font-mono text-xs sm:text-sm">
            <span className="flex items-center gap-1 text-amber-400">
              <Flame className="h-3.5 w-3.5" />
              {streak}
            </span>
            <span className="sr-ink font-black tabular-nums">{score} pts</span>
            {isStageMode && targetQuestions !== undefined ? (
              <span className="sr-accent font-bold tabular-nums">
                {questionIndex + 1}/{targetQuestions}
              </span>
            ) : (
              <span className="sr-accent-2 flex items-center gap-1 font-bold tabular-nums">
                <Timer className="h-3.5 w-3.5" />
                {(timeLeftMs / 1000).toFixed(1)}s
              </span>
            )}
          </div>
        </div>

        {/* Question Card */}
        <div
          className={`sr-glass rounded-3xl p-5 text-center sm:p-8 ${
            feedback === 'pass'
              ? 'animate-flash-green'
              : feedback === 'fail'
                ? 'sr-glow-error'
                : 'sr-glow-cyan'
          }`}
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="sr-well sr-muted rounded-full px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider">
              {question.typeLabel}
            </span>
            {!isStageMode && (
              <span className="sr-muted flex items-center gap-1 text-[11px] font-medium">
                <Trophy className="h-3 w-3 text-amber-400" />
                Best: {bestScore.toLocaleString()}
              </span>
            )}
          </div>

          <div className="sr-well my-3 flex min-h-24 items-center justify-center rounded-2xl px-4 py-5 sm:min-h-28">
            <span className="sr-ink font-mono text-3xl font-black tracking-tight tabular-nums sm:text-5xl">
              {question.prompt}
            </span>
          </div>

          {/* 4 Multiple-Choice Answer Tiles */}
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-3.5">
            {question.options.map((opt, idx) => (
              <button
                key={`${questionIndex}-${opt}`}
                type="button"
                onClick={() => handleAnswer(opt)}
                className="sr-well-interactive sr-ink flex h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl font-mono text-2xl font-black shadow-md transition-all active:scale-[0.97] sm:h-16"
              >
                <span className="sr-muted hidden text-xs font-medium sm:inline">
                  [{idx + 1}]
                </span>
                <span>{opt}</span>
              </button>
            ))}
          </div>
        </div>

        {!isStageMode && (
          <div className="sr-well mt-4 h-3 w-full overflow-hidden rounded-full p-0.5">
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
