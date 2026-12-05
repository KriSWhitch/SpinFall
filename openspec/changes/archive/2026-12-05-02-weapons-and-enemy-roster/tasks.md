# Tasks

## 1. Simulation Contracts and Configuration

- [x] 1.1 Define framework-independent typed configuration and entity contracts for the weapon and enemy roster, including identity in combat state; verify configuration and entity tests pass without React or browser APIs.
- [x] 1.2 Extend arena render state to carry enemy identity and behavior phases needed by the roster; verify render-state tests distinguish enemy types and relevant phases.

## 2. Weapon Combat

- [x] 2.1 Generalize Gatling combat to the shared weapon contract without changing its current behavior; verify existing Gatling tests still pass.
- [x] 2.2 Implement Scatter's simultaneous pellet fan, including multiple pellet hits on one close target and reduced concentration at range; verify focused trajectory and damage tests.
- [x] 2.3 Implement Railgun threat priority, nearest-target tie-breaking, line piercing, hit limits, and configured falloff; verify focused target-selection and piercing tests.
- [x] 2.4 Implement Tesla's nearest eligible initial target and nearest-unhit chain selection, including out-of-sector jumps, configured jump limits, and falloff; verify deterministic chain-order and damage tests.
- [x] 2.5 Implement Amplifier's wraparound slot adjacency, configured damage and attack-speed bonuses, and diminishing returns from multiple sources; verify one- and two-source modifier tests.

## 3. Enemy Behaviors and Presentation

- [x] 3.1 Implement Tank's health, movement, and core-damage profile without hidden damage reduction; verify damage and movement tests.
- [x] 3.2 Implement Splitter's three non-recursive fragments and one family reward-eligibility event after all fragments are defeated; verify fragment lifecycle and event-count tests.
- [x] 3.3 Implement Conductor's movement-speed aura, including self-exclusion and non-stacking overlaps; verify aura entry, exit, defeat, and overlap tests.
- [x] 3.4 Implement Phaser's directional warning, random legal landing within the warned sector and configured range, and continued vulnerability; verify warning timing, destination bounds, and damage tests.
- [x] 3.5 Implement Bastion's shield cycle, area damage reduction, non-stacking overlap behavior, and carrier-only movement slowdown; verify shield timing and protected-target tests.
- [x] 3.6 Render every enemy archetype and relevant behavior phase with distinguishable Canvas feedback; verify renderer tests cover type identity and Conductor, Phaser, and Bastion states.

## 4. Roster Progression and Reward Eligibility

- [x] 4.1 Extend the spawn schedule to progressively unlock the configured enemy roster, make all base types available by 5:00, and continue normal pressure through 10:00; verify deterministic unlock and pressure-schedule tests.
- [x] 4.2 Add configurable type-selection weights with time-increasing and pressure-responsive Elite weighting, preserving each Elite variant's rarity without a hard active-count cap or fixed cooldown; verify weight trends and repeated-spawn tests.
- [x] 4.3 Publish typed reward-eligibility events for ordinary enemies and Elite variants without creating rewards; verify event identity and ensure Splitter families emit exactly one event only after all fragments are defeated.

## 5. Arena Integration

- [x] 5.1 Wire the weapon roster, enemy roster, spawn selection, and reward-eligibility events through the arena session while keeping simulation state out of per-frame React state; verify arena-session integration tests.
- [x] 5.2 Validate representative weapon-versus-enemy interactions, run reset behavior, and Canvas render-state integration across the complete roster; verify the focused integration suite and project type-check pass.
- [x] 5.3 Add a separate Test Arena entry that equips all five base weapons in distinct slots and makes all six enemy types eligible from the start without forcing an initial lineup; preserve the normal run configuration and progressive unlock schedule, and verify both modes with focused integration tests.
- [x] 5.4 Extend the existing Canvas slot-hover readout with weapon identity, effective damage and cooldown, multi-hit details, and Amplifier bonuses; include occupied passive slots in hover detection and verify the displayed values against combat configuration.
- [x] 5.5 Add typed transient attack-visual state containing each resolved attack's fixed core-center source, slot metadata, and actual projectile paths or ordered hit points; preserve immediate combat resolution and verify effect data and expiry in engine tests.
- [x] 5.6 Render weapon-specific Canvas effects from the core center: Gatling bullet traces, Scatter's simultaneous distinct-path pellet fan, Railgun's single strong piercing beam, and Tesla's initial bolt plus chain lightning in resolved hit order; render no generic hit or defeat indicators and verify focused renderer/integration tests and Test Arena presentation.
- [x] 5.7 Render Amplifier as a visibly energized occupied slot distinct from empty slots while keeping it non-attacking and outside attack sectors; verify renderer and hover/accessibility behavior.
