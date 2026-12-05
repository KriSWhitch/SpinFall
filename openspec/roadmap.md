# SpinFall — OpenSpec Change Roadmap

This roadmap decomposes the product description into six sequential, independently reviewable changes. Later integration work may include explicitly scoped refinements to capabilities from its dependencies. It is a planning guide, not a set of pre-approved specifications: review each change’s proposal, scope, and acceptance criteria before starting it. Actual delivery depends on the work involved; the two-day MVP target does not guarantee a schedule or waive validation.

## Sequence

| # | Change | Depends on | Outcome boundary |
|---|---|---|---|
| 1 | `01-core-arena-and-revolver` | — | Playable client-side arena and core loop; Canvas field; stationary core with six slots; `A`/`D` rotation and `Q`/`E` quick turn; pause; visible sectors and hover highlighting; a simple starter weapon and initial enemy. |
| 2 | `02-weapons-and-enemy-roster` | 1 | Complete the Gatling, Scatter, Railgun, Tesla, and Amplifier pool; add Swarmer, Tank, Splitter, and Elite behaviors; define targeting, hit, and balance rules for these types. |
| 3 | `03-loadout-and-projectile-combat` | 2 | Add a 10-cell quickbar stash; equip and swap weapons; stack chips on weapons; edit loadouts while paused; resolve Gatling, Scatter, Railgun, and Tesla attacks through live collisions with damage on impact; provide a separate Settings panel with Restart. |
| 4 | `04-run-progression-and-reward-economy` | 2, 3 | Add run-scoped XP and level-up choices; enemy booster chests with rarity-based rewards; weapon rarity, levels, fusion and reforge; global perks; and inventory-aware reward offers. |
| 5 | `05-eclipse-boss-and-final-assault` | 2, 4 | Add the 5:00 Eclipse boss/obelisk encounter (1,140 HP per obelisk; 60-second breach) and limited visibility; use an 840-unit minimum arena, 80% ordinary-enemy speed, and spawn intervals of 2,500/700/375 ms at 0:00/5:00/10:00, followed by continuous 250 ms spawns from 10:00–11:00. Provide calibrated level-12 and level-21 test starts; stop spawning at 11:00 and win after clearing remaining enemies. Normal XP and chest drops continue through the assault and clear. |
| 6 | `06-menus-settings-audio-and-run-results` | 1, 2, 3, 4, 5 | Add a main menu and Ready-run flow, pause/options, transient run results, procedural SFX, and a locally persisted SFX volume setting; refine result/menu UX and tune the existing Eclipse, Phaser, and Bastion behavior plus base Scatter/Railgun balance and Phaser warning-range consistency. Preserve the 250 ms final assault. No difficulty selector, music, or persistent run records. |

## Boundaries and Dependency Management

- Each change has its own `proposal.md`, delta specifications, `design.md` when useful, and `tasks.md`. Keep a change within its stated outcome boundary; later integration changes may refine existing capabilities from their dependencies when that follow-up scope is explicitly recorded and tested.
- Change 1 may include the minimal HUD and UI transitions required to start, pause, and manually test the arena. Full menus, options, audio feedback, local SFX-volume persistence, and run results belong to change 6; change 6 does not add difficulty selection.
- Change 2 establishes the complete weapon and enemy types needed for meaningful loadouts and later progression.
- Change 3 builds on the item types established in change 2, adds run-scoped stash/loadout management, and updates weapon attacks to use moving collision-based impacts. Change 4 uses stash/loadout to place rewards.
- Change 3 permits inventory and equipment editing only while the simulation is paused; quick pause controls do not open a modal. Its Settings panel contains only a confirmed Restart action. Change 6 adds the main menu and Escape-driven Options, procedural SFX, SFX-volume persistence, and transient run results; reward/drop systems remain owned by change 4.
- Change 4 owns run-scoped XP, level-up and booster choices, reward rarity, weapon progression and reforge, and global perks. Restart returns to the loadout captured at run start and discards run-earned progression. It does not add between-run progression or the final assault; change 5 owns the timed Eclipse and assault, preserves normal XP and chest drops through the assault and clear, and stops new spawns at 11:00.
- Change 5 uses combat capabilities from change 2 and progression/boosters from change 4. Timed events must be testable without waiting five or ten real-time minutes.
- Change 6 integrates the game surfaces and persists only the SFX volume in `localStorage`; run results are transient. Its follow-up scope may refine the existing 5:00 spawn pacing, Phaser/Bastion behavior, Phaser warning-range display, and base Scatter/Railgun balance, but does not add enemy types or phases or change the 250 ms final assault. It must not move simulation state into React or introduce a server.
- If review reveals a different dependency, update the roadmap and affected change artifacts before implementation rather than expanding an active change without agreement.
