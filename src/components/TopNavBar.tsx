import { ArrowLeft, Award, Brain, Flame, Volume2, VolumeX, Zap } from 'lucide-react';
import type { HubProgressState } from '../game/hubStorage';
import { getTodayDateKey } from '../game/prng';

interface TopNavBarProps {
  hubProgress: HubProgressState;
  showBackToHub: boolean;
  isMuted: boolean;
  onBackToHub: () => void;
  onToggleMute: () => void;
}

export function TopNavBar({
  hubProgress,
  showBackToHub,
  isMuted,
  onBackToHub,
  onToggleMute,
}: TopNavBarProps) {
  const earnedBadgeToday = hubProgress.dailyChallengeCompletedDate === getTodayDateKey();

  return (
    <header className="relative z-30 mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-3 pt-2.5 sm:px-6 sm:pt-3.5">
      {/* Left: Brand or Back to Hub */}
      <div className="flex items-center gap-2">
        {showBackToHub ? (
          <button
            type="button"
            onClick={onBackToHub}
            className="sr-glass sr-ink inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition-colors hover:border-[var(--sr-border-strong)] active:scale-95"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Hub</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="sr-primary-btn flex h-7 w-7 items-center justify-center rounded-xl shadow-sm">
              <Zap className="h-4 w-4" />
            </span>
            <span className="sr-ink text-sm font-black tracking-tight sm:text-base">
              SYNAPSE RUSH
            </span>
          </div>
        )}
      </div>

      {/* Right: Brain XP, Daily Streak, Daily Badge, Mute */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Total Brain XP */}
        <div
          className="sr-glass inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold sm:px-3 sm:py-1.5"
          title="Total Brain XP"
        >
          <Brain className="sr-accent h-3.5 w-3.5" />
          <span className="sr-ink font-mono tabular-nums">
            {hubProgress.totalBrainXp.toLocaleString()}
          </span>
          <span className="sr-muted hidden text-[10px] uppercase sm:inline">XP</span>
        </div>

        {/* Daily Streak Counter */}
        <div
          className="sr-glass inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold sm:px-3 sm:py-1.5"
          title="Daily Streak"
        >
          <Flame
            className={`h-3.5 w-3.5 ${
              hubProgress.dailyStreak > 0 ? 'text-amber-400' : 'sr-muted opacity-60'
            }`}
          />
          <span className="sr-ink font-mono tabular-nums">{hubProgress.dailyStreak}d</span>
          {earnedBadgeToday && (
            <span title="Daily Challenge Badge Earned Today">
              <Award className="h-3.5 w-3.5 text-emerald-400" />
            </span>
          )}
        </div>

        {/* Mute / Unmute Toggle */}
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={isMuted ? 'Unmute sound effects' : 'Mute sound effects'}
          title={isMuted ? 'Unmute sound' : 'Mute sound'}
          className="sr-glass sr-muted inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors hover:border-[var(--sr-border-strong)] hover:text-[var(--sr-text)] active:scale-95 sm:px-3 sm:py-1.5"
        >
          {isMuted ? (
            <>
              <VolumeX className="h-4 w-4 text-rose-500" />
              <span className="hidden md:inline">Muted</span>
            </>
          ) : (
            <>
              <Volume2 className="sr-accent h-4 w-4" />
              <span className="hidden md:inline">Sound On</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
