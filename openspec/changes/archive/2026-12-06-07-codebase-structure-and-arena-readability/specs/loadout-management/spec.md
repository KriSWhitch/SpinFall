# Spec Delta

## ADDED Requirements

### Requirement: Inspect Stash Items
The loadout interface SHALL provide an accessible detail panel when a player hovers over or keyboard-focuses an occupied stash cell.

#### Scenario: Inspect a stashed weapon
- **WHEN** the player hovers over or focuses a weapon in the stash
- **THEN** the details show its type, rarity, level, and effective combat characteristics, including progression, affixes, and attached chips

#### Scenario: Inspect a stashed chip
- **WHEN** the player hovers over or focuses a chip stack in the stash
- **THEN** the details show its stack count, per-chip benefit, and any affix effects

#### Scenario: Inspect a weapon with type-specific behavior
- **WHEN** the player inspects a weapon with a type-specific attack characteristic
- **THEN** the details include that characteristic, such as Scatter pellet count, Tesla jump count, Railgun hit count, or Gatling target count
