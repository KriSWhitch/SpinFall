# run-results Specification

## Purpose

Defines the run summary shown after defeat or victory and the player's next actions, without creating persistent career history.

## Requirements

### Requirement: Show a Run Result Summary
When a run ends, the interface SHALL show its outcome as `Victory` or `Defeat`, elapsed game time, highest level reached, and completed enemy-defeat count.

#### Scenario: Show a victory result
- **WHEN** the run ends in victory
- **THEN** the result screen and terminal status indicator are labeled `Victory` and the result shows final elapsed time, highest level, and completed enemy-defeat count

#### Scenario: Show a defeat result
- **WHEN** the run ends in defeat
- **THEN** the result screen and terminal status indicator are labeled `Defeat` and the result shows final elapsed time, highest level, and completed enemy-defeat count

### Requirement: Count Completed Enemy Defeats
The result SHALL count each defeated ordinary enemy once and each fully defeated Splitter family once; Splitter fragments SHALL NOT count separately.

#### Scenario: Defeat an ordinary enemy
- **WHEN** an ordinary enemy is defeated
- **THEN** the completed enemy-defeat count increases by one

#### Scenario: Complete a Splitter family
- **WHEN** all three fragments from one Splitter have been defeated
- **THEN** the completed enemy-defeat count increases by one for that family

#### Scenario: Leave a Splitter family incomplete
- **WHEN** a run ends before all fragments from one Splitter have been defeated
- **THEN** that Splitter family contributes nothing to the completed enemy-defeat count

### Requirement: Keep Run Results Transient
Run results SHALL remain available only on the result screen and SHALL NOT be persisted or shown from the main menu.

#### Scenario: Leave the result screen
- **WHEN** the player returns to the main menu from a result screen
- **THEN** the previous run result is no longer presented in the game interface

### Requirement: Offer Result Next Actions
The result screen SHALL provide full-width `Restart` and `Return to Menu` actions. Restart SHALL open a fresh Ready run; Return to Menu SHALL preserve the existing destination for the current game mode.

#### Scenario: Replay after a result
- **WHEN** the player chooses Restart
- **THEN** the game opens a new Ready run with no progression earned in the completed run

#### Scenario: Return to the main menu
- **WHEN** the player chooses Return to Menu from a result screen
- **THEN** the game returns to the main menu without presenting the completed result again

#### Scenario: Use full-width result actions
- **WHEN** the result screen is displayed
- **THEN** Restart and Return to Menu each span the full width of the result card's content area
