# Tasks

## 1. Loadout and Chip Domain

- [x] 1.1 Define run-scoped weapon instances, ten stash cells, initial chip types, chip stacks, and normal/Test Arena presets; verify the model and preset invariants with focused unit tests.
- [x] 1.2 Implement validated stash moves, weapon-slot swaps, and one-chip-at-a-time attachment with additive stacking; verify successful operations, invalid-operation rollback, and preserved chip ownership with unit tests.

## 2. Live Impact Combat

- [x] 2.1 Implement attack movement state and swept collision against moving enemy bounds; verify direct hits, misses, edge collisions, frame-step tunneling, and deterministic ties with focused tests.
- [x] 2.2 Refactor Gatling, Scatter, Railgun, and Tesla to launch collision-resolved attacks instead of applying damage immediately; verify impact timing, Scatter first-hit behavior, Railgun piercing/falloff, and Tesla chain limits with weapon-specific tests.
- [x] 2.3 Integrate launched attacks into the arena lifecycle independently of installed weapons; verify damage occurs only on collision, attacks survive unequipping, pause freezes/resume continues them, and restart clears them while preserving loadout.

## 3. Paused Loadout and Settings Flow

- [x] 3.1 Expose loadout snapshots and validated edit commands at the engine/UI boundary; verify loadout changes update effective weapon readouts without per-frame React state.
- [x] 3.2 Add the ten-cell quickbar outside Canvas, pointer selection, `1`–`9`/`0` selection, drag-and-drop, and Canvas slot clicks; verify selection, swaps, chip application, and active-run edit rejection.
- [x] 3.3 Add paused/ready Canvas weapon-sector previews using effective chip-adjusted stats; verify preview geometry, cleanup after drop/cancel, and core-center origin with focused tests.
- [x] 3.4 Keep the arena visible while paused and add the separate Settings/confirmed Restart flow; verify pause does not open a modal, Settings auto-pauses, cancelling preserves the run, and confirming restarts with the edited stash/loadout.

## 4. Integration Verification

- [x] 4.1 Exercise normal and Test Arena flows: inspect the ten cells, rearrange weapons, stack and apply chips, pause/resume attacks, and confirm in-flight collisions after weapon removal.
- [x] 4.2 Run `npm test`, `npm run lint`, `npx tsc --noEmit`, and `npm run build`; resolve failures caused by this change and verify the full OpenSpec change.

## 5. Responsive Arena and Inventory

- [x] 5.1 Scale the arena through a shared logical viewport across rendering, simulation, and pointer hit-testing; verify mobile scaling and slot interaction without changing combat balance.
- [x] 5.2 Use a full-viewport game layout and equal-height rows for the mobile quickbar; verify responsive usability and consistent inventory cell heights.
