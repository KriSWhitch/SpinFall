# Tasks

## 1. Baseline and Current Boundaries

- [x] 1.1 Run the initial `npm test`, `npm run lint`, and `npm run build` baseline; the recorded run passed 47 test files / 320 tests, ESLint, and production build.
- [x] 1.2 Re-map current source ownership, imports, declarations, and tests for `game-screen.tsx`, `arena-session.ts`, `canvas-renderer.ts`, and loadout modules; update the design map and verify each proposed extraction has a clear owner.
- [x] 1.3 Inspect dev-server processes and ports, then verify one `npm run dev` instance serves its printed URL and current assets; do not terminate a user-owned process without approval and do not require automatic browser launch.

## 2. Separate Test Tree

- [x] 2.1 Move audio and feature tests from `src/` into matching `tests/` paths, update `vitest.config.mts`, and verify the moved suites are discovered and pass.
- [x] 2.2 Move arena, engine, loadout, and config tests into matching `tests/` paths; verify all existing test files are discovered exactly once and the full test suite passes.

## 3. Feature UI Modules

- [x] 3.1 Decompose the remaining responsibilities in `src/features/arena/game-screen.tsx` into cohesive feature modules with dedicated type/interface, constants, and helper files; verify existing run, reward, loadout, options, and results flows with focused tests and `npm run build`.
- [x] 3.2 Migrate component-owned styling from `src/app/globals.css` to Tailwind utilities or focused CSS Modules; retain only global foundations and verify responsive layouts and interaction states.

## 4. Game Domain and Loadout Modules

- [x] 4.1 Decompose `src/game/arena/arena-session.ts` by domain responsibility, separating class implementation, type/interface contracts, constants, and standalone helpers; verify arena/session/loop behavior through the mirrored tests and keep `src/game/` free of React, Next.js, and DOM UI imports.
- [x] 4.2 Split remaining loadout responsibilities across state, operations, and progression modules with dedicated contracts, constants, and helpers; verify stash, equipment, chip, fusion, reforge, and effective-stat behavior through the mirrored loadout tests.
- [x] 4.3 Audit remaining `src/game/` and `src/features/` modules for mixed classes, contracts, constants, and helper responsibilities; extract only into the agreed dedicated roles and verify type safety, imports, and focused tests.

## 5. Canvas Structure and Arena Readability

- [x] 5.1 Decompose `src/game/arena/rendering/canvas-renderer.ts` into cohesive scene-drawing modules and dedicated type, constants, and helper modules; preserve typed renderer inputs and verify all renderer tests pass.
- [x] 5.2 Keep idle weapon hardware and sectors behind enemies and combat feedback, while bringing only the hovered weapon into the foreground; verify layer order with deterministic renderer tests and inspect normal, crowded, Eclipse, hover, and narrow-viewport scenes.
- [x] 5.3 Enlarge the hovered-weapon readout for legibility while keeping it within the canvas bounds; verify its layout with renderer tests and inspect it at desktop and narrow viewport sizes.

## 6. Procedural Weapon Audio

- [x] 6.1 Extend the typed audio cue contract with the attacking weapon identity and publish the correct type from combat; verify bridge and arena tests distinguish Gatling, Scatter, Railgun, and Tesla cues.
- [x] 6.2 Activate or resume Web Audio synchronously from direct start/resume user actions; verify browser playback after the gesture and confirm unavailable or denied audio does not interrupt gameplay.
- [x] 6.3 Add distinct procedural firing profiles and rate limiting that does not let one weapon type suppress another; verify each profile, volume scaling, closely timed weapons, and Amplifier silence with unit tests and browser playback.

## 7. Integration Verification

- [x] 7.1 Run `npm test`, `npm run lint`, and `npm run build` after all slices; resolve regressions introduced by the refactor and audio/rendering changes.
- [x] 7.2 Verify the app through a single dev server by opening the printed URL manually; confirm the arena route and current script chunks load without stale-chunk failures.
- [x] 7.3 Review the final module map against the Engineering Principles checklist and visually/audibly verify enemy readability, weapon identity, hover emphasis, and weapon-specific SFX at representative viewport sizes.

## 8. Weapon Audio Refinement

- [x] 8.1 Refine Tesla's procedural firing cue to evoke an irregular electrical crackle and Scatter's cue to evoke a short, punchy shotgun-like blast without changing weapon timing or using external assets.
- [x] 8.2 Add focused tests for the refined cue components, duration, and volume behavior; listen to both cues in the browser and tune them against their stated identities.

## 9. Stash Item Inspection

- [x] 9.1 Add presentation helpers that derive stashed weapon characteristics from effective weapon definitions and chip details from configured effects, counts, and affixes; cover the output with unit tests.
- [x] 9.2 Add a non-interactive, accessible quickbar detail panel shown on pointer hover and keyboard focus, including effective weapon stats and chip stack/effect details.
- [x] 9.3 Test hover/focus behavior and verify that the details remain readable and unclipped at desktop and narrow viewport widths without disrupting stash selection or dragging.

## 10. Follow-Up Verification

- [x] 10.1 Run focused tests, the full test suite, lint, and production build; verify both refined sounds and inventory details in the browser.
