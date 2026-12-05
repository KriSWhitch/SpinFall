# Proposal

## Why

The arena's weapon setup is currently fixed, so players cannot arrange equipment or improve weapons during a run. Attacks also apply damage immediately while their projectiles are only visual effects, which means removing a weapon has no meaningful relationship to attacks already in flight. This change makes loadout management usable during a frozen pause and gives attack travel and collision real gameplay consequences.

## What Changes

- Add a 10-cell quickbar stash for weapons and chips, usable by mouse, drag-and-drop, and number keys `1`–`9`/`0`.
- Allow weapons to move between the stash and six drum slots. Chips attach to individual weapons, move with them, and identical chips stack in inventory and on weapons.
- Use a responsive full-viewport layout with a compact header, flexible arena canvas, and quickbar footer; arrange the mobile quickbar as two equal-height rows.
- Preserve the same gameplay proportions on smaller screens by uniformly scaling a shared logical arena viewport, including weapon ranges and pointer hit-testing.
- Show a candidate weapon sector and range on Canvas while the weapon is dragged over a drum slot. Attacks continue to originate at the core center.
- Keep the Test Arena's full weapon preset editable and provide test chips; preserve the normal run's Gatling start and defer rewards, drops, and persistent inventory.
- Allow inventory and equipment changes while paused without showing a pause modal. Add a separate Settings control that pauses an active run and opens a small panel with a confirmed Restart action.
- **BREAKING:** Replace immediate damage and presentation-only attack effects with moving, collision-resolved attacks for Gatling, Scatter, Railgun, and Tesla. Damage is applied on impact; launched attacks continue independently of the weapon's current slot, and pause freezes their movement.

## Capabilities

### New Capabilities

- `loadout-management`: Manage the quickbar stash, six equipment slots, weapon-attached chip stacks, paused editing, and drag previews.

### Modified Capabilities

- `weapon-combat`: Resolve all weapon attacks through live movement and collision, applying damage at impact while preserving weapon-specific behavior.
- `arena-runtime`: Support pausing without a modal, editing the loadout while paused, and a separate Settings/Restart flow.

## Impact

- Affected systems: `src/game/engine/` combat, projectile, pause, and run state; `src/components/` arena Canvas and HUD; `src/app/globals.css`.
- Add pure engine tests for movement, collisions, impact timing, pause/resume, weapon removal during flight, and chip stacking; add UI coverage for quickbar input and paused loadout actions.
- No new dependencies, backend, reward/drop system, or persistent inventory/settings are introduced.
