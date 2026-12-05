# Proposal

## Why

The arena currently has one combat-ready weapon and one enemy type, which is not enough to support meaningful loadouts or the later progression changes. This change establishes the base weapon and enemy roster, with distinct and testable combat rules, before stash and loadout management is introduced.

## What Changes

- Add the Gatling, Scatter, Railgun, Tesla, and Amplifier as engine-level weapon types with defined targeting, hit, and balance rules.
- Add the Swarmer, Tank, Splitter, and three distinct Elite variants—Conductor, Phaser, and Bastion—with configurable combat behavior; Elite variants are the rarest base enemies.
- Define and test how each weapon interacts with each enemy, including Tesla's multi-target chain and Amplifier's passive support of its two neighboring slots.
- Make Splitters create three weaker, faster, non-splitting fragments when defeated.
- Give Elite variants distinct combat mechanics, including a durable aura carrier and a fast, telegraphed long-range teleporter.
- Gradually introduce enemy types so the full roster is available by 5:00, then continue increasing normal enemy pressure through 10:00.
- Publish reward-eligibility events with enemy type/variant identity so the later progression change can apply appropriately balanced drop chances.
- Add a separate, non-persistent Test Arena entry point that equips all five weapons in distinct slots and makes every base enemy type immediately eligible for spawning, without guaranteeing an initial enemy lineup.
- Extend the existing on-canvas weapon-slot hover readout with the installed weapon's name and current damage and cooldown, including passive Amplifier details.
- Add distinct, transient Canvas attack visuals from a fixed core-center origin, never from the radial slot cells: Gatling projectiles travel toward the selected enemy; Scatter launches a simultaneous fan along each pellet's actual path; Railgun fires one powerful beam along its hit line; Tesla draws an initial bolt from the core and then chains between targets. Render no generic hit or death indicator lines; weapon-specific effects alone communicate attacks.
- Render an equipped Amplifier as a visibly energized, occupied slot without giving it a direct attack or attack sector.
- Keep balance values configurable and validate them through combat tests and playtesting.
- Keep the 5:00 boss/Eclipse event, 10:00 final assault, inventory, stash, drag-and-drop, weapon swapping, chips, XP, reward drops, and upgrade-choice UI out of scope. The roster must be testable without implementing loadout management.

## Capabilities

### New Capabilities

- `weapon-combat`: Base weapon types, targeting, attacks, and passive slot support.
- `enemy-roster`: Base enemy types, their behaviors, and combat interactions.

### Modified Capabilities

None. The existing `revolver-combat` requirements remain in effect; this change adds the remaining combat roster as separate capabilities.

## Impact

- Extends typed combat configuration, engine entities and systems, Canvas render state, weapon attack effects, slot presentation, and focused unit tests under `src/game/`.
- May generalize the existing Gatling-specific combat and single-enemy render contracts so new weapon and enemy types remain testable and framework-independent.
- Introduces no backend, remote persistence, external assets, or player-facing inventory/loadout UI; the fixed Test Arena setup does not affect the normal run.
