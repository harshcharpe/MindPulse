import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { createInitialGameState, gameReducer } from './gameReducer';
import { loadHighScores, saveHighScores } from './storage';
import { loadThemeState, saveThemeState, type ThemeId } from './themes';
import type { CognitiveCategory, GameMode } from './types';

const MAX_FRAME_DELTA_MS = 100;

export function useGameManager() {
  const [state, dispatch] = useReducer(gameReducer, undefined, () =>
    createInitialGameState(loadHighScores(), loadThemeState())
  );
  const [isRoundTimerPaused, setIsRoundTimerPaused] = useState(false);
  const roundTimerPausedRef = useRef(false);
  const activeCategoryRef = useRef<CognitiveCategory>('impulse');

  const setRoundTimerPaused = useCallback((paused: boolean) => {
    roundTimerPausedRef.current = paused;
    setIsRoundTimerPaused(paused);
  }, []);

  const setActiveCategory = useCallback((category: CognitiveCategory) => {
    activeCategoryRef.current = category;
  }, []);

  // Persist high scores whenever they update.
  useEffect(() => {
    saveHighScores(state.highScores);
  }, [state.highScores]);

  // Persist theme selection, unlocked palettes, and best streak whenever they change.
  useEffect(() => {
    saveThemeState({
      activeTheme: state.activeTheme,
      unlockedThemes: state.unlockedThemes,
      bestStreak: state.bestStreakEver,
    });
  }, [state.activeTheme, state.unlockedThemes, state.bestStreakEver]);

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
        category: activeCategoryRef.current,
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
    dispatch({ type: 'PASS_ROUND', category: activeCategoryRef.current });
  }, []);

  const failRound = useCallback(() => {
    roundTimerPausedRef.current = false;
    setIsRoundTimerPaused(false);
    dispatch({ type: 'FAIL_ROUND', category: activeCategoryRef.current });
  }, []);

  const returnToStart = useCallback(() => {
    roundTimerPausedRef.current = false;
    setIsRoundTimerPaused(false);
    dispatch({ type: 'RETURN_TO_START' });
  }, []);

  const selectTheme = useCallback((themeId: ThemeId) => {
    dispatch({ type: 'SET_THEME', themeId });
  }, []);

  return {
    state,
    isRoundTimerPaused,
    setRoundTimerPaused,
    setActiveCategory,
    startGame,
    passRound,
    failRound,
    returnToStart,
    selectTheme,
  };
}
