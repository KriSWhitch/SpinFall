# Tasks

## 1. Main Menu and Run Navigation

- [x] 1.1 Add the main menu and New Run transition to the Ready arena; preserve pre-run loadout edits when returning to the menu, and verify both transitions with focused UI tests.
- [x] 1.2 Implement Escape-driven Options open/close and pause/resume behavior while preserving quick Pause-button/Space controls; verify modal precedence and state transitions with focused input/UI tests.
- [x] 1.3 Arrange Continue, confirmed Restart, frozen run time, and SFX volume vertically in Options; verify restart cancellation/confirmation and frozen time while paused.

## 2. Run Results

- [x] 2.1 Track completed ordinary enemy defeats and completed Splitter families in the arena session; verify ordinary, complete-family, and incomplete-family counts plus final time and level with engine tests.
- [x] 2.2 Display victory and defeat summaries with Replay and Main Menu actions; verify summary fields, a fresh Ready replay, and transient results with focused UI tests.

## 3. Procedural Audio and Volume Preference

- [x] 3.1 Add client-only procedural SFX for combat and major run events without external assets or music; verify event cues and browser-only initialization with focused audio tests.
- [x] 3.2 Connect the Options slider to all SFX and persist only its validated 0–100 value; verify immediate volume changes, reload restoration, default volume, and unavailable/invalid storage behavior.

## 4. Visual and Responsive UX

- [x] 4.1 Unify the main menu and overlays with the existing dark sci-fi/neon visual language and vertical Options layout; verify keyboard focus, dialog semantics, and narrow/wide viewport usability in browser checks.

## 5. Roadmap and Product Context

- [x] 5.1 Rename Change 6 in `openspec/roadmap.md` to include audio and revise its boundaries to remove difficulty selection and persistent run records; update `openspec/project.md` to match, then verify no stale Change 6 assumptions remain.

## 6. Integration Verification

- [x] 6.1 Run focused and full Vitest suites, ESLint, production build, and strict OpenSpec validation; resolve failures and verify the complete menu-to-run-to-result flow at narrow and wide viewport sizes.

## 7. Main Menu and Result Refinement

- [x] 7.1 Remove horizontal overflow and persistent menu scrollbars when content fits; increase phone side insets to 24-32 px and preserve readable access on unusually short viewports. Verify narrow, wide, and short viewport layouts.
- [x] 7.2 Change result headings to `Victory`/`Defeat`, make the actions full-width, and label them `Restart`/`Return to Menu`; verify destinations from normal runs and Test Arena.

## 8. Weapon and Encounter Balance Follow-up

- [x] 8.1 Set the Eclipse spawn interval multiplier to 1.30, update validation and config tests, and verify the final-assault interval remains 250 ms.
- [x] 8.2 Extend Bastion's shield duration to 2,500 ms while keeping its 4,000 ms cycle; verify the 1,500 ms vulnerable phase and unchanged damage reduction.
- [x] 8.3 Set Phaser walking speed to 14 px/s and teleport cooldown to 2,000 ms; center its existing 60-degree warning/landing sector toward the core while preserving the 400 ms warning and 180 px maximum range. Verify the warning direction, legal landings, and repeat cadence.
- [x] 8.4 Set base Scatter to 12 pellets at 5 damage each and base Railgun damage to 40 while preserving the confirmed progression and other weapon behavior; test base profiles and verify three direct Railgun hits defeat a 120-HP Tank.
- [x] 8.5 Derive Phaser's visible warning-sector extent from the same effective maximum displacement used for legal landings; verify sector bounds and landing consistency across representative arena sizes.

## 9. Scope Documentation and Verification

- [x] 9.1 Update the product context and roadmap to capture the agreed follow-up scope and its dependencies without changing the final-assault boundary.
- [x] 9.2 Run focused balance/teleport tests, the project test suite, ESLint, production build, strict OpenSpec validation, and browser checks; verify weapon balance against heavy targets and confirm Phaser cannot teleport beyond its displayed warning boundary.
