# enemy-roster Specification

## Purpose

Defines the base enemy types that threaten the arena core and provides a place for their distinct, testable combat behaviors.

## Requirements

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
Phaser SHALL move at 14 px/s and rely primarily on teleportation. It SHALL use a 2,000 ms cooldown and give a 400 ms directional warning in a 60-degree sector aimed toward the core. The warning's radial extent SHALL match the effective maximum legal displacement under the arena and 180 px limits. Phaser SHALL choose a random legal landing within that sector without revealing its exact point.

#### Scenario: Warn Before Teleporting
- **WHEN** Phaser's 2,000 ms cooldown expires
- **THEN** the arena indicates a 60-degree sector centered toward the core for 400 ms without revealing the exact landing point; its radial extent matches the effective maximum legal displacement, and its ordinary walking speed remains 14 px/s

#### Scenario: Resolve a Teleport
- **WHEN** the warning period ends
- **THEN** Phaser moves to a random legal point within the warned sector and its displayed maximum displacement without leaving the arena or landing inside the core, and remains vulnerable to weapon attacks

### Requirement: Bastion Has Vulnerable Shield Phases
Bastion SHALL move as slowly as Tank and alternate between a 2,500 ms shielded phase and a vulnerable phase within a 4,000 ms cycle. Its current phase SHALL remain distinguishable in the arena. During the shielded phase, it and other enemies within its configured radius receive 90% damage reduction; only Bastion's movement speed is reduced by the configured amount.

#### Scenario: Attack During the Vulnerable Phase
- **WHEN** a weapon hits Bastion during the 1,500 ms vulnerable phase of its 4,000 ms cycle
- **THEN** Bastion takes the weapon's configured damage and returns to its configured movement speed

#### Scenario: Attack During the Shielded Phase
- **WHEN** a weapon hits Bastion or another enemy within its radius during the 2,500 ms shielded phase
- **THEN** the hit target receives 90% damage reduction, and movement speed is reduced only for Bastion

#### Scenario: End the Shielded Phase
- **WHEN** 2,500 ms have elapsed in Bastion's 4,000 ms cycle
- **THEN** its shield turns off for the remaining 1,500 ms, nearby enemies receive normal weapon damage, and Bastion returns to its configured movement speed

### Requirement: Create the Eclipse Boss and Obelisks
At 5:00 of game time, the arena SHALL create one Eclipse boss and four stationary, attackable obelisks placed symmetrically at approximately 75% of the canonical arena radius. Obelisks SHALL be excluded from the ordinary enemy spawn pool and SHALL default to 1,140 HP each while remaining configurable. The 60-second breach deadline SHALL be preserved.

#### Scenario: Start the Eclipse encounter
- **WHEN** a normal run reaches 5:00 of active game time
- **THEN** one boss and exactly four stationary obelisks appear at their configured positions

#### Scenario: Sustain the Eclipse objective fight
- **WHEN** the Epic level-four benchmark loadout actively attacks and clears all four obelisks
- **THEN** the complete objective fight takes approximately 40–50 seconds of active game time, before the 60-second boss breach

#### Scenario: Complete the fight with the easier quick-start preset
- **WHEN** the level-12 Eclipse test preset actively attacks all four obelisks
- **THEN** it clears them before the 60-second boss breach

#### Scenario: Keep obelisks stationary
- **WHEN** the Eclipse encounter is active
- **THEN** each living obelisk remains at its configured position and does not move toward or damage the core

#### Scenario: Use the configured default obelisk health
- **WHEN** a normal run begins the Eclipse encounter with the default event configuration
- **THEN** each obelisk starts with 1,140 HP

### Requirement: Resolve the Eclipse Boss Through the Obelisks
The Eclipse boss SHALL advance toward the core and breach it approximately 60 seconds after spawning unless all four obelisks are destroyed first. The boss SHALL remain invulnerable while any obelisk is alive and SHALL be defeated immediately when the fourth obelisk is destroyed.

#### Scenario: Destroy an obelisk while others remain
- **WHEN** an obelisk is destroyed while at least one other obelisk remains
- **THEN** the destroyed obelisk is removed and the boss remains invulnerable and continues advancing

#### Scenario: Destroy the final obelisk
- **WHEN** the fourth obelisk is destroyed before the boss breaches the core
- **THEN** the boss is immediately defeated and the Eclipse encounter is resolved without a separate boss-damage phase

