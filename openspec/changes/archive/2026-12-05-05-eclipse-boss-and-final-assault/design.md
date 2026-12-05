# Design

## Context

The simulation already advances from pause-aware game time, continuously spawns ordinary enemies, selects weapon targets by type-specific sector and range rules, and resolves moving attacks through collision. Reward collection can pause the run. The current run lifecycle exposes defeat but has no victory outcome or post-11:00 clear phase.

See `proposal.md` for the motivation and agreed behavior. The delta specifications define the observable contracts.

## Goals / Non-Goals

**Goals:**

- Add pause-aware event phases without moving simulation state into React.
- Keep moving enemies separate from stationary, damageable obelisks while allowing existing weapons to attack both.
- Keep visibility, target eligibility, weapon range, and rendering in the same canonical coordinate system.
- Resolve boss defeat, event rewards, final spawns, and run victory exactly once.

**Non-Goals:**

- Add a separate boss health/damage phase, special boss attack, event HUD counters, or individual obelisk rewards.
- Add new ordinary enemy types or between-run progression.
- Suppress ordinary XP or chest drops during the final assault or clear.

## Decisions

### Use game time as the event clock

Derive the 5:00 Eclipse, approximately 60-second boss breach, 10:00 assault, and 11:00 spawn cutoff from the engine's accumulated game time. Pause and reward-choice pauses stop all event clocks and entity updates. Continue advancing game time during the post-11:00 clear; the spawner alone remains disabled.

This reuses the established pause contract and avoids wall-clock timers that could advance while the arena is paused or hidden. An independent real-time clock was rejected because it could defeat the player during an existing reward choice.

### Model the boss as a breach timer and obelisks as combat objectives

Keep the boss as a visible moving threat with no independent health pool or attack. Give it a configured path to the core that reaches the core after approximately 60 seconds of active event time. The fourth obelisk's defeat resolves the encounter immediately, removes the boss, and restores normal lighting. If the boss reaches the core first, emit the normal defeat outcome immediately.

Keep obelisks stationary and outside the random spawn pool. Place them symmetrically at 75% of the canonical arena radius. They remain visible and targetable outside the ordinary-enemy visibility radius, but each weapon's normal sector and range still apply. The canonical 840-unit minimum arena dimension gives a 386.4-unit arena radius and places the obelisk ring at approximately 290 units. The 330-unit base Railgun range fits within the arena perimeter; short-range weapons such as the base Gatling (270 units) need range upgrades to reach the obelisks. Keep the 75% placement as agreed rather than moving objectives inward for starter-weapon reach.

A separate boss-damage phase was rejected: the boss is the event's moving deadline, while destroying all four objectives is the complete victory condition.

Set each obelisk to 1,140 HP. Deterministic tests verify that the Epic level-four benchmark loadout takes 40–50 seconds of active objective targeting to destroy all four, leaving a short but meaningful margin before the 60-second breach. The level-12 Eclipse quick-start is intentionally more forgiving and also clears the objectives before breach.

### Represent stationary objectives separately from moving enemies

Use a shared damageable-target shape for attack selection and collision, with ordinary enemies and obelisks represented as distinct target kinds. Do not make obelisks ordinary spawnable enemies or pass them through enemy movement and core-collision behavior. Reuse each weapon's existing attack trajectory, sector, range, damage, and collision rules against an obelisk.

During Eclipse, filter ordinary enemies by distance from the core before applying the existing per-weapon selection rules. Visible ordinary enemies take precedence over obelisks; otherwise an obelisk can be selected when it satisfies the weapon's normal sector and range constraints. Preserve existing differences such as Railgun's threat preference and Scatter's first-collision behavior. The invulnerable boss is not a weapon target; it is removed when the final obelisk is destroyed.

A separate targeting rule for every weapon was rejected because it would duplicate target eligibility and damage behavior. Reusing the weapon-specific rules preserves their established roles.

### Apply Eclipse darkness as visibility and target eligibility

Render ordinary enemies outside half the canonical arena radius as nearly imperceptible and exclude them from initial automatic target selection. Render ordinary enemies normally once they enter that radius. Keep the boss and obelisks visibly illuminated at all distances. Preserve normal collision resolution for attacks already in flight; visibility controls target selection, not whether an existing attack can collide.

Use the same world-space radius for rendering and targeting. A cosmetic tint alone was rejected because it would not deliver the agreed limited-visibility challenge. Hiding all objects was rejected because it would also obscure the event's required objectives and boss.

Add a procedural atmospheric layer with slow-moving haze or particles and pulsing local light. Keep the existing visibility and targeting rules authoritative, and preserve clear silhouettes and health readouts for the boss, obelisks, and visible enemies.

### Preserve one canonical arena scale on every viewport

Keep the minimum logical arena dimension at the 840-unit reference on both smaller and larger screens. Apply one uniform display transform to the Canvas and convert pointer input back into the same logical coordinates. Keep simulation values, weapon ranges, the visibility radius, and event-object placement in those canonical coordinates.

Clamping obelisk positions to weapon range on each viewport was rejected because it would change their relative location and event difficulty between devices. Uniformly scaling the rendered arena preserves the intended 75% placement and weapon-range constraints across devices; the base Gatling's 270-unit range does not reach the approximately 290-unit obelisk ring without upgrades.

