export type LocalDuelGameMode = 'REFLEX_RUSH' | 'MATIKS' | 'ZIP_PATH' | 'MINI_SUDOKU';

export type LocalDuelLayoutKind = 'SPLIT_SCREEN' | 'PASS_AND_PLAY';

export function getLocalDuelLayout(mode: LocalDuelGameMode): LocalDuelLayoutKind {
  return mode === 'REFLEX_RUSH' || mode === 'MATIKS'
    ? 'SPLIT_SCREEN'
    : 'PASS_AND_PLAY';
}
