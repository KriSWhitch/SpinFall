# Proposal

## Why

SpinFall's arena and loadout are currently difficult to operate on touchscreens: rotation is keyboard-only, native drag-and-drop is unreliable on phones, and dragging an installed weapon can initiate a browser drag of the Canvas/page. The pointer-based interactions also need immediate feedback: rotation should track movement before the pointer is released, and dragged items should visibly lift and follow the pointer. This change makes the existing arena and loadout interactions usable on phones while preserving desktop and keyboard behavior, fixes the visible misalignment in the Test Arena back link, and slightly eases early spawn pacing through 6:00.

## What Changes

- Add continuous, displacement-proportional touch rotation and loadout interactions, including moving installed weapons back to the stash.
- Replace browser-native dragging for game items with a controlled pointer interaction that distinguishes taps, rotation gestures, and item drags, and visibly lifts dragged items without dragging the page.
- Keep tap-to-select-and-tap-to-target as an alternative to drag-and-drop, and preserve loadout rules and sector previews.
- Make the arena HUD, quickbar, and controls usable at phone sizes and with touch input, including narrow and short viewports.
- Make the main menu and Test Arena scenario selector readable and operable in phone portrait and landscape, avoiding scrolling whenever the available viewport can fit the content.
- Align the arrow and label in the Test Arena back link.
- Make ordinary spawn intervals 10% longer through 5:00, then linearly return them to the existing curve by 6:00; leave enemy composition and the final assault unchanged.
- Keep selected-item details below modal dialogs and non-blocking, so touch users can inspect an item and still activate a loadout target.
- Add interaction and viewport regression coverage without introducing a backend or unnecessary dependencies.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `arena-runtime`: add touch rotation and define responsive arena interaction, HUD, main-menu, and Test Arena scenario-selection behavior.
- `loadout-management`: make stash/slot transfers reliable with touch and pointer drag, including returning equipped weapons to the stash.
- `enemy-roster`: ease ordinary spawn intervals through the first six minutes without changing enemy composition or final-assault pacing.

## Impact

- Affected areas include the main menu, Test Arena scenario selector and navigation link, arena Canvas and input boundary, loadout quickbar and forge dialogs, arena layout, and their tests.
- Preserve the simulation/React boundary and existing run-state rules; input gestures must not advance or otherwise alter the simulation when the run is not editable.
- The only gameplay adjustment is the explicitly scoped early spawn-interval easing; enemy composition, enemy behavior, and the 250 ms final assault remain unchanged.
- No new runtime dependency, persistence, or network service is intended.
