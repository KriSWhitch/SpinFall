# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
