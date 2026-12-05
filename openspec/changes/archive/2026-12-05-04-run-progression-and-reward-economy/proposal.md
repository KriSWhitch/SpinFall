# Proposal

## Why

The arena currently reports enemy reward eligibility but has no XP, collectible rewards, level-up choices, or item progression. This change establishes a run-scoped reward economy that connects enemy pressure to player growth while keeping weapon acquisition, upgrades, and inventory capacity coherent throughout a run.

## What Changes

- Add configurable XP awards for enemy defeats, a rising level threshold, core-attracted XP pickups, and a HUD progress bar above the quickbar.
- Add configurable, non-guaranteed booster-chest drop chances for all eligible enemies, with higher chances for Elite variants. Collecting a chest opens a one-of-three reward choice.
- Roll rarity independently for each reward option using one shared rarity distribution across level-up and chest offers. Common through Legendary rewards provide progressively stronger effects.
- Add a curated, typed prefix/suffix affix catalog for weapon, chip, and global-perk rewards. Rarity controls eligible affix tiers and configurable affix capacity; generated combinations remain category-compatible and bounded.
- Add run-scoped weapon rarity and capped levels, deterministic weapon-specific Rare+ ability milestones, duplicate fusion, and a separate reforge action that converts two same-type weapons into a choice of three different weapon types.
- Add immediately applied global passive perks, inspectable by hovering the core, and inventory-aware reward generation that excludes items the player cannot claim.
- Pause the simulation during level-up and chest choices, then resume automatically after all queued choices unless the run was already paused.
- Preserve the existing enemy reward-eligibility contract: a Splitter family grants one combined XP payout and one chest roll after all three fragments are defeated.
- **BREAKING:** Settings Restart restores the loadout captured when the run first started and discards rewards and progression earned during that run.

## Capabilities

### New Capabilities

- `run-progression`: Run-scoped XP, level-ups, collectible booster chests, reward offers, rarity, and global passive perks.

### Modified Capabilities

- `arena-runtime`: Show progression HUD and core-hover information, render collectibles, and coordinate pausing and queued reward choices.
- `loadout-management`: Store rarity and weapon levels, fuse duplicate weapons, reforge two same-type weapons, and filter offers by inventory capacity.
- `weapon-combat`: Derive weapon stats from type, rarity, and level, and support curated weapon-specific ability milestones.

## Impact

- Extends typed game configuration and engine state for XP, drops, reward generation, affixed weapons/chips/perks, weapon progression, and global perks.
- Extends Canvas render state for XP and chest pickups and core-hover information; extends the React HUD for XP progress and affix-aware reward choices.
- Adds focused deterministic tests for XP thresholds and family rewards, drop/rarity/affix selection, capacity filtering, fusion/reforge rules, weapon milestone and affix effects, and pause/resume behavior.
- No meta-progression, remote persistence, new backend, or final-assault implementation is included. Numerical balance values remain configurable and require playtesting.
