# Proposal

## Why

SpinFall needs a playable foundation before its weapons, inventory, and timed progression can be built. This change establishes the client-side arena and the core interaction—rotating a six-slot turret to aim its starter gun at incoming enemies—within the agreed Canvas/React boundary.

## What Changes

- Create the minimal Next.js App Router, React, TypeScript, and Tailwind application shell needed to run and manually exercise the game.
- Add a client-rendered Canvas arena with a stationary core, six radial turret slots, visible weapon sectors, and hover highlighting when the pointer is over an installed weapon, its slot, or its sector.
- Add a client-only game runtime with a `requestAnimationFrame` loop, pause/resume input, smooth `A`/`D` or arrow-key rotation, and a quick 180-degree `Q`/`E` turn.
- Open a new run paused so the player can orient themselves before starting; a separate start screen is not part of this change.
- Add one starter automatic weapon and a small, configurable set of simple enemies so aiming, targeting, firing, movement, and hit/death feedback can be exercised.
- Automatically pause the simulation when the browser document becomes hidden, and require an explicit resume after the player returns.
- Show a minimal “Core Lost” result with survival time and an immediate-restart action; restarting begins a fresh run immediately. Full results, statistics, and menus remain out of scope.
- Keep the Gatling sector angle configurable; compare candidate angles during playtesting rather than treating 60 or 90 degrees as a fixed product rule.
- Keep simulation state in framework-independent TypeScript modules and expose only semantic UI events and a throttled HUD snapshot to React.
- Out of scope: the complete weapon and enemy roster, stash and drag-and-drop, chips, XP and booster progression, timed boss/final-assault events, a full start menu or detailed results/statistics screen, settings, persistent records, procedural audio, and online/backend functionality.

## Capabilities

### New Capabilities
- `arena-runtime`: Client-side arena lifecycle, Canvas presentation boundary, pause/resume, and separation of the game simulation from React UI.
- `revolver-combat`: Six-slot turret rotation and aiming, weapon-sector feedback, starter automatic fire, and simple enemy spawning and combat.

### Modified Capabilities

None. The project has no existing source-of-truth capability specifications; this change introduces the first two.

## Impact

- Establishes the Next.js application and the initial `src/app/`, `src/game/engine/`, `src/game/entities/`, `src/game/config/`, and `src/components/hud/` surfaces. Use the existing repository structure if implementation discovers a project scaffold that is not represented in the current planning context.
- Adds client-side Canvas and browser input integration. No backend, remote API, external media asset, or persistence dependency is introduced.
- Adds focused validation for engine rules and a minimal interaction path; exact build, test, lint, and format commands depend on the project scripts created with the app scaffold.
