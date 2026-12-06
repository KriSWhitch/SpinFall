# Project Context

## Product

**SpinFall** is a browser-based 2D survival roguelike centered on a stationary core tower in an arena. The player rotates a six-slot revolver platform while its installed modules automatically defend the arena. `SpinFall` is the repository name, not a separate game title.

The goal is to deliver a visually coherent, playable MVP incrementally. The “two days” target is a prioritization constraint, not a guaranteed schedule. Prioritize responsive controls and a clear core loop; add further content through separate OpenSpec changes.

## Required Stack and Constraints

- Next.js with the App Router, React, TypeScript, and Tailwind CSS.
- Render the game field with the HTML5 Canvas 2D API. Build surrounding interface elements with standard React/DOM components.
- Generate sound effects procedurally with the Web Audio API. Do not use external audio or image assets. Game visuals may use geometry, color, gradients, and particles.
- The product is entirely client-side: do not add a backend, server-side game APIs, accounts, or remote persistence. Run the game loop, simulation, generation, and player-facing persistence in the browser; save settings locally with `localStorage`, but keep run results transient and do not persist run records.
- Do not access `window`, Canvas, Web Audio, or `localStorage` during server rendering. Initialize browser APIs only on the client and handle unavailable storage safely.
- Add supporting libraries only when they provide clear value and do not violate the client-side architecture or asset constraints.

## Architecture Boundaries

- Keep the game engine in plain TypeScript modules/classes separate from React: the `requestAnimationFrame` loop, game time, entities, coordinates, movement, collisions, firing, particles, and simulation rules.
- `src/game/` must not import React, Next.js components, or DOM UI. Connect input, timing, Canvas rendering, and browser adapters at the game-application boundary.
- React must not store per-frame state or render at the game-loop frequency. `useState` is acceptable for infrequent UI transitions and screen state, but not for coordinates, frames, projectiles, or other hot simulation values.
- The UI receives infrequent semantic events (pause, level-up, booster opened, win/loss) and a throttled HUD snapshot—approximately once every 100 ms. Per-frame state remains inside the engine.
- Separate simulation updates from rendering. Use elapsed frame time and protect the simulation against excessive time jumps after a background tab or pause.
- Keep balance and entity parameters separate from game logic in `src/game/config/` where practical, so they can be tuned and tested without changing the engine.

## Target Directories

This is the intended structure. Add directories as their corresponding features are implemented rather than creating empty directories in advance.

```text
src/
├── app/                    # Next.js App Router, pages, and global styles
├── components/
│   ├── hud/                # HUD and DOM presentation of simulation snapshots
│   └── modals/             # pause, level-up, booster, and results dialogs
└── game/
    ├── engine/             # loop, simulation state, input, and render coordination
    ├── entities/           # tower, weapons, enemies, projectiles, and items
    └── config/             # typed parameters and balance
```

Follow the repository’s established structure as it emerges. Avoid layering code without a practical need. Game rules must remain testable independently of React and browser markup.

## Stable Product Rules

- The arena contains a stationary core tower with six radial slots spaced 60° apart. A run lasts 10 minutes of main time followed by a one-minute final assault; survival to 11:00 is a win.
- The player rotates the tower with `A`/`D` or `ArrowLeft`/`ArrowRight`; `Q`/`E` trigger a quick 180° turn interpolated over approximately 120–150 ms. Pause/resume is available through `Escape`, `Space`, and a UI control.
- Weapons automatically select targets according to each weapon’s sector, range, and rules. Sectors are softly visible during normal combat; hovering over an installed weapon or slot highlights its exact sector and range.
- The base weapon pool is Gatling, Scatter, Railgun, Tesla, and the supporting Amplifier. Unique modifiers change an individual weapon’s behavior. Detailed balance values remain tunable unless a change explicitly makes them requirements.
- The base enemy pool is Swarmer, Tank, Splitter, and Elite. Introduce their roster and behavior incrementally with testable requirements in the relevant changes.
- XP is automatically attracted to the core. Level-up and booster choices are infrequent UI events; opening a choice pauses the simulation according to the game settings.
- The 5:00 peak is “Eclipse and Siege”: darkness, a boss invulnerable while any of four obelisks remain alive, and the return of light after victory. During the Eclipse, scheduled enemy spawn intervals use a 1.30 multiplier. The 10:00–11:00 peak remains a 250 ms final assault; normal XP and booster-chest drops continue through the assault and post-11:00 clear.
- Weapon/modifier inventory, settings, and run results are introduced through separate changes. Change 6 adds the main menu, Options, procedural SFX, transient run results, and scoped refinements to the existing Eclipse, Phaser, and Bastion balance, base Scatter/Railgun balance, and Phaser warning-range display; it persists only SFX volume locally and does not add difficulty selection, music, or persistent run records. Do not add an online service.
- Visual direction: dark minimalist sci-fi/neon, a subtle coordinate grid, geometric silhouettes, glow, particles, and readable feedback. Effects must not obscure gameplay information.

## Development Conventions

- Follow the project’s TypeScript, React, and Next.js conventions. Keep types explicit and narrow; avoid `any` and avoid mixing simulation with presentation.
- Do not add functionality, architectural dependencies, or features outside the agreed change. If this context, a specification, and observed behavior conflict, stop and request a decision rather than guessing a product rule.
- Cover game rules and calculations with fast tests of pure functions/modules where practical; test UI and integration separately.
- Before completing a change, run the available project checks (formatting, lint/static analysis, tests, and build), inspect the diff, and clearly report failed checks. Do not mark a task complete without its verification criterion.
- Do not place secrets, credentials, or confidential information in prompts or OpenSpec artifacts.

## Change Roadmap

The intended sequence and boundaries for future work are described in [`roadmap.md`](./roadmap.md). The roadmap is a decomposition plan, not approval of future changes; each change requires its own proposal and review.
