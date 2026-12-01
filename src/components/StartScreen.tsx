import { Flame, Play, Timer, Trophy, Zap } from 'lucide-react';
import type { GameMode, HighScores } from '../game/types';

interface StartScreenProps {
  highScores: HighScores;
  onStartGame: (mode: GameMode) => void;
}

export function StartScreen({ highScores, onStartGame }: StartScreenProps) {
  const bestOverall = Math.max(highScores.endless, highScores.sprint);

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-3 sm:py-6">
      <div className="w-full max-w-xl rounded-3xl border border-slate-800/90 bg-slate-900/75 p-5 shadow-2xl shadow-cyan-950/20 backdrop-blur-xl sm:p-9">
        {/* Brand Header */}
        <div className="mb-5 text-center sm:mb-7">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-cyan-300">
            <Zap className="h-3.5 w-3.5" />
            Cognitive Reflex Arena
          </div>
          <h1 className="bg-gradient-to-br from-white via-slate-100 to-cyan-300 bg-clip-text text-3xl font-black tracking-tight text-transparent sm:text-5xl">
            SYNAPSE RUSH
          </h1>
          <p className="mt-2 text-xs text-slate-400 sm:mt-3 sm:text-base">
            React within the countdown window. Build streaks, survive speed escalations, and push your neural reflex limit.
          </p>
        </div>

        {/* High Score Display (persisted in localStorage) */}
        <div className="mb-5 rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5 sm:mb-7 sm:p-5">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-400">
              <Trophy className="h-4 w-4" />
              High Score
            </div>
            <span className="font-mono text-lg font-bold tabular-nums text-white">
              {bestOverall.toLocaleString()}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 border-t border-slate-800/80 pt-3">
            <div className="rounded-xl bg-slate-900/80 px-3 py-2">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Endless Best
              </div>
              <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-cyan-300">
                {highScores.endless.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl bg-slate-900/80 px-3 py-2">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                60s Sprint Best
              </div>
              <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-violet-300">
                {highScores.sprint.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        {/* Mode Selection Buttons */}
        <div className="flex flex-col gap-3.5">
          <button
            type="button"
            onClick={() => onStartGame('ENDLESS')}
            className="group flex w-full cursor-pointer items-center justify-between rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 px-6 py-4 text-left font-bold text-slate-950 shadow-lg shadow-cyan-500/20 transition-all hover:brightness-110 active:scale-[0.99]"
          >
            <div>
              <div className="flex items-center gap-2 text-base sm:text-lg">
                <Flame className="h-5 w-5" />
                Play Endless Mode
              </div>
              <div className="mt-0.5 text-xs font-medium text-slate-900/80">
                3 lives · Speed rises 10% every 5 cleared rounds
              </div>
            </div>
            <Play className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
          </button>

          <button
            type="button"
            onClick={() => onStartGame('SPRINT')}
            className="group flex w-full cursor-pointer items-center justify-between rounded-2xl border border-slate-700 bg-slate-800/80 px-6 py-4 text-left font-bold text-white transition-all hover:border-violet-400/60 hover:bg-slate-800 active:scale-[0.99]"
          >
            <div>
              <div className="flex items-center gap-2 text-base sm:text-lg">
                <Timer className="h-5 w-5 text-violet-400" />
                60-Second Sprint
              </div>
              <div className="mt-0.5 text-xs font-medium text-slate-400">
                Race the 60s clock · Score as high as possible
              </div>
            </div>
            <Play className="h-5 w-5 text-violet-300 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
