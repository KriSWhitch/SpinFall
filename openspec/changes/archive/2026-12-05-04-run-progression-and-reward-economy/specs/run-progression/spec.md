# Spec Delta

## Purpose

Defines run-scoped XP collection, level-up rewards, enemy booster chests, reward rarity, and global passive perks.

## ADDED Requirements

### Requirement: Award Configured XP
The progression system SHALL create XP pickups with configured values for defeated enemies. A Splitter and its fragments SHALL produce one combined family XP pickup only after all three fragments are defeated.

#### Scenario: Defeat an eligible enemy
- **WHEN** an eligible non-Splitter enemy is defeated
- **THEN** the system creates an XP pickup with the configured value for that enemy type

#### Scenario: Complete a Splitter family
- **WHEN** all three fragments from one Splitter have been defeated
- **THEN** the system creates exactly one XP pickup with the configured family value

### Requirement: Attract and Collect XP
XP pickups SHALL move toward the core and add their value to the run's XP when they reach the core's collection area.

#### Scenario: Collect an XP pickup
- **WHEN** an XP pickup reaches the core's collection area
- **THEN** its value is added to the run's XP and the pickup is removed

#### Scenario: Pause before collection
- **WHEN** the run is paused while an XP pickup is moving toward the core
- **THEN** the pickup stops moving and grants no XP until the run resumes

### Requirement: Increase XP Thresholds by Level
The XP required for each successive level SHALL increase according to a configurable progression curve.

#### Scenario: Reach the next level
- **WHEN** collected XP reaches the current level threshold
- **THEN** the run advances one level and records a level-up reward choice

#### Scenario: Gain multiple levels from one pickup
- **WHEN** one collected pickup crosses more than one level threshold
- **THEN** the system records one reward choice for each level gained

### Requirement: Offer Level-Up Rewards
Each gained level SHALL provide three distinct reward options containing claimable weapons, chips, or global passive perks.

#### Scenario: Choose a level-up reward
- **WHEN** the player resolves a level-up choice
- **THEN** the selected reward is granted according to its item and loadout rules

#### Scenario: Keep options claimable
- **WHEN** the reward generator builds a level-up offer
- **THEN** it excludes rewards that cannot be stored or directly applied and provides applicable direct-apply alternatives when storage is full

### Requirement: Resolve an Unstorable Reward
A selected weapon or chip reward that cannot be stored or directly applied SHALL let the player replace one stash item with the reward or skip the reward and close the choice without changing the inventory.

#### Scenario: Replace a stash item
- **WHEN** the player selects a weapon or chip reward and the full inventory has no compatible equipped target
- **THEN** the player can select one stash item to replace, and the reward is committed only after the replacement is confirmed

#### Scenario: Skip an unclaimable reward
- **WHEN** the player skips a selected reward that cannot be stored or directly applied
- **THEN** the choice closes, the inventory remains unchanged, and any remaining queued choices continue

### Requirement: Roll Booster-Chest Drops
Each eligible enemy defeat SHALL use its configured chance to create a booster chest. Elite variants SHALL have higher chest-drop chances than ordinary enemies, but no Elite chest drop is guaranteed; a completed Splitter family SHALL receive one chest roll.

#### Scenario: Roll an ordinary enemy drop
- **WHEN** an ordinary enemy is defeated
- **THEN** the system creates a booster chest only when that enemy's configured drop chance succeeds

#### Scenario: Roll an Elite drop
- **WHEN** an Elite variant is defeated
- **THEN** the system uses its higher configured drop chance and may create no chest

#### Scenario: Roll a Splitter family drop
- **WHEN** all three fragments from one Splitter have been defeated
- **THEN** the system performs exactly one configured chest-drop roll for that family

### Requirement: Collect Booster Chests
A created booster chest SHALL move toward the core and open a reward choice when it reaches the core's collection area.

#### Scenario: Collect a booster chest
- **WHEN** a booster chest reaches the core's collection area
- **THEN** the system opens a choice containing three distinct claimable rewards

#### Scenario: Pause before chest collection
- **WHEN** the run is paused while a booster chest is moving toward the core
- **THEN** the chest stops moving and does not open a choice until the run resumes

### Requirement: Assign Reward Rarity
Each reward option SHALL receive an independent rarity roll from the same configured distribution, regardless of whether it comes from a level-up or a booster chest. Higher rarity SHALL provide a stronger configured effect.

#### Scenario: Roll rarity for reward options
- **WHEN** the system builds a level-up or booster-chest offer
- **THEN** each option independently receives one of Common, Uncommon, Rare, Epic, or Legendary using the shared distribution

#### Scenario: Apply a higher rarity
- **WHEN** a reward with a higher rarity is selected
- **THEN** its configured effect is stronger than the corresponding lower-rarity effect

### Requirement: Roll Bounded Reward Affixes
Weapon, chip, and global-perk options SHALL receive typed affixes from curated, category-compatible prefix/suffix pools. The reward rarity SHALL determine eligible affix tiers and configured affix capacity; affix rolls SHALL use the run's deterministic random source and SHALL stay within configured limits.

#### Scenario: Generate distinct affixed options
- **WHEN** the system builds a three-option level-up or booster-chest offer
- **THEN** each option has an independently rolled rarity and compatible affixes, and the complete item-plus-affix choices are distinct

#### Scenario: Strengthen a higher-rarity reward
- **WHEN** a reward's rarity increases
- **THEN** it receives a stronger configured base effect, affix tier, or affix capacity without exceeding its category and stat limits

#### Scenario: Apply a global-perk reward
- **WHEN** the player selects a global-perk option with affixes
- **THEN** the run stores that perk's affixes and applies their eligible effects immediately until the run resets

### Requirement: Apply Global Passive Perks
Selected global passive perks SHALL apply immediately to all eligible turrets for the current run and SHALL not consume a stash cell.

#### Scenario: Select a global perk
- **WHEN** the player selects a global passive perk
- **THEN** its configured run-scoped effect applies to all eligible turrets immediately

#### Scenario: Restart the run
- **WHEN** the player restarts the run
- **THEN** global passive perks from the previous run are cleared
