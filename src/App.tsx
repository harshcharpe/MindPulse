import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { GameOverScreen } from './components/GameOverScreen';
import { GameplayScreen } from './components/GameplayScreen';
import { StartScreen } from './components/StartScreen';
import { soundEngine } from './game/soundEngine';
import type { GameMode } from './game/types';
import { useGameManager } from './game/useGameManager';

export function App() {
  const {
    state,
    isRoundTimerPaused,
    setRoundTimerPaused,
    startGame,
    passRound,
    failRound,
    returnToStart,
  } = useGameManager();

  const [isMuted, setIsMuted] = useState(() => soundEngine.isMuted());
  const [isShaking, setIsShaking] = useState(false);
  const lastSoundNonceRef = useRef<number>(0);

  const handleToggleMute = () => {
    const nextMuted = soundEngine.toggleMuted();
    setIsMuted(nextMuted);
  };

  const handleStartGame = (mode: GameMode) => {
    lastSoundNonceRef.current = 0;
    setIsShaking(false);
    startGame(mode);
  };

  const handleReturnToStart = () => {
    lastSoundNonceRef.current = 0;
    setIsShaking(false);
    returnToStart();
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

  // Sensory feedback (sound + screen shake) triggered once per resolved round outcome.
  useEffect(() => {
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
  }, [state.lastFeedback, state.streak]);

  const isErrorFeedback =
    state.lastFeedback?.type === 'fail' || state.lastFeedback?.type === 'timeout';

  return (
    <div
      onPointerOver={handlePointerOver}
      className={`relative flex min-h-svh w-full flex-col overflow-hidden bg-slate-950 text-slate-100 ${
        isShaking ? 'animate-shake' : ''
      }`}
    >
      {/* Ambient dark-mode radial accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(6,182,212,0.12),transparent_42%),radial-gradient(circle_at_80%_85%,rgba(139,92,246,0.12),transparent_45%)]"
      />

      {/* Full-viewport brief red flash overlay on failure / timeout */}
      {isErrorFeedback && state.lastFeedback && (
        <div
          key={`red-flash-${state.lastFeedback.nonce}`}
          aria-hidden="true"
          className="animate-flash-red pointer-events-none fixed inset-0 z-40 bg-[radial-gradient(circle_at_center,rgba(244,63,94,0.22),rgba(225,29,72,0.52))]"
        />
      )}

      {/* Top Corner Mute / Unmute Toggle */}
      <div className="relative z-30 flex w-full justify-end px-3 pt-2 sm:px-6 sm:pt-3">
        <button
          type="button"
          onClick={handleToggleMute}
          aria-label={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
          title={isMuted ? 'Unmute sound' : 'Mute sound'}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900/85 px-2.5 py-1 text-xs font-semibold text-slate-300 backdrop-blur-md transition-colors hover:border-cyan-400/50 hover:text-white active:scale-95 sm:px-3 sm:py-1.5"
        >
          {isMuted ? (
            <>
              <VolumeX className="h-4 w-4 text-rose-400" />
              <span className="hidden sm:inline">Muted</span>
            </>
          ) : (
            <>
              <Volume2 className="h-4 w-4 text-cyan-300" />
              <span className="hidden sm:inline">Sound On</span>
            </>
          )}
        </button>
      </div>

      <div className="relative z-10 flex flex-1 flex-col">
        {state.screen === 'START' && (
          <StartScreen highScores={state.highScores} onStartGame={handleStartGame} />
        )}

        {state.screen === 'PLAYING' && (
          <GameplayScreen
            state={state}
            isRoundTimerPaused={isRoundTimerPaused}
            onTimerPauseChange={setRoundTimerPaused}
            onPass={passRound}
            onFail={failRound}
          />
        )}

        {state.screen === 'GAME_OVER' && (
          <GameOverScreen
            state={state}
            onPlayAgain={() => handleStartGame(state.mode)}
            onReturnToStart={handleReturnToStart}
          />
        )}
      </div>
    </div>
  );
}

export default App;
