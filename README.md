# ⚡ Synapse Rush

**Synapse Rush** is a fast-paced, dark-mode cognitive reflex puzzle game built with **React**, **TypeScript**, **Vite**, and **Tailwind CSS**. Switch between four rapid-fire micro-puzzles under a shrinking 4-second countdown window while building streaks, surviving speed escalations, and chasing high scores.

---

## ✨ Features

- **Two Game Modes**
  - **Endless Mode** — Start with 3 lives and survive as long as possible as speed and puzzle complexity ramp up.
  - **60-Second Sprint** — Race against a 60-second clock (with 3 lives) to maximize your score.
- **Dynamic Escalation**
  - **4.00s Base Window** driven by a smooth `requestAnimationFrame` countdown bar.
  - **+10% Speed Escalation** every 5 cleared rounds (`1.0x` → `1.1x` → `1.2x` ...).
  - **Difficulty Levels 1–10** scaling every 2 cleared rounds.
  - **Streak Multiplier** rising by `+0.5x` every 3 consecutive passes (up to `5.0x`) on top of `100` base points per round.
- **Modular `PuzzlePoolManager`**
  - Randomly selects from registered mini-games without repeating the same game twice in a row.
  - Displays a crisp `0.4s` **Get Ready** transition banner previewing the next puzzle between rounds.
- **Synthesized Web Audio & Visual Juice**
  - Zero external audio files — powered by a lightweight Web Audio API `soundEngine` (button hover pop, streak-pitched harmonic success chime, low buzzer + thud on failure, and `< 25%` low-timer ticking pulse) with a persistent **Mute / Unmute** toggle.
  - Green border flash + floating score popup on success; screen-shake + red radial flash on failure or timeout.
- **Local High Score Persistence**
  - Separate best scores for **Endless** and **60-Second Sprint** saved automatically in `localStorage`.
- **Responsive Dark-Mode UI**
  - Designed to fit cleanly within mobile and desktop viewports without scrolling.

---

## 🧩 Micro-Puzzles

| Banner | Puzzle | Mechanic | Difficulty Scaling (Lv. 1–10) |
| :--- | :--- | :--- | :--- |
| **COLOR TRAP** | **Stroop Color Trap** | Displays a color word in a conflicting ink color. Alternates between **`TAP THE INK COLOR`** and **`TAP THE WORD`** across 4 tactile buttons. | Shuffles button positions at Lv. 3+; expands the color vocabulary at Lv. 6+. |
| **MATH COMPARE** | **Rapid Math Compare** | Shows two arithmetic expressions side-by-side (`17 + 8` vs `6 × 4`). Prompt alternates between **`TAP LARGER`** and **`TAP SMALLER`**. | Scales from small `+`/`-` to multiplication, tighter value deltas (`1–3`), and two-step expressions. |
| **ODD ONE** | **Odd-One-Out Grid** | Grid of geometric SVG icons with one tile altered by rotation, shade, or shape. Prompt: **`FIND THE ODD ONE`**. | Expands grid from `3×3` (Lv. 1–3) → `4×4` (Lv. 4–7) → `5×5` (Lv. 8–10) with subtler differences. |
| **FLASH MEMORY** | **Flash Memory** | Scatters `4`–`6` numbered tiles for `1.5s` (round timer pauses during reveal), then flips them face-down. Prompt: **`TAP IN ORDER (1 → N)`**. | Increases from `4` tiles (`3×3`) → `5` tiles (`4×3`) → `6` tiles (`4×4`). |

---

## 🛠️ Tech Stack

- **Framework:** React 19 + TypeScript
- **Build Tool:** Vite 8
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons:** `lucide-react`
- **Audio:** Browser Web Audio API
- **Linting:** Oxlint

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** (v18+ recommended) and **npm**

### Installation & Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev
```

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the Vite development server with HMR. |
| `npm run build` | Type-checks with `tsc -b` and builds the production bundle into `dist/`. |
| `npm run lint` | Runs `oxlint` across the codebase. |
| `npm run preview` | Serves the production build locally for preview. |

---

## 📁 Project Structure

```text
src/
├── App.tsx                                # Top-level screen router, mute toggle, global SFX & shake effects
├── index.css                              # Tailwind v4 entry & custom keyframes (shake, flashes, score float)
├── main.tsx                               # React entry point
├── game/
│   ├── constants.ts                       # Timings, scoring, speed escalation, & difficulty formulas
│   ├── gameReducer.ts                     # Core GameManager state machine (START / PLAYING / GAME_OVER)
│   ├── soundEngine.ts                     # Web Audio API synthesizer & mute persistence
│   ├── storage.ts                         # localStorage high score persistence
│   ├── types.ts                           # Game state & feedback TypeScript interfaces
│   └── useGameManager.ts                  # rAF loop & timer pause coordination hook
└── components/
    ├── StartScreen.tsx                    # Mode selection & saved high score display
    ├── GameplayScreen.tsx                 # Top HUD (hearts, score, streak) & bottom countdown bar
    ├── GameOverScreen.tsx                 # Final score, accuracy %, longest streak, & Play Again
    └── puzzles/
        ├── types.ts                       # Shared PuzzleProps & PuzzleDefinition contract
        ├── puzzlePool.ts                  # Registered PUZZLE_POOL & non-repeating selection helper
        ├── PuzzlePoolManager.tsx          # Arena wrapper, 0.4s 'Get Ready' flash, & double-tap guard
        ├── StroopColorTrap.tsx            # Stroop Color Trap UI
        ├── stroopGenerator.ts             # Stroop round generator
        ├── RapidMathCompare.tsx           # Rapid Math Compare UI
        ├── mathGenerator.ts               # Arithmetic comparison generator
        ├── OddOneOutGrid.tsx              # Odd-One-Out SVG grid UI
        ├── oddOneOutGenerator.ts          # Geometric grid & odd-tile generator
        ├── FlashMemory.tsx                # Flash Memory UI
        └── flashMemoryGenerator.ts        # Scattered memory tile generator
```

---

## ➕ Adding a New Micro-Puzzle

1. Create your puzzle component implementing `PuzzleProps` from `src/components/puzzles/types.ts`:
   - Accept `difficultyLevel` (`1` to `10`), `onSuccess()`, `onFailure()`, and optional `onTimerPauseChange(paused)`.
2. Register the puzzle in `PUZZLE_POOL` inside `src/components/puzzles/puzzlePool.ts` with a unique `id`, `name`, 2-word `banner`, and `Component`.
3. `PuzzlePoolManager` will automatically include it in the non-repeating rotation, difficulty scaling, and transition flow.
