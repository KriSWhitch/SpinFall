# revolver-combat Specification

## Purpose

Defines control of the six-slot revolver tower and the basic combat loop in which the starter weapon automatically defends the core from simple enemies.

## Requirements

### Requirement: Six Radial Tower Slots
The tower SHALL have six radial slots evenly distributed around the stationary core at 60-degree angular intervals.

#### Scenario: Display the Drum
- **WHEN** the game arena is displayed
- **THEN** the player sees the central core and six distinct radial slots around it

### Requirement: Player-Controlled Tower Rotation
The player SHALL smoothly rotate the tower in either direction with `A`/`D` or `ArrowLeft`/`ArrowRight`; pressing `D` or `ArrowRight` rotates it clockwise, while `A` or `ArrowLeft` rotates it counterclockwise.

#### Scenario: Continuous Rotation
- **WHEN** the player holds a rotation key during an active run
- **THEN** the slot platform smoothly changes angle in the corresponding direction, and releasing the key stops rotation

#### Scenario: Input Does Not Rotate the Tower While Paused
- **WHEN** the run is paused and the player presses a rotation key
- **THEN** the tower angle remains unchanged until the simulation resumes

### Requirement: Quick 180-Degree Turn
The player SHALL trigger a quick 180-degree tower turn with `Q` and `E`, smoothly interpolated over 120–150 ms.

#### Scenario: Quick Counterclockwise Turn
- **WHEN** the player presses `Q` during an active run
- **THEN** the tower smoothly turns 180 degrees counterclockwise and completes the turn within 150 ms

#### Scenario: Quick Clockwise Turn
- **WHEN** the player presses `E` during an active run
- **THEN** the tower smoothly turns 180 degrees clockwise and completes the turn within 150 ms

### Requirement: Weapon Aiming Sectors
Each installed weapon SHALL have a displayed aiming sector and range that match its current gameplay parameters.

#### Scenario: Display a Sector Normally
- **WHEN** a weapon is installed in a slot in the active arena
- **THEN** its aiming sector and range are softly visible as translucent overlays that do not obscure enemies or the core

#### Scenario: Highlight a Weapon Sector on Hover
- **WHEN** the pointer hovers over an installed weapon, its slot, or a point inside its displayed sector
- **THEN** the corresponding sector is brightly highlighted and shows its current aiming angle and range

#### Scenario: Resolve Overlapping Hover Sectors
- **WHEN** the pointer lies inside more than one installed weapon sector
- **THEN** the sector whose centerline is closest to the pointer angle is highlighted; an exact tie selects the lowest slot index

### Requirement: Starter Weapon Automatically Attacks Targets
A new run SHALL start with one basic automatic weapon in one slot; the weapon attacks valid targets without a separate firing input from the player.

#### Scenario: Automatically Acquire a Target
- **WHEN** an enemy is within an installed weapon's range and sector
- **THEN** the weapon automatically selects it as a target and attacks according to its parameters

#### Scenario: Target Outside the Sector
- **WHEN** an enemy is outside a weapon's sector or range
- **THEN** the weapon does not attack that enemy until it becomes a valid target

#### Scenario: Hit and Defeat an Enemy
- **WHEN** an attack hits an enemy and reduces its health to zero
- **THEN** the enemy is removed from active combat and the player receives visual feedback for the hit or defeat

### Requirement: Basic Enemies Spawn and Threaten the Core
Simple enemies SHALL appear during an active run, move toward the central core, and damage it when they reach it.

#### Scenario: Spawn and Move an Enemy
- **WHEN** an active run reaches the next enemy spawn time
- **THEN** a simple enemy appears at the arena boundary and moves toward the core

#### Scenario: Damage the Core Once and Remove the Enemy
- **WHEN** an enemy reaches the core
- **THEN** core health decreases once by the configured damage amount and the enemy is removed from active combat; when core health reaches zero, the run ends with a defeat event

#### Scenario: Stop Spawning While Paused
- **WHEN** the run is paused
- **THEN** game time and the enemy spawn schedule do not advance

### Requirement: Distinct Weapon Slot Silhouettes
Each installed weapon SHALL have a distinct, recognizable silhouette that communicates its weapon type at normal arena scale.

#### Scenario: Identify installed weapon types
- **WHEN** the player views multiple installed weapon types in the arena
- **THEN** each weapon's silhouette and visual language distinguish it from the other installed types without relying only on hover text

### Requirement: Readable Idle and Hovered Weapon Hardware
Installed weapon hardware and unhovered aiming sectors SHALL remain visually subordinate to enemies and combat feedback. Hovering a weapon SHALL bring its hardware and sector into clear visual emphasis.

#### Scenario: Keep idle hardware and sectors behind enemies
- **WHEN** an unhovered weapon slot or aiming sector overlaps a visible enemy during normal, crowded, or Eclipse combat
- **THEN** the enemy remains clearly distinguishable in front of the hardware and sector

#### Scenario: Emphasize a hovered weapon
- **WHEN** the pointer hovers over an installed weapon or its slot
- **THEN** that weapon's hardware and sector become clearly emphasized in the foreground, its readout remains legible at desktop and narrow viewport sizes, and the readout content and hit-testing remain unchanged