### Reduce ordinary enemy movement proportionally

Apply a global 0.8 multiplier in the shared enemy movement calculation after behavior-specific multipliers. This slows every ordinary enemy, including Splitter fragments, by 20% while preserving the relative effects of Conductor auras and Bastion shields. The Eclipse boss breach deadline remains unchanged.

### Ramp spawn pressure through the run

Use a configurable piecewise interval curve with checkpoints of 2,500 ms at run start, 700 ms at 5:00, and 375 ms at 10:00. This makes the opening slightly calmer while increasing later spawn pressure. While the Eclipse boss remains active, retain the configured 15–20% interval increase and restore the run's current scheduled interval immediately when the fourth obelisk is destroyed. During the 10:00–11:00 assault, spawn continuously every 250 ms without an artificial active-enemy cap. At 11:00, stop spawning while existing enemies continue to move and attack.

Pass actual run time into both spawn-interval and enemy-composition calculations, including quick-start test scenarios. Active-crowd pressure may moderate Elite selection, but must not erase the intended time-based increase in late-run threat; Elite variants must remain less common than ordinary enemies.

Pausing normal spawns during Eclipse was rejected because the encounter is intended to require defense against both ordinary enemies and obelisks. A capped assault spawn count was rejected because the final phase is intended to create a continuous flood; validate the uncapped stream's performance and survivability instead.

### Seed timed test scenarios with expected run progression

Start the 5:00 Eclipse test at level 12, with an Epic level-four Gatling, Rare level-three attacking weapons, a Rare level-two Amplifier, two suitable chip stacks on each attacking weapon, and global-perk stacks of damage 3, attack speed 2, and range 2. This modest extra offense makes the boss encounter more forgiving while retaining the same weapon tiers and player level. Start the 10:00 final-assault test at level 21, with level-five Epic attacking weapons, a level-four Epic Amplifier, two suitable chip stacks on each attacking weapon, and global-perk stacks of damage 4, attack speed 3, and range 3. These presets approximate expected progression while preserving the normal XP thresholds, weapon calculations, chip effects, and global-perk effects.

Seed progression through the existing progression state before publishing the run-start event, and clear the synthetic level-up queue so quick-starting does not trigger a backlog of reward choices. Restart restores the same scenario preset. A separate core-health upgrade is not introduced: the visible global perks are the core-related progression the current game supports.

### Preserve normal drops, then resolve victory immediately

Keep normal enemy XP and chest rolls during the assault and clear. When the fourth obelisk is destroyed, create one configured XP pickup and one guaranteed booster chest for the encounter; do not create drops for individual obelisks. Use a unique encounter reward source so the completion payout cannot be created twice.

After 11:00, declare victory as soon as the active enemy set becomes empty. Clear remaining uncollected pickups as part of ending the run rather than delaying victory for collection or reward choices. Existing resolved rewards remain part of the run state.

Waiting for all pickups and reward choices was rejected because the agreed victory condition is the last enemy's defeat. The roadmap's planned XP suppression during the assault is intentionally replaced by normal drops.

### Communicate the events through the arena

Do not add dedicated event counters or countdown HUD panels. Use the boss's visible approach, the four illuminated obelisks, their destruction, and the lighting transition to communicate Eclipse progress. Keep the existing run timer as the time reference for the assault and clear.

## Risks / Trade-offs

- [Nearly invisible enemies may feel unfair] -> Keep the visibility boundary tied to the same canonical distance used for target eligibility, render a clear illuminated region, and test contrast at mobile and desktop sizes.
- [Short-range builds may not damage obelisks] -> Keep the agreed canonical ring at 75% of the arena radius and preserve normal weapon range rules; range upgrades are expected for short-range weapons to reach the objectives.
- [The Eclipse quick-start may need further balance tuning] -> Keep its additional damage, attack-speed, and chip-stack support limited to the 5:00 preset; preserve the final-assault preset and use benchmark-duration tests to guard the objective-fight target.
- [The uncapped assault may overload the simulation or become unbeatable] -> Profile a sustained 250 ms stream, verify late composition under high enemy density, and test that the configured loadout can survive through 11:00 with effective play.
- [Atmospheric effects may obscure gameplay] -> Keep effects low-contrast around objectives and visible enemies, and verify legibility on narrow and wide viewports.
- [Normal rewards can pause a timed event] -> Use game time consistently so the boss and assault pause with reward choices; test repeated pickups and queued choices around both event thresholds.
- [Immediate victory can discard a final drop] -> Clear uncollected drops explicitly when victory is emitted and test a final enemy that produces XP or a chest.
- [Responsive scaling changes large-screen rendering] -> Verify Canvas rendering, pointer conversion, sector hit-testing, and arena proportions at narrow, wide, and tall viewport sizes.

## Migration Plan

No persisted run data requires migration. Reset all event timers, boss/obelisk state, spawn-mode state, and victory state when restarting. Update the roadmap's final-assault reward boundary to match normal XP and chest drops.

## Validation Notes

- Deterministic tests verify the 40–50-second objective target, the level-12 quick-start clear before breach, and the 250 ms final-assault stream. Future playtesting may inform further balance adjustments.
