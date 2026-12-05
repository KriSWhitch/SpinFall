# Spec Delta

## ADDED Requirements

### Requirement: Restrict Ordinary Target Selection During Eclipse
During the Eclipse, ordinary enemies outside half the canonical arena radius SHALL be ineligible for automatic target selection. Within that radius, each weapon SHALL retain its existing weapon-specific selection rules.

#### Scenario: Ignore an ordinary enemy hidden by Eclipse
- **WHEN** an ordinary enemy is outside half the canonical arena radius during the Eclipse
- **THEN** an attacking weapon does not select it as a target

#### Scenario: Select among visible ordinary enemies
- **WHEN** multiple ordinary enemies are within the visible radius and satisfy a weapon's sector and range
- **THEN** the weapon selects according to its existing target-selection and collision rules

### Requirement: Target and Damage Eclipse Obelisks
Obelisks SHALL be valid weapon targets regardless of the Eclipse visibility radius, but SHALL remain subject to each weapon's normal sector, range, and collision rules. Eligible visible ordinary enemies SHALL take precedence over obelisks during target selection.

#### Scenario: Attack an obelisk outside the visible radius
- **WHEN** an obelisk is outside the visible radius but within an attacking weapon's configured sector and range
- **THEN** the weapon can select and damage the obelisk

#### Scenario: Prefer an eligible visible enemy
- **WHEN** an eligible visible ordinary enemy and an obelisk both satisfy a weapon's target constraints
- **THEN** the weapon applies its existing weapon-specific selection rules to the visible enemy before selecting the obelisk

#### Scenario: Resolve an attack against an obelisk
- **WHEN** a weapon attack collides with an obelisk
- **THEN** the attack applies damage according to that weapon's existing damage and collision rules
