# Tasks

## 1. Canonical Arena Scale and Event Configuration

- [x] 1.1 Update the Change 5 roadmap outcome and Change 4 boundary to preserve normal XP and chest drops through the assault and clear; verify both statements match the approved event scope.
- [x] 1.2 Keep the canonical gameplay arena at an 840-unit minimum dimension across mobile and desktop, with uniform Canvas and pointer transforms; verify the 330-unit Railgun sector fits inside the arena and `canvas-viewport` tests preserve world positions, weapon ranges, and slot hit-testing at narrow, wide, and tall viewport sizes.
- [x] 1.3 Add validated, configurable event parameters for the 5:00 start, 60-second breach, 75%-radius obelisk positions, half-radius visibility, 15–20% longer Eclipse interval, spawn-curve checkpoints of 2,500/700/375 ms at 0:00/5:00/10:00, and a 250 ms final-assault interval; verify configuration coverage, bounds, and curve checkpoints with focused config tests.
- [x] 1.4 Apply a global 0.8 movement multiplier to all ordinary enemies after behavior-specific modifiers; verify movement tests preserve Conductor aura and Bastion shield behavior.

## 2. Eclipse Encounter and Weapon Targets

- [x] 2.1 Add pause-aware Eclipse state, a visible 60-second boss breach timer, and four stationary obelisks whose configurable health targets a 40–50-second total objective fight with the Epic level-four benchmark; verify timing, pause/resume, breach defeat, and objective-fight duration with deterministic engine tests.
- [x] 2.2 Represent obelisks as stationary damageable targets outside ordinary spawning and core collision; wire all weapon attack/collision paths to damage them while preserving each weapon's sector, range, and collision rules; verify Gatling, Scatter, Railgun, and Tesla behavior with focused combat tests.
- [x] 2.3 Restrict ordinary enemy target candidates to the half-arena visibility radius during Eclipse, prioritize eligible visible enemies over obelisks, and retain each weapon's existing selection behavior; verify hidden, visible, and out-of-range target cases with deterministic combat tests.
- [x] 2.4 Render Eclipse darkness, near-invisible distant ordinary enemies, illuminated objectives, procedural drifting haze or particles, pulsing local light, and restored light after encounter resolution without adding event HUD counters; verify visibility and contrast in Canvas tests and mobile/desktop browser views.
- [x] 2.5 Apply the run-time spawn curve and Eclipse interval modifier, seed spawn cadence and enemy-composition time from the actual run clock in quick-start scenarios, and ensure crowd pressure does not erase late-game Elite weighting; verify cadence and composition with seeded spawner tests.

## 3. Eclipse and Final-Run Rewards

- [x] 3.1 Award exactly one configured XP pickup and one guaranteed booster chest on Eclipse completion, with no individual obelisk rewards; verify exactly-once completion and reward collection behavior with deterministic progression tests.
- [x] 3.2 Preserve normal XP values and chest-drop rolls for eligible enemy defeats during the 10:00–11:00 assault and post-11:00 clear, including Splitter-family rules; verify outcomes at both time boundaries with seeded reward tests.

## 4. Final Assault, Clear, and Run Outcomes

- [x] 4.1 Run continuous final-assault spawns every 250 ms without an artificial active-enemy cap from 10:00 to 11:00, stop new spawns at 11:00, and keep existing enemies active while game time advances; verify spawn pressure, cut-off, and post-11:00 enemy behavior with deterministic session tests.
- [x] 4.2 Publish and display a victory outcome immediately when the post-11:00 active enemy set becomes empty, clear uncollected pickups, and preserve the existing defeat/restart behavior; verify last-enemy victory, final-drop cleanup, defeat, and restart through session and UI tests.
- [x] 4.3 Reset boss, obelisk, visibility, spawn-mode, and victory state on run restart; verify a restarted run begins at 0:00 with its original run-start loadout and no event entities.

## 5. Integration Verification

- [x] 5.1 Verify the complete timed run with controllable game time: 40–50-second Eclipse objective combat and breach defeat, pause-aware rewards, the 250 ms final stream, accurate late-run quick-start composition, high-density performance and survivability, the 11:00 cutoff, cleanup, and victory; record browser verification at narrow and wide viewport sizes.
- [x] 5.2 Run the focused and full Vitest suites, ESLint, production build, and strict OpenSpec validation after the 840-unit arena, revised spawn curve, and realistic timed test preset changes; resolve failures before implementation is considered complete.
- [x] 5.3 Calibrate both timed test scenarios to expected run progression: seed the 5:00 scenario at level 12 and the 10:00 scenario at level 21, equip scenario-appropriate upgraded weapons and chips, show the matching global-perk stacks on the core, and verify both scenarios restore their presets on restart.
- [x] 5.4 Make the 5:00 Eclipse preset modestly easier with one additional chip stack per attacking weapon and one additional damage and attack-speed global perk stack; preserve the 10:00 preset exactly and verify the benchmark duration, quick-start clear before breach, and both scenario presets with focused tests.
