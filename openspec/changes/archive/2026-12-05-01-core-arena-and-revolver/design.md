# Design

## Context

See `proposal.md` for motivation and scope; see `specs/arena-runtime/spec.md` and `specs/revolver-combat/spec.md` for the behavior contract. The repository currently contains OpenSpec planning files but no application scaffold, package manifest, source tree, or existing test runner. The implementation therefore starts by establishing the requested Next.js client application.

The project constraint is a browser-only simulation with a Canvas 2D playfield and React UI. The simulation must remain independent of React frame rendering and of Next.js server rendering.

## Goals / Non-Goals

**Goals:**
- Establish a minimal, runnable Next.js App Router application that hosts one client-side game screen.
- Keep simulation state and frame updates in plain TypeScript game modules, with a narrow browser/React bridge.
- Make rotation, sectors, targeting, enemy movement, pause/resume, restart, and core defeat independently testable.
- Keep tuning values replaceable through typed game configuration.

**Non-Goals:**
- Implement future roadmap capabilities such as the full weapon roster, inventory, XP, boosters, bosses, settings, or persistent records.
- Build a separate start menu or detailed run-results/statistics screen; this change adds only the controls and survival-time summary needed to exercise the core loop.
- Add a backend, networked game state, remote analytics, or external media assets.
- Build a general-purpose game engine or introduce a rendering framework beyond Canvas 2D.

## Decisions

### Application and client boundary

Create a standard Next.js App Router scaffold with React, TypeScript, and Tailwind CSS. Keep the route and layout server-compatible, but render the game surface through a client component. Initialize Canvas, keyboard/pointer/visibility listeners, animation frames, and any browser APIs only after the client component mounts; release listeners and animation resources during cleanup.

Opening the game screen initializes a fresh run in a ready/paused state without advancing simulation time. The player explicitly starts it using the Play/Resume control. This change does not add a separate start screen.

**Alternative considered:** make the entire application client-only. This is unnecessary for a static shell and increases the chance that browser globals leak into server-rendered code.

### Visibility pause and restart lifecycle

Listen for the document `visibilitychange` event at the client boundary. When the document becomes hidden, pause an active run through the same transition used by the manual pause control; when it becomes visible again, leave the run paused until the player explicitly resumes. Do not accumulate simulation time while hidden. A restart creates a clean run state, resets elapsed time, health, entities, weapon cooldowns, and spawn schedule, then starts the new run immediately as requested.

**Alternative considered:** resume automatically when the tab becomes visible. Requiring an explicit resume avoids unexpected gameplay after the player switches back and makes the hidden-tab pause observable and predictable.

### Simulation runtime separated from rendering and UI

Place the simulation model, update rules, and entity state under `src/game/engine/` and `src/game/entities/`. Use framework-independent TypeScript modules and a small runtime/controller to own the mutable per-frame state. A Canvas renderer reads that state and draws it; React does not own entity positions or frame state.

Use elapsed frame time for movement and cooldowns, with a bounded delta after long frame gaps. Pause stops simulation-time advancement while leaving the UI responsive. Input events update the runtime's input state; they do not directly manipulate React-rendered entity state.

**Alternative considered:** put entities in React state and redraw the playfield from component renders. This couples simulation frequency to React and violates the project's frame-state constraint.

### React bridge and HUD cadence

Expose a small subscription/callback boundary for semantic events and a HUD snapshot. Publish HUD values on a roughly 100 ms cadence while the game is active, plus immediately on important state transitions where the UI must respond. React may store these low-frequency UI values; it must not receive every animation frame.

When core health reaches zero, stop simulation-time advancement, publish the defeat event and a final HUD snapshot, and show a minimal “Core Lost” result with survival time and a Restart action through React. Keep the final elapsed time visible and frozen. Full results, weapon statistics, and start/menu flows remain out of scope.

**Alternative considered:** publish the whole mutable simulation object to React. That would make UI components depend on internal engine representation and encourage high-frequency rerenders.

### Canvas sizing and coordinate mapping

Size the drawing buffer from the Canvas CSS dimensions and device pixel ratio, then scale drawing coordinates to a consistent arena coordinate system. Convert pointer coordinates through the same transform before hit-testing slots, so hover-sector feedback remains aligned when the layout resizes or the display has a high pixel density.

