# weapon-combat Specification

## Purpose

Defines the base weapon roster and combat behavior used by the arena simulation, including passive support from an Amplifier and bounded multi-target Tesla attacks.

## Requirements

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
Each resolved attack SHALL use its weapon-specific trajectory as a gameplay-active attack. Damage SHALL be applied only when the moving attack collides with an enemy, using the current enemy positions and the weapon's collision rules.

#### Scenario: Show Gatling Projectiles
- **WHEN** Gatling fires at a selected enemy
- **THEN** a projectile travels from the core center along its firing line and damages the first enemy it collides with

#### Scenario: Show Scatter's Pellet Fan
- **WHEN** Scatter fires a volley
- **THEN** all pellets launch simultaneously from the core center along their distinct trajectories, and each damages the first enemy it collides with

#### Scenario: Show Railgun's Beam
- **WHEN** Railgun fires
- **THEN** one beam travels from the core center along its selected shot line and damages enemies as its moving front collides with them, up to its configured piercing limit

#### Scenario: Show Tesla's Chain Lightning
- **WHEN** Tesla hits its initial target and chains to further enemies
- **THEN** each lightning link travels to its next target and applies damage only when the link collides with that target

### Requirement: In-Flight Attacks Survive Weapon Removal
An attack SHALL remain active until it collides or otherwise resolves, independently of whether its source weapon remains installed.

#### Scenario: Remove a Weapon While Its Attack Is in Flight
- **WHEN** the player removes a weapon while its previously launched attack is paused in flight
- **THEN** the attack continues after the run resumes and can still collide with an enemy and apply damage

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

### Requirement: Base Scatter Uses the Agreed Volley Profile
The base Scatter SHALL fire 12 pellets per volley, each with 5 damage. Its 6% damage growth per level and Rare/Epic milestones of two additional pellets each SHALL remain unchanged.

#### Scenario: Configure the base Scatter
- **WHEN** a common level-one Scatter is created without chips, Amplifier bonuses, or global perks
- **THEN** it launches 12 pellets per volley and each pellet deals 5 damage

#### Scenario: Preserve Scatter progression
- **WHEN** Scatter gains levels or reaches Rare/Epic rarity
- **THEN** its damage growth remains 6% per level and each of Rare and Epic adds two pellets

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

### Requirement: Base Railgun Defeats a Standard Tank in Three Hits
The base Railgun SHALL deal 40 damage per hit so that three direct hits defeat a standard 120-HP Tank without other damage modifiers. Its attack interval, targeting, range, piercing limit, damage retention, and progression SHALL remain unchanged.

#### Scenario: Defeat a standard Tank with base Railgun
- **WHEN** a common level-one Railgun without chips, Amplifier bonuses, or global perks hits a standard 120-HP Tank three times
- **THEN** the Tank is defeated by the third hit

#### Scenario: Preserve the remaining Railgun profile
- **WHEN** the base Railgun damage is configured
- **THEN** its existing attack interval, targeting, range, piercing limit, damage retention, and progression are unchanged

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

### Requirement: Derive Effective Weapon Combat Profiles
The effective combat profile for a weapon SHALL be derived deterministically from its type, rarity, and level, using configurable values for numeric stats and weapon-specific milestones.

#### Scenario: Improve numeric weapon stats
- **WHEN** a weapon gains a level or higher rarity
- **THEN** its configured damage, attack interval, and any enabled range stats update according to its effective profile

#### Scenario: Reach a weapon milestone
- **WHEN** a weapon reaches a configured rarity milestone
- **THEN** its corresponding weapon-specific ability becomes active within its configured limits

### Requirement: Compose Bounded Weapon and Chip Affixes
Weapon and attached-chip affixes SHALL use a curated, typed prefix/suffix catalog with configured tiers and weapon eligibility. Effective weapon stats SHALL compose the base rarity/level profile, weapon affixes, attached-chip effects and affixes, neighboring Amplifiers, and global perks in a fixed order, with configured caps applied to the final result.

#### Scenario: Generate a valid affix combination
- **WHEN** a reward generator assigns affixes to a weapon or chip
- **THEN** every affix is available to that reward category and weapon type, and the number and tiers stay within the rarity's configured limits

#### Scenario: Apply weapon and chip affixes
- **WHEN** an affixed weapon or chip is equipped
- **THEN** its eligible affix effects contribute to the effective profile without bypassing stat caps or the existing attack and collision lifecycle

### Requirement: Add Bounded Weapon-Specific Milestones
Rare and higher weapon milestones MAY add configured projectiles, targets, pellets, pierces, Tesla jumps, range, or passive Amplifier effects. Milestones SHALL preserve each weapon's distinct role and SHALL use bounded, configurable values.

#### Scenario: Add Gatling projectiles
- **WHEN** a Gatling reaches a milestone configured for additional projectiles or targets
- **THEN** it launches the configured attacks against distinct eligible targets where available

#### Scenario: Increase Scatter pellets
- **WHEN** Scatter reaches a milestone configured for additional pellets
- **THEN** its volley uses the configured pellet count and retains first-collision behavior for each pellet

#### Scenario: Increase Railgun piercing or Tesla chaining
- **WHEN** Railgun or Tesla reaches a configured multi-target milestone
- **THEN** its attacks use the configured bounded hit or jump limit

#### Scenario: Enhance an Amplifier
- **WHEN** an Amplifier reaches a configured milestone
- **THEN** its passive effect changes according to its profile without creating a direct attack

### Requirement: Preserve Collision and Attack-Origin Rules
Additional projectiles, targets, pellets, pierces, and chain links SHALL resolve through the existing weapon collision rules and originate from the core center.

#### Scenario: Resolve an added projectile
- **WHEN** a weapon milestone creates an additional moving attack
- **THEN** the attack originates at the core center and applies damage only on collision

### Requirement: Display Effective Weapon Progression
The weapon readout SHALL identify a weapon's rarity and level and show its effective combat stats, unlocked milestone effects, and active weapon and chip affixes.

#### Scenario: Inspect a progressed weapon
- **WHEN** the player hovers a weapon slot
- **THEN** the readout displays its rarity, level, effective stats, active weapon-specific milestones, and affix names and effects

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
