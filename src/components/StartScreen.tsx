import { useState } from 'react';
import {
  Award,
  Calculator,
  CalendarCheck2,
  Flame,
  Grid3X3,
  Palette,
  Play,
  Route,
  Shuffle,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import type { HubProgressState } from '../game/hubStorage';
import { getTodayDateKey } from '../game/prng';
import { getThemeById, THEMES, type ThemeId } from '../game/themes';
import type { GameMode, HighScores } from '../game/types';
import { ThemesDrawer } from './ThemesDrawer';

export type HubLaunchTarget =
  | { type: 'REFLEX'; mode: GameMode }
  | { type: 'MATIKS' }
  | { type: 'ZIP' }
  | { type: 'SUDOKU' }
  | { type: 'DAILY_MIX' }
  | { type: 'DAILY_CHALLENGE' };

interface StartScreenProps {
  highScores: HighScores;
  hubProgress: HubProgressState;
  activeTheme: ThemeId;
  unlockedThemes: readonly ThemeId[];
  bestStreakEver: number;
  onSelectTheme: (themeId: ThemeId) => void;
  onLaunch: (target: HubLaunchTarget) => void;
}

export function StartScreen({
  highScores,
  hubProgress,
  activeTheme,
  unlockedThemes,
  bestStreakEver,
  onSelectTheme,
  onLaunch,
}: StartScreenProps) {
  const [themesOpen, setThemesOpen] = useState(false);
  const currentTheme = getThemeById(activeTheme);
  const todayKey = getTodayDateKey();
  const dailyCompletedToday = hubProgress.dailyChallengeCompletedDate === todayKey;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-3 py-3 sm:px-6 sm:py-5">
      {/* Daily Challenge Banner */}
      <section className="sr-glass mb-3.5 rounded-3xl p-4 sm:mb-5 sm:p-5">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div className="flex items-start gap-3">
            <div className="sr-well flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl">
              {dailyCompletedToday ? (
                <Award className="h-6 w-6 text-emerald-400" />
              ) : (
                <CalendarCheck2 className="sr-accent h-6 w-6" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="sr-ink text-sm font-black uppercase tracking-wider sm:text-base">
                  Daily Challenge
                </span>
                <span className="sr-well sr-muted rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold">
                  {todayKey}
                </span>
                {dailyCompletedToday ? (
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400 ring-1 ring-emerald-400/40">
                    Daily Badge Earned
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-400 ring-1 ring-amber-400/35">
                    +200 Brain XP · Daily Badge
                  </span>
                )}
              </div>
              <p className="sr-muted mt-1 text-xs">
                Complete one seeded puzzle from each category: Reflex, Speed Math, Grid Path, and Logic Grid.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onLaunch({ type: 'DAILY_CHALLENGE' })}
            className="sr-primary-btn inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider shadow-lg transition-all hover:brightness-110 active:scale-[0.98] sm:text-sm"
          >
            <Play className="h-4 w-4" />
            {dailyCompletedToday ? 'Replay Daily' : 'Play Daily Challenge'}
          </button>
        </div>
      </section>

      {/* Unified Multi-Game Cognitive Hub Grid */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        {/* 1. Reflex Rush (Existing Core Mode: Endless + 60s Sprint) */}
        <article className="sr-glass flex flex-col justify-between rounded-3xl p-4 sm:p-5">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="sr-well sr-accent inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider">
                <Zap className="h-3.5 w-3.5" />
                Core Arcade
              </span>
              <span className="sr-muted flex items-center gap-1 font-mono text-[11px]">
                <Trophy className="h-3 w-3 text-amber-400" />
                {Math.max(highScores.endless, highScores.sprint).toLocaleString()}
              </span>
            </div>
            <h2 className="sr-ink text-lg font-black tracking-tight">Reflex Rush</h2>
            <p className="sr-muted mt-1 text-xs leading-relaxed">
              8 rapid-fire micro-puzzles under an escalating 4s countdown window.
            </p>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onLaunch({ type: 'REFLEX', mode: 'ENDLESS' })}
              className="sr-primary-btn flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-all hover:brightness-110 active:scale-[0.98]"
            >
              <Flame className="h-3.5 w-3.5" />
              Endless
            </button>
            <button
              type="button"
              onClick={() => onLaunch({ type: 'REFLEX', mode: 'SPRINT' })}
              className="sr-well-interactive sr-ink flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold transition-all active:scale-[0.98]"
            >
              <Timer className="sr-accent-2 h-3.5 w-3.5" />
              60s Sprint
            </button>
          </div>
        </article>

        {/* 2. Matiks Duel (Speed Math) */}
        <article className="sr-glass flex flex-col justify-between rounded-3xl p-4 sm:p-5">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="sr-well sr-accent-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider">
                <Calculator className="h-3.5 w-3.5" />
                Speed Math
              </span>
              <span className="sr-muted font-mono text-[11px]">
                Best: {hubProgress.bestMatiksScore.toLocaleString()}
              </span>
            </div>
            <h2 className="sr-ink text-lg font-black tracking-tight">Matiks Duel</h2>
            <p className="sr-muted mt-1 text-xs leading-relaxed">
              60-second mental math sprint: auto-submit keypad, square roots &amp; order of ops.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onLaunch({ type: 'MATIKS' })}
            className="sr-well-interactive sr-ink mt-3.5 flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-2.5 text-xs font-bold transition-all active:scale-[0.98]"
          >
            <span>Start Speed Sprint</span>
            <Play className="sr-accent-2 h-4 w-4" />
          </button>
        </article>

        {/* 3. Zip Path (Grid Connector) */}
        <article className="sr-glass flex flex-col justify-between rounded-3xl p-4 sm:p-5">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="sr-well sr-accent inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider">
                <Route className="h-3.5 w-3.5" />
                Grid Connector
              </span>
              <span className="sr-muted font-mono text-[11px]">
                Solved: {hubProgress.zipSolvedCount}
              </span>
            </div>
            <h2 className="sr-ink text-lg font-black tracking-tight">Zip Path</h2>
            <p className="sr-muted mt-1 text-xs leading-relaxed">
              Draw one continuous Hamiltonian path (1 → 2 → 3...) visiting every grid cell.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onLaunch({ type: 'ZIP' })}
            className="sr-well-interactive sr-ink mt-3.5 flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-2.5 text-xs font-bold transition-all active:scale-[0.98]"
          >
            <span>Open Grid Puzzle</span>
            <Play className="sr-accent h-4 w-4" />
          </button>
        </article>

        {/* 4. Mini Sudoku (Logic Grid) */}
        <article className="sr-glass flex flex-col justify-between rounded-3xl p-4 sm:p-5">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="sr-well inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                <Grid3X3 className="h-3.5 w-3.5" />
                Logic Grid
              </span>
              <span className="sr-muted font-mono text-[11px]">
                Solved: {hubProgress.sudokuSolvedCount}
              </span>
            </div>
            <h2 className="sr-ink text-lg font-black tracking-tight">Mini Sudoku</h2>
            <p className="sr-muted mt-1 text-xs leading-relaxed">
              Fast 4×4 and 6×6 Sudoku boards with conflict highlighting and note-taking mode.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onLaunch({ type: 'SUDOKU' })}
            className="sr-well-interactive sr-ink mt-3.5 flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-2.5 text-xs font-bold transition-all active:scale-[0.98]"
          >
            <span>Play Logic Grid</span>
            <Play className="h-4 w-4 text-emerald-400" />
          </button>
        </article>

        {/* 5. Daily Mix (Rotating 4-Mode Gauntlet) */}
        <article className="sr-glass flex flex-col justify-between rounded-3xl p-4 sm:p-5">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="sr-well inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-400">
                <Shuffle className="h-3.5 w-3.5" />
                4-Mode Mix
              </span>
              <span className="sr-muted font-mono text-[11px]">
                Runs: {hubProgress.dailyMixCompletedCount}
              </span>
            </div>
            <h2 className="sr-ink text-lg font-black tracking-tight">Daily Mix</h2>
            <p className="sr-muted mt-1 text-xs leading-relaxed">
              Rotate seamlessly through Reflex Rush, Matiks Duel, Zip Path, and Mini Sudoku.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onLaunch({ type: 'DAILY_MIX' })}
            className="sr-well-interactive sr-ink mt-3.5 flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-2.5 text-xs font-bold transition-all active:scale-[0.98]"
          >
            <span>Launch Daily Mix</span>
            <Play className="h-4 w-4 text-amber-400" />
          </button>
        </article>

        {/* 6. Unlockable Themes Card */}
        <article className="sr-glass flex flex-col justify-between rounded-3xl p-4 sm:p-5">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="sr-well sr-accent inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider">
                <Palette className="h-3.5 w-3.5" />
                Appearance
              </span>
              <span className="sr-muted font-mono text-[11px]">
                {unlockedThemes.length}/{THEMES.length} Unlocked
              </span>
            </div>
            <h2 className="sr-ink text-lg font-black tracking-tight">Themes</h2>
            <p className="sr-muted mt-1 text-xs leading-relaxed">
              Active: <strong className="sr-ink">{currentTheme.name}</strong>. Hit 10 &amp; 20 streaks to unlock more.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setThemesOpen(true)}
            className="sr-well-interactive sr-ink mt-3.5 flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-2.5 text-xs font-bold transition-all active:scale-[0.98]"
          >
            <span>Open Themes Drawer</span>
            <span className="flex items-center gap-1">
              {currentTheme.swatches.map((hex, i) => (
                <span
                  key={i}
                  className="h-2.5 w-2.5 rounded-full border border-white/20"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </span>
          </button>
        </article>
      </section>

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
