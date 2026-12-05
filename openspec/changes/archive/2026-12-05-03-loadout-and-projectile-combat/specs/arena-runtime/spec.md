# Spec Delta

## ADDED Requirements

### Requirement: Pause Keeps the Arena Available
Pausing the run SHALL stop simulation time without opening a modal that obscures the arena or the quickbar.

#### Scenario: Pause Without Opening a Modal
- **WHEN** the player pauses an active run
- **THEN** the arena and quickbar remain visible, the simulation stops advancing, and no pause modal opens

### Requirement: Pause Freezes In-Flight Attacks
All moving attacks SHALL stop advancing and applying collision damage while the run is paused.

#### Scenario: Freeze an Attack in Flight
- **WHEN** the run is paused while an attack is moving toward an enemy
- **THEN** the attack remains at its current position and cannot collide until the run resumes

#### Scenario: Resume an Attack in Flight
- **WHEN** the player resumes a run with an attack in flight
- **THEN** that attack continues moving and can collide according to its weapon rules

### Requirement: Open Settings Separately from Pause
The player SHALL open the Settings panel only through its separate Settings control; opening Settings during an active run SHALL pause the simulation.

#### Scenario: Open Settings During an Active Run
- **WHEN** the player activates Settings during an active run
- **THEN** the run pauses and the Settings panel opens without advancing game time

#### Scenario: Open Settings While Paused
- **WHEN** the player activates Settings while the run is paused
- **THEN** the Settings panel opens and the run remains paused

#### Scenario: Pause Without Opening Settings
- **WHEN** the player uses a supported pause control
- **THEN** the run pauses without opening the Settings panel

### Requirement: Restart a Run from Settings
The Settings panel SHALL provide a confirmed Restart action that resets the current run while preserving its edited stash and loadout.

#### Scenario: Confirm Restart
- **WHEN** the player confirms Restart in the Settings panel
- **THEN** the run timer, core health, enemies, attack cooldowns, and in-flight attacks reset, and a fresh run starts with the current stash and loadout

#### Scenario: Cancel Restart
- **WHEN** the player cancels the Restart confirmation
- **THEN** the current paused run and its stash and loadout remain unchanged

### Requirement: Responsive Full-Viewport Arena
The game screen SHALL fill the browser viewport with a compact header, flexible Canvas region, and quickbar footer, without an enclosing decorative panel. The arena SHALL preserve a consistent logical world scale across viewport sizes by uniformly transforming world rendering, simulation dimensions, and pointer hit-testing.

#### Scenario: Fit the Arena to a Narrow Viewport
- **WHEN** the game is displayed in a narrow or short viewport
- **THEN** the arena and quickbar remain usable within the full viewport without document scrolling or covering the Canvas with inventory cells

#### Scenario: Preserve Arena Proportions Across Viewports
- **WHEN** the same arena is displayed at different viewport sizes
- **THEN** the core, slots, weapon sectors and ranges, enemies, and attacks scale together without changing their relative gameplay ranges or balance

#### Scenario: Hit-Test Scaled Arena Coordinates
- **WHEN** the player interacts with a drum slot in a scaled Canvas
- **THEN** pointer coordinates are converted to the same logical world coordinates used to render and simulate the slot
