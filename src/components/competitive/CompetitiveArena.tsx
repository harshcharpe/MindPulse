import { useState } from 'react';
import {
  Bot,
  Calculator,
  Grid3X3,
  Play,
  Route,
  Shuffle,
  Swords,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { autoMatchBot, BOT_PROFILES, type BotProfile } from '../../game/botProfiles';
import { calculateNewElo, getRankForElo, type EloState } from '../../game/elo';
import { LocalSplitScreenDuel } from './LocalSplitScreenDuel';
import { RankedBotDuel } from './RankedBotDuel';
import { TimedPassAndPlayDuel } from './TimedPassAndPlayDuel';
import type { DuelDiscipline } from './duelRoundGenerator';
import { getLocalDuelLayout, type LocalDuelGameMode } from './localDuelTypes';

interface CompetitiveArenaProps {
  eloState: EloState;
  onRecordMatch: (
    opponentElo: number,
    outcome: 'WIN' | 'LOSS' | 'DRAW'
  ) => { newRating: number; delta: number };
  onAwardXp: (xpEarned: number) => void;
  onExitToHub: () => void;
}

type ArenaSubMode = 'LOBBY' | 'RANKED_BOT' | 'LOCAL_DUEL';

const LOCAL_MODE_OPTIONS: ReadonlyArray<{
  id: LocalDuelGameMode;
  label: string;
  tag: string;
}> = [
  { id: 'REFLEX_RUSH', label: 'Reflex Rush', tag: 'Split-Screen' },
  { id: 'MATIKS', label: 'Matiks', tag: 'Split-Screen' },
  { id: 'ZIP_PATH', label: 'Zip Path', tag: 'Pass & Play' },
  { id: 'MINI_SUDOKU', label: 'Mini Sudoku', tag: 'Pass & Play' },
];

export function CompetitiveArena({
  eloState,
  onRecordMatch,
  onAwardXp,
  onExitToHub,
}: CompetitiveArenaProps) {
  const [subMode, setSubMode] = useState<ArenaSubMode>('LOBBY');
  const [discipline, setDiscipline] = useState<DuelDiscipline>('MATIKS_DUEL');
  const [localMode, setLocalMode] = useState<LocalDuelGameMode>('REFLEX_RUSH');
  const [selectedBot, setSelectedBot] = useState<BotProfile>(() =>
    autoMatchBot(eloState.rating)
  );

  const playerRank = getRankForElo(eloState.rating);

  if (subMode === 'RANKED_BOT') {
    return (
      <RankedBotDuel
        playerElo={eloState.rating}
        bot={selectedBot}
        discipline={discipline}
        onRecordMatch={onRecordMatch}
        onAwardXp={onAwardXp}
        onBackToLobby={() => setSubMode('LOBBY')}
      />
    );
  }

  if (subMode === 'LOCAL_DUEL') {
    const layoutKind = getLocalDuelLayout(localMode);
    if (layoutKind === 'SPLIT_SCREEN') {
      return (
        <LocalSplitScreenDuel
          mode={localMode === 'MATIKS' ? 'MATIKS' : 'REFLEX_RUSH'}
          onAwardXp={onAwardXp}
          onBackToLobby={() => setSubMode('LOBBY')}
        />
      );
    }

    return (
      <TimedPassAndPlayDuel
        mode={localMode === 'ZIP_PATH' ? 'ZIP_PATH' : 'MINI_SUDOKU'}
        onAwardXp={onAwardXp}
        onBackToLobby={() => setSubMode('LOBBY')}
      />
    );
  }

  const winPreview = calculateNewElo(eloState.rating, selectedBot.elo, 1).delta;
  const lossPreview = calculateNewElo(eloState.rating, selectedBot.elo, 0).delta;
  const localLayout = getLocalDuelLayout(localMode);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-3 py-3 sm:px-6 sm:py-5">
      {/* Player Elo Profile Header */}
      <section className="sr-glass mb-4 rounded-3xl p-4 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <div className="sr-well flex h-12 w-12 items-center justify-center rounded-2xl">
              <Swords className="sr-accent h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="sr-ink text-xl font-black tracking-tight sm:text-2xl">
                  1v1 Duel Lobby
                </h1>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${playerRank.badgeClass}`}
                >
                  {playerRank.tier}
                </span>
              </div>
              <p className="sr-muted mt-0.5 text-xs">
                Climb from Bronze to Grandmaster (1700+) in Ranked Bot Duels or battle locally.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="sr-well rounded-2xl px-4 py-2 text-center">
              <div className="sr-muted text-[10px] font-semibold uppercase tracking-wider">
                Elo Rating
              </div>
              <div className="sr-accent font-mono text-2xl font-black tabular-nums">
                {eloState.rating}
              </div>
            </div>
            <div className="sr-well rounded-2xl px-4 py-2 text-center">
              <div className="sr-muted text-[10px] font-semibold uppercase tracking-wider">
                W / L / D
              </div>
              <div className="sr-ink font-mono text-sm font-bold tabular-nums">
                {eloState.wins} / {eloState.losses} / {eloState.draws}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Two Sub-Mode Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Ranked Bot Duel Panel */}
        <section className="sr-glass flex flex-col justify-between rounded-3xl p-4 sm:p-5 lg:col-span-2">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bot className="sr-accent h-5 w-5" />
                <h2 className="sr-ink text-base font-black uppercase tracking-wider">
                  Ranked Bot Duel
                </h2>
              </div>

              {/* Discipline Selector: Matiks Duel vs Reflex Rush */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDiscipline('MATIKS_DUEL')}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    discipline === 'MATIKS_DUEL'
                      ? 'sr-primary-btn'
                      : 'sr-well sr-muted hover:text-[var(--sr-text)]'
                  }`}
                >
                  <Calculator className="h-3.5 w-3.5" />
                  Matiks Duel
                </button>
                <button
                  type="button"
                  onClick={() => setDiscipline('REFLEX_RUSH')}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    discipline === 'REFLEX_RUSH'
                      ? 'sr-primary-btn'
                      : 'sr-well sr-muted hover:text-[var(--sr-text)]'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  Reflex Rush
                </button>
              </div>
            </div>

            {/* 5 Selectable AI Bot Profiles */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {BOT_PROFILES.map((bot) => {
                const isSelected = bot.id === selectedBot.id;
                const botRank = getRankForElo(bot.elo);
                return (
                  <button
                    key={bot.id}
                    type="button"
                    onClick={() => setSelectedBot(bot)}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 text-left transition-all ${
                      isSelected
                        ? 'sr-well border-[var(--sr-border-strong)] ring-1 ring-[var(--sr-border-strong)]'
                        : 'sr-well-interactive opacity-85 hover:opacity-100'
                    }`}
                  >
                    <span className="sr-glass flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl">
                      {bot.avatar}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="sr-ink truncate text-xs font-extrabold sm:text-sm">
                          {bot.name}
                        </span>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${botRank.badgeClass}`}
                        >
                          {bot.elo}
                        </span>
                      </div>
                      <div className="sr-muted mt-0.5 text-[11px]">
                        {(bot.minSolveMs / 1000).toFixed(1)}–{(bot.maxSolveMs / 1000).toFixed(1)}s ·{' '}
                        {Math.round(bot.errorRate * 100)}% miss
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-4 flex flex-col items-center justify-between gap-2.5 border-t border-[var(--sr-border)] pt-3 sm:flex-row">
            <div className="sr-muted text-xs">
              Selected: <strong className="sr-ink">{selectedBot.name}</strong> · Win{' '}
              <span className="font-mono font-bold text-emerald-400">+{winPreview}</span> / Loss{' '}
              <span className="font-mono font-bold text-rose-400">{lossPreview}</span> Elo
            </div>

            <div className="flex w-full gap-2 sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  const matched = autoMatchBot(eloState.rating);
                  setSelectedBot(matched);
                  setSubMode('RANKED_BOT');
                }}
                className="sr-well-interactive sr-accent inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-4 py-3 text-xs font-bold sm:flex-initial"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Auto-Match
              </button>

              <button
                type="button"
                onClick={() => setSubMode('RANKED_BOT')}
                className="sr-primary-btn inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-3 text-xs font-extrabold uppercase tracking-wider shadow-lg sm:flex-initial"
              >
                <Play className="h-4 w-4" />
                Start Duel
              </button>
            </div>
          </div>
        </section>

        {/* 2-Player Local Duel Card (Automatic Layout Adaptation) */}
        <section className="sr-glass flex flex-col justify-between rounded-3xl p-4 sm:p-5">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--sr-border)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-400">
              <Users className="h-3.5 w-3.5" />
              Same Device
            </div>
            <h2 className="sr-ink text-lg font-black tracking-tight">
              2-Player Local Duel
            </h2>
            <p className="sr-muted mt-1 text-xs leading-relaxed">
              Automatically adapts between Simultaneous Split-Screen (first to 10) and Timed Pass-and-Play.
            </p>

            {/* 4 Mode Selector Pills */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              {LOCAL_MODE_OPTIONS.map((opt) => {
                const active = opt.id === localMode;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLocalMode(opt.id)}
                    className={`flex cursor-pointer flex-col items-start rounded-xl border px-3 py-2 text-left transition-all ${
                      active
                        ? 'sr-well border-[var(--sr-border-strong)] ring-1 ring-[var(--sr-border-strong)]'
                        : 'sr-well-interactive opacity-80 hover:opacity-100'
                    }`}
                  >
                    <span className="sr-ink flex items-center gap-1 text-xs font-bold">
                      {opt.id === 'REFLEX_RUSH' && <Zap className="sr-accent h-3 w-3" />}
                      {opt.id === 'MATIKS' && <Calculator className="sr-accent-2 h-3 w-3" />}
                      {opt.id === 'ZIP_PATH' && <Route className="sr-accent h-3 w-3" />}
                      {opt.id === 'MINI_SUDOKU' && (
                        <Grid3X3 className="h-3 w-3 text-emerald-400" />
                      )}
                      {opt.label}
                    </span>
                    <span className="sr-muted mt-0.5 text-[10px]">{opt.tag}</span>
                  </button>
                );
              })}
            </div>

            <div className="sr-well mt-3 rounded-2xl p-2.5 text-[11px]">
              {localLayout === 'SPLIT_SCREEN' ? (
                <div className="sr-muted">
                  <strong className="sr-ink">Simultaneous Split-Screen:</strong> 180° Tabletop or
                  Side-by-Side · First to 10 points wins.
                </div>
              ) : (
                <div className="sr-muted">
                  <strong className="sr-ink">Timed Pass-and-Play:</strong> P1 sets the time on a
                  seeded board, privacy handoff, then P2 races the same seed.
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setSubMode('LOCAL_DUEL')}
              className="sr-primary-btn flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl py-3 text-xs font-extrabold uppercase tracking-wider shadow-lg sm:text-sm"
            >
              <Trophy className="h-4 w-4" />
              Launch 2P Duel
            </button>

            <button
              type="button"
              onClick={onExitToHub}
              className="sr-well-interactive sr-ink w-full cursor-pointer rounded-2xl py-2.5 text-xs font-semibold"
            >
              Back to Hub
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
