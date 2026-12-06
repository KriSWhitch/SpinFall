# arena-runtime Specification

## Purpose

Defines the client-side lifecycle of the game arena and the boundary between the Canvas simulation and the React interface for a run.

## Requirements

### Requirement: Client-Side Game Loop
The game arena SHALL run simulation and rendering in a browser frame loop, separately from Next.js server rendering.

#### Scenario: Open the Game Screen Paused
- **WHEN** the player opens the game screen in a browser
- **THEN** the client initializes Canvas and presents the new run in a ready/paused state without advancing simulation time until the player chooses Play or Resume

#### Scenario: Stop the Game Loop
- **WHEN** the game screen unmounts or the run ends
- **THEN** the frame loop stops and leaves no active input handlers

### Requirement: Simulation Is Separate from React Frame State
The game simulation SHALL store and update per-frame state outside React components; React `useState` MUST NOT be used for coordinates, frame time, projectiles, collisions, or other frequently changing simulation values.

#### Scenario: Update a Game Frame
- **WHEN** the engine moves the tower, an enemy, a projectile, or a particle
- **THEN** the change is applied inside the game runtime without triggering a React update on every frame

### Requirement: Rate-Limited State Updates to the Interface
The game interface SHALL receive infrequent semantic events and a HUD snapshot no more often than approximately once every 100 ms during an active run.

#### Scenario: Update the HUD
- **WHEN** a run is active and a HUD value changes between adjacent frames
- **THEN** React receives a rate-limited snapshot of HUD values rather than a stream of per-frame updates

#### Scenario: Publish a Game Semantic Event
- **WHEN** the run is paused, resumed, or ended
- **THEN** the interface receives the corresponding state-transition event

### Requirement: Navigate Between the Main Menu and a Ready Run
The game SHALL provide a main menu whose New Run action opens a ready arena without starting simulation time or requiring a difficulty selection, and whose Guide action opens the player Guide without advancing a run.

#### Scenario: Start a new run from the main menu
- **WHEN** the player selects New Run
- **THEN** the game opens the arena in Ready with its normal initial loadout and does not advance game time

#### Scenario: Return to the main menu before starting
- **WHEN** the player returns to the main menu from Ready before starting the run
- **THEN** the game preserves the prepared loadout for the next entry to Ready

#### Scenario: Start without selecting a difficulty
- **WHEN** the player selects New Run from the main menu
- **THEN** the game proceeds to Ready without presenting a difficulty selector

#### Scenario: Open the Guide from the main menu
- **WHEN** the player selects Guide from the main menu
- **THEN** the player Guide opens without starting or advancing an arena simulation

#### Scenario: Return from the Guide
- **WHEN** the player closes the Guide
- **THEN** the game returns to the main menu without starting or advancing an arena simulation

### Requirement: Open and Close Options with Escape
The Options panel SHALL be available from the main menu and through `Escape` during a run. Opening it during active play SHALL pause the simulation, and the panel's options SHALL be arranged vertically.

#### Scenario: Open Options during active play
- **WHEN** the player presses `Escape` during an active run
- **THEN** the simulation pauses and the Options panel opens with Continue, confirmed Restart, frozen run time, and SFX volume arranged vertically

#### Scenario: Close Options and continue
- **WHEN** the player presses `Escape` while Options is open over a running game's pause
- **THEN** Options closes and the run resumes without advancing time spent in the panel

#### Scenario: Open Options while already paused
- **WHEN** the player presses `Escape` while the run is paused by a quick pause control
- **THEN** Options opens and the run remains paused

#### Scenario: Open Options from the main menu
- **WHEN** the player opens Options from the main menu
- **THEN** the panel opens without starting or advancing an arena simulation

#### Scenario: Close main-menu Options
- **WHEN** the player closes Options opened from the main menu
- **THEN** the game returns to the main menu without starting a run

#### Scenario: Keep quick pause controls separate
- **WHEN** the player uses the Pause button or `Space` with Options closed
- **THEN** the run pauses or resumes without opening Options

