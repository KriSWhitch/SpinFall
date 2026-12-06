# loadout-management Specification

## Purpose

Provides run-scoped inventory and equipment interactions for arranging weapons and passive upgrade chips between a ten-cell quickbar stash and the six-slot drum.

## Requirements

### Requirement: Ten-Cell Quickbar Stash
The loadout interface SHALL present exactly ten stash cells in a dedicated layout region that does not cover the Canvas or arena elements.

#### Scenario: Display the Quickbar
- **WHEN** the player views an active, ready, or paused arena
- **THEN** ten stash cells are visible outside the Canvas area

#### Scenario: Display a Balanced Mobile Quickbar
- **WHEN** the quickbar is displayed at a narrow viewport width
- **THEN** the ten cells are arranged in five columns and two equal-height rows, and chip counts do not make either row taller

### Requirement: Select Stash Cells by Pointer or Number Key
The player SHALL be able to select a stash cell by clicking it or pressing its assigned number key; keys `1` through `9` select cells one through nine, and `0` selects cell ten.

#### Scenario: Select a Cell by Number Key
- **WHEN** the player presses a number key from `1` through `9` or `0`
- **THEN** the corresponding quickbar cell becomes selected without changing the arena simulation phase

#### Scenario: Select a Cell by Pointer
- **WHEN** the player clicks a stash cell
- **THEN** that cell becomes selected for a subsequent equipment action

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

### Requirement: Keep Item Details Non-Blocking
Selected-item details SHALL remain pointer-transparent and below active modal dialogs. Inspecting an item by touch SHALL not prevent a subsequent tap from activating a valid loadout target.

#### Scenario: Keep Quick Fusion above item details
- **WHEN** the Quick Fusion confirmation dialog opens while item details are visible
- **THEN** the dialog and its confirmation controls appear above the item details and remain usable

#### Scenario: Inspect an item and activate a target by touch
- **WHEN** the player taps a stash item to inspect it and then taps a valid drum slot or stash target covered by the details panel
- **THEN** the target receives the tap and the expected loadout action proceeds without requiring the details panel to be dismissed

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
- **WHEN** a weapon is dropped on a target that cannot accept it
- **THEN** the weapon remains in its original location and no item is lost

### Requirement: Stack and Apply Passive Chips
The stash SHALL stack identical chips, and an attacking weapon SHALL retain its attached chips when moved between drum slots.

#### Scenario: Stack Identical Chips in the Stash
- **WHEN** an identical chip is moved into a stash cell that already contains that chip type
- **THEN** the cell displays one stack with the combined chip count

#### Scenario: Apply a Chip to a Weapon
- **WHEN** the player selects a chip stack and clicks an attacking weapon
- **THEN** one chip is attached to that weapon, the source stack decreases by one, and the weapon's effective stats update

#### Scenario: Stack Identical Chips on a Weapon
- **WHEN** the player applies a chip to a weapon that already has the same chip type
- **THEN** the weapon's attached chip count increases and the chip's passive effect stacks

#### Scenario: Move a Weapon with Attached Chips
- **WHEN** the player moves a weapon to another drum slot
- **THEN** all chips attached to that weapon move with it and continue to affect that weapon

### Requirement: Provide Initial Passive Chip Types
The initial chip set SHALL include configurable damage and attack-speed upgrades that apply cumulatively to an attacking weapon.

#### Scenario: Apply Damage Chips
- **WHEN** one or more damage chips are attached to an attacking weapon
- **THEN** each chip contributes its configured damage bonus to that weapon's effective damage

#### Scenario: Apply Attack-Speed Chips
- **WHEN** one or more attack-speed chips are attached to an attacking weapon
- **THEN** each chip contributes its configured attack-speed bonus to that weapon's effective firing interval

#### Scenario: Display Effective Weapon Stats
- **WHEN** a weapon with attached chips is inspected
- **THEN** its displayed damage and attack interval reflect all attached chip bonuses

### Requirement: Edit Loadout Only While the Run Is Stopped
The player SHALL be able to manage stash items and drum slots while the run is ready or paused, but not while the simulation is active.

#### Scenario: Edit Loadout While Paused
- **WHEN** the player selects or moves an item while the run is paused
- **THEN** the loadout changes without advancing game time

#### Scenario: Reject Loadout Changes During Active Play
- **WHEN** the player attempts an equipment action while the run is active
- **THEN** the loadout remains unchanged

### Requirement: Preview a Dragged Weapon Sector
The arena SHALL preview a dragged weapon's effective sector and range at the targeted drum slot without changing the installed loadout.

#### Scenario: Preview a Weapon over a Drum Slot
- **WHEN** the player drags an attacking weapon over a drum slot while the run is ready or paused
- **THEN** Canvas shows the weapon's effective sector and range at that slot until the drag ends

#### Scenario: Preserve the Core Attack Origin
- **WHEN** a weapon preview or attack is rendered at any drum slot
- **THEN** the preview sector and attack trajectory originate from the core center, not from the slot cell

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

