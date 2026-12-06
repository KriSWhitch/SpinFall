# Proposal

## Why

Change 07 is marked complete, but integration review has exposed gaps in arena readability, audio playback, and module boundaries. Idle weapon hardware is drawn over enemies, renderer tests do not verify overlap readability, weapon firing uses one generic cue without an application-level audio activation gesture, and several core modules and colocated tests remain difficult to navigate. This follow-up closes those gaps while preserving the game rules and the standard Next.js development workflow.

The implementation also needs two focused experience refinements: Tesla and Scatter firing cues should better communicate their attack identities, and players should be able to inspect the effective details of stashed weapons and chips without equipping them.

## What Changes

- Continue the refactor with dedicated modules for classes, types and interfaces, constants, and standalone helpers; keep class methods with their class and do not split individual methods into files.
- Move tests out of `src/` into a separate `tests/` tree that mirrors feature and domain ownership.
- Migrate component-owned styling from `globals.css` to colocated Tailwind utilities. Keep global CSS for reset, theme tokens, and genuinely global behavior; allow component-scoped CSS for complex effects where utilities would reduce clarity.
- Keep idle weapon hardware and aiming sectors behind enemies and other active combat information; bring the hovered weapon into clear foreground emphasis without changing targeting or hit-testing.
- Increase the arena hovered-weapon readout's visual scale so its details remain legible at desktop and narrow viewport sizes.
- Activate procedural SFX from a direct user gesture and give Gatling, Scatter, Railgun, and Tesla distinct firing sounds; preserve volume behavior and the no-external-audio-assets constraint. Amplifier remains non-attacking and silent.
- Refine Tesla's procedural cue to evoke electrical lightning and Scatter's cue to evoke a short, punchy shotgun blast.
- Show accessible hover/focus details for occupied stash cells: effective weapon characteristics, or chip stack count and effects.
- Verify the app through one clean Next.js dev server. `npm run dev` continues to print its URL without automatically opening a browser tab.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `revolver-combat`: Make idle-versus-hover rendering preserve enemy readability when tower hardware or sectors overlap the arena scene.
- `audio-feedback`: Ensure browser audio activation works after user input and attacking weapon types have distinct procedural firing cues.
- `loadout-management`: Provide accessible inspection details for weapons and chips in the stash.

## Impact

- Affects the arena renderer, weapon attack/audio event boundary, browser-facing audio lifecycle, stash item presentation, feature/domain module layout, and test file organization.
- Adds no gameplay rules, dependencies, external assets, backend services, or automatic browser-launch behavior.