#### Scenario: Do not stack Options over a reward or forge dialog
- **WHEN** the player presses `Escape` while a reward-choice or forge dialog is open
- **THEN** Options does not open over that dialog and the dialog remains active

### Requirement: Return from Options to the Correct Game State
Closing Options SHALL return the player to the screen and run state from which Options was opened, except that `Escape` from an in-run Options panel resumes the paused run.

#### Scenario: Close Options opened from Ready
- **WHEN** the player closes Options opened from a Ready arena
- **THEN** the arena remains Ready with its prepared loadout unchanged

### Requirement: Keep the Main Menu Free of Unwanted Scrollbars
The main menu SHALL fit without horizontal overflow or visible scrollbars when its content fits the viewport. On phone widths, it SHALL provide 24-32 px of side inset. If a very short viewport makes vertical overflow unavoidable, the content SHALL remain reachable and any visible scrollbar SHALL use restrained styling consistent with the interface.

#### Scenario: View the menu at supported narrow and wide sizes
- **WHEN** the main menu is displayed at a narrow or wide viewport where its content fits
- **THEN** all menu content remains visible without horizontal overflow or a visible scrollbar

#### Scenario: Keep mobile content away from screen edges
- **WHEN** the main menu is displayed on a phone-width viewport
- **THEN** the menu has at least 24 px of side inset, scaling up to 32 px at wider phone widths

#### Scenario: Reach content on an unusually short viewport
- **WHEN** the viewport is too short to display the complete main menu at once
- **THEN** vertical access remains possible, no horizontal scrollbar appears, and any visible scrollbar is styled to match the interface

#### Scenario: Keep menu actions visible in phone landscape
- **WHEN** the main menu is displayed at a 667x375 phone-landscape viewport
- **THEN** its title, New Run, Options, and Test Arena actions remain fully visible without scrolling or clipping

### Requirement: Defeat Feedback
The arena SHALL stop advancing simulation time and show the full run result when core health reaches zero.

#### Scenario: Show Core Defeat
- **WHEN** core health reaches zero
- **THEN** the simulation stops advancing, the interface receives a defeat event and final HUD snapshot, and a defeat result displays the frozen run summary

### Requirement: Pause Stops Game Time
The player SHALL be able to pause and resume the simulation with `Escape`, `Space`, or an available interface control.

#### Scenario: Pause an Active Run
- **WHEN** the player presses `Escape`, `Space`, or the pause button during an active run
- **THEN** the simulation stops advancing game time and the interface shows the paused state

#### Scenario: Resume a Run
- **WHEN** the player uses a supported resume control while paused
- **THEN** the simulation resumes without a jump in game time accumulated during the pause

#### Scenario: Automatically Pause When the Document Becomes Hidden
- **WHEN** the browser document becomes hidden while a run is active
- **THEN** the run pauses through the normal pause transition and game time stops advancing

#### Scenario: Keep the Run Paused After Returning to the Document
- **WHEN** the browser document becomes visible after an automatic visibility pause
- **THEN** the run remains paused until the player explicitly uses a supported resume control

### Requirement: Restart a Defeated Run
The player SHALL be able to start a fresh Ready run from the defeat result.

#### Scenario: Restart After Defeat
- **WHEN** the player activates Replay after core defeat
- **THEN** the previous run is replaced with a fresh Ready run, the survival timer and run state are reset, and simulation does not advance until the player starts it

### Requirement: Display Survival Time
The interface SHALL display elapsed survival time during a run and preserve the final value when the run ends.

#### Scenario: Show and Freeze Survival Time
- **WHEN** a run is active or has ended
- **THEN** the interface shows the elapsed game time, updating through throttled HUD snapshots while active and retaining the final elapsed value while paused or defeated

### Requirement: Pause Keeps the Arena Available
Quick pausing SHALL stop simulation time without opening Options, while the Escape-driven Options panel SHALL leave the quickbar available.

#### Scenario: Pause Without Opening a Modal
- **WHEN** the player pauses an active run with the Pause button or `Space`
- **THEN** the arena and quickbar remain available, the simulation stops advancing, and no Options panel opens