### Requirement: Preserve Normal and Test Loadout Presets
Normal runs SHALL retain the Gatling starter loadout and an empty stash, while Test Arena runs SHALL retain their full weapon preset and provide test chips in the stash.

#### Scenario: Start a Normal Run
- **WHEN** a normal run enters the ready phase
- **THEN** Gatling is installed in its starter slot and the other drum slots and stash cells are empty

#### Scenario: Start a Test Arena Run
- **WHEN** a Test Arena run enters the ready phase
- **THEN** the existing full weapon preset is installed and the stash contains enough identical test chips to exercise stacking

#### Scenario: Keep Inventory Run-Scoped
- **WHEN** a fresh run is created
- **THEN** its stash and loadout use that run mode's initial contents without loading or saving persistent inventory

### Requirement: Track Weapon Rarity and Level
Each weapon instance SHALL have a run-scoped rarity and level. Its effective combat values SHALL be derived from its weapon type, rarity, and level, with the level limited by a configurable cap.

#### Scenario: Acquire a weapon
- **WHEN** a weapon reward is added to the run
- **THEN** its rarity and level are recorded on that weapon instance

#### Scenario: Reach the weapon level cap
- **WHEN** a weapon's level reaches its configured maximum
- **THEN** it cannot gain further levels through fusion

### Requirement: Store Affixes on Weapons and Chips
Weapon and chip instances SHALL retain their typed prefix/suffix affixes. Chip stacks SHALL merge only when both the base chip type and complete affix sets match.

#### Scenario: Stack identical affixed chips
- **WHEN** the player moves a chip stack onto another stack of the same type and affixes
- **THEN** the counts combine without changing the affix set

#### Scenario: Keep different affixed chips separate
- **WHEN** the player moves a chip onto a stack with a different affix set
- **THEN** the two chip instances remain distinct and neither affix set is lost

### Requirement: Fuse Duplicate Weapons
The player SHALL be able to fuse two weapons of the same type through a separate action. The retained weapon's level SHALL become the sum of both levels up to the configured cap, and its rarity SHALL become the higher of the two rarities. Compatible affixes from both weapons SHALL be combined; duplicate affixes keep the higher tier, and any excess over the resulting rarity's affix capacity SHALL be removed deterministically, preferring higher tiers and then affixes from the retained copy.

#### Scenario: Fuse two same-type weapons
- **WHEN** the player selects two weapons of the same type and confirms fusion
- **THEN** one copy is consumed and the selected retained copy receives the summed level and higher rarity

#### Scenario: Quick-fuse a stash copy onto an equipped weapon
- **WHEN** the player selects a stashed weapon and clicks an equipped weapon of the same type
- **THEN** the arena asks for confirmation, retains the equipped weapon, and consumes the stash copy only after confirmation

#### Scenario: Cancel a quick-fuse
- **WHEN** the player cancels a quick-fuse confirmation
- **THEN** both weapon copies and their progression remain unchanged

#### Scenario: Reject incompatible fusion
- **WHEN** the player attempts to fuse weapons of different types or an invalid source
- **THEN** the operation is rejected without changing either weapon

### Requirement: Reforge Duplicate Weapons
The player SHALL be able to reforge two weapons of the same type through a separate action and select one of three different weapon types. The result SHALL inherit the summed levels up to the configured cap and the higher rarity of the consumed weapons, and SHALL receive a newly generated compatible affix set for the selected type.

#### Scenario: Reforge same-type weapons
- **WHEN** the player submits two same-type weapons for reforge
- **THEN** the system offers three distinct weapon types that differ from the source type

#### Scenario: Select a reforged weapon
- **WHEN** the player selects one of the offered types
- **THEN** the two source weapons are consumed and one selected-type weapon with their capped summed level and higher rarity is created

#### Scenario: Reject incompatible reforge
- **WHEN** the player submits weapons of different types or cancels the reforge
- **THEN** no source weapon is changed or lost

### Requirement: Apply Eligible Rewards to Equipped Weapons
When a reward cannot be stored, the player SHALL be able to apply a compatible chip or same-type weapon upgrade directly to an equipped weapon by selecting its target. The reward SHALL be consumed only after a valid target is confirmed, and its affix effects SHALL be retained through the application.

#### Scenario: Apply a chip reward directly
- **WHEN** the player chooses a chip reward and selects a compatible equipped weapon
- **THEN** the chip and its affixes are applied to that weapon without requiring a stash cell

#### Scenario: Fuse a weapon reward directly
- **WHEN** the player chooses a same-type weapon upgrade and selects a matching equipped weapon
- **THEN** the selected weapon receives the reward's level, rarity, and compatible affixes according to the fusion rules

#### Scenario: Choose an incompatible target
- **WHEN** the player selects a weapon that cannot accept the chosen reward
- **THEN** the reward remains unconsumed and the player must select a valid target or cancel

#### Scenario: Replace a stash item when no target is compatible
- **WHEN** the inventory is full and no equipped weapon can accept the selected weapon or chip reward
- **THEN** the player may select one stash item to replace with the reward, or skip the reward without changing the inventory