#### Scenario: Boss breaches the core
- **WHEN** the boss reaches the core before all four obelisks are destroyed
- **THEN** the run is defeated immediately

### Requirement: Continue Ordinary Spawns During the Eclipse
Ordinary enemies SHALL continue spawning while the Eclipse boss is active, using the current time-based spawn interval multiplied by 1.30. The normal time-based interval SHALL resume when the boss is defeated. This pacing change SHALL NOT alter the final-assault interval, which remains 250 ms.

#### Scenario: Apply the Eclipse spawn interval
- **WHEN** the 5:00 Eclipse is active and the base-curve interval is 700 ms
- **THEN** the ordinary spawn interval is 1,001 ms after applying the early-game easing and Eclipse multiplier

#### Scenario: Spawn ordinary enemies during the boss event
- **WHEN** the Eclipse is active and the run is not paused
- **THEN** ordinary enemies remain eligible to spawn continuously at the configured reduced rate

#### Scenario: Restore normal spawn timing after Eclipse
- **WHEN** all four obelisks are destroyed and the boss is defeated
- **THEN** ordinary enemy spawning immediately returns to the current time-based run schedule, including any early-game easing that still applies

#### Scenario: Preserve final-assault pacing
- **WHEN** the run enters the 10:00-11:00 final assault
- **THEN** enemies continue spawning at the existing 250 ms interval

### Requirement: Escalate Spawn Intervals Through the Run
The spawn system SHALL use a configurable base interval curve with checkpoints of 2,500 ms at run start, 700 ms at 5:00, and 375 ms at 10:00. Ordinary intervals SHALL be 10% longer through 5:00, taper linearly to the base curve by 6:00, and match the base curve thereafter. This adjustment SHALL preserve the 1,000 ms initial delay and the 250 ms final-assault interval.

#### Scenario: Reach a spawn-curve checkpoint
- **WHEN** active run time reaches 5:00 or 10:00
- **THEN** the ordinary interval is 770 ms or 375 ms respectively, except while a timed event applies its own pacing

#### Scenario: Ease ordinary spawn intervals through five minutes
- **WHEN** active run time reaches 0:00 or 5:00
- **THEN** the ordinary interval is 10% longer than the corresponding base-curve checkpoint of 2,500 ms or 700 ms

#### Scenario: Taper the interval increase between five and six minutes
- **WHEN** active run time reaches 5:30
- **THEN** the ordinary interval is 5% longer than the base-curve interval at that time

#### Scenario: Return to the base curve at six minutes
- **WHEN** active run time reaches 6:00 or later
- **THEN** the ordinary interval matches the base curve, including its 635 ms value at 6:00

#### Scenario: Preserve the initial spawn delay
- **WHEN** a run starts
- **THEN** the first enemy spawn remains delayed by 1,000 ms

#### Scenario: Sustain the final assault stream
- **WHEN** active run time is between 10:00 and 11:00
- **THEN** the spawner creates enemies continuously at 250 ms intervals without an artificial active-enemy cap

### Requirement: Preserve Late-Run Spawn Composition
Spawn cadence and enemy-composition calculations SHALL use active run time, including in quick-start test scenarios. Active-crowd pressure MAY moderate Elite selection, but SHALL NOT erase its time-based increase; each Elite variant SHALL remain less common than every ordinary enemy type.

#### Scenario: Start a quick test at 10:00
- **WHEN** a final-assault test scenario starts at 10:00
- **THEN** spawn cadence and enemy-composition weights use 10:00 game time rather than restarting their progression from zero

#### Scenario: Maintain late-run threat in a dense arena
- **WHEN** the active enemy count is high during late-run spawning
- **THEN** the time-based Elite weight remains higher than it would be at the same enemy pressure early in the run, while Elite variants remain less common than ordinary enemies

### Requirement: Reduce Ordinary Enemy Movement Speed
Ordinary enemies, including Splitter fragments, SHALL move at 80% of their previous configured movement speed. Existing behavior-specific speed modifiers SHALL remain proportional to this reduced speed.

#### Scenario: Apply the global movement reduction
- **WHEN** any ordinary enemy moves toward the core without a behavior-specific modifier
- **THEN** it moves at 80% of its previous configured speed

#### Scenario: Preserve behavior-specific movement modifiers
- **WHEN** an enemy is affected by a Conductor aura or a Bastion shield
- **THEN** the existing modifier is applied proportionally to the reduced movement speed
