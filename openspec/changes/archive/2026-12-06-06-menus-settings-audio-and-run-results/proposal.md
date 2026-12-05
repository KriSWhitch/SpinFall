# Proposal

## Why

SpinFall now has a main menu, pause options, transient run results, and procedural sound feedback. Follow-up polish is needed to remove unwanted menu scrollbars, improve result actions, tune the existing 5:00 encounter and elite behaviors, correct the base balance of Scatter and Railgun, and align Phaser's visible teleport warning with its actual movement limit without adding new combat systems.

## What Changes

- Add a styled main menu with a New Run action that opens the existing Ready arena, preserving pre-run loadout editing and allowing return to the menu without losing those edits. Do not add difficulty selection.
- Replace the small in-arena Settings panel with a consistent Options overlay available from the main menu and from `Escape` during a run. `Escape` pauses and opens Options; pressing it again closes Options and resumes. Keep the Pause button and `Space` as quick pause/resume controls without opening Options. Keep Restart confirmation and prevent Options from stacking over reward or forge dialogs.
- Arrange pause options vertically: Continue, confirmed Restart, frozen run time, and an SFX volume slider.
- Add procedural sound effects without music. Persist only the SFX volume setting in `localStorage`.
- Show a post-run result with outcome, elapsed time, reached level, and the number of eligible enemies or fully cleared Splitter families. Use `Victory`/`Defeat` headings and full-width `Restart`/`Return to Menu` actions. Keep the result transient: do not persist or expose it from the main menu.
- Keep the main menu free of horizontal overflow and visible scrollbars when its content fits. Increase phone side insets to 24-32 px; allow only necessary vertical overflow on unusually short viewports, with restrained themed scrollbar styling.
- Reduce scheduled enemy spawning during the 5:00 Eclipse with a 1.30 interval multiplier while preserving the 250 ms final-assault interval.
- Extend the existing Bastion shield phase to 2,500 ms within its 4,000 ms cycle. Make Phaser rely on frequent forward teleports: 14 px/s walking speed, a 2,000 ms cooldown, a 400 ms warning, a 60-degree sector aimed toward the core, and the existing 180 px maximum range. Make the visible warning sector extend to the same effective maximum displacement used by legal teleport placement.
- Set base Scatter to 12 pellets per volley at 5 damage per pellet while retaining its current level scaling and rarity milestones. Set base Railgun damage to 40 so an unmodified 120-HP Tank is defeated in three direct hits.
- Update the Change 6 roadmap title and scope to reflect menus, settings, audio, and run results; remove difficulty selection and persistent run records from its planned outcome.

## Capabilities

### New Capabilities

- `audio-feedback`: Procedural gameplay sound effects and a locally persisted SFX volume setting.
- `run-results`: Transient post-run summaries and result actions.

### Modified Capabilities

- `arena-runtime`: Add the main-menu/Ready flow, ESC-driven pause Options behavior, menu navigation, and result actions while preserving existing quick-pause and reward-choice behavior.
- `enemy-roster`: Tune the existing Phaser and Bastion behaviors without adding enemy types or abilities.
- `weapon-combat`: Tune the base Scatter and Railgun damage profiles without changing their attack patterns or progression milestones.

## Impact

- Affects the app entry point, `GameScreen`, arena session/result data, base weapon and enemy/event balance configuration, Phaser warning rendering, Canvas-adjacent browser audio integration, and global responsive styling.
- Adds typed run-result statistics and a client-only Web Audio effects boundary that does not import browser APIs during server rendering.
- Requires focused lifecycle, result-statistics, persistence, audio-control, encounter-balance, and responsive UI tests.
- Updates `openspec/roadmap.md` and the directly related product context to remove the superseded difficulty and persistent-record assumptions.
