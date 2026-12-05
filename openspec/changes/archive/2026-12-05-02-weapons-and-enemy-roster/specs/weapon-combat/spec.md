# Spec Delta

## Purpose

Defines the base weapon roster and combat behavior used by the arena simulation, including passive support from an Amplifier and bounded multi-target Tesla attacks.

## ADDED Requirements

### Requirement: Base Weapon Roster
The arena simulation SHALL provide Gatling, Scatter, Railgun, Tesla, and Amplifier as distinct weapon types with configurable combat parameters.

#### Scenario: Configure the Base Weapon Pool
- **WHEN** the combat configuration for a run is created
- **THEN** it provides parameters for Gatling, Scatter, Railgun, Tesla, and Amplifier without requiring React or browser APIs

### Requirement: Test Arena Weapon Preset
The Test Arena SHALL equip Gatling, Scatter, Railgun, Tesla, and Amplifier in distinct weapon slots. Starting a normal run SHALL retain its existing weapon configuration.

#### Scenario: Equip the Test Arena Preset
- **WHEN** the player starts a Test Arena run
- **THEN** all five base weapon types are equipped in separate slots for that run

#### Scenario: Preserve the Normal Run Configuration
- **WHEN** the player starts a normal run
- **THEN** the Test Arena weapon preset is not applied

### Requirement: Show Weapon Details on Slot Hover
When the player hovers an occupied weapon slot, the existing Canvas readout SHALL show the weapon name, current effective damage, and attack interval (cooldown). Displayed values SHALL include applicable Amplifier bonuses. Multi-hit weapons SHALL identify their per-pellet or per-hit damage and configured pellet, hit, or jump limit. Amplifier SHALL show its passive bonuses instead of direct damage or an attack interval.

#### Scenario: Inspect an Attacking Weapon
- **WHEN** the player hovers an occupied slot containing an attacking weapon
- **THEN** the readout identifies the weapon and shows its effective damage and cooldown

#### Scenario: Inspect a Multi-Hit Weapon
- **WHEN** the player hovers Scatter, Railgun, or Tesla
- **THEN** the readout shows its damage per pellet or hit and the configured pellet, hit, or jump limit

#### Scenario: Inspect an Amplifier
- **WHEN** the player hovers an Amplifier slot
- **THEN** the readout shows its damage and attack-speed bonuses and indicates that it has no direct attack or cooldown

### Requirement: Core-Center Attack Origin
Every weapon attack visual SHALL originate at the fixed center of the core, regardless of the weapon's occupied slot. Radial slot cells SHALL identify installed equipment only, not firing positions; future slot interactions SHALL NOT change the attack origin.

#### Scenario: Ignore Slot Positions
- **WHEN** an attack from a weapon in any occupied slot is rendered
- **THEN** its initial visual originates at the core center, not at the slot cell

### Requirement: Distinct Weapon Attack Presentation
Each resolved attack SHALL produce a brief, weapon-specific Canvas effect using its actual resolved targets or trajectories. Effects SHALL be presentation-only and SHALL NOT alter target selection, hit order, damage, or combat timing.

#### Scenario: Show Gatling Projectiles
- **WHEN** Gatling fires at a selected enemy
- **THEN** short projectiles or tracers visibly travel from the core center toward that enemy

#### Scenario: Show Scatter's Pellet Fan
- **WHEN** Scatter fires a volley
- **THEN** all pellets visibly launch simultaneously from the core center along their distinct configured trajectories, terminating at the first enemy intersected or at maximum range

#### Scenario: Show Railgun's Beam
- **WHEN** Railgun fires
- **THEN** one powerful beam visibly travels from the core center along its selected shot line through the resolved hit targets

#### Scenario: Show Tesla's Chain Lightning
- **WHEN** Tesla hits its initial target and chains to further enemies
- **THEN** lightning visibly connects the core center to the first target, then jumps between targets in resolved chain order

### Requirement: Show Amplifier as an Active Slot
When an Amplifier is equipped, Canvas SHALL render its slot with a distinct energized appearance so it is visibly occupied and active, while keeping it non-attacking and without an attack sector.

#### Scenario: Distinguish an Equipped Amplifier
- **WHEN** the player views an equipped Amplifier slot
- **THEN** its energized visual distinguishes it from an empty slot without depicting a direct attack

### Requirement: No Generic Hit or Defeat Indicators
The Canvas SHALL communicate attacks through weapon-specific effects only and SHALL NOT render separate generic hit or defeat indicators.

#### Scenario: Show Only Weapon-Specific Hit Feedback
- **WHEN** a weapon attack hits or defeats an enemy
- **THEN** no separate generic hit or defeat indicator is drawn

