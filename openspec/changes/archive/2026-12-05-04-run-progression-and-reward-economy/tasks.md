# Tasks

## 1. Progression Configuration and Run-Scoped State

- [x] 1.1 Add typed, configurable XP thresholds, enemy and Splitter-family XP values, enemy chest chances, shared rarity weights, weapon progression profiles, global perk effects, affix catalogs/pools/tiers/capacities, and stat caps; inject deterministic randomness and verify configuration coverage, affix eligibility, and Elite-versus-ordinary drop constraints with focused config tests.
- [x] 1.2 Extend weapon/chip instances and run state with rarity, level, affixes, XP, affixed perk instances, and the first-start loadout snapshot; verify initial values, pre-run loadout capture, and snapshot restoration with loadout and run-state tests.

## 2. Weapon Progression and Loadout Operations

- [x] 2.1 Derive effective weapon profiles from type, rarity, and level, then apply weapon affixes, affixed chips, Amplifiers, and affixed global perks in separate bounded stages; verify deterministic profiles, existing modifier stacking, and configured caps with focused combat tests.
- [x] 2.2 Implement configured Rare+ weapon milestones through existing attack and collision paths, including rarity, level, milestone, and active-affix readouts; verify per-weapon limits, core-center origins, and collision behavior with combat tests.
- [x] 2.3 Implement atomic duplicate fusion, reforge, and target-selected direct-apply operations with the configured affix merge, deduplication, capacity, and reroll rules; verify level caps, higher-rarity retention, distinct reforge options, and unchanged inputs after invalid or cancelled operations with loadout tests.

## 3. XP, Pickups, and Reward Economy

- [x] 3.1 Create core-attracted XP and booster-chest pickups from existing enemy reward eligibility, combining Splitter-family XP and chest rolls into one event; verify pickup movement, pause behavior, collection, and exactly-once Splitter rewards with deterministic engine tests.
- [x] 3.2 Add XP accumulation, rising level thresholds, multi-level advancement, and queued level-up choices; verify exact thresholds, one choice per gained level, and no duplicate XP collection with focused progression tests.
- [x] 3.3 Implement enemy-specific chest rolls and three-option reward generation with independent rarity and compatible affix rolls from shared configured distributions; verify Elite drop ordering, non-guaranteed drops, distinct complete options, and repeatable seeded outcomes with reward tests.
- [x] 3.4 Enforce capacity-aware offers and atomic reward resolution, including compatible equipped-weapon targets, preservation of affix effects, confirmed stash-item replacement, and explicit skip without inventory changes; verify weapon, chip, and affixed global-perk choices plus invalid-target and cancellation cases with loadout and reward tests.

## 4. Arena UI and Run Lifecycle

- [x] 4.1 Extend the throttled HUD snapshot with level and XP progress, place the XP bar above the quickbar, render pickups in Canvas, and expose active global perks and affixes on core hover; verify render data with engine tests and confirm layout and hover behavior in the browser at wide and narrow viewports.
- [x] 4.2 Add level-up and booster choice UI that displays reward affixes and supports queued choices, direct-apply target selection, stash replacement, or skip; verify each choice commits once and invalid or cancelled actions preserve inventory through focused tests and a browser flow.
- [x] 4.3 Coordinate choice pauses with the prior run phase and restore the first-start loadout on confirmed Restart while preserving state on cancellation; verify queued-choice auto-resume, pre-existing pause, full XP/perk/affix reset, and restart cancellation with arena-session tests.
- [x] 4.4 Expose duplicate fusion and reforge through the ready/paused loadout UI, including source selection, retained-copy selection for fusion, and three distinct reforge outcomes; verify operations, cancellation, and invalid sources through session tests and a browser flow.
- [x] 4.5 Add quick fusion from a selected stash weapon onto a same-type equipped weapon, with explicit confirmation that retains the equipped copy; verify confirm, cancel, and incompatible-target behavior through session tests and a browser flow.

## 5. Balance and Integration Verification

- [x] 5.1 Tune configurable progression, rarity, and affix values against seeded early-, mid-, and late-run scenarios; verify level cadence, chest/rarity/affix distributions, inventory pressure, weapon caps, and bounded combat output with deterministic tests.
- [x] 5.2 Run the complete test suite, lint, production build, and strict OpenSpec validation; complete a browser playthrough covering XP collection, affixed chest and level-up rewards, full-inventory resolution, pause/resume, and Restart, and resolve any failures before marking the change complete.
  - Automated tests, lint, type-check, production build, and strict OpenSpec validation passed.
  - Browser-verified: XP collection, affixed level-up and booster rewards, reward claim and resume, manual pause/resume, confirmed Restart, and Restart cancellation.
  - Test Arena now starts with all 10 stash cells occupied, compatible direct-apply targets, and no equipped Tesla so both direct application and replacement can be exercised.
  - Manual browser verification required before completion: in `/test-arena`, resolve a compatible reward by direct application; resolve a reward without a compatible target by explicitly replacing a stash cell or skipping; verify invalid/cancelled resolution does not consume the reward or mutate the stash.
