# Spec Delta

## ADDED Requirements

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
