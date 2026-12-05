# Design

## Context

See `proposal.md` for the motivation and agreed product scope.

The `/` route currently renders `GameScreen` directly. `GameScreenContent` owns the arena session, ready/running/paused/ended presentation, loadout, and reward dialogs. `ArenaSession` publishes infrequent HUD snapshots and semantic events, including `run-won`, `run-defeated`, and reward-eligibility events. The loadout is run-scoped, and edits made before the first start are captured for restart.

The project requires simulation state to remain outside React frame state, browser APIs to initialize only on the client, and sound effects to use generated audio rather than external assets. The existing Options/Settings UI is a small in-arena panel; reward and forge dialogs are modal and already block access to Settings. The main-menu shell and card both use vertical auto-overflow without constraining horizontal overflow, which can expose a horizontal scrollbar. On phone widths, the shell currently has only 12 px of side padding. Result actions use a centered grid, so buttons retain their compact intrinsic widths.

## Goals / Non-Goals

**Goals:**

- Add explicit main-menu, Ready, active-run, Options, and result presentation states without moving simulation state into React.
- Preserve prepared loadout when navigating from Ready to the main menu.
- Return a complete, stable result summary from the engine at run end.
- Play procedural SFX and persist only the SFX volume preference.
- Keep pause controls, reward-choice pauses, and modal interactions predictable.
- Make the main menu fit common viewport sizes without horizontal overflow or persistent scrollbars, and improve mobile edge spacing.
- Make result outcomes and actions immediately legible and full-width.
- Make the existing 5:00 Eclipse less spawn-dense, make Bastion/Phaser balance match their intended roles, and improve base Scatter/Railgun effectiveness.

**Non-Goals:**

- Difficulty modes, persistent records, run history, or between-run progression.
- Music playback, external audio assets, or a server-side settings/records service.
- New enemy types, new event phases, or changes to the final-assault spawn interval and reward economy.

## Decisions

### Keep presentation flow at the application boundary

Represent menu, Ready, Options, and result transitions as infrequent UI state. Keep the existing arena session and loadout ownership in the game screen; report prepared-loadout changes to the screen coordinator so returning from Ready to the main menu does not discard them. Create a fresh Ready session for Replay, initialized from the run's captured starting loadout rather than from run-earned progression.

This keeps presentation changes out of the game engine and preserves the existing pre-run editing and restart contract. An alternative is to unmount the arena whenever the main menu is shown, but that loses its prepared loadout unless additional state is copied and restored.

### Separate Escape-driven Options from quick pause

Handle Escape as a UI navigation action: during active play it pauses the session and opens Options; from an in-run Options panel it resumes and closes; from main-menu Options it returns to the menu. Keep the Pause button and Space as quick pause/resume controls that do not open Options.

Give reward-choice and forge dialogs precedence over Options. While one is active, Escape must not stack another modal over it. Preserve the existing rule that reward choices pause the simulation and resolve before normal play resumes.

### Build results from an engine-owned final snapshot

Maintain the completed-defeat count in the arena session from its existing reward-eligibility events: count each ordinary eligible enemy once, and count a Splitter family once only when all three fragments are defeated. Do not count Splitter fragments separately. At victory or defeat, publish a final result payload containing outcome, elapsed game time, highest level, and this count instead of reconstructing it later from a potentially stale throttled HUD snapshot.

Keep the result payload in memory only. Replay creates a fresh Ready session using the captured run-start loadout; returning to the main menu drops the displayed result.

### Isolate procedural audio from React rendering

Add a client-side audio adapter at the application boundary. Initialize browser audio lazily after a user gesture, synthesize short SFX without external assets, and send audio cues directly to the adapter rather than converting firing or impact events into React state updates. The SFX volume control updates the output gain immediately.

Persist only the numeric SFX volume in `localStorage`. Read and write storage only on the client; use 100% when there is no valid value or storage is unavailable. Do not add music or persist a completed run.

### Use shared, responsive overlay styling

