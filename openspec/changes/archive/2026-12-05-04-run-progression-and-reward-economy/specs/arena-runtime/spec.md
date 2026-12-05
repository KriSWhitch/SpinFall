# Spec Delta

## ADDED Requirements

### Requirement: Display Run Progress
The arena HUD SHALL display the current level and XP progress toward the next level in a progress bar directly above the quickbar.

#### Scenario: Show XP progress
- **WHEN** the player views a ready, running, or paused arena
- **THEN** the HUD shows the current level and progress toward its next XP threshold above the quickbar

#### Scenario: Fit progression HUD on a narrow viewport
- **WHEN** the arena is displayed at a narrow or short viewport
- **THEN** the XP bar and quickbar remain visible without covering the Canvas or causing document scrolling

### Requirement: Render Reward Pickups and Inspect Global Perks
The arena Canvas SHALL render active XP and booster-chest pickups. Hovering the core SHALL show an information window listing the run's active global passive perks and their affix effects.

#### Scenario: View a moving reward pickup
- **WHEN** XP or a booster chest exists in the arena
- **THEN** Canvas renders its current position and distinguishes it from enemies and attacks

#### Scenario: Inspect active global perks
- **WHEN** the pointer hovers over the core
- **THEN** the information window shows the currently active global passive perks, affix names, and effective effects

### Requirement: Explain Affixed Reward Choices
Level-up and booster reward choices SHALL display each option's item type, rarity, affix names, and affix effects so the player can compare the complete configured reward before selecting it.

#### Scenario: Compare affixed reward options
- **WHEN** a level-up or booster choice is open
- **THEN** each option clearly identifies its affixes and their effects alongside its base reward

### Requirement: Pause and Resume Reward Choices
The arena SHALL pause simulation while a level-up or booster reward choice is open and resume automatically after all queued choices resolve, unless the run was already paused before the choice.

#### Scenario: Resolve a choice during active play
- **WHEN** a reward choice opens during a running phase and the player resolves it
- **THEN** the simulation remains paused until all pending reward choices resolve and then resumes automatically

#### Scenario: Preserve an existing pause
- **WHEN** a reward choice is resolved while the run was already paused
- **THEN** the run remains paused after the choice closes

#### Scenario: Resolve multiple pending level-ups
- **WHEN** one XP collection queues multiple level-up choices
- **THEN** the arena stays paused while the player resolves each choice and resumes only after the queue is empty

## MODIFIED Requirements

### Requirement: Restart a Run from Settings
The Settings panel SHALL provide a confirmed Restart action that resets the current run and restores the loadout captured when the run first started.

#### Scenario: Confirm Restart
- **WHEN** the player confirms Restart in the Settings panel
- **THEN** the run timer, core health, enemies, attack cooldowns, in-flight attacks, XP, reward pickups, weapon progression, and global perks reset, and a fresh run starts with the original run-start loadout

#### Scenario: Cancel Restart
- **WHEN** the player cancels the Restart confirmation
- **THEN** the current paused run and its current stash and loadout remain unchanged

#### Scenario: Preserve the pre-run edited loadout
- **WHEN** the player edits the stash or equipment before the first run start and later confirms Restart
- **THEN** the run restarts with that edited loadout and discards progression earned after the first start
