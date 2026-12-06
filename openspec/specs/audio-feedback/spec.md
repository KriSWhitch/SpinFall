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

### Requirement: Activate Procedural Audio from User Input
The game SHALL activate its procedural audio context from a direct user gesture before relying on later simulation events to produce sound.

#### Scenario: Start or resume after browser audio is locked
- **WHEN** the player starts or resumes a run through a user-controlled interface action
- **THEN** the client attempts to activate audio as part of that gesture so subsequent gameplay cues can be heard

#### Scenario: Audio is unavailable
- **WHEN** the browser does not provide audio or denies playback
- **THEN** the game continues without an uncaught audio failure

### Requirement: Distinguishable Weapon Firing Sounds
Each attacking weapon type SHALL use a distinct procedural firing cue that remains identifiable at the configured SFX volume. The non-attacking Amplifier SHALL NOT emit a firing cue.

#### Scenario: Hear each weapon's firing sound
- **WHEN** Gatling, Scatter, Railgun, or Tesla fires
- **THEN** its weapon-specific firing cue is played and remains distinguishable from the other attacking weapon types

#### Scenario: Different weapons fire close together
- **WHEN** different attacking weapon types fire within the same short audio interval
- **THEN** rate limiting does not replace one weapon's cue with another weapon's cue or suppress every cue in that interval

#### Scenario: Amplifier provides passive support
- **WHEN** an Amplifier supports a neighboring weapon attack
- **THEN** the attacking weapon's cue plays and the Amplifier emits no firing cue

### Requirement: Match Weapon Audio to Attack Character
Tesla and Scatter firing cues SHALL communicate their electrical and shotgun-like attack identities while remaining brief and procedural.

#### Scenario: Hear Tesla fire
- **WHEN** Tesla fires
- **THEN** its cue sounds like a sharp, irregular electrical crackle or lightning arc rather than a smooth sustained tone

#### Scenario: Hear Scatter fire
- **WHEN** Scatter fires
- **THEN** its cue sounds like a short, punchy shotgun-like blast with a crisp attack and brief tail rather than a sustained low tone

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
