# Spec Delta

## ADDED Requirements

### Requirement: Reward Eclipse Completion
Destroying all four Eclipse obelisks SHALL award one configured XP pickup and one guaranteed booster chest exactly once. Individual obelisk defeats SHALL not create XP or chest rewards.

#### Scenario: Complete the Eclipse encounter
- **WHEN** the fourth obelisk is destroyed and the boss is defeated
- **THEN** the system creates exactly one configured XP pickup and one booster chest for the encounter

#### Scenario: Destroy an individual obelisk
- **WHEN** an obelisk is destroyed before the fourth obelisk
- **THEN** the system creates no XP pickup or booster chest for that obelisk

### Requirement: Preserve Normal Enemy Rewards During the Final Assault and Clear
Eligible enemy defeats during the 10:00–11:00 final assault and the post-11:00 clear SHALL use the normal configured XP values and booster-chest chances.

#### Scenario: Defeat an eligible enemy during the assault
- **WHEN** an eligible enemy is defeated between 10:00 and 11:00
- **THEN** the system creates its configured XP pickup and performs its normal configured chest-drop roll

#### Scenario: Defeat an eligible enemy during the clear
- **WHEN** an eligible enemy is defeated after 11:00 while the run is clearing remaining enemies
- **THEN** the system creates its configured XP pickup and performs its normal configured chest-drop roll

### Requirement: Calibrate Timed Test Scenario Progression
The timed test scenarios SHALL use representative run levels, weapon progression, chips, and global perks while preserving normal XP thresholds and perk effects.

#### Scenario: Start the Eclipse test scenario
- **WHEN** the player starts the 5:00 Eclipse test scenario
- **THEN** the HUD shows level 12, the core displays global-perk stacks of damage 3, attack speed 2, and range 2, and the slots contain an Epic level-four Gatling, Rare level-three attacking weapons, a Rare level-two Amplifier, and two suitable chip stacks on each attacking weapon

#### Scenario: Start the final-assault test scenario
- **WHEN** the player starts the 10:00 final-assault test scenario
- **THEN** the HUD shows level 21, the core displays global-perk stacks of damage 4, attack speed 3, and range 3, and the slots contain level-five Epic attacking weapons, a level-four Epic Amplifier, and two suitable chip stacks on each attacking weapon

#### Scenario: Preserve the final-assault preset while tuning Eclipse
- **WHEN** the 5:00 Eclipse test preset receives additional upgrades
- **THEN** the 10:00 final-assault level, weapons, chips, and global perks remain unchanged

#### Scenario: Restart a timed test scenario
- **WHEN** the player restarts either timed test scenario
- **THEN** its starting level, global perks, weapon progression, and installed chips are restored without retaining run-earned changes
