import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Timer,
  XCircle,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../../game/soundEngine';
import {
  loadSeenQuizIds,
  saveSeenQuizIds,
  selectReplaySafeQuizQuestions,
  type PresentedQuizQuestion,
} from './brainQuizBank';

const QUESTION_DURATION_MS = 10000;
const SESSION_QUESTION_COUNT = 8;

interface BrainQuizModeProps {
  bestScore?: number;
  questionCount?: number;
  onFinishStandalone?: (result: { score: number; correct: number; xpEarned: number }) => void;
  onExit?: () => void;
}

export function BrainQuizMode({
  bestScore = 0,
  questionCount = SESSION_QUESTION_COUNT,
  onFinishStandalone,
  onExit,
}: BrainQuizModeProps) {
  const [session, setSession] = useState<{
    questions: PresentedQuizQuestion[];
  }>(() => {
    const seen = loadSeenQuizIds();
    const { questions, nextSeenIds } = selectReplaySafeQuizQuestions(questionCount, seen);
    saveSeenQuizIds(nextSeenIds);
    return { questions };
  });

  const [index, setIndex] = useState(0);
  const [timeLeftMs, setTimeLeftMs] = useState(QUESTION_DURATION_MS);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const awardedRef = useRef(false);

  const currentQuestion = session.questions[index];
  const isRevealed = selectedIndex !== null || timedOut;

  // 10-second per-question countdown loop
  useEffect(() => {
    if (finished || isRevealed) return;

    let frameId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - last));
      last = now;
      setTimeLeftMs((prev) => {
        const next = Math.max(0, prev - dt);
        if (next <= 0) {
          setTimedOut(true);
          soundEngine.playFailureBuzzer();
        }
        return next;
      });
      frameId = window.requestAnimationFrame(step);
    };

    frameId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [finished, isRevealed]);

  // Low-timer tick under 2.5s (25%)
  useEffect(() => {
    if (!finished && !isRevealed && timeLeftMs > 0 && timeLeftMs < QUESTION_DURATION_MS * 0.25) {
      soundEngine.playTimerTick();
    }
  }, [finished, isRevealed, timeLeftMs]);

  // Award Brain XP once at end of session
  useEffect(() => {
    if (!finished || awardedRef.current) return;
    awardedRef.current = true;
    const xpEarned = 20 + correctCount * 15;
    onFinishStandalone?.({ score, correct: correctCount, xpEarned });
  }, [finished, score, correctCount, onFinishStandalone]);

  const handleSelectOption = useCallback(
    (optIndex: number) => {
      if (finished || isRevealed || !currentQuestion) return;
      setSelectedIndex(optIndex);

      if (optIndex === currentQuestion.correctIndex) {
        const speedBonus = Math.round((timeLeftMs / QUESTION_DURATION_MS) * 50);
        setScore((s) => s + 100 + speedBonus);
        setCorrectCount((c) => c + 1);
        soundEngine.playSuccessChime(correctCount + 1);
      } else {
        soundEngine.playFailureBuzzer();
      }
    },
    [finished, isRevealed, currentQuestion, timeLeftMs, correctCount]
  );

  const handleNext = useCallback(() => {
    if (!isRevealed) return;
    if (index + 1 >= session.questions.length) {
      setFinished(true);
      return;
    }
    setIndex((i) => i + 1);
    setTimeLeftMs(QUESTION_DURATION_MS);
    setSelectedIndex(null);
    setTimedOut(false);
  }, [isRevealed, index, session.questions.length]);

  // Keyboard support: 1-4 to pick option, Enter/Space to advance after explanation
  useEffect(() => {
    if (finished) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isRevealed) {
        const optIdx = Number(e.key) - 1;
        if (optIdx >= 0 && optIdx < 4) {
          e.preventDefault();
          handleSelectOption(optIdx);
        }
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, isRevealed, handleSelectOption, handleNext]);

  const handleRestart = () => {
    const seen = loadSeenQuizIds();
    const { questions, nextSeenIds } = selectReplaySafeQuizQuestions(questionCount, seen);
    saveSeenQuizIds(nextSeenIds);
    awardedRef.current = false;
    setSession({ questions });
    setIndex(0);
    setTimeLeftMs(QUESTION_DURATION_MS);
    setSelectedIndex(null);
    setTimedOut(false);
    setScore(0);
    setCorrectCount(0);
    setFinished(false);
  };

  const accuracyPct = useMemo(
    () => Math.round((correctCount / Math.max(1, session.questions.length)) * 100),
    [correctCount, session.questions.length]
  );

  if (finished) {
    const xpEarned = 20 + correctCount * 15;
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-4 py-4">
        <div className="sr-glass w-full max-w-md rounded-3xl p-6 text-center sm:p-8">
          <div className="sr-well sr-accent mb-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-widest">
            <HelpCircle className="h-3.5 w-3.5" />
            Brain Quiz Complete
          </div>
          <div className="sr-accent font-mono text-4xl font-black tabular-nums sm:text-5xl">
            {score.toLocaleString()}
          </div>
          <div className="sr-muted mt-1 text-xs">
            {correctCount}/{session.questions.length} correct ({accuracyPct}%) · Best:{' '}
            {Math.max(bestScore, score).toLocaleString()}
          </div>

          <div className="sr-well mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold text-amber-400">
            <Zap className="h-3.5 w-3.5" />+{xpEarned} Brain XP Earned
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleRestart}
              className="sr-primary-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-bold shadow-lg"
            >
              <RotateCcw className="h-4 w-4" />
              New Replay-Safe Quiz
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

  const timePct = (timeLeftMs / QUESTION_DURATION_MS) * 100;
  const isCorrectChoice = selectedIndex === currentQuestion.correctIndex;

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-3 py-2 sm:px-6 sm:py-4">
      <div className="w-full max-w-xl">
        {/* Top Quiz HUD */}
        <div className="sr-glass mb-3 flex items-center justify-between rounded-2xl px-4 py-2.5">
          <div className="flex items-center gap-2">
            <HelpCircle className="sr-accent h-4 w-4" />
            <span className="sr-ink text-xs font-bold uppercase tracking-wider sm:text-sm">
              Brain Quiz
            </span>
            <span className="sr-well sr-muted rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold">
              {index + 1}/{session.questions.length}
            </span>
          </div>

          <div className="flex items-center gap-3 font-mono text-xs sm:text-sm">
            <span className="sr-ink font-black tabular-nums">{score} pts</span>
            <span
              className={`inline-flex items-center gap-1 font-bold tabular-nums ${
                timePct < 25 ? 'text-rose-400' : 'sr-accent'
              }`}
            >
              <Timer className="h-3.5 w-3.5" />
              {(timeLeftMs / 1000).toFixed(1)}s
            </span>
          </div>
        </div>

        {/* Question Card */}
        <div className="sr-glass rounded-3xl p-4 sm:p-6">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="sr-well sr-accent-2 rounded-full px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider">
              {currentQuestion.category}
            </span>
            <span className="sr-muted font-mono text-[11px]">
              {correctCount} correct
            </span>
          </div>

          <h2 className="sr-ink text-base font-bold leading-snug sm:text-lg">
            {currentQuestion.question}
          </h2>

          {/* 4 Multiple-Choice Options */}
          <div className="mt-4 flex flex-col gap-2.5">
            {currentQuestion.options.map((optText, optIdx) => {
              const isCorrectOption = optIdx === currentQuestion.correctIndex;
              const isPicked = optIdx === selectedIndex;

              let btnStateClass = 'sr-well-interactive sr-ink';
              if (isRevealed) {
                if (isCorrectOption) {
                  btnStateClass =
                    'border-emerald-400/70 bg-emerald-500/20 text-emerald-300';
                } else if (isPicked) {
                  btnStateClass = 'border-rose-400/70 bg-rose-500/20 text-rose-300';
                } else {
                  btnStateClass = 'sr-well sr-muted opacity-55';
                }
              }

              return (
                <button
                  key={`${currentQuestion.id}-${optIdx}`}
                  type="button"
                  disabled={isRevealed}
                  onClick={() => handleSelectOption(optIdx)}
                  className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left text-xs font-semibold transition-all sm:text-sm ${
                    isRevealed ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'
                  } ${btnStateClass}`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="sr-well flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold">
                      {optIdx + 1}
                    </span>
                    <span>{optText}</span>
                  </span>

                  {isRevealed && isCorrectOption && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  )}
                  {isRevealed && isPicked && !isCorrectOption && (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  )}
                </button>
              );
            })}
          </div>

          {/* 1-Line Explanation + Next Button */}
          {isRevealed && (
            <div className="sr-well mt-4 rounded-2xl p-3.5">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                {timedOut ? (
                  <span className="text-rose-400">Time Up!</span>
                ) : isCorrectChoice ? (
                  <span className="text-emerald-400">Correct!</span>
                ) : (
                  <span className="text-rose-400">Incorrect</span>
                )}
              </div>
              <p className="sr-ink text-xs leading-relaxed sm:text-sm">
                {currentQuestion.explanation}
              </p>

              <button
                type="button"
                onClick={handleNext}
                className="sr-primary-btn mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold uppercase tracking-wider sm:text-sm"
              >
                <span>
                  {index + 1 >= session.questions.length
                    ? 'See Quiz Results'
                    : 'Next Question'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* 10s Shrinking Progress Bar */}
        <div className="sr-well mt-3 h-3 w-full overflow-hidden rounded-full p-0.5">
          <div
            className={`h-full rounded-full ${
              timePct > 25
                ? 'bg-gradient-to-r from-cyan-400 to-emerald-400'
                : 'bg-gradient-to-r from-rose-500 to-red-500'
            }`}
            style={{ width: `${timePct}%` }}
          />
        </div>
      </div>
    </div>
  );
}
