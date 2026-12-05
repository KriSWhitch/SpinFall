# Spec Delta

## ADDED Requirements

### Requirement: Start the Eclipse Event
The arena SHALL enter the Eclipse event when active game time reaches 5:00. The event timer and its entities SHALL advance only while the run is active.

#### Scenario: Reach the Eclipse threshold
- **WHEN** an active run reaches 5:00 of game time
- **THEN** the Eclipse event begins with its boss, four obelisks, and limited-visibility rules

#### Scenario: Pause during the Eclipse
- **WHEN** the run pauses during the Eclipse, including for a reward choice
- **THEN** the boss, enemies, and event deadline stop advancing until the run resumes

### Requirement: Apply Eclipse Visibility
During the Eclipse, ordinary enemies outside half the canonical arena radius SHALL be nearly imperceptible and ineligible for automatic target selection. Ordinary enemies inside that radius SHALL be visible and eligible. The boss and obelisks SHALL remain illuminated regardless of distance, and the arena SHALL communicate event progress without dedicated HUD counters.

#### Scenario: Ordinary enemy enters the visible radius
- **WHEN** an ordinary enemy crosses inside half the canonical arena radius during the Eclipse
- **THEN** it becomes clearly visible and eligible for automatic weapon targeting

#### Scenario: Ordinary enemy remains beyond the visible radius
- **WHEN** an ordinary enemy remains outside half the canonical arena radius during the Eclipse
- **THEN** it is nearly imperceptible and is not selected as an automatic target

#### Scenario: View the boss and obelisks in darkness
- **WHEN** the Eclipse is active
- **THEN** the boss and every living obelisk remain clearly illuminated even outside the ordinary-enemy visibility radius

### Requirement: Render Eclipse Atmosphere
The active Eclipse SHALL render a subtle procedural atmosphere with slow-moving haze or particles and pulsing local light. Atmospheric effects SHALL preserve clear silhouettes and health readouts for the boss, obelisks, and visible ordinary enemies.

#### Scenario: Read objectives through the Eclipse atmosphere
- **WHEN** the Eclipse atmosphere is rendered on narrow or wide viewports
- **THEN** the boss, living obelisks, and visible ordinary enemies remain distinguishable and their combat information remains readable

### Requirement: Run the Final Assault and Clear Phase
The arena SHALL run a continuous final assault from 10:00 through 11:00 at a 250 ms spawn interval. At 11:00 it SHALL stop spawning enemies while continuing to simulate existing enemies and advance game time until the run ends.

#### Scenario: Begin the final assault
- **WHEN** active game time reaches 10:00
- **THEN** continuous final-assault spawning begins at a 250 ms interval

#### Scenario: Stop spawning at 11:00
- **WHEN** active game time reaches 11:00
- **THEN** no new enemies spawn, while existing enemies continue moving and attacking during cleanup

#### Scenario: Pause during the assault or clear
- **WHEN** the run pauses during the final assault or clear phase
- **THEN** game time, enemy behavior, and spawning remain stopped until the run resumes

### Requirement: Declare Victory After the Final Clear
The run SHALL end in victory after 11:00 when no enemies remain. Victory SHALL not wait for uncollected pickups or pending drops, which SHALL be cleared when the run ends.

#### Scenario: Clear the final enemies
- **WHEN** game time is at or beyond 11:00 and the last active enemy is defeated
- **THEN** the arena ends the run with a victory result immediately and removes uncollected pickups

#### Scenario: Reach 11:00 with no enemies
- **WHEN** game time reaches 11:00 and no enemies remain
- **THEN** the arena ends the run with a victory result

## MODIFIED Requirements

### Requirement: Responsive Full-Viewport Arena
The game screen SHALL fill the browser viewport with a compact header, flexible Canvas region, and quickbar footer, without an enclosing decorative panel. The arena SHALL use a consistent canonical world scale with a minimum world dimension of 840 units across viewport sizes, uniformly transforming world rendering, simulation dimensions, and pointer hit-testing. The arena perimeter SHALL contain every base weapon's full range sector.

#### Scenario: Fit the Arena to a Narrow Viewport
- **WHEN** the game is displayed in a narrow or short viewport
- **THEN** the arena and quickbar remain usable within the full viewport without document scrolling or covering the Canvas with inventory cells

#### Scenario: Preserve Arena Proportions Across Viewports
- **WHEN** the same arena is displayed at different viewport sizes
- **THEN** the core, slots, weapon sectors and ranges, enemies, and attacks scale together without changing their relative gameplay ranges or balance

#### Scenario: Hit-Test Scaled Arena Coordinates
- **WHEN** the player interacts with a drum slot in a scaled Canvas
- **THEN** pointer coordinates are converted to the same logical world coordinates used to render and simulate the slot

#### Scenario: Compare event geometry across viewports
- **WHEN** the same run is displayed on mobile and desktop viewports
- **THEN** arena proportions, weapon ranges, visibility radius, and obelisk positions remain identical in gameplay coordinates

#### Scenario: Display the longest base weapon range
- **WHEN** the Railgun's 330-unit base range sector is displayed
- **THEN** the complete sector remains inside the arena perimeter
