import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { GameOverScreen } from './components/GameOverScreen';
import { GameplayScreen } from './components/GameplayScreen';
import { StartScreen, type HubLaunchTarget } from './components/StartScreen';
import { TopNavBar } from './components/TopNavBar';
import { CompetitiveArena } from './components/competitive/CompetitiveArena';
import { DailyGauntletMode } from './components/modes/DailyGauntletMode';
import { BrainQuizMode } from './components/modes/BrainQuizMode';
import { MatiksDuelMode } from './components/modes/MatiksDuelMode';
import { MiniSudokuMode } from './components/modes/MiniSudokuMode';
import { ZipPathMode } from './components/modes/ZipPathMode';
import {
  awardHubXp,
  loadHubProgress,
  saveHubProgress,
  type HubProgressState,
} from './game/hubStorage';
import { getTodayDateKey } from './game/prng';
import { soundEngine } from './game/soundEngine';
import { useEloRating } from './game/useEloRating';
import { useGameManager } from './game/useGameManager';

type ActiveHubView =
  | 'HUB'
  | 'REFLEX'
  | 'MATIKS'
  | 'ZIP'
  | 'SUDOKU'
  | 'QUIZ'
  | 'DAILY_MIX'
  | 'DAILY_CHALLENGE'
  | 'COMPETITIVE';

