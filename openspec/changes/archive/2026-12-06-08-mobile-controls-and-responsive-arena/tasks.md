# Tasks

## 1. Roadmap

- [x] 1.1 Update `openspec/roadmap.md` to show eight changes, add Change 08 after Change 07 with its dependency and outcome boundary, and document its scope; verify the sequence and boundary section consistently describe mobile controls, pointer-based loadout transfers, and responsive arena use.

## 2. Pointer-Based Loadout Transfers

- [x] 2.1 Add and test a shared pointer-gesture model for mouse, pen, and touch, covering source tracking, drag threshold, pointer identity, valid targets, and cancellation on `pointercancel`, focus loss, and unmount.
- [x] 2.2 Wire stash and installed-slot drags through the shared pointer model, disable native Canvas/quickbar dragging, preserve sector previews and tap-to-target behavior in both directions, and use existing session operations; verify stash-to-slot and slot-to-stash by drag and tap, weapon swaps, invalid targets, and cancellation leave no item lost or page dragged.

## 3. Touch Arena and Inventory Interactions

- [x] 3.1 Add horizontal swipe rotation on unobstructed arena space and test proportional direction, movement threshold, vertical/tap rejection, and no rotation from slots or while not running; verify existing keyboard rotation remains unchanged.
- [x] 3.2 Expose selected stash-item details through touch and test weapon/chip inspection without breaking stash selection or subsequent tap-to-target actions.

## 4. Phone Layout and Navigation Polish

- [x] 4.1 Make arena HUD and quickbar targets at least 44 CSS pixels in both dimensions and keep all cells reachable in portrait and landscape; verify layouts at 320x568, 375x667, and 667x375 without horizontal document overflow.
- [x] 4.2 Align the Test Arena back-link arrow and label on a shared visual center line; verify the link remains readable and aligned at narrow and desktop widths.
- [x] 4.3 Compact the main menu for short phone-landscape viewports so its title and all actions remain visible without scrolling or clipping; preserve the required phone-width side inset and styled scrolling if a shorter viewport makes overflow unavoidable.
- [x] 4.4 Make the Test Arena scenario selector fit 320x568, 375x667, and 667x375 with all three choices and the return link visible, no horizontal overflow, and touch targets at least 44 CSS pixels high; use local styled scrolling only when the viewport cannot fit the content.
- [x] 4.5 Compact the arena HUD for short phone-landscape viewports so status values do not break awkwardly and control actions remain readable and touch-sized without reducing quickbar access.

## 5. Integration Verification

- [x] 5.1 Verify touch play in a browser at 320x568, 375x667, and 667x375: start/pause, rotate by swipe, select and inspect stash items, tap to equip and return/swap items, drag items in both directions, swap occupied targets, and use arena navigation without page scrolling.
- [x] 5.2 Run the focused interaction and responsive tests, `npm test`, `npm run lint`, and `npm run build`; resolve failures and record the passing results before archive. Verified: 101 focused tests and all 360 tests across 50 files passed; lint, TypeScript, and production build passed.
- [x] 5.3 Visually verify the main menu and Options, Test Arena scenario selector, and Ready/Active/Paused arena states at 320x568, 375x667, and 667x375; confirm no horizontal overflow, all required actions are reachable, and vertical scrolling appears only when necessary.

## 6. Interaction Feedback Refinement

- [x] 6.1 Apply touch rotation on each pointer movement after gesture classification, using incremental horizontal displacement and the existing full-arena-width-to-360-degree mapping; verify rotation begins before release, stops with the pointer, reverses direction correctly, and is not double-applied on release.
- [x] 6.2 Render a lifted item preview that follows stash- and drum-slot-origin drags, offset it above touch contact, visibly mark the source, preserve target and sector feedback, and ensure the preview does not intercept hit-testing; verify invalid drops and cancellation restore the source without item loss.
- [x] 6.3 Add or update focused interaction tests and verify the completed drag visuals and continuous touch rotation in a browser at supported portrait and landscape sizes while preserving keyboard rotation and existing loadout behavior.

## 7. Early-Run Spawn Pacing

- [x] 7.1 Add focused regression tests for 10% longer ordinary intervals through 5:00, the linear taper at 5:30, the base interval at and after 6:00, and unchanged initial delay and final-assault pacing.
- [x] 7.2 Apply the interval easing to ordinary spawns and verify that the 5:00 Eclipse still applies its 1.30 multiplier, without changing enemy composition, unlock timing, stats, or behavior.
- [x] 7.3 Update the Change 08 roadmap boundary to record early spawn-interval easing as the sole gameplay adjustment.
- [x] 7.4 Run focused spawn/config tests, the full test suite, lint, type-check, production build, and strict OpenSpec validation; resolve failures and record the results. Verified: 71 focused tests and all 364 tests across 50 files passed; lint, TypeScript, isolated production build, and strict OpenSpec validation passed.

## 8. Non-Blocking Item Details

- [x] 8.1 Keep the selected-item tooltip below active modal layers and pointer-transparent so it does not block loadout targets.
- [x] 8.2 Verify touch inspection followed by a target tap, and verify Quick Fusion confirmation controls remain visible and usable while item details are active. Verified in the browser at 667x375: pointer taps through item details to apply a chip or open Quick Fusion, and the dialog actions remain accessible above the tooltip.
- [x] 8.3 Run focused and full tests, lint, type-check, production build, and strict OpenSpec validation; record the results. Verified: 81 focused tests across 3 files and all 364 tests across 50 files passed; lint, TypeScript, isolated production build, and strict OpenSpec validation passed.
