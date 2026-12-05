# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: In-Flight Attacks Survive Weapon Removal
An attack SHALL remain active until it collides or otherwise resolves, independently of whether its source weapon remains installed.

#### Scenario: Remove a Weapon While Its Attack Is in Flight
- **WHEN** the player removes a weapon while its previously launched attack is paused in flight
- **THEN** the attack continues after the run resumes and can still collide with an enemy and apply damage
