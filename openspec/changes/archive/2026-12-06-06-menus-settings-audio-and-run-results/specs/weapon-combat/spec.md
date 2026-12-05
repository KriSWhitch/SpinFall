# Spec Delta

## ADDED Requirements

### Requirement: Base Scatter Uses the Agreed Volley Profile
The base Scatter SHALL fire 12 pellets per volley, each with 5 damage. Its 6% damage growth per level and Rare/Epic milestones of two additional pellets each SHALL remain unchanged.

#### Scenario: Configure the base Scatter
- **WHEN** a common level-one Scatter is created without chips, Amplifier bonuses, or global perks
- **THEN** it launches 12 pellets per volley and each pellet deals 5 damage

#### Scenario: Preserve Scatter progression
- **WHEN** Scatter gains levels or reaches Rare/Epic rarity
- **THEN** its damage growth remains 6% per level and each of Rare and Epic adds two pellets

### Requirement: Base Railgun Defeats a Standard Tank in Three Hits
The base Railgun SHALL deal 40 damage per hit so that three direct hits defeat a standard 120-HP Tank without other damage modifiers. Its attack interval, targeting, range, piercing limit, damage retention, and progression SHALL remain unchanged.

#### Scenario: Defeat a standard Tank with base Railgun
- **WHEN** a common level-one Railgun without chips, Amplifier bonuses, or global perks hits a standard 120-HP Tank three times
- **THEN** the Tank is defeated by the third hit

#### Scenario: Preserve the remaining Railgun profile
- **WHEN** the base Railgun damage is configured
- **THEN** its existing attack interval, targeting, range, piercing limit, damage retention, and progression are unchanged
