# Spec Delta

## MODIFIED Requirements

### Requirement: Continue Ordinary Spawns During the Eclipse
Ordinary enemies SHALL continue spawning while the Eclipse boss is active, using the current time-based spawn interval multiplied by 1.30. The normal time-based interval SHALL resume when the boss is defeated. This pacing change SHALL NOT alter the final-assault interval, which remains 250 ms.

#### Scenario: Apply the Eclipse spawn interval
- **WHEN** the 5:00 Eclipse is active and the scheduled base interval is 700 ms
- **THEN** the ordinary spawn interval is 910 ms

#### Scenario: Spawn ordinary enemies during the boss event
- **WHEN** the Eclipse is active and the run is not paused
- **THEN** ordinary enemies remain eligible to spawn continuously at the configured reduced rate

#### Scenario: Restore normal spawn timing after Eclipse
- **WHEN** all four obelisks are destroyed and the boss is defeated
- **THEN** ordinary enemy spawning immediately returns to the current time-based run schedule

#### Scenario: Preserve final-assault pacing
- **WHEN** the run enters the 10:00-11:00 final assault
- **THEN** enemies continue spawning at the existing 250 ms interval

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
