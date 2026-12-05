# Spec Delta

## ADDED Requirements

### Requirement: Track Weapon Rarity and Level
Each weapon instance SHALL have a run-scoped rarity and level. Its effective combat values SHALL be derived from its weapon type, rarity, and level, with the level limited by a configurable cap.

#### Scenario: Acquire a weapon
- **WHEN** a weapon reward is added to the run
- **THEN** its rarity and level are recorded on that weapon instance

#### Scenario: Reach the weapon level cap
- **WHEN** a weapon's level reaches its configured maximum
- **THEN** it cannot gain further levels through fusion

### Requirement: Store Affixes on Weapons and Chips
Weapon and chip instances SHALL retain their typed prefix/suffix affixes. Chip stacks SHALL merge only when both the base chip type and complete affix sets match.

#### Scenario: Stack identical affixed chips
- **WHEN** the player moves a chip stack onto another stack of the same type and affixes
- **THEN** the counts combine without changing the affix set

#### Scenario: Keep different affixed chips separate
- **WHEN** the player moves a chip onto a stack with a different affix set
- **THEN** the two chip instances remain distinct and neither affix set is lost

### Requirement: Fuse Duplicate Weapons
The player SHALL be able to fuse two weapons of the same type through a separate action. The retained weapon's level SHALL become the sum of both levels up to the configured cap, and its rarity SHALL become the higher of the two rarities. Compatible affixes from both weapons SHALL be combined; duplicate affixes keep the higher tier, and any excess over the resulting rarity's affix capacity SHALL be removed deterministically, preferring higher tiers and then affixes from the retained copy.

#### Scenario: Fuse two same-type weapons
- **WHEN** the player selects two weapons of the same type and confirms fusion
- **THEN** one copy is consumed and the selected retained copy receives the summed level and higher rarity

#### Scenario: Quick-fuse a stash copy onto an equipped weapon
- **WHEN** the player selects a stashed weapon and clicks an equipped weapon of the same type
- **THEN** the arena asks for confirmation, retains the equipped weapon, and consumes the stash copy only after confirmation

#### Scenario: Cancel a quick-fuse
- **WHEN** the player cancels a quick-fuse confirmation
- **THEN** both weapon copies and their progression remain unchanged

#### Scenario: Reject incompatible fusion
- **WHEN** the player attempts to fuse weapons of different types or an invalid source
- **THEN** the operation is rejected without changing either weapon

### Requirement: Reforge Duplicate Weapons
The player SHALL be able to reforge two weapons of the same type through a separate action and select one of three different weapon types. The result SHALL inherit the summed levels up to the configured cap and the higher rarity of the consumed weapons, and SHALL receive a newly generated compatible affix set for the selected type.

#### Scenario: Reforge same-type weapons
- **WHEN** the player submits two same-type weapons for reforge
- **THEN** the system offers three distinct weapon types that differ from the source type

#### Scenario: Select a reforged weapon
- **WHEN** the player selects one of the offered types
- **THEN** the two source weapons are consumed and one selected-type weapon with their capped summed level and higher rarity is created

#### Scenario: Reject incompatible reforge
- **WHEN** the player submits weapons of different types or cancels the reforge
- **THEN** no source weapon is changed or lost

### Requirement: Apply Eligible Rewards to Equipped Weapons
When a reward cannot be stored, the player SHALL be able to apply a compatible chip or same-type weapon upgrade directly to an equipped weapon by selecting its target. The reward SHALL be consumed only after a valid target is confirmed, and its affix effects SHALL be retained through the application.

#### Scenario: Apply a chip reward directly
- **WHEN** the player chooses a chip reward and selects a compatible equipped weapon
- **THEN** the chip and its affixes are applied to that weapon without requiring a stash cell

#### Scenario: Fuse a weapon reward directly
- **WHEN** the player chooses a same-type weapon upgrade and selects a matching equipped weapon
- **THEN** the selected weapon receives the reward's level, rarity, and compatible affixes according to the fusion rules

#### Scenario: Choose an incompatible target
- **WHEN** the player selects a weapon that cannot accept the chosen reward
- **THEN** the reward remains unconsumed and the player must select a valid target or cancel

#### Scenario: Replace a stash item when no target is compatible
- **WHEN** the inventory is full and no equipped weapon can accept the selected weapon or chip reward
- **THEN** the player may select one stash item to replace with the reward, or skip the reward without changing the inventory
