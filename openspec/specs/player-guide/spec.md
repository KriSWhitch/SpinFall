# player-guide Specification

## Purpose

Provides a concise in-game reference to SpinFall's objective, controls, combat loop, and the distinct threats players encounter.

## Requirements

### Requirement: Explain the Objective and Core Mechanics
The Guide SHALL briefly explain the 11-minute survival objective, six-slot rotating defense, automatic weapon targeting, run upgrades, and relevant controls.

#### Scenario: Read the game instructions
- **WHEN** a player opens the Guide
- **THEN** it explains that the player rotates the six-slot platform to aim automatically firing weapons, protects the core through the final assault, and uses run rewards to strengthen the loadout

#### Scenario: Read the controls
- **WHEN** a player views the Guide's controls
- **THEN** it identifies `A`/`D` or Left/Right Arrow for rotation, `Q`/`E` for a quick turn, `Space` for quick pause, and `Escape` for Options

### Requirement: Describe the Enemy and Eclipse Profiles
The Guide SHALL describe Swarmer, Tank, Splitter, Conductor, Phaser, Bastion, the Eclipse boss, and an Obelisk using concise, behavior-accurate summaries.

#### Scenario: Read ordinary enemy roles
- **WHEN** a player views the enemy profiles
- **THEN** Swarmer is identified as a fast, numerous threat; Tank as a durable, slower threat; Splitter as an enemy that creates three weaker, faster fragments when defeated; Conductor as an enemy that speeds up nearby enemies; Phaser as an enemy that warns before teleporting; and Bastion as an enemy whose shield reduces damage to itself and nearby enemies while active

#### Scenario: Read the Eclipse profiles
- **WHEN** a player views the Eclipse profiles
- **THEN** the Eclipse boss is described as advancing toward the core and remaining invulnerable while any Obelisk survives, and an Obelisk is described as a stationary objective that must be destroyed to expose the boss

### Requirement: Present Illustrated Enemy Profiles
Each enemy and Eclipse profile SHALL pair a recognizable visual with its name immediately beneath it and a concise role description beside the visual-and-name group. The layout SHALL keep the visual, name, and description associated and readable on narrow screens.

#### Scenario: Inspect a profile on a wide screen
- **WHEN** a player views an enemy profile on a wide screen
- **THEN** its visual and name appear together with the role description beside them

#### Scenario: Inspect a profile on a narrow screen
- **WHEN** a player views an enemy profile on a narrow screen
- **THEN** its visual, name, and role description remain readable and associated without horizontal overflow

#### Scenario: Scroll the Guide in a short viewport
- **WHEN** the Guide content is taller than the available viewport
- **THEN** the Guide allows vertical scrolling through all sections with its themed scrollbar and without horizontal overflow

#### Scenario: Return from the Guide
- **WHEN** a player views the Guide
- **THEN** the Back to Menu button spans the full width of the Guide content panel

#### Scenario: Read Guide copy
- **WHEN** a player reads any Guide text
- **THEN** the user-facing copy contains no semicolons
