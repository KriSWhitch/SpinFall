# Spec Delta

## Purpose

Defines the client-side lifecycle of the game arena and the boundary between the Canvas simulation and the React interface for a run.

## ADDED Requirements

### Requirement: Client-Side Game Loop
The game arena SHALL run simulation and rendering in a browser frame loop, separately from Next.js server rendering.

#### Scenario: Open the Game Screen Paused
- **WHEN** the player opens the game screen in a browser
- **THEN** the client initializes Canvas and presents the new run in a ready/paused state without advancing simulation time until the player chooses Play or Resume

#### Scenario: Stop the Game Loop
- **WHEN** the game screen unmounts or the run ends
- **THEN** the frame loop stops and leaves no active input handlers

### Requirement: Simulation Is Separate from React Frame State
The game simulation SHALL store and update per-frame state outside React components; React `useState` MUST NOT be used for coordinates, frame time, projectiles, collisions, or other frequently changing simulation values.

#### Scenario: Update a Game Frame
- **WHEN** the engine moves the tower, an enemy, a projectile, or a particle
- **THEN** the change is applied inside the game runtime without triggering a React update on every frame

### Requirement: Rate-Limited State Updates to the Interface
The game interface SHALL receive infrequent semantic events and a HUD snapshot no more often than approximately once every 100 ms during an active run.

#### Scenario: Update the HUD
- **WHEN** a run is active and a HUD value changes between adjacent frames
- **THEN** React receives a rate-limited snapshot of HUD values rather than a stream of per-frame updates

#### Scenario: Publish a Game Semantic Event
- **WHEN** the run is paused, resumed, or ended
- **THEN** the interface receives the corresponding state-transition event

### Requirement: Defeat Feedback
The arena SHALL stop advancing simulation time and show a minimal defeat result with the player's survival time and a restart action when core health reaches zero.

#### Scenario: Show Core Defeat
- **WHEN** core health reaches zero
- **THEN** the simulation stops advancing, the interface receives a defeat event and final HUD snapshot, and a “Core Lost” result displays the frozen survival time and a Restart action without a full results screen

### Requirement: Pause Stops Game Time
The player SHALL be able to pause and resume the simulation with `Escape`, `Space`, or an available interface control.

#### Scenario: Pause an Active Run
- **WHEN** the player presses `Escape`, `Space`, or the pause button during an active run
- **THEN** the simulation stops advancing game time and the interface shows the paused state

#### Scenario: Resume a Run
- **WHEN** the player uses a supported resume control while paused
- **THEN** the simulation resumes without a jump in game time accumulated during the pause

#### Scenario: Automatically Pause When the Document Becomes Hidden
- **WHEN** the browser document becomes hidden while a run is active
- **THEN** the run pauses through the normal pause transition and game time stops advancing

#### Scenario: Keep the Run Paused After Returning to the Document
- **WHEN** the browser document becomes visible after an automatic visibility pause
- **THEN** the run remains paused until the player explicitly uses a supported resume control

### Requirement: Restart a Defeated Run
The player SHALL be able to start a fresh run immediately from the defeat result.

#### Scenario: Restart After Defeat
- **WHEN** the player activates Restart after core defeat
- **THEN** the previous run is replaced with a fresh run, the survival timer and run state are reset, and simulation starts immediately

### Requirement: Display Survival Time
The interface SHALL display elapsed survival time during a run and preserve the final value when the run ends.

#### Scenario: Show and Freeze Survival Time
- **WHEN** a run is active or has ended
- **THEN** the interface shows the elapsed game time, updating through throttled HUD snapshots while active and retaining the final elapsed value while paused or defeated
