# Spec Delta

## MODIFIED Requirements

### Requirement: Continue Ordinary Spawns During the Eclipse
Ordinary enemies SHALL continue spawning while the Eclipse boss is active, using the current time-based spawn interval multiplied by 1.30. The normal time-based interval SHALL resume when the boss is defeated. This pacing change SHALL NOT alter the final-assault interval, which remains 250 ms.

#### Scenario: Apply the Eclipse spawn interval
- **WHEN** the 5:00 Eclipse is active and the base-curve interval is 700 ms
- **THEN** the ordinary spawn interval is 1,001 ms after applying the early-game easing and Eclipse multiplier

#### Scenario: Spawn ordinary enemies during the boss event
- **WHEN** the Eclipse is active and the run is not paused
- **THEN** ordinary enemies remain eligible to spawn continuously at the configured reduced rate

#### Scenario: Restore normal spawn timing after Eclipse
- **WHEN** all four obelisks are destroyed and the boss is defeated
- **THEN** ordinary enemy spawning immediately returns to the current time-based run schedule, including any early-game easing that still applies

#### Scenario: Preserve final-assault pacing
- **WHEN** the run enters the 10:00-11:00 final assault
- **THEN** enemies continue spawning at the existing 250 ms interval

### Requirement: Escalate Spawn Intervals Through the Run
The spawn system SHALL use a configurable base interval curve with checkpoints of 2,500 ms at run start, 700 ms at 5:00, and 375 ms at 10:00. Ordinary intervals SHALL be 10% longer through 5:00, taper linearly to the base curve by 6:00, and match the base curve thereafter. This adjustment SHALL preserve the 1,000 ms initial delay and the 250 ms final-assault interval.

#### Scenario: Reach a spawn-curve checkpoint
- **WHEN** active run time reaches 5:00 or 10:00
- **THEN** the ordinary interval is 770 ms or 375 ms respectively, except while a timed event applies its own pacing

#### Scenario: Ease ordinary spawn intervals through five minutes
- **WHEN** active run time reaches 0:00 or 5:00
- **THEN** the ordinary interval is 10% longer than the corresponding base-curve checkpoint of 2,500 ms or 700 ms

#### Scenario: Taper the interval increase between five and six minutes
- **WHEN** active run time reaches 5:30
- **THEN** the ordinary interval is 5% longer than the base-curve interval at that time

#### Scenario: Return to the base curve at six minutes
- **WHEN** active run time reaches 6:00 or later
- **THEN** the ordinary interval matches the base curve, including its 635 ms value at 6:00

#### Scenario: Preserve the initial spawn delay
- **WHEN** a run starts
- **THEN** the first enemy spawn remains delayed by 1,000 ms

#### Scenario: Sustain the final assault stream
- **WHEN** active run time is between 10:00 and 11:00
- **THEN** the spawner creates enemies continuously at 250 ms intervals without an artificial active-enemy cap
