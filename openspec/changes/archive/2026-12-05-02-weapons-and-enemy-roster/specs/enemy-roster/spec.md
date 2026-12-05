# Spec Delta

## Purpose

Defines the base enemy types that threaten the arena core and provides a place for their distinct, testable combat behaviors.

## ADDED Requirements

### Requirement: Base Enemy Roster
The arena simulation SHALL provide Swarmer, Tank, Splitter, and an Elite family with three distinct variants named Conductor, Phaser, and Bastion, each with configurable combat parameters.

#### Scenario: Configure the Base Enemy Pool
- **WHEN** the enemy configuration for a run is created
- **THEN** it provides parameters for Swarmer, Tank, Splitter, Conductor, Phaser, and Bastion without requiring React or browser APIs

### Requirement: Spawn Configured Enemy Types
The enemy spawning system SHALL be able to create each configured enemy type during an active run.

#### Scenario: Spawn Each Roster Type
- **WHEN** a configured enemy type is selected for spawning during an active run
- **THEN** the simulation creates an enemy of that type with its configured behavior and combat parameters

### Requirement: Progressively Introduce Enemy Types
The enemy spawning system SHALL progressively add enemy types to the spawn pool, making the complete base roster available by 5:00 of run time.

#### Scenario: Unlock Enemy Types Over Time
- **WHEN** the run reaches each configured roster-introduction threshold
- **THEN** the corresponding enemy types become eligible for spawning without removing previously unlocked types

#### Scenario: Make the Full Roster Available by Five Minutes
- **WHEN** the run reaches 5:00
- **THEN** Swarmer, Tank, Splitter, Conductor, Phaser, and Bastion are all eligible for spawning

### Requirement: Test Arena Enables the Full Enemy Pool
The Test Arena SHALL make Swarmer, Tank, Splitter, Conductor, Phaser, and Bastion eligible for spawning from the start of the run without forcing an initial spawn of each type. Normal runs SHALL retain progressive enemy-type unlocks.

#### Scenario: Enable Every Type in the Test Arena
- **WHEN** a Test Arena run begins
- **THEN** all six base enemy types are eligible for the existing spawn selection immediately

#### Scenario: Do Not Force an Initial Enemy Lineup
- **WHEN** a Test Arena run begins
- **THEN** the simulation does not guarantee that each enemy type is present in the arena at the same time

#### Scenario: Preserve Normal Enemy Unlock Timing
- **WHEN** a normal run begins
- **THEN** enemy types become eligible according to the configured progressive unlock schedule

### Requirement: Increase Spawn Pressure Through the Main Run
The enemy spawn composition SHALL increase normal-enemy pressure over the main run through 10:00 using configurable timing and selection weights.

#### Scenario: Increase Pressure as the Run Advances
- **WHEN** the run progresses toward 10:00
- **THEN** the configured spawn schedule increases normal-enemy pressure while preserving the roster's relative rarity rules

### Requirement: Adapt Elite Spawn Weight to Arena Pressure
Elite spawn weight SHALL increase with run time and be adjusted downward as active Elite count or overall enemy density grows, using configurable base weights and pressure response, without a hard active-Elite limit or fixed Elite cooldown.

#### Scenario: Reduce Elite Weight Under High Pressure
- **WHEN** active Elite count or arena enemy density is high
- **THEN** the Elite selection weight is lower than it would be at the same run time with fewer active enemies

#### Scenario: Allow Elite Variants to Stack
- **WHEN** the Elite selection weight permits another Elite while one or more Elites are active
- **THEN** the spawn system may select another Elite without waiting for a fixed cooldown or active-Elite cap

### Requirement: Tank Is a Durable Unarmored Threat
Tank SHALL have high health and core damage, move more slowly than Swarmer, and take configured weapon damage without a separate armor reduction.

#### Scenario: Damage Tank
- **WHEN** a weapon hits Tank
- **THEN** Tank loses the weapon's configured damage and relies on its high health, not hidden damage reduction, for durability

### Requirement: Splitter Creates Three Fragments
When defeated, Splitter SHALL create exactly three weaker, faster fragments that cannot split again.

