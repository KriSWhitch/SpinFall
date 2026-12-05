# Design

## Context

See `proposal.md` for motivation and scope. The current `ArenaSession` creates an immutable six-slot weapon array; weapon systems apply damage during their update and return render paths. Canvas animates those paths independently for a short duration. `GameLoop` continues rendering while paused but advances neither game time nor simulation. The arena currently uses a pause overlay, and Canvas pointer handling only supports hover inspection.

The implementation must keep simulation and item rules in plain TypeScript, preserve the fixed core-center attack origin, avoid per-frame React state, and remain client-only. The main specs currently make weapon effects presentation-only, so this change explicitly revises that combat contract.

## Goals / Non-Goals

**Goals:**

- Provide a run-scoped 10-cell quickbar stash and editable six-slot weapon loadout.
- Keep weapons and attached chip stacks as distinct item instances; identical chips stack in the stash and on a weapon.
- Allow inventory editing only while ready or paused, with the arena visible and game time frozen.
- Resolve Gatling, Scatter, Railgun, and Tesla damage through moving attacks and live collision.
- Keep launched attacks alive independently of the weapon that created them.
- Provide a separate Settings panel with a confirmed Restart action, without opening it when the player pauses.

**Non-Goals:**

- XP, item drops, booster choices, inventory persistence, or a full settings menu.
- New enemy types, attack effects unrelated to collision, or a general-purpose modifier scripting system.
- Editing equipment while simulation time is advancing.

## Decisions

### Keep inventory and combat state in the engine

Represent the stash and six equipped weapon instances in a plain TypeScript loadout model. A weapon instance owns its attached chip counts, so moving it between slots cannot detach its upgrades. Stash cells hold either one weapon instance or a stack of one chip type; weapons do not stack. Applying a selected chip consumes one from the stash stack and increments the matching chip count on the selected attacking weapon.

The initial chip set contains configurable damage and attack-speed upgrades. Their bonuses add per attached chip and are applied when deriving an effective weapon configuration. The first implementation has no per-weapon chip cap; the finite test inventory is sufficient for exercising stacks, while later reward and balance work can define limits. The passive Amplifier does not accept direct damage or attack-speed chips.

Normal runs retain the single Gatling starter and begin with an empty stash. Test Arena retains its existing full weapon preset and supplies at least two copies of each initial chip type. Inventory is run-scoped and is not read from or written to persistent storage.

### Keep the quickbar outside Canvas and make editing transactional

Render the ten cells in a dedicated HUD row above or below the Canvas, never over the arena. Map `1`–`9` to cells one through nine and `0` to cell ten. Pointer selection and drag-and-drop use the same item operations as keyboard selection followed by a Canvas slot click. Dropping a weapon on an occupied slot swaps the two weapons; invalid operations leave the original state unchanged. A selected chip applies one unit per successful action.

Only allow item moves and chip application while the run is ready or paused. Keep the cells visible during active play, but reject equipment changes until simulation time is stopped. While dragging a weapon over a slot, preview its effective sector and range at that slot without committing the move. Preview and attack origins remain at the core center.

Use a full-viewport layout with a compact header, flexible Canvas region, and quickbar footer, without an enclosing decorative panel. At narrow widths, arrange the quickbar as five columns by two rows with equal fixed row heights; chip counts must not stretch either row.

Keep selection and pointer interaction state as infrequent UI state. Send completed loadout operations to the engine and publish updated semantic loadout/readout snapshots; do not mirror frames, projectile coordinates, or enemy positions into React state.

### Preserve Arena Proportions Across Viewports

Use 600 logical units as the reference size for canvases smaller than that dimension. Derive a uniform scale from the smaller CSS canvas dimension, render the world with that scale, and pass the correspondingly expanded logical viewport dimensions to simulation. Convert pointer coordinates through the inverse mapping before hit-testing. Use the same logical coordinates for the core, slots, weapon sectors and ranges, enemies, and attacks so their relative sizes and gameplay ranges remain consistent across viewport sizes. Do not independently resize enemies, alter movement speed, or otherwise rebalance combat based on screen size. Larger canvases use their CSS dimensions without scaling the world up.