#### Scenario: Keep the quickbar available in Options
- **WHEN** the player opens Options with `Escape` during a run
- **THEN** the simulation pauses, the Options panel appears over the arena, and the quickbar remains available

### Requirement: Pause Freezes In-Flight Attacks
All moving attacks SHALL stop advancing and applying collision damage while the run is paused.

#### Scenario: Freeze an Attack in Flight
- **WHEN** the run is paused while an attack is moving toward an enemy
- **THEN** the attack remains at its current position and cannot collide until the run resumes

#### Scenario: Resume an Attack in Flight
- **WHEN** the player resumes a run with an attack in flight
- **THEN** that attack continues moving and can collide according to its weapon rules

### Requirement: Open Settings Separately from Pause
The Options panel SHALL be available from the main menu and through `Escape`; the Pause button and `Space` SHALL remain quick pause controls that do not open the panel.

#### Scenario: Open Settings During an Active Run
- **WHEN** the player presses `Escape` during an active run
- **THEN** the run pauses and the Options panel opens without advancing game time

#### Scenario: Open Settings While Paused
- **WHEN** the player presses `Escape` while the run is paused
- **THEN** the Options panel opens and the run remains paused

#### Scenario: Pause Without Opening Settings
- **WHEN** the player uses the Pause button or `Space`
- **THEN** the run pauses or resumes without opening the Options panel

### Requirement: Restart a Run from Settings
The Settings panel SHALL provide a confirmed Restart action that resets the current run and restores the loadout captured when the run first started.

#### Scenario: Confirm Restart
- **WHEN** the player confirms Restart in the Settings panel
- **THEN** the run timer, core health, enemies, attack cooldowns, in-flight attacks, XP, reward pickups, weapon progression, and global perks reset, and a fresh run starts with the original run-start loadout

#### Scenario: Cancel Restart
- **WHEN** the player cancels the Restart confirmation
- **THEN** the current paused run and its stash and loadout remain unchanged

#### Scenario: Preserve the pre-run edited loadout
- **WHEN** the player edits the stash or equipment before the first run start and later confirms Restart
- **THEN** the run restarts with that edited loadout and discards progression earned after the first start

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

### Requirement: Rotate the Arena with Touch Gestures
The arena SHALL let the player rotate the turret continuously by dragging horizontally on an unobstructed arena surface while a run is active. Rotation SHALL be proportional to pointer displacement: moving the pointer across half the rendered arena width SHALL rotate the turret by 180 degrees.

#### Scenario: Rotate continuously while dragging
- **WHEN** the player moves a held pointer horizontally on an unobstructed arena surface during an active run
- **THEN** the turret angle changes continuously in proportion to each incremental horizontal movement, stops changing when the pointer stops, and receives no additional rotation when the pointer is released

#### Scenario: Rotate with a horizontal swipe
- **WHEN** the player completes a deliberate horizontal swipe on an unobstructed arena surface during an active run
- **THEN** the turret rotates in the swipe direction by an amount proportional to the horizontal movement

#### Scenario: Ignore taps and vertical gestures
- **WHEN** the player taps without a deliberate horizontal movement or makes a predominantly vertical gesture on the arena
- **THEN** the turret does not rotate

#### Scenario: Do not rotate while paused or ended
- **WHEN** the player swipes the arena while the run is paused, ready, or ended
- **THEN** the turret angle remains unchanged

#### Scenario: Keep slot actions distinct from rotation
- **WHEN** a touch gesture starts on an installed weapon slot or another interactive arena control
- **THEN** the gesture is handled by that control and does not rotate the turret

### Requirement: Keep Arena Touch Input Within the Game Surface
Touch interaction with the arena SHALL not initiate browser-native page dragging or unintended document scrolling.

#### Scenario: Interact with the arena on a phone
- **WHEN** the player swipes or drags within the arena
- **THEN** the browser does not scroll or drag the game page instead of applying the intended arena interaction

#### Scenario: Preserve scrolling outside the arena
- **WHEN** the player interacts with a menu or other content outside the active arena surface
- **THEN** the arena's touch-input behavior does not disable that content's normal scrolling

