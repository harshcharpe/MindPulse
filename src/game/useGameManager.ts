import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { createInitialGameState, gameReducer } from './gameReducer';
import { loadHighScores, saveHighScores } from './storage';
import type { GameMode } from './types';

const MAX_FRAME_DELTA_MS = 100;

export function useGameManager() {
  const [state, dispatch] = useReducer(gameReducer, undefined, () =>
    createInitialGameState(loadHighScores())
  );
  const [isRoundTimerPaused, setIsRoundTimerPaused] = useState(false);
  const roundTimerPausedRef = useRef(false);

  const setRoundTimerPaused = useCallback((paused: boolean) => {
    roundTimerPausedRef.current = paused;
    setIsRoundTimerPaused(paused);
  }, []);

  // Persist high scores whenever they update (e.g., on Game Over).
  useEffect(() => {
    saveHighScores(state.highScores);
  }, [state.highScores]);

  // High-precision rAF loop for smooth countdown progress bar and sprint clock.
  useEffect(() => {
    if (state.screen !== 'PLAYING') {
      roundTimerPausedRef.current = false;
      return;
    }

    let frameId = 0;
    let lastTimestamp = performance.now();

    const step = (now: number) => {
      const rawDelta = now - lastTimestamp;
      lastTimestamp = now;
      const clampedDelta = Math.min(Math.max(rawDelta, 0), MAX_FRAME_DELTA_MS);

      dispatch({
        type: 'TICK',
        deltaMs: clampedDelta,
        pauseRoundTimer: roundTimerPausedRef.current,
      });
      frameId = window.requestAnimationFrame(step);
    };

    frameId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [state.screen]);

  const startGame = useCallback((mode: GameMode) => {
    roundTimerPausedRef.current = false;
    setIsRoundTimerPaused(false);
    dispatch({ type: 'START_GAME', mode });
  }, []);

  const passRound = useCallback(() => {
    roundTimerPausedRef.current = false;
    setIsRoundTimerPaused(false);
    dispatch({ type: 'PASS_ROUND' });
  }, []);

  const failRound = useCallback(() => {
    roundTimerPausedRef.current = false;
    setIsRoundTimerPaused(false);
    dispatch({ type: 'FAIL_ROUND' });
  }, []);

  const returnToStart = useCallback(() => {
    roundTimerPausedRef.current = false;
    setIsRoundTimerPaused(false);
    dispatch({ type: 'RETURN_TO_START' });
  }, []);

  return {
    state,
    isRoundTimerPaused,
    setRoundTimerPaused,
    startGame,
    passRound,
    failRound,
    returnToStart,
  };
}
