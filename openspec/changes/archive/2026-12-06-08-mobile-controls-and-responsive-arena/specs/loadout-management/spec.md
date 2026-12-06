# Spec Delta

## ADDED Requirements

### Requirement: Show Item Movement During Pointer Drag
The loadout interface SHALL show a lifted visual preview of an item after a pointer drag crosses its movement threshold. The preview SHALL follow the active pointer without intercepting target detection, and the source location SHALL remain visibly marked until the drag ends.

#### Scenario: Lift an item from the stash or a drum slot
- **WHEN** the player drags an occupied stash cell or drum slot with a mouse, pen, or touch pointer
- **THEN** the item appears lifted and follows the pointer after the drag threshold is crossed, the source location remains visibly subdued, and a touch preview stays offset above the contact point so it is not obscured by the finger

#### Scenario: Keep drop targets available beneath the preview
- **WHEN** the player moves a lifted item over a stash cell or drum slot
- **THEN** the preview does not intercept pointer target detection and the existing valid-target or sector-preview feedback remains visible

#### Scenario: Clear a cancelled or invalid drag preview
- **WHEN** the player releases a lifted item on an invalid target or the pointer gesture is cancelled
- **THEN** the preview disappears, the source returns to its normal appearance, and the item remains in its original location

### Requirement: Keep Item Details Non-Blocking
Selected-item details SHALL remain pointer-transparent and below active modal dialogs. Inspecting an item by touch SHALL not prevent a subsequent tap from activating a valid loadout target.

#### Scenario: Keep Quick Fusion above item details
- **WHEN** the Quick Fusion confirmation dialog opens while item details are visible
- **THEN** the dialog and its confirmation controls appear above the item details and remain usable

#### Scenario: Inspect an item and activate a target by touch
- **WHEN** the player taps a stash item to inspect it and then taps a valid drum slot or stash target covered by the details panel
- **THEN** the target receives the tap and the expected loadout action proceeds without requiring the details panel to be dismissed

## MODIFIED Requirements

### Requirement: Inspect Stash Items
The loadout interface SHALL provide an accessible detail panel when a player hovers over, keyboard-focuses, or selects an occupied stash cell by touch.

#### Scenario: Inspect a stashed weapon
- **WHEN** the player hovers over, focuses, or selects a weapon in the stash
- **THEN** the details show its type, rarity, level, and effective combat characteristics, including progression, affixes, and attached chips

#### Scenario: Inspect a stashed chip
- **WHEN** the player hovers over, focuses, or selects a chip stack in the stash
- **THEN** the details show its stack count, per-chip benefit, and any affix effects

#### Scenario: Inspect a weapon with type-specific behavior
- **WHEN** the player inspects a weapon with a type-specific attack characteristic
- **THEN** the details include that characteristic, such as Scatter pellet count, Tesla jump count, Railgun hit count, or Gatling target count

### Requirement: Move and Swap Weapons
The player SHALL be able to move an unstackable weapon item between the stash and any of the six drum slots by pointer drag or by selecting an item and activating a target.

#### Scenario: Equip a Weapon in an Empty Slot
- **WHEN** the player drags a weapon from the stash to an empty drum slot with a mouse, pen, or touch pointer
- **THEN** the weapon is installed in that slot and removed from its stash cell

#### Scenario: Swap a Weapon with an Occupied Slot
- **WHEN** the player moves a stashed weapon to an occupied drum slot
- **THEN** the selected weapon replaces the installed weapon and the replaced weapon is returned to the selected stash cell

#### Scenario: Move a Weapon Between Drum Slots
- **WHEN** the player drags an installed weapon to another drum slot
- **THEN** the weapon moves to the target slot and any weapon already there moves to the source slot

#### Scenario: Return an installed weapon to the stash
- **WHEN** the player drags an installed weapon onto an empty stash cell while the run is ready or paused
- **THEN** the weapon is removed from its drum slot and placed in the target stash cell without losing its attached chips or progression

#### Scenario: Swap an installed weapon with a stashed weapon
- **WHEN** the player drags an installed weapon onto a stash cell containing another weapon while the run is ready or paused
- **THEN** the installed weapon is placed in the stash cell and the stashed weapon takes its drum slot

#### Scenario: Select and activate a target without dragging
- **WHEN** the player selects a stash weapon and clicks or taps a drum slot
- **THEN** the same valid move or swap is performed as for a pointer drag

#### Scenario: Select an installed weapon as a source
- **WHEN** no loadout item is selected and the player taps an occupied drum slot while the run is ready or paused
- **THEN** that weapon becomes the selected source without changing the loadout

#### Scenario: Return an installed weapon to the stash without dragging
- **WHEN** the player selects an installed weapon and taps an empty stash cell while the run is ready or paused
- **THEN** the weapon is removed from its drum slot and placed in the target stash cell without losing its attached chips or progression

#### Scenario: Swap an installed weapon with a stashed weapon without dragging
- **WHEN** the player selects an installed weapon and taps a stash cell containing another weapon while the run is ready or paused
- **THEN** the installed weapon is placed in the stash cell and the stashed weapon takes its drum slot

#### Scenario: Clear a selected source
- **WHEN** the player taps the currently selected stash cell or drum slot again
- **THEN** the source selection is cleared without changing the loadout

#### Scenario: Reject an Invalid Move
- **WHEN** a weapon is released on a target that cannot accept it
- **THEN** the weapon remains in its original location and no item is lost
