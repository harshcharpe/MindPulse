import { useState } from 'react';
import {
  Award,
  Calculator,
  CalendarCheck2,
  Flame,
  Grid3X3,
  HelpCircle,
  Palette,
  Play,
  Route,
  Shuffle,
  Swords,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import { getRankForElo, type EloState } from '../game/elo';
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
  | { type: 'QUIZ' }
  | { type: 'DAILY_MIX' }
  | { type: 'DAILY_CHALLENGE' }
  | { type: 'COMPETITIVE' };

interface StartScreenProps {
  highScores: HighScores;
  hubProgress: HubProgressState;
  eloState: EloState;
  activeTheme: ThemeId;
  unlockedThemes: readonly ThemeId[];
  bestStreakEver: number;
  onSelectTheme: (themeId: ThemeId) => void;
  onLaunch: (target: HubLaunchTarget) => void;
}

export function StartScreen({
  highScores,
  hubProgress,
  eloState,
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
  const eloRank = getRankForElo(eloState.rating);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-3 py-3 sm:px-6 sm:py-5">
      {/* Spotlight Row: Daily Challenge + Competitive Arena (1v1 Duel) */}
      <div className="mb-3.5 grid grid-cols-1 gap-3 sm:mb-5 lg:grid-cols-2 lg:gap-4">
        {/* Daily Challenge Banner */}
        <section className="sr-glass flex flex-col justify-between gap-3 rounded-3xl p-4 sm:p-5">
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
                    +200 XP · Badge
                  </span>
                )}
              </div>
              <p className="sr-muted mt-1 text-xs">
                One seeded puzzle from each category: Reflex, Speed Math, Grid Path &amp; Logic Grid.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onLaunch({ type: 'DAILY_CHALLENGE' })}
            className="sr-primary-btn inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider shadow-lg transition-all hover:brightness-110 active:scale-[0.98] sm:text-sm"
          >
            <Play className="h-4 w-4" />
            {dailyCompletedToday ? 'Replay Daily' : 'Play Daily Challenge'}
          </button>
        </section>

        {/* Competitive Arena Card */}
        <section className="sr-glass flex flex-col justify-between gap-3 rounded-3xl p-4 sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="sr-well flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl">
                <Swords className="sr-accent-2 h-6 w-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="sr-ink text-sm font-black uppercase tracking-wider sm:text-base">
                    Competitive Arena
                  </span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${eloRank.badgeClass}`}
                  >
                    {eloRank.tier} · {eloState.rating} Elo
                  </span>
                </div>
                <p className="sr-muted mt-1 text-xs">
                  1v1 Duel Lobby: Ranked AI Bot Duels (1000–1800 Elo) &amp; 2-Player Local Split-Screen.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onLaunch({ type: 'COMPETITIVE' })}
            className="sr-well-interactive sr-ink inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider transition-all active:scale-[0.98] sm:text-sm"
          >
            <Swords className="sr-accent-2 h-4 w-4" />
            Enter 1v1 Duel Lobby
          </button>
        </section>
      </div>

      {/* Unified Multi-Game Cognitive Hub Grid (3x2 Symmetrical on Desktop) */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        {/* 1. Reflex Rush */}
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

        {/* 2. Matiks Duel */}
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

        {/* 3. Zip Path */}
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
              Draw one continuous Hamiltonian path (1 → N) across 100% of grid cells.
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

        {/* 4. Mini Sudoku */}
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
              4×4 Blitz &amp; 6×6 Standard boards with Pencil Notes, conflict checks &amp; 3-star par.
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

        {/* 5. Brain Quiz Arena */}
        <article className="sr-glass flex flex-col justify-between rounded-3xl p-4 sm:p-5">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="sr-well inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-sky-400">
                <HelpCircle className="h-3.5 w-3.5" />
                44-Card Bank
              </span>
              <span className="sr-muted font-mono text-[11px]">
                Best: {hubProgress.bestQuizScore.toLocaleString()}
              </span>
            </div>
            <h2 className="sr-ink text-lg font-black tracking-tight">Brain Quiz Arena</h2>
            <p className="sr-muted mt-1 text-xs leading-relaxed">
              Logic riddles, lateral thinking, sequences &amp; cognitive bias traps (10s timer).
            </p>
          </div>

          <button
            type="button"
            onClick={() => onLaunch({ type: 'QUIZ' })}
            className="sr-well-interactive sr-ink mt-3.5 flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-2.5 text-xs font-bold transition-all active:scale-[0.98]"
          >
            <span>Enter Quiz Arena</span>
            <Play className="h-4 w-4 text-sky-400" />
          </button>
        </article>

        {/* 6. Daily Mix */}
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
      </section>

      {/* Bottom Themes Bar */}
      <div className="mt-3.5 sm:mt-4">
        <button
          type="button"
          onClick={() => setThemesOpen(true)}
          className="sr-glass sr-ink flex w-full cursor-pointer items-center justify-between rounded-2xl px-4 py-2.5 text-xs font-semibold transition-colors hover:border-[var(--sr-border-strong)] sm:px-5 sm:text-sm"
        >
          <span className="flex items-center gap-2.5">
            <Palette className="sr-accent h-4 w-4" />
            <span>Themes</span>
            <span className="sr-muted font-normal">
              · {currentTheme.name} ({unlockedThemes.length}/{THEMES.length} unlocked)
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            {currentTheme.swatches.map((hex, i) => (
              <span
                key={i}
                className="h-3 w-3 rounded-full border border-white/20"
                style={{ backgroundColor: hex }}
              />
            ))}
          </span>
        </button>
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
