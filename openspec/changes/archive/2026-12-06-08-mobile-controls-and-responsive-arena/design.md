# Design

## Context

See `proposal.md` for the motivation and scope. The arena currently uses Canvas pointer events for hit testing, but native HTML drag-and-drop for items: the Canvas itself is marked draggable, and quickbar cells also use native dragging. Turret rotation is attached to keyboard input. The loadout session already exposes operations for moving a weapon from a slot to the stash and swapping it with a stashed weapon; edits are limited to Ready or Paused. The existing quickbar is already arranged in five columns and two rows at narrow widths.

## Goals / Non-Goals

**Goals:**
- Use one predictable mouse, pen, and touch interaction model for item transfers.
- Separate rotation gestures from slot taps and item drags.
- Preserve existing loadout validation, preview feedback, keyboard controls, and run-phase restrictions.
- Keep the main menu, Test Arena scenario selector, and arena usable in portrait and landscape phone viewports without suppressing scrolling outside the active game surface.
- Make the small Test Arena navigation-link alignment correction without broad visual redesign.
- Ease ordinary spawn pacing by lengthening intervals through 5:00 and returning smoothly to the existing curve by 6:00.

**Non-Goals:**
- Change enemy composition, enemy behavior or stats, weapon balance, keyboard rotation speed, or loadout rules.
- Add zoom, panning, multiplayer, persistence, or a backend.
- Replace keyboard controls or native form controls in menus and dialogs.
- Redesign the game HUD or menus beyond the responsive adjustments needed for phone use.

## Decisions

### Use a shared pointer interaction model instead of native HTML drag-and-drop

Track a single active pointer gesture at the arena UI boundary and represent its source, current gesture mode, and candidate target explicitly. Use pointer capture while a gesture is active, determine the release target from the final pointer position, and clear the gesture on release, cancellation, focus loss, or unmount. Once an item drag crosses its movement threshold, render a lifted preview that follows the pointer while keeping the source visibly subdued. Offset the preview above a touch contact point so the finger does not hide it; keep the preview from intercepting target hit-testing. Preserve the controlled sector preview and commit only through the existing loadout session operations.

Disable native dragging on the Canvas and quickbar items. This avoids the browser's Canvas/page drag image and gives mouse, pen, and touch the same transfer behavior. Keep the existing select-then-click/tap path as a non-drag alternative.

**Alternative considered:** Keep HTML Drag and Drop for desktop and add a separate touch implementation. This would preserve two event models and leave the Canvas drag-image/page-drag defect prone to returning.

The tap-to-target path works in both directions. At most one stash cell or occupied drum slot is selected as the source. Tapping the selected source again clears it; when no source is selected, tapping an occupied drum slot selects that weapon. Tapping a valid target on the opposite surface performs the same move or swap as dragging. A selected stash source tapped onto a drum slot retains the existing stash-to-slot behavior.

### Classify gestures by their origin and movement

At pointer-down, record the origin before deciding what a gesture means:

```text
pointer down
  +-- occupied stash cell, Ready/Paused --> item drag after movement threshold
  +-- occupied weapon slot, Ready/Paused --> item drag after movement threshold
  +-- unobstructed arena, Running -------> horizontal swipe rotates the turret
  +-- otherwise -------------------------> tap/click behavior
```

Only a horizontal movement that exceeds a small threshold and dominates vertical movement becomes a rotation gesture. Apply each incremental horizontal movement while the pointer is held, with angle change proportional to displacement: moving across half the rendered arena width rotates 180 degrees, independent of viewport size. Rotation stops when pointer movement stops; pointer release ends the gesture without applying the accumulated displacement a second time. This is direct manipulation, not time-based rotation. Keyboard A/D rotation retains its existing 120-degree-per-second speed. A tap remains a tap; a gesture beginning on an occupied slot cannot also rotate the turret. Item drags only commit in Ready or Paused and use existing operations for slot swaps, stash returns, and invalid-target rejection.

**Alternative considered:** Add separate on-screen left/right rotation buttons. They are easy to discover but consume scarce phone viewport space and do not provide the requested direct manipulation. They can be considered later if swipe usability testing identifies a discoverability problem.

### Keep browser touch suppression local to the game controls

Apply touch handling that prevents page scrolling or selection only to the active arena interaction surface and draggable quickbar controls. Do not disable browser scrolling globally or for menus and dialogs. Preserve the existing full-viewport arena layout and verify safe access to all quickbar cells in portrait and landscape.

### Ease only early recurring spawn intervals