### Requirement: Provide Usable Touch Targets in the Arena HUD
Interactive arena HUD controls SHALL remain visible and provide touch targets at least 44 CSS pixels in each dimension on supported phone viewports.

#### Scenario: Use HUD controls on a phone
- **WHEN** the player views the arena at a phone-width viewport
- **THEN** the pause, options, navigation, and quickbar controls remain reachable and each interactive target is at least 44 CSS pixels wide and tall

#### Scenario: Fit the arena in portrait and landscape
- **WHEN** the player uses the arena in phone portrait or landscape orientation
- **THEN** the HUD, playable Canvas area, and quickbar fit the viewport without horizontal document overflow, and all quickbar cells remain accessible

#### Scenario: Keep HUD metrics readable in phone landscape
- **WHEN** the player uses the arena at a phone-width landscape viewport where the HUD can fit in one row
- **THEN** the time and core-health values remain unbroken, the control actions remain visible, and every interactive target remains at least 44 CSS pixels in both dimensions

### Requirement: Use the Test Arena Scenario Selector on Phone Screens
The Test Arena SHALL keep all scenario choices and return navigation clear and reachable on supported phone portrait and landscape viewports. It SHALL avoid vertical scrolling when the content fits, while allowing local styled scrolling when viewport constraints make it unavoidable.

#### Scenario: Choose a scenario at supported phone sizes
- **WHEN** the player views the Test Arena selector at 320x568, 375x667, or 667x375
- **THEN** all three scenario choices and the return link fit without horizontal or vertical scrolling, and each scenario choice provides a touch target at least 44 CSS pixels high

#### Scenario: Reach choices on a shorter-than-supported screen
- **WHEN** the viewport is too short to show the complete Test Arena selector
- **THEN** all scenario choices and return navigation remain reachable through local vertical scrolling without horizontal overflow, using scrollbar styling consistent with the interface

### Requirement: Display Run Progress
The arena HUD SHALL display the current level and XP progress toward the next level in a progress bar directly above the quickbar.

#### Scenario: Show XP progress
- **WHEN** the player views a ready, running, or paused arena
- **THEN** the HUD shows the current level and progress toward its next XP threshold above the quickbar

#### Scenario: Fit progression HUD on a narrow viewport
- **WHEN** the arena is displayed at a narrow or short viewport
- **THEN** the XP bar and quickbar remain visible without covering the Canvas or causing document scrolling

### Requirement: Render Reward Pickups and Inspect Global Perks
The arena Canvas SHALL render active XP and booster-chest pickups. Hovering the core SHALL show an information window listing the run's active global passive perks and their affix effects.

#### Scenario: View a moving reward pickup
- **WHEN** XP or a booster chest exists in the arena
- **THEN** Canvas renders its current position and distinguishes it from enemies and attacks

#### Scenario: Inspect active global perks
- **WHEN** the pointer hovers over the core
- **THEN** the information window shows the currently active global passive perks, affix names, and effective effects

### Requirement: Explain Affixed Reward Choices
Level-up and booster reward choices SHALL display each option's item type, rarity, affix names, and affix effects so the player can compare the complete configured reward before selecting it.

#### Scenario: Compare affixed reward options
- **WHEN** a level-up or booster choice is open
- **THEN** each option clearly identifies its affixes and their effects alongside its base reward

### Requirement: Pause and Resume Reward Choices
The arena SHALL pause simulation while a level-up or booster reward choice is open and resume automatically after all queued choices resolve, unless the run was already paused before the choice.

#### Scenario: Resolve a choice during active play
- **WHEN** a reward choice opens during a running phase and the player resolves it
- **THEN** the simulation remains paused until all pending reward choices resolve and then resumes automatically

#### Scenario: Preserve an existing pause
- **WHEN** a reward choice is resolved while the run was already paused
- **THEN** the run remains paused after the choice closes

#### Scenario: Resolve multiple pending level-ups
- **WHEN** one XP collection queues multiple level-up choices
- **THEN** the arena stays paused while the player resolves each choice and resumes only after the queue is empty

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
