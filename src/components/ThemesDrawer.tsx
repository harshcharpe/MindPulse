import { useEffect } from 'react';
import { Check, Lock, Palette, Sparkles, X } from 'lucide-react';
import { THEMES, type ThemeId } from '../game/themes';

interface ThemesDrawerProps {
  isOpen: boolean;
  activeTheme: ThemeId;
  unlockedThemes: readonly ThemeId[];
  bestStreakEver: number;
  onSelectTheme: (themeId: ThemeId) => void;
  onClose: () => void;
}

export function ThemesDrawer({
  isOpen,
  activeTheme,
  unlockedThemes,
  bestStreakEver,
  onSelectTheme,
  onClose,
}: ThemesDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Themes Drawer"
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="sr-glass-strong flex max-h-[85svh] w-full flex-col rounded-t-3xl p-5 sm:h-full sm:max-h-none sm:max-w-md sm:rounded-l-3xl sm:rounded-tr-none sm:p-7"
      >
        {/* Header */}
        <div className="mb-4 flex items-center justify-between border-b border-[var(--sr-border)] pb-3.5">
          <div className="flex items-center gap-2.5">
            <Palette className="sr-accent h-5 w-5" />
            <div>
              <h2 className="sr-ink text-lg font-extrabold tracking-tight">Themes</h2>
              <p className="sr-muted text-xs">
                {unlockedThemes.length} / {THEMES.length} unlocked · Best streak: {bestStreakEver}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Themes drawer"
            className="sr-well-interactive sr-muted flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Palette Cards */}
        <div className="flex flex-1 flex-col gap-3 overflow-y-auto pr-0.5">
          {THEMES.map((theme) => {
            const isUnlocked = unlockedThemes.includes(theme.id);
            const isActive = activeTheme === theme.id;
            const progress =
              theme.requiredStreak > 0
                ? Math.min(theme.requiredStreak, bestStreakEver)
                : 0;

            return (
              <button
                key={theme.id}
                type="button"
                disabled={!isUnlocked}
                onClick={() => {
                  if (!isUnlocked) return;
                  onSelectTheme(theme.id);
                }}
                className={`group flex w-full flex-col gap-2.5 rounded-2xl border p-4 text-left transition-all ${
                  isActive
                    ? 'sr-well border-[var(--sr-border-strong)] ring-1 ring-[var(--sr-border-strong)]'
                    : isUnlocked
                      ? 'sr-well-interactive cursor-pointer active:scale-[0.99]'
                      : 'sr-well cursor-not-allowed opacity-70'
                }`}
              >
                <div className="flex w-full items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {/* Color Palette Swatch */}
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center gap-0.5 rounded-xl border border-[var(--sr-border)] p-1.5"
                      style={{ backgroundColor: theme.swatches[0] }}
                    >
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: theme.swatches[1] }}
                      />
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: theme.swatches[2] }}
                      />
                    </div>

                    <div>
                      <div className="sr-ink flex items-center gap-2 text-sm font-bold sm:text-base">
                        {theme.name}
                      </div>
                      <div className="sr-muted text-xs leading-snug">{theme.description}</div>
                    </div>
                  </div>

                  {/* Status Pill */}
                  {isActive ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-400 ring-1 ring-emerald-400/40">
                      <Check className="h-3 w-3" />
                      Active
                    </span>
                  ) : isUnlocked ? (
                    <span className="sr-accent shrink-0 rounded-full border border-[var(--sr-border)] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider">
                      Select
                    </span>
                  ) : (
                    <span className="sr-muted inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--sr-border)] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider">
                      <Lock className="h-3 w-3" />
                      {theme.requiredStreak}-Streak
                    </span>
                  )}
                </div>

                {/* Unlock Progress for Locked Themes */}
                {!isUnlocked && theme.requiredStreak > 0 && (
                  <div className="w-full pt-1">
                    <div className="sr-muted mb-1 flex items-center justify-between text-[11px] font-medium">
                      <span>Reach a {theme.requiredStreak}-round streak to unlock</span>
                      <span className="font-mono tabular-nums">
                        {progress}/{theme.requiredStreak}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/25">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${(progress / theme.requiredStreak) * 100}%`,
                          backgroundColor: theme.swatches[1],
                        }}
                      />
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Footer Hint */}
        <div className="sr-muted mt-4 flex items-center gap-2 border-t border-[var(--sr-border)] pt-3 text-xs">
          <Sparkles className="sr-accent h-4 w-4 shrink-0" />
          <span>Themes unlock automatically mid-run as soon as you hit the streak milestone.</span>
        </div>
      </aside>
    </div>
  );
}
