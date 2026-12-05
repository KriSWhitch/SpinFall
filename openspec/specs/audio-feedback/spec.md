# audio-feedback Specification

## Purpose

Provides procedural sound feedback for gameplay and lets players configure its volume without requiring external audio assets or remote services.

## Requirements

### Requirement: Play Procedural Gameplay Sound Effects
The game SHALL provide procedural sound effects for combat and major run events without external audio assets or background music.

#### Scenario: Hear combat and run feedback
- **WHEN** a weapon fires, the core takes damage, a reward is collected, or a run ends
- **THEN** the game plays a brief sound effect appropriate to the event

#### Scenario: Run without audio output
- **WHEN** the player sets SFX volume to zero
- **THEN** gameplay continues normally without audible game sound effects

### Requirement: Configure and Persist SFX Volume
The Options interface SHALL provide one 0–100% slider that controls all gameplay sound effects immediately and persists the selected value locally.

#### Scenario: Adjust sound effect volume
- **WHEN** the player changes the SFX volume slider in Options
- **THEN** all gameplay sound effects use the selected volume immediately

#### Scenario: Restore the saved volume
- **WHEN** the player reloads the game after changing the SFX volume
- **THEN** the game restores the last valid locally saved volume

#### Scenario: Use the default volume
- **WHEN** no valid SFX volume setting is saved
- **THEN** the game uses 100% SFX volume

#### Scenario: Continue when local storage is unavailable
- **WHEN** browser local storage is unavailable or contains an invalid SFX volume
- **THEN** the game remains usable and uses the default volume