export function App() {
  const {
    state,
    isRoundTimerPaused,
    setRoundTimerPaused,
    setActiveCategory,
    startGame,
    passRound,
    failRound,
    returnToStart,
    selectTheme,
  } = useGameManager();

  const [hubView, setHubView] = useState<ActiveHubView>('HUB');
  const [hubProgress, setHubProgress] = useState<HubProgressState>(() => loadHubProgress());
  const { eloState, recordMatchResult } = useEloRating();
  const [isMuted, setIsMuted] = useState(() => soundEngine.isMuted());
  const [isShaking, setIsShaking] = useState(false);

  const lastSoundNonceRef = useRef<number>(0);
  const reflexXpAwardedForScreenRef = useRef(false);

  // Persist Hub progress (Brain XP, Daily Streak, Daily Badge, Mode bests)
  useEffect(() => {
    saveHubProgress(hubProgress);
  }, [hubProgress]);

  // Sync active theme attribute to <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.activeTheme);
  }, [state.activeTheme]);

  // Award Brain XP & daily activity when a Reflex Rush run reaches GAME_OVER
  useEffect(() => {
    if (hubView !== 'REFLEX') return;
    if (state.screen === 'GAME_OVER' && !reflexXpAwardedForScreenRef.current) {
      reflexXpAwardedForScreenRef.current = true;
      const earned = Math.max(10, Math.round(state.score / 10));
      const timerId = window.setTimeout(() => {
        setHubProgress((prev) =>
          awardHubXp(prev, earned, { markDailyActivity: true })
        );
      }, 0);
      return () => window.clearTimeout(timerId);
    }
    if (state.screen === 'PLAYING') {
      reflexXpAwardedForScreenRef.current = false;
    }
    return undefined;
  }, [hubView, state.screen, state.score]);

  const handleToggleMute = () => {
    const nextMuted = soundEngine.toggleMuted();
    setIsMuted(nextMuted);
  };

  const handleBackToHub = useCallback(() => {
    lastSoundNonceRef.current = 0;
    setIsShaking(false);
    setHubView('HUB');
    returnToStart();
  }, [returnToStart]);

  const handleLaunch = (target: HubLaunchTarget) => {
    lastSoundNonceRef.current = 0;
    setIsShaking(false);
    reflexXpAwardedForScreenRef.current = false;

    if (target.type === 'REFLEX') {
      setHubView('REFLEX');
      startGame(target.mode);
      return;
    }
    setHubView(target.type);
  };

  // Global crisp hover pop across all enabled interactive buttons.
  const handlePointerOver = (event: PointerEvent<HTMLDivElement>) => {
    const targetButton = (event.target as HTMLElement | null)?.closest(
      'button:not(:disabled)'
    );
    const previousButton = (event.relatedTarget as HTMLElement | null)?.closest(
      'button:not(:disabled)'
    );
    if (targetButton && targetButton !== previousButton) {
      soundEngine.playHoverPop();
    }
  };

  // Sensory feedback (sound + screen shake) triggered once per resolved Reflex Rush outcome.
  useEffect(() => {
    if (hubView !== 'REFLEX') return;
    const feedback = state.lastFeedback;
    if (!feedback) {
      lastSoundNonceRef.current = 0;
      return;
    }
    if (feedback.nonce === lastSoundNonceRef.current) return;
    lastSoundNonceRef.current = feedback.nonce;

    if (feedback.type === 'pass') {
      soundEngine.playSuccessChime(state.streak);
      return;
    }

    soundEngine.playFailureBuzzer();
    const startTimer = window.setTimeout(() => setIsShaking(true), 0);
    const stopTimer = window.setTimeout(() => setIsShaking(false), 380);
    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(stopTimer);
    };
  }, [hubView, state.lastFeedback, state.streak]);

  const isErrorFeedback =
    hubView === 'REFLEX' &&
    (state.lastFeedback?.type === 'fail' || state.lastFeedback?.type === 'timeout');

  return (
    <div
      data-theme={state.activeTheme}
      onPointerOver={handlePointerOver}
      className={`sr-shell relative flex min-h-svh w-full flex-col overflow-x-hidden transition-colors duration-300 ${
        isShaking ? 'animate-shake' : ''
      }`}
    >
      {/* Ambient theme-driven radial accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 15%, var(--sr-ambient-1), transparent 44%), radial-gradient(circle at 80% 85%, var(--sr-ambient-2), transparent 46%)',
        }}
      />

      {/* Full-viewport brief red flash overlay on Reflex failure / timeout */}
      {isErrorFeedback && state.lastFeedback && (
        <div
          key={`red-flash-${state.lastFeedback.nonce}`}
          aria-hidden="true"
          className="animate-flash-red pointer-events-none fixed inset-0 z-40 bg-[radial-gradient(circle_at_center,rgba(244,63,94,0.22),rgba(225,29,72,0.52))]"
        />
      )}

      {/* Unified Top Navigation Bar */}
      <TopNavBar
        hubProgress={hubProgress}
        showBackToHub={hubView !== 'HUB'}
        isMuted={isMuted}
        onBackToHub={handleBackToHub}
        onToggleMute={handleToggleMute}
      />

      <div className="relative z-10 flex flex-1 flex-col">
        {hubView === 'HUB' && (
          <StartScreen
            highScores={state.highScores}
            hubProgress={hubProgress}
            eloState={eloState}
            activeTheme={state.activeTheme}
            unlockedThemes={state.unlockedThemes}
            bestStreakEver={state.bestStreakEver}
            onSelectTheme={selectTheme}
            onLaunch={handleLaunch}
          />
        )}

        {hubView === 'REFLEX' && state.screen === 'PLAYING' && (
          <GameplayScreen
            state={state}
            isRoundTimerPaused={isRoundTimerPaused}
            onTimerPauseChange={setRoundTimerPaused}
            onCategoryChange={setActiveCategory}
            onPass={passRound}
            onFail={failRound}
          />
        )}

        {hubView === 'REFLEX' && state.screen === 'GAME_OVER' && (
          <GameOverScreen
            state={state}
            onPlayAgain={() => {
              lastSoundNonceRef.current = 0;
              setIsShaking(false);
              reflexXpAwardedForScreenRef.current = false;
              startGame(state.mode);
            }}
            onReturnToStart={handleBackToHub}
          />
        )}

        {hubView === 'MATIKS' && (
          <MatiksDuelMode
            bestScore={hubProgress.bestMatiksScore}
            onFinishStandalone={({ score, xpEarned }) => {
              setHubProgress((prev) =>
                awardHubXp(prev, xpEarned, {
                  markDailyActivity: true,
                  matiksScore: score,
                })
              );
            }}
            onExit={handleBackToHub}
          />
        )}

        {hubView === 'ZIP' && (
          <ZipPathMode
            solvedCount={hubProgress.zipSolvedCount}
            onFinishStandalone={(xpEarned) => {
              setHubProgress((prev) =>
                awardHubXp(prev, xpEarned, {
                  markDailyActivity: true,
                  incrementZip: true,
                })
              );
            }}
            onExit={handleBackToHub}
          />
        )}

        {hubView === 'SUDOKU' && (
          <MiniSudokuMode
            solvedCount={hubProgress.sudokuSolvedCount}
            onFinishStandalone={(xpEarned) => {
              setHubProgress((prev) =>
                awardHubXp(prev, xpEarned, {
                  markDailyActivity: true,
                  incrementSudoku: true,
                })
              );
            }}
            onExit={handleBackToHub}
          />
        )}

        {hubView === 'QUIZ' && (
          <BrainQuizMode
            bestScore={hubProgress.bestQuizScore}
            onFinishStandalone={({ score, xpEarned }) => {
              setHubProgress((prev) =>
                awardHubXp(prev, xpEarned, {
                  markDailyActivity: true,
                  quizScore: score,
                })
              );
            }}
            onExit={handleBackToHub}
          />
        )}

        {(hubView === 'DAILY_MIX' || hubView === 'DAILY_CHALLENGE') && (
          <DailyGauntletMode
            kind={hubView}
            alreadyEarnedBadgeToday={
              hubProgress.dailyChallengeCompletedDate === getTodayDateKey()
            }
            onComplete={({ xpEarned, isDailyChallenge }) => {
              setHubProgress((prev) =>
                awardHubXp(prev, xpEarned, {
                  markDailyActivity: true,
                  completeDailyChallenge: isDailyChallenge,
                  incrementDailyMix: !isDailyChallenge,
                })
              );
            }}
            onExit={handleBackToHub}
          />
        )}

        {hubView === 'COMPETITIVE' && (
          <CompetitiveArena
            eloState={eloState}
            onRecordMatch={recordMatchResult}
            onAwardXp={(xpEarned) => {
              setHubProgress((prev) =>
                awardHubXp(prev, xpEarned, { markDailyActivity: true })
              );
            }}
            onExitToHub={handleBackToHub}
          />
        )}
      </div>
    </div>
  );
}

export default App;