Reuse the existing dark background, restrained cyan accents, geometric treatment, and translucent overlay surfaces. Keep the main menu free of horizontal overflow and visible scrollbars whenever its content fits. Use 24-32 px phone side insets and scale the title responsively; if an unusually short viewport makes vertical overflow unavoidable, keep the content reachable and use a restrained scrollbar matching the interface. Maintain semantic button labels, visible keyboard focus, and modal semantics for dialog overlays.

### Make result outcomes and actions explicit

Use `Victory` or `Defeat` as the result heading. Use full-width `Restart` and `Return to Menu` actions; preserve the existing navigation destination for each game mode, including the Test Arena scenario menu.

### Tune existing encounter behaviors within their current phases

During the 5:00 Eclipse, multiply the scheduled spawn interval by 1.30. Apply this only while the Eclipse is active; preserve the final-assault override at 250 ms.

Keep Bastion's overall 4,000 ms cycle and damage reduction unchanged while extending its shielded phase from 1,250 ms to 2,500 ms. Its vulnerable phase is consequently 1,500 ms.

Make Phaser's configured walking speed 14 px/s and teleport cooldown 2,000 ms. Preserve the 400 ms warning and 180 px maximum range, and center the existing 60-degree warning/landing sector on the direction toward the core. Continue selecting a random legal landing point within that sector and keep Phaser vulnerable to attacks.

### Balance base Scatter and Railgun profiles

Set Scatter's base volley to 12 pellets at 5 damage per pellet. Preserve its current 6% damage growth per level and its Rare/Epic milestones of two additional pellets each. The wider fan remains its defining trade-off: at long range, individual pellet paths may miss a target even though the theoretical close-range volley rises from 32 to 60 damage.

Set Railgun's base damage to 40 while preserving its 1,200 ms interval, three-hit limit, 70% damage retention, and current progression. A base 120-HP Tank then requires exactly three direct Railgun hits. This is a 66.7% base-damage increase, so focused balance validation must include elites and Eclipse obelisks as well as Tanks.

### Match Phaser warning extent to teleport displacement

Keep the configured 180 px maximum distance and 0.6 arena-radius cap. Compute one effective maximum displacement from those limits and use it for both legal landing generation and the visible warning sector's radial extent. This replaces the current unrelated render radius, which is four Phaser body radii (40 px for the configured Phaser) or a 36 px minimum, while the legal teleport may travel up to 180 px. Retain the 60-degree sector and 400 ms warning.

### Align roadmap and product context

Keep Change 6 as `06-menus-settings-audio-and-run-results` and extend its existing scope to cover base Scatter/Railgun balance and Phaser warning-range consistency. Keep the planned difficulty selector and persistent records out of scope. Update the roadmap and product context to reflect the expanded balance scope alongside the main-menu flow, procedural SFX, persisted SFX volume, and transient run results.

## Risks / Trade-offs

- **Audio may initialize before browser permission/user gesture is available** → create or resume the audio context only from a user gesture and keep gameplay functional if audio is unavailable.
- **Local storage may be disabled or contain malformed data** → validate the volume range and use the specified default without blocking the game.
- **Modal keyboard handling may conflict with reward choices** → centralize Escape precedence and test reward, forge, Options, and quick-pause states separately.
- **A throttled HUD snapshot may lag at the instant a run ends** → include the final time, level, and defeat count in the semantic result payload.
- **Returning to the main menu could discard Ready loadout edits** → retain the prepared loadout in the screen coordinator and test the round trip.
- **Responsive sizing could reintroduce horizontal overflow** → test narrow and wide viewports, including a narrow phone, and keep the title inside the menu card.
- **Base weapon buffs may overcorrect combat balance** → verify Scatter damage distribution across its fan and compare Railgun time-to-kill against Tanks, Elites, and Eclipse obelisks.
- **Phaser warning visuals could drift from landing rules** → derive the displayed sector extent and legal teleport limit from the same effective maximum-displacement calculation.
- **Forward Phaser sectors can include illegal landing points near the core** → retain legal-position checks and verify repeated teleports at representative arena positions.

## Migration Plan

No persisted data migration is needed. The game has no existing local settings or run records. Introduce a namespaced SFX-volume preference and use the default for absent, invalid, or unavailable storage.