### Separate pause, Settings, and restart flows

Keep pause as a direct `RunState` transition: it freezes timers, enemies, weapons, and moving attacks without opening a modal. The paused arena and quickbar remain available for editing. A separate Settings control opens a small panel containing Restart only; opening it during active play pauses first. Closing the panel leaves the run paused.

Restart requires explicit confirmation. On confirmation, reset run time, core health, enemies, attack cooldowns, and in-flight attacks, then start a fresh run while retaining the current stash and loadout. This extends restart from the current defeat-only behavior. Do not persist settings or inventory in this change.

### Simulate attacks independently from equipped weapons

Refactor firing systems to emit attack launches rather than apply damage immediately. Store each launched attack as engine-owned transient state containing its attack type, movement/trajectory data, remaining range or chain state, and collision progress. Update and resolve these attacks independently of the weapon systems, so removing or swapping a weapon cannot cancel an attack already launched. Clear active attacks only on collision, configured travel termination, or run restart.

Use configurable travel speeds and continuous/swept collision checks against moving enemy bounds to avoid fast attacks passing through targets between frames. Capture enemy positions around each movement update and resolve collision events in deterministic travel order; use a stable enemy ordering to break exact ties. Damage, deaths, splitter fragments, and reward-eligibility events occur only after a collision. When paused, neither attack positions nor collision results advance.

Preserve each weapon's existing targeting and balance rules while making trajectories gameplay-active:

- Gatling aims along its selected target's direction at launch; the projectile hits the first enemy it collides with.
- Scatter launches all configured pellets simultaneously; each pellet independently stops at its first collision, and multiple pellets may hit one enemy.
- Railgun aims using its existing threat priority, then advances a beam front along that shot line. It applies configured piercing limits and damage falloff as the front collides with enemies.
- Tesla resolves an initial target and advances chain links in order. Each link resolves its collision before selecting the next unhit target within jump distance, preserving the configured jump limit and damage falloff.

Keep visual rendering derived from the same attack state used for collision, so the visible head/beam/link and damage timing stay aligned. Use the existing presentation-only path only as a rendering view of the active attack, not as the source of combat resolution.

### Keep restart and item operations deterministic

Implement stash moves, swaps, chip application, and restart as validated state transitions. A failed operation must not partially move an item or consume a chip. Resolve simultaneous attack collisions in a stable order so tests and runs produce reproducible outcomes.

## Risks / Trade-offs

- **[Delayed damage changes combat balance and core damage outcomes]** → Keep weapon targeting, piercing, chain limits, and falloff configurable; add deterministic tests for both impacts and missed shots.
- **[Fast attacks can tunnel through enemies between frames]** → Use swept collision against both attack and enemy movement rather than testing only end-of-frame positions.
- **[A weapon may be removed while its attacks remain active]** → Store launched attacks outside weapon instances and test unequip, swap, pause/resume, and restart cases.
- **[Quickbar input may conflict with controls or focused fields]** → Reserve `1`–`9`/`0` for the quickbar only when the game surface has focus and ignore number shortcuts in editable controls.
- **[Paused Canvas interaction adds input paths]** → Reuse the Canvas slot geometry for hover, click, and drag targets; test pointer operations while paused and ready.
- **[Uncapped chip stacking can become unbalanced when rewards are added]** → Keep the initial inventory finite and defer stack limits to the reward/balance change that introduces chip acquisition.

## Migration Plan

No persisted data migration is required because the inventory and loadout are run-scoped. Replace immediate damage resolution and render-only attacks together; do not run both paths concurrently, which would double-apply damage. Retain the current normal and Test Arena presets as the initial loadout sources.

## Open Questions

Exact chip bonuses and per-weapon travel speeds are balance values and can be tuned in configuration during implementation without changing the user-facing contracts.
