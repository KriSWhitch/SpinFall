# Spec Delta

## ADDED Requirements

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
Ordinary enemies SHALL continue spawning while the Eclipse boss is active, using the current time-based spawn interval multiplied by a configurable 1.15–1.20 factor. The normal time-based interval SHALL resume when the boss is defeated.

#### Scenario: Spawn ordinary enemies during the boss event
- **WHEN** the Eclipse is active and the run is not paused
- **THEN** ordinary enemies remain eligible to spawn continuously at the configured reduced rate

#### Scenario: Restore normal spawn timing after Eclipse
- **WHEN** all four obelisks are destroyed and the boss is defeated
- **THEN** ordinary enemy spawning immediately returns to the current time-based run schedule

### Requirement: Escalate Spawn Intervals Through the Run
The spawn system SHALL use a configurable interval curve with target checkpoints of 2,500 ms at run start, 700 ms at 5:00, and 375 ms at 10:00. This SHALL produce a slightly calmer opening followed by substantially denser later waves. During the final assault it SHALL continuously spawn enemies every 250 ms from 10:00 until 11:00, without an artificial active-enemy cap.

#### Scenario: Reach a spawn-curve checkpoint
- **WHEN** active run time reaches 5:00 or 10:00
- **THEN** the configured spawn interval reaches its corresponding 700 ms or 375 ms checkpoint, except while a timed event applies its own pacing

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
