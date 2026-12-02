import { useState } from 'react';
import { Flame, Palette, Play, Timer, Trophy, Zap } from 'lucide-react';
import { getThemeById, THEMES, type ThemeId } from '../game/themes';
import type { GameMode, HighScores } from '../game/types';
import { ThemesDrawer } from './ThemesDrawer';

interface StartScreenProps {
  highScores: HighScores;
  activeTheme: ThemeId;
  unlockedThemes: readonly ThemeId[];
  bestStreakEver: number;
  onSelectTheme: (themeId: ThemeId) => void;
  onStartGame: (mode: GameMode) => void;
}

export function StartScreen({
  highScores,
  activeTheme,
  unlockedThemes,
  bestStreakEver,
  onSelectTheme,
  onStartGame,
}: StartScreenProps) {
  const [themesOpen, setThemesOpen] = useState(false);
  const bestOverall = Math.max(highScores.endless, highScores.sprint);
  const currentTheme = getThemeById(activeTheme);

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-3 sm:py-6">
      <div className="sr-glass w-full max-w-xl rounded-3xl p-5 sm:p-8">
        {/* Brand Header */}
        <div className="mb-5 text-center sm:mb-6">
          <div className="sr-well sr-accent mb-3 inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold uppercase tracking-widest">
            <Zap className="h-3.5 w-3.5" />
            Cognitive Reflex Arena
          </div>
          <h1 className="sr-ink text-3xl font-black tracking-tight sm:text-5xl">
            SYNAPSE RUSH
          </h1>
          <p className="sr-muted mt-2 text-xs sm:mt-2.5 sm:text-base">
            React within the countdown window. Build streaks, survive speed escalations, and push your neural reflex limit.
          </p>
        </div>

        {/* High Score Display (persisted in localStorage) */}
        <div className="sr-well mb-4 rounded-2xl p-3.5 sm:mb-6 sm:p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-500">
              <Trophy className="h-4 w-4" />
              High Score
            </div>
            <span className="sr-ink font-mono text-lg font-bold tabular-nums">
              {bestOverall.toLocaleString()}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 border-t border-[var(--sr-border)] pt-2.5">
            <div className="sr-glass rounded-xl px-3 py-2">
              <div className="sr-muted text-[11px] font-medium uppercase tracking-wider">
                Endless Best
              </div>
              <div className="sr-accent mt-0.5 font-mono text-base font-semibold tabular-nums">
                {highScores.endless.toLocaleString()}
              </div>
            </div>
            <div className="sr-glass rounded-xl px-3 py-2">
              <div className="sr-muted text-[11px] font-medium uppercase tracking-wider">
                60s Sprint Best
              </div>
              <div className="sr-accent-2 mt-0.5 font-mono text-base font-semibold tabular-nums">
                {highScores.sprint.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        {/* Mode Selection Buttons */}
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => onStartGame('ENDLESS')}
            className="sr-primary-btn group flex w-full cursor-pointer items-center justify-between rounded-2xl px-5 py-3.5 text-left font-bold shadow-lg transition-all hover:brightness-110 active:scale-[0.99] sm:px-6 sm:py-4"
          >
            <div>
              <div className="flex items-center gap-2 text-base sm:text-lg">
                <Flame className="h-5 w-5" />
                Play Endless Mode
              </div>
              <div className="mt-0.5 text-xs font-medium opacity-80">
                3 lives · Speed rises 10% every 5 cleared rounds
              </div>
            </div>
            <Play className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={() => onStartGame('SPRINT')}
            className="sr-well-interactive sr-ink group flex w-full cursor-pointer items-center justify-between rounded-2xl px-5 py-3.5 text-left font-bold transition-all active:scale-[0.99] sm:px-6 sm:py-4"
          >
            <div>
              <div className="flex items-center gap-2 text-base sm:text-lg">
                <Timer className="sr-accent-2 h-5 w-5" />
                60-Second Sprint
              </div>
              <div className="sr-muted mt-0.5 text-xs font-medium">
                Race the 60s clock · Score as high as possible
              </div>
            </div>
            <Play className="sr-accent-2 h-5 w-5 transition-transform group-hover:translate-x-0.5" />
          </button>

          {/* Themes Drawer Trigger */}
          <button
            type="button"
            onClick={() => setThemesOpen(true)}
            className="sr-well-interactive sr-ink flex w-full cursor-pointer items-center justify-between rounded-2xl px-4 py-2.5 text-sm font-semibold transition-all active:scale-[0.99]"
          >
            <span className="flex items-center gap-2.5">
              <Palette className="sr-accent h-4 w-4" />
              <span>Themes</span>
              <span className="sr-muted text-xs font-normal">· {currentTheme.name}</span>
            </span>
            <span className="flex items-center gap-2">
              <span className="flex items-center gap-1">
                {currentTheme.swatches.map((hex, i) => (
                  <span
                    key={i}
                    className="h-2.5 w-2.5 rounded-full border border-white/20"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </span>
              <span className="sr-muted font-mono text-xs">
                {unlockedThemes.length}/{THEMES.length}
              </span>
            </span>
          </button>
        </div>
      </div>

      <ThemesDrawer
        isOpen={themesOpen}
        activeTheme={activeTheme}
        unlockedThemes={unlockedThemes}
        bestStreakEver={bestStreakEver}
        onSelectTheme={onSelectTheme}
        onClose={() => setThemesOpen(false)}
      />
    </div>
  );
}