Interpret “10% easier” as making ordinary recurring spawn intervals 10% longer than the existing base curve from 0:00 through 5:00. Linearly reduce that interval increase from 10% at 5:00 to zero at 6:00; use the existing base curve unchanged from 6:00 onward. This is a spawn-cadence adjustment only: preserve the 1,000 ms initial spawn delay, enemy composition and unlock timing, enemy stats and behavior, and the 250 ms final assault. The Eclipse continues multiplying the eased ordinary interval by 1.30, so its 5:00 interval becomes 1,001 ms from the 700 ms base checkpoint.

**Alternative considered:** Reduce enemy count or composition weights instead. That would alter multiple parts of difficulty and make the requested small curve adjustment less isolated and harder to verify.

### Fit Entry Screens and the HUD to Short Phone Viewports

Treat the main menu and Test Arena scenario selector as part of the mobile arena entry flow. Reduce excess vertical spacing and use compact scenario cards at phone sizes while preserving scenario names, the information needed to distinguish each start, the return action, and touch targets of at least 44 CSS pixels. At 320x568, 375x667, and 667x375, keep all scenario choices and navigation visible without scrolling when the content can fit. If an even shorter viewport makes overflow unavoidable, keep scrolling local to that screen and style its scrollbar consistently with the interface.

For short landscape viewports, compact the main-menu panel and arena header rather than allowing key actions or status values to clip or wrap awkwardly. Keep the arena status readable, retain the minimum touch-target size, and leave the playable Canvas and quickbar accessible. Do not change menu behavior, run controls, or loadout rules.

### Preserve Item Inspection and Keyboard Behavior

Selecting a stash cell by touch also makes its existing detail content available, so inspection does not depend on hover. Keep number-key selection, keyboard turret rotation, and the click-to-target flow unchanged. Do not change simulation state in React at frame frequency; pointer gesture state and its visual preview are transient UI input, while committed loadout changes continue through the existing session boundary.

### Keep item details subordinate to loadout actions

The selected-item tooltip is informational and remains pointer-transparent, allowing a touch selection to show details while a later tap activates a drum slot or stash target. Render it below modal dialogs, including Quick Fusion, so it cannot cover dialog content or confirmation controls. Keep the tooltip available for inspection during ordinary loadout use; do not require a separate dismiss action before moving or fusing an item.

### Make the navigation alignment correction narrowly

Keep the Test Arena back link's existing icon and copy. Align the glyph and label using a consistent line box and centered inline layout rather than changing the icon, link semantics, or surrounding menu composition.

## Risks / Trade-offs

- [A swipe may be mistaken for a rotation] -> Require a movement threshold and horizontal dominance; never rotate a gesture that starts on an item or control.
- [A pointer may leave its original element during a drag] -> Capture the pointer, resolve the release target from viewport coordinates, and cancel cleanly on `pointercancel`.
- [Small phone layouts may compress the quickbar] -> Preserve its five-by-two layout, enforce 44 CSS-pixel minimum targets, and test at narrow portrait and landscape sizes.
- [Pointer and keyboard behavior may diverge] -> Keep keyboard handling intact and exercise mouse, touch, and keyboard paths against the same session operations.
- [Touch suppression may impair other UI] -> Scope it to the arena and item controls; explicitly verify menus and dialogs remain usable.
- [The early easing may unintentionally affect other spawn pacing] -> Test the 5:00 Eclipse multiplier, unchanged first-spawn delay, unchanged post-6:00 curve, and 250 ms final assault explicitly.

## Migration Plan

1. Add focused tests for gesture classification, drag cancellation, and target resolution while retaining current loadout-operation tests.
2. Introduce the shared pointer interaction path and migrate Canvas-origin and stash-origin transfers away from native dragging.
3. Add touch rotation and touch inspection without changing keyboard controls or simulation phase rules.
4. Tune the main menu, Test Arena scenario selector, arena HUD, and quickbar for narrow/short viewports, then correct the Test Arena back-link alignment.
5. Add focused spawn-interval tests for the 10% early easing, linear taper to 6:00, Eclipse multiplier, and unchanged initial delay and final assault.
6. Verify the main menu, Options panels, scenario selector, and arena states at phone portrait and landscape, alongside keyboard behavior, 44-pixel targets, drag return/swap behavior, and unchanged spawn behavior outside the scoped easing.

The change is client-only and has no persisted data or schema migration. If a regression requires rollback, revert the pointer interaction and scoped responsive styling together; revert the isolated early-interval adjustment separately without changing the existing session operations, keyboard input, or baseline spawn curve.