#### Scenario: Split a Defeated Enemy
- **WHEN** Splitter is defeated
- **THEN** the simulation creates three fragments with less health and greater movement speed than their parent, and none of them can split

### Requirement: Elite Variants Are the Rarest Base Enemies
The enemy spawning system SHALL introduce Elite variants less frequently than each other base enemy type.

#### Scenario: Compare Spawn Frequency
- **WHEN** the configured spawn composition is evaluated over a run
- **THEN** each Elite variant is selected less frequently than Swarmer, Tank, or Splitter

### Requirement: Publish Reward Eligibility
The simulation SHALL provide a reward-eligibility event identifying the defeated enemy type or Elite variant, without creating a reward or drop.

#### Scenario: Report an Ordinary Enemy Defeat
- **WHEN** Swarmer or Tank is defeated
- **THEN** the simulation provides one reward-eligibility event identifying the enemy type

#### Scenario: Report an Elite Variant Defeat
- **WHEN** Conductor, Phaser, or Bastion is defeated
- **THEN** the simulation provides one reward-eligibility event identifying the Elite variant

#### Scenario: Defer Splitter Family Eligibility
- **WHEN** Splitter is defeated and creates its three fragments
- **THEN** the simulation does not provide a reward-eligibility event for Splitter or for any individual fragment

#### Scenario: Complete Splitter Family Eligibility
- **WHEN** all three fragments created by one Splitter have been defeated
- **THEN** the simulation provides exactly one reward-eligibility event identifying the Splitter family

#### Scenario: Do Not Create Rewards in the Roster Change
- **WHEN** the simulation provides a reward-eligibility event
- **THEN** it does not create a booster, item drop, or reward choice

### Requirement: Conductor Strengthens Nearby Enemies
Conductor SHALL be more durable than Tank, move faster than Tank but slower than Swarmer and Splitter, and increase only the movement speed of nearby enemies other than itself. Its speed bonus SHALL NOT stack with another Conductor's bonus.

#### Scenario: Apply and Remove the Aura
- **WHEN** an enemy enters or leaves Conductor's configured radius, or Conductor is defeated
- **THEN** only that enemy's movement-speed bonus is applied or removed, and Conductor does not receive its own bonus

#### Scenario: Overlap Aura Effects
- **WHEN** an enemy is within the configured radii of multiple Conductors
- **THEN** the enemy receives no more than one aura movement-speed bonus

### Requirement: Phaser Gives a Directional Teleport Warning
Phaser SHALL be faster than regular enemies, have more health than regular enemies but less than Tank, and announce the direction of a long-range teleport 400 ms before moving. It SHALL choose a random legal landing point within the warned direction sector without revealing the exact point.

#### Scenario: Warn Before Teleporting
- **WHEN** Phaser prepares to teleport
- **THEN** the arena indicates its teleport direction for 400 ms without revealing the exact landing point

#### Scenario: Resolve a Teleport
- **WHEN** the warning period ends
- **THEN** Phaser moves to a random legal point within the warned direction sector and configured teleport range without leaving the arena or landing inside the core, and remains vulnerable to weapon attacks

### Requirement: Bastion Has Vulnerable Shield Phases
Bastion SHALL move as slowly as Tank and alternate between a shielded phase and a vulnerable phase, with its current phase made distinguishable in the arena. During the shielded phase, it and other enemies within its configured radius receive strong damage reduction; only Bastion's movement speed is reduced by the configured amount.

#### Scenario: Attack During the Vulnerable Phase
- **WHEN** a weapon hits Bastion during its vulnerable phase
- **THEN** Bastion takes the weapon's configured damage

#### Scenario: Attack During the Shielded Phase
- **WHEN** a weapon hits Bastion or another enemy within its radius during the shielded phase
- **THEN** the hit target receives the configured damage reduction, and movement speed is reduced only for Bastion

#### Scenario: End the Shielded Phase
- **WHEN** Bastion enters its vulnerable phase
- **THEN** it and nearby enemies receive normal weapon damage, and Bastion returns to its configured movement speed
