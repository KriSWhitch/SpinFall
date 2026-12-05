# Tasks

## 1. Application Scaffold

- [x] 1.1 Create a minimal Next.js App Router application with React, TypeScript, and Tailwind CSS; verify that the application starts and its production build succeeds using the project scripts.
- [x] 1.2 Configure a TypeScript-friendly unit-test runner for pure game modules (use Vitest if the scaffold has no test runner); verify it runs one test without a browser environment.
- [x] 1.3 Add README instructions for installing dependencies, running the application, tests, and build; verify every documented command matches a project script.

## 2. Client-Side Runtime

- [x] 2.1 Add typed run state and game-time management under `src/game/engine/`; verify start, pause, resume, and end transitions with unit tests.
- [x] 2.2 Implement the client-side `requestAnimationFrame` lifecycle with large-delta clamping and cleanup of frame/input handlers; test that pausing does not advance simulation and unmounting stops the loop.
- [x] 2.3 Add a semantic-event and HUD-snapshot interface between the runtime and React; verify that HUD updates are throttled to approximately 100 ms and pause/defeat transitions are published without waiting for the next HUD interval.

## 3. Arena and Revolver Controls

- [x] 3.1 Implement the six-slot model and angle normalization; test 60-degree spacing, each slot's world angle, and wraparound across 0°/360°.
- [x] 3.2 Implement held `A`/`ArrowLeft` counterclockwise and `D`/`ArrowRight` clockwise rotation, plus one-shot `Q`/`E` 180-degree turns lasting 120–150 ms; test direction, duration, pause behavior, and input reset on focus loss with unit tests.
- [x] 3.3 Implement Canvas rendering for the arena, central core, drum, slots, and sectors; verify six visible slots and softly rendered sectors in a browser smoke test.
- [x] 3.4 Adapt Canvas to its container size and device pixel ratio, and convert pointer coordinates; verify slot hit-testing after the Canvas is resized.
- [x] 3.5 Implement hover highlighting for the selected slot/weapon with its exact current angle and range; verify highlighting and clearing when the pointer leaves or the game pauses.

## 4. Starter Combat

- [x] 4.1 Add typed configuration for the starter Gatling, basic Swarmer, spawn schedule, and core health under `src/game/config/`; verify that simulation can use the parameters without importing React or the DOM.
- [x] 4.2 Implement simple enemies spawning at the arena boundary and moving toward the core; test movement direction and that the spawn schedule stops while paused.
- [x] 4.3 Implement Gatling target selection by sector and range, automatic firing, hits, and enemy defeat; test targets inside/outside the sector and range and the enemy-health transition to zero.
- [x] 4.4 Implement one-time core damage when an enemy reaches the core, remove that enemy, and emit a defeat event at zero health; test the single damage application, enemy removal, zero-health boundary, and one-time game-over publication.

## 5. React Integration and Acceptance

- [x] 5.1 Connect the Canvas runtime to a client game-screen component and render a compact HUD, controls, pause button, and minimal “Core Lost” overlay through React/DOM; manually verify launch, pause, resume, and defeat feedback in a browser without per-frame React updates.
- [x] 5.2 Verify the complete first scenario: open the game screen and confirm the run auto-starts, rotate the tower, see the hover sector, wait for an enemy, hit it, and observe the defeat overlay when core health is depleted; record the result.
  - Browser smoke result: the run auto-started, `E` rotated the Gatling to 180°, hover showed its 60°/270 range sector, Swarmers spawned and received hits, and core health reached 0 with the “Core Lost” overlay.
- [x] 5.3 Run `openspec validate 01-core-arena-and-revolver --strict` and all available project checks (type-check, unit tests, lint, format check, and production build); resolve failures related to this change and record the results.
  - Validation result: strict OpenSpec validation, 39 tests, lint, TypeScript type-check, and production build passed. No format-check script is configured.

## 6. First-Run UX Refinement

- [x] 6.1 Start new runs in a ready/paused state and add an explicit Play/Resume transition; verify no game time or simulation state advances before the player starts.
- [x] 6.2 Pause an active run when the document becomes hidden and keep it paused when visible again; test visibility transitions, preserved game time, and listener cleanup.
- [x] 6.3 Add an immediate Restart action after defeat that creates a clean run; display elapsed survival time during play and freeze the final time in the defeat result. Test timer updates, final snapshot delivery, and reset of health, enemies, cooldowns, and spawn timing.
- [x] 6.4 Hit-test the displayed weapon-sector wedge as well as its slot, brighten the hovered sector while keeping unhovered sectors translucent and readable, and test pointer mapping and deterministic selection for overlapping sectors.
- [x] 6.5 Compare 60°, 75°, and 90° Gatling sectors in the playable arena, select and record a tunable MVP default based on aiming feel and field readability, and verify targeting uses the configured value.
  - Browser comparison: 60° felt comparatively narrow, while 90° visually covered too much of the adjacent arena. Selected a configurable 75° compromise, which overlaps adjacent 60° slot axes by 15°; a combat test verifies a target 36° off-axis is acquired.
- [x] 6.6 Re-run the browser acceptance flow for initial pause, Play/Resume, manual and visibility pause, sector hover, defeat-time display, and immediate restart; then run strict OpenSpec validation, tests, lint, type-check, and production build.
  - Browser acceptance passed: a fresh run opened Ready at 00:00; Play started it; manual pause and hidden-tab pause halted it; returning visible kept it paused; hover reported the 75° sector; defeat displayed 00:42 survived; Restart immediately reset time and core health. Strict OpenSpec validation, 52 tests, lint, TypeScript, and production build passed.
