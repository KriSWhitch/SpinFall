# Spec Delta

## MODIFIED Requirements

### Requirement: Navigate Between the Main Menu and a Ready Run
The game SHALL provide a main menu whose New Run action opens a ready arena without starting simulation time or requiring a difficulty selection, and whose Guide action opens the player Guide without advancing a run.

#### Scenario: Start a new run from the main menu
- **WHEN** the player selects New Run
- **THEN** the game opens the arena in Ready with its normal initial loadout and does not advance game time

#### Scenario: Return to the main menu before starting
- **WHEN** the player returns to the main menu from Ready before starting the run
- **THEN** the game preserves the prepared loadout for the next entry to Ready

#### Scenario: Start without selecting a difficulty
- **WHEN** the player selects New Run from the main menu
- **THEN** the game proceeds to Ready without presenting a difficulty selector

#### Scenario: Open the Guide from the main menu
- **WHEN** the player selects Guide from the main menu
- **THEN** the player Guide opens without starting or advancing an arena simulation

#### Scenario: Return from the Guide
- **WHEN** the player closes the Guide
- **THEN** the game returns to the main menu without starting or advancing an arena simulation