The Canvas renderer draws the arena, central core, six-slot drum, weapon sectors, enemies, and simple geometric combat feedback. Keep normal sectors translucent and visually subordinate to entities; brighten the matching sector on hover without obscuring enemies or the core. Pointer hit-testing covers the sector wedge as well as the installed weapon and its slot. When multiple sectors overlap, choose the containing sector whose centerline is closest to the pointer angle, breaking an exact tie by the lowest slot index. React/DOM is reserved for the HUD and pause controls. No external image or sound asset is needed for this change.

**Alternative considered:** render individual enemies and turret parts as React elements. Canvas better matches the requested game-field renderer and avoids one UI node per simulation entity.

### Turret angle and controls

Represent turret rotation as a normalized angle. Each slot's world angle is the turret angle plus its fixed index offset of 60 degrees. Map `A`/`ArrowLeft` to counterclockwise rotation and `D`/`ArrowRight` to clockwise rotation. Map `Q` to a 180-degree counterclockwise tween and `E` to a 180-degree clockwise tween, both with a configurable duration in the specified 120–150 ms range. During a quick-turn tween, the tween owns the turret angle; held continuous rotation resumes after the tween completes. Ignore browser key-repeat for one-shot turn and pause commands, and clear held-input state when the game loses focus.

**Alternative considered:** have React animate the turret. Keeping the tween in simulation time ensures pause and combat targeting use the same angle as the visual drum.

### Starter combat and configuration

Start with one Gatling-style automatic weapon in one of six slots and a single simple Swarmer archetype. Keep range, sector angle, fire interval, damage, enemy health, spawn interval, movement speed, and core health in typed config under `src/game/config/`; use reasonable initial values without treating them as permanent balance requirements. Compare 60°, 75°, and 90° in the playable build and use 75° as the provisional MVP Gatling angle: it creates a 15° overlap between adjacent 60° slot axes and is 25% wider than 60°, while remaining less permissive than 90°. Keep the angle configurable for future balance. Target selection checks both range and the angular sector in world coordinates. Projectiles or hits resolve through the engine's collision/damage rules, not through React.

When an enemy reaches the core, apply its configured damage once and remove it from active combat. Emit a defeat event when core health reaches zero. This supplies a minimal playable survival loop; additional enemy archetypes, weapon behaviors, and balancing are left to later changes.

**Alternative considered:** implement all five weapons and all enemy archetypes in the first change. This expands the foundational change beyond its core-loop purpose and duplicates the second roadmap change.

### Validation approach

Keep angle normalization, slot-angle mapping, sector hit-testing and targeting, pause/visibility/restart timing, damage, and defeat rules testable as pure TypeScript behavior. If the scaffold has no test runner, use Vitest as a focused TypeScript-friendly unit-test runner; do not make game rules depend on a browser or React test harness. Add a minimal Canvas/client smoke path and run the project's available lint, type-check, tests, and production build.

**Alternative considered:** defer automated tests until the full game exists. That would make input, targeting, and timing regressions difficult to isolate while the engine boundary is being established.

## Risks / Trade-offs

- [Canvas and HUD can display divergent state] → Keep one simulation owner and derive Canvas and throttled HUD snapshots from it.
- [Background tabs can produce a large frame delta] → Bound elapsed time and reset the frame clock on visibility/focus transitions.
- [Pointer hit-testing can drift after resize or high-DPI scaling] → Share one explicit coordinate transform between Canvas rendering and pointer conversion.
- [The greenfield scaffold and core loop may exceed the two-day target] → Keep the first change limited to one weapon and one basic enemy archetype; move advanced content to the roadmap changes.
- [Web APIs are unavailable during server rendering] → Construct the runtime only at the client boundary and clean up all resources on unmount.

## Migration Plan

There is no existing application or persisted game data to migrate. Add the initial app scaffold and game modules in this change. Before the game uses persistent data in a later change, storage schemas and failure handling must be specified separately.

If the initial scaffold or runtime must be rolled back before it ships, revert only the files introduced by this change; no remote service or data migration needs a compensating action.

## Open Questions

- Exact weapon/enemy balance values are intentionally configuration defaults for the first playable loop and can be tuned through gameplay review without changing the architecture.