### Requirement: Automatic Weapon Targeting
An attacking weapon SHALL automatically select and attack eligible enemies according to its configured targeting rules, sector, and range.

#### Scenario: Attack an Eligible Target
- **WHEN** an enemy satisfies an attacking weapon's configured targeting rules, sector, and range
- **THEN** the weapon attacks without a separate firing input from the player

#### Scenario: Ignore an Ineligible Target
- **WHEN** an enemy does not satisfy an attacking weapon's configured targeting rules, sector, or range
- **THEN** the weapon does not attack that enemy

### Requirement: Scatter Fires a Spread Volley
Scatter SHALL fire multiple pellets simultaneously across a wide fan. Each pellet SHALL damage only the first enemy intersecting its path, and multiple pellets from one volley MAY hit the same enemy.

#### Scenario: Concentrate a Volley at Close Range
- **WHEN** a close enemy intersects multiple pellet paths in one Scatter volley
- **THEN** each intersecting pellet damages that enemy

#### Scenario: Spread Pellets at Longer Range
- **WHEN** enemies are farther from Scatter and its pellet paths have spread apart
- **THEN** each pellet can hit only enemies intersecting its own path

#### Scenario: Stop a Pellet at Its First Hit
- **WHEN** one pellet path intersects multiple enemies in order
- **THEN** the pellet damages only the first enemy on its path

### Requirement: Railgun Prioritizes Threats
Railgun SHALL select a target within its configured sector and range, prioritizing Elite over Tank, Tank over Splitter, and Splitter over Swarmer; among enemies of the same type it SHALL select the nearest.

#### Scenario: Prefer a Higher-Threat Target
- **WHEN** multiple eligible enemy types are in Railgun's sector and range
- **THEN** Railgun selects the eligible enemy with the highest type priority

#### Scenario: Resolve a Priority Tie
- **WHEN** multiple eligible enemies share Railgun's highest available type priority
- **THEN** Railgun selects the nearest of those enemies

### Requirement: Railgun Pierces Targets
Railgun SHALL fire along a line toward its selected target and may damage additional enemies intersecting that line, up to its configured piercing limit and damage falloff.

#### Scenario: Hit Multiple Enemies on the Shot Line
- **WHEN** multiple enemies intersect a Railgun shot line before its configured piercing limit is reached
- **THEN** the shot damages those enemies in line order using the configured damage falloff

#### Scenario: Stop at the Piercing Limit
- **WHEN** a Railgun shot has damaged the configured maximum number of enemies
- **THEN** it does not damage another enemy in that shot

### Requirement: Bounded Tesla Chain
Tesla SHALL select the nearest eligible initial target within its configured sector and range, then chain to the nearest unhit enemy within its configured jump distance for a configurable maximum number of jumps. Later jumps MAY leave Tesla's sector, and each jump SHALL apply the configured damage falloff.

#### Scenario: Select the Nearest Initial Target
- **WHEN** multiple enemies are eligible within Tesla's sector and range
- **THEN** Tesla selects the nearest eligible enemy as its initial target

#### Scenario: Chain to the Nearest Unhit Target
- **WHEN** Tesla hits a target and multiple unhit enemies are within the configured jump distance
- **THEN** Tesla chains to the nearest unhit enemy, including one outside Tesla's sector

#### Scenario: Apply Configured Damage Falloff
- **WHEN** Tesla chains from one enemy to another
- **THEN** the next hit applies damage according to the configured falloff for that jump

#### Scenario: Stop at the Configured Jump Limit
- **WHEN** Tesla has reached its configured maximum number of chain jumps
- **THEN** the attack does not hit another enemy during that chain

### Requirement: Amplifier Supports Neighboring Slots
An Amplifier SHALL occupy a weapon slot, make no direct attack, and passively increase both damage and attack speed for the two adjacent attacking weapons. Bonuses from multiple Amplifiers SHALL be summed per stat, then the combined bonus SHALL be reduced by 10% for each source after the first.

#### Scenario: Apply Amplifier Support
- **WHEN** an Amplifier is installed in a slot with weapons in its adjacent slots
- **THEN** those two weapons receive the configured damage and attack-speed bonuses while the Amplifier itself does not attack

#### Scenario: Apply Two Amplifier Bonuses
- **WHEN** an attacking weapon is adjacent to two Amplifiers
- **THEN** both Amplifiers' configured bonuses are summed per stat and the combined bonus is reduced by 10%

#### Scenario: Resolve Adjacency Across the Slot Ring
- **WHEN** an Amplifier occupies either end of the six-slot ring
- **THEN** its two adjacent slots include the slot across the ring boundary
