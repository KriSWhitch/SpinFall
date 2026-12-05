# Spec Delta

## ADDED Requirements

### Requirement: Navigate Between the Main Menu and a Ready Run
The game SHALL provide a main menu whose New Run action opens a ready arena without starting simulation time or requiring a difficulty selection.

#### Scenario: Start a new run from the main menu
- **WHEN** the player selects New Run
- **THEN** the game opens the arena in Ready with its normal initial loadout and does not advance game time

#### Scenario: Return to the main menu before starting
- **WHEN** the player returns to the main menu from Ready before starting the run
- **THEN** the game preserves the prepared loadout for the next entry to Ready

#### Scenario: Start without selecting a difficulty
- **WHEN** the player selects New Run from the main menu
- **THEN** the game proceeds to Ready without presenting a difficulty selector

### Requirement: Open and Close Options with Escape
The Options panel SHALL be available from the main menu and through `Escape` during a run. Opening it during active play SHALL pause the simulation, and the panel's options SHALL be arranged vertically.

#### Scenario: Open Options during active play
- **WHEN** the player presses `Escape` during an active run
- **THEN** the simulation pauses and the Options panel opens with Continue, confirmed Restart, frozen run time, and SFX volume arranged vertically

#### Scenario: Close Options and continue
- **WHEN** the player presses `Escape` while Options is open over a running game's pause
- **THEN** Options closes and the run resumes without advancing time spent in the panel

#### Scenario: Open Options while already paused
- **WHEN** the player presses `Escape` while the run is paused by a quick pause control
- **THEN** Options opens and the run remains paused

#### Scenario: Open Options from the main menu
- **WHEN** the player opens Options from the main menu
- **THEN** the panel opens without starting or advancing an arena simulation

#### Scenario: Close main-menu Options
- **WHEN** the player closes Options opened from the main menu
- **THEN** the game returns to the main menu without starting a run

#### Scenario: Keep quick pause controls separate
- **WHEN** the player uses the Pause button or `Space` with Options closed
- **THEN** the run pauses or resumes without opening Options

#### Scenario: Do not stack Options over a reward or forge dialog
- **WHEN** the player presses `Escape` while a reward-choice or forge dialog is open
- **THEN** Options does not open over that dialog and the dialog remains active

### Requirement: Return from Options to the Correct Game State
Closing Options SHALL return the player to the screen and run state from which Options was opened, except that `Escape` from an in-run Options panel resumes the paused run.

#### Scenario: Close Options opened from Ready
- **WHEN** the player closes Options opened from a Ready arena
- **THEN** the arena remains Ready with its prepared loadout unchanged

### Requirement: Keep the Main Menu Free of Unwanted Scrollbars
The main menu SHALL fit without horizontal overflow or visible scrollbars when its content fits the viewport. On phone widths, it SHALL provide 24-32 px of side inset. If a very short viewport makes vertical overflow unavoidable, the content SHALL remain reachable and any visible scrollbar SHALL use restrained styling consistent with the interface.

#### Scenario: View the menu at supported narrow and wide sizes
- **WHEN** the main menu is displayed at a narrow or wide viewport where its content fits
- **THEN** all menu content remains visible without horizontal overflow or a visible scrollbar

#### Scenario: Keep mobile content away from screen edges
- **WHEN** the main menu is displayed on a phone-width viewport
- **THEN** the menu has at least 24 px of side inset, scaling up to 32 px at wider phone widths

#### Scenario: Reach content on an unusually short viewport
- **WHEN** the viewport is too short to display the complete main menu at once
- **THEN** vertical access remains possible, no horizontal scrollbar appears, and any visible scrollbar is styled to match the interface

## MODIFIED Requirements

### Requirement: Defeat Feedback
The arena SHALL stop advancing simulation time and show the full run result when core health reaches zero.

#### Scenario: Show Core Defeat
- **WHEN** core health reaches zero
- **THEN** the simulation stops advancing, the interface receives a defeat event and final HUD snapshot, and a defeat result displays the frozen run summary

### Requirement: Restart a Defeated Run
The player SHALL be able to start a fresh Ready run from the defeat result.

#### Scenario: Restart After Defeat
- **WHEN** the player activates Replay after core defeat
- **THEN** the previous run is replaced with a fresh Ready run, the survival timer and run state are reset, and simulation does not advance until the player starts it

### Requirement: Pause Keeps the Arena Available
Quick pausing SHALL stop simulation time without opening Options, while the Escape-driven Options panel SHALL leave the quickbar available.

#### Scenario: Pause Without Opening a Modal
- **WHEN** the player pauses an active run with the Pause button or `Space`
- **THEN** the arena and quickbar remain available, the simulation stops advancing, and no Options panel opens

#### Scenario: Keep the quickbar available in Options
- **WHEN** the player opens Options with `Escape` during a run
- **THEN** the simulation pauses, the Options panel appears over the arena, and the quickbar remains available

### Requirement: Open Settings Separately from Pause
The Options panel SHALL be available from the main menu and through `Escape`; the Pause button and `Space` SHALL remain quick pause controls that do not open the panel.

#### Scenario: Open Settings During an Active Run
- **WHEN** the player presses `Escape` during an active run
- **THEN** the run pauses and the Options panel opens without advancing game time

#### Scenario: Open Settings While Paused
- **WHEN** the player presses `Escape` while the run is paused
- **THEN** the Options panel opens and the run remains paused

#### Scenario: Pause Without Opening Settings
- **WHEN** the player uses the Pause button or `Space`
- **THEN** the run pauses or resumes without opening the Options panel
