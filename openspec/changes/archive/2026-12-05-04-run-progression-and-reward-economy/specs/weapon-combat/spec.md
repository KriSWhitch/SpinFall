# Spec Delta

## ADDED Requirements

### Requirement: Derive Effective Weapon Combat Profiles
The effective combat profile for a weapon SHALL be derived deterministically from its type, rarity, and level, using configurable values for numeric stats and weapon-specific milestones.

#### Scenario: Improve numeric weapon stats
- **WHEN** a weapon gains a level or higher rarity
- **THEN** its configured damage, attack interval, and any enabled range stats update according to its effective profile

#### Scenario: Reach a weapon milestone
- **WHEN** a weapon reaches a configured rarity milestone
- **THEN** its corresponding weapon-specific ability becomes active within its configured limits

### Requirement: Compose Bounded Weapon and Chip Affixes
Weapon and attached-chip affixes SHALL use a curated, typed prefix/suffix catalog with configured tiers and weapon eligibility. Effective weapon stats SHALL compose the base rarity/level profile, weapon affixes, attached-chip effects and affixes, neighboring Amplifiers, and global perks in a fixed order, with configured caps applied to the final result.

#### Scenario: Generate a valid affix combination
- **WHEN** a reward generator assigns affixes to a weapon or chip
- **THEN** every affix is available to that reward category and weapon type, and the number and tiers stay within the rarity's configured limits

#### Scenario: Apply weapon and chip affixes
- **WHEN** an affixed weapon or chip is equipped
- **THEN** its eligible affix effects contribute to the effective profile without bypassing stat caps or the existing attack and collision lifecycle

### Requirement: Add Bounded Weapon-Specific Milestones
Rare and higher weapon milestones MAY add configured projectiles, targets, pellets, pierces, Tesla jumps, range, or passive Amplifier effects. Milestones SHALL preserve each weapon's distinct role and SHALL use bounded, configurable values.

#### Scenario: Add Gatling projectiles
- **WHEN** a Gatling reaches a milestone configured for additional projectiles or targets
- **THEN** it launches the configured attacks against distinct eligible targets where available

#### Scenario: Increase Scatter pellets
- **WHEN** Scatter reaches a milestone configured for additional pellets
- **THEN** its volley uses the configured pellet count and retains first-collision behavior for each pellet

#### Scenario: Increase Railgun piercing or Tesla chaining
- **WHEN** Railgun or Tesla reaches a configured multi-target milestone
- **THEN** its attacks use the configured bounded hit or jump limit

#### Scenario: Enhance an Amplifier
- **WHEN** an Amplifier reaches a configured milestone
- **THEN** its passive effect changes according to its profile without creating a direct attack

### Requirement: Preserve Collision and Attack-Origin Rules
Additional projectiles, targets, pellets, pierces, and chain links SHALL resolve through the existing weapon collision rules and originate from the core center.

#### Scenario: Resolve an added projectile
- **WHEN** a weapon milestone creates an additional moving attack
- **THEN** the attack originates at the core center and applies damage only on collision

### Requirement: Display Effective Weapon Progression
The weapon readout SHALL identify a weapon's rarity and level and show its effective combat stats, unlocked milestone effects, and active weapon and chip affixes.

#### Scenario: Inspect a progressed weapon
- **WHEN** the player hovers a weapon slot
- **THEN** the readout displays its rarity, level, effective stats, active weapon-specific milestones, and affix names and effects
