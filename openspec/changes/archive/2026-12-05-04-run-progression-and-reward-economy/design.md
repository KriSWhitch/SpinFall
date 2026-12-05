# Design

## Context

See `proposal.md` for motivation and scope. The engine already owns run time, enemies, reward-eligibility events, weapon instances, and the 10-cell stash / six-slot loadout. `GameUiBridge` publishes semantic events and throttled HUD snapshots; Canvas renders enemies and attacks but not pickups. The existing reward-eligibility contract reports ordinary and Elite defeats individually and reports a Splitter family once, after all three fragments are defeated.

The implementation must keep progression state in plain TypeScript, preserve the current client-only architecture, and avoid moving per-frame data into React. Balance values remain configurable and testable without browser APIs.

## Goals / Non-Goals

**Goals:**

- Make enemy defeats, XP, level-ups, chest drops, item choices, and run-only global perks one deterministic engine-owned progression flow.
- Keep weapon rarity and level independent while deriving all combat values from a single effective profile.
- Ensure full inventory still permits relevant direct-to-weapon rewards without silently losing items or bypassing the explicit fusion / reforge actions.
- Preserve the pre-run configured loadout on Restart while clearing all rewards and progression earned during the attempt.

**Non-Goals:**

- Between-run progression, accounts, remote services, or persistence of rewards.
- The 10:00–11:00 final assault, boss rewards, or final-assault XP cutoff; these remain in change 05.
- Choosing final numeric balance values before deterministic tests and timed playtests.

## Decisions

### Keep Progression and Reward State in the Engine

Extend run state with XP, level, global perks, collectible pickups, and pending reward choices. Consume the existing reward-eligibility events inside the engine rather than making enemy entities create rewards. An ordinary or Elite defeat creates one configured XP pickup and rolls that enemy's chest chance. A completed Splitter family creates one combined XP pickup and performs one chest roll.

Spawn pickups at the defeat location and move them toward the core during active simulation updates. Reaching the core collects a pickup. Pause naturally freezes pickup movement because the engine does not advance while the run is stopped. Keep pickup positions and collision state out of React; add their render data to the existing arena render snapshot.

### Use One Reward Catalog with Capacity-Aware Offers

Represent each choice as a typed weapon, chip, or global-perk reward. Generate three distinct options, independently rolling each option's rarity from the same configured distribution for level-ups and all chest sources. The enemy type changes the chance to create a chest, not the rarity distribution inside an offer.

Count both stash and equipped weapons when evaluating capacity. Prefer rewards that can be stored or applied. When storage is full, substitute direct-apply chip or same-type weapon-upgrade options that match an equipped weapon; selecting one requires the player to choose its target before committing. If no compatible equipped target exists, let the player replace one stash item with the selected reward or skip that reward and close the choice without changing the inventory. Apply global perks immediately outside the stash. Validate and commit each choice atomically so cancellation or an invalid target consumes nothing.

If one XP pickup crosses several level thresholds, enqueue one choice per level. Keep the simulation paused until the complete queue, including any collected chest choice, is resolved.

### Use a Curated, Rarity-Bounded Affix Catalog

Represent prefixes and suffixes as explicit typed data with stable identifiers, tiers, eligible reward categories, optional weapon-type restrictions, and configured effects. Use curated pools only; do not generate arbitrary names, effects, or combinations. Rarity configuration determines the affix capacity and eligible tier range for each reward category, while the shared injected random source makes rolls reproducible.

Generate affixes independently for each reward option after its rarity is rolled. Exclude duplicate affix groups and incompatible effects, and ensure the three complete item-plus-affix options are distinct. Keep initial capacities, tier values, and pools configurable for later balance tuning.

An affixed chip retains its complete identity when stashed or attached; chip stacks merge only when their base type and affix sets match. Applying a chip to an equipped weapon carries both its base effect and affixes. Global perks are stored as run-scoped instances with their own affixes rather than as counts alone, so their effects remain inspectable and reset together.

Fusion combines compatible affixes from both same-type weapons. For duplicate affixes, keep the higher tier; if the merged set exceeds the resulting rarity's capacity, keep higher tiers first, prefer affixes from the retained copy for equal-tier ties, then use stable affix identifiers as the final ordering. Reforge does not carry source-type affixes: it rolls a new compatible set for the selected output type using the inherited rarity. Directly applying a weapon reward uses the same fusion rules.

### Derive Combat Stats from Independent Rarity and Level Axes

Add rarity and level to each run-scoped weapon instance. Compute its base effective profile from weapon type, rarity, and level rather than storing copied derived stats. Use configurable per-type progression profiles: Common and Uncommon primarily improve numeric values; Rare and higher milestones can add bounded, curated mechanics such as additional projectiles/targets, pellets, pierces, Tesla jumps/range, or stronger Amplifier effects.

Compose modifiers in stages to preserve existing behavior:

1. Resolve the weapon's type, rarity, and level profile.
2. Apply the weapon's eligible affixes.
3. Apply attached chip effects and affixes using the existing stacking rules.
4. Apply adjacent Amplifier bonuses using the existing neighbor and diminishing-return rules.
5. Apply global perk effects and affixes as a separate configured layer.

Apply configured bounds to derived stats and discrete attack limits. Keep all added attacks on the existing core-center, collision-resolved path. Do not let a rarity milestone create damage outside the normal attack lifecycle.

### Make Fusion and Reforge Explicit, Atomic Loadout Actions

Fusion consumes two weapons of the same type. The player chooses which copy is retained; its level becomes the capped sum of both levels, and its rarity becomes the higher rarity. Recompute its effective profile after the operation.

For a quick fusion, selecting a stashed weapon and clicking an equipped weapon of the same type opens a confirmation that retains the equipped copy. Consume the stash copy only after confirmation; cancellation leaves both copies unchanged. Keep the forge interface available for choosing either source copy.

Reforge remains a separate player-invoked action. It consumes two same-type weapons and presents three distinct types other than the source type. The player selects the output type; the resulting weapon inherits the capped sum of levels and the higher rarity. Invalid sources and cancellation leave both inputs intact.

When a reward is applied directly to an equipped weapon, the UI must request a compatible target explicitly. This is a reward-delivery path, not an implicit automatic fusion or a replacement for the separate reforge flow.

### Queue Choices Without Losing the Prior Run Phase

When a choice opens during active play, pause through the normal run transition and remember that the run was active. Resolve queued choices in order, then resume automatically. If the run was already paused, leave it paused after the choices. This keeps the ordinary pause control non-modal and avoids unexpected resume behavior.

At the first run start, snapshot the configured loadout. A confirmed Restart restores that snapshot and clears XP, levels and rarities earned during the attempt, global perks, pickups, and pending choices. Loadout edits made before the first start are part of the snapshot; Restart cancellation changes nothing.

### Extend Existing UI Boundaries

Extend the throttled HUD snapshot with the current level and XP progress. Put the XP bar directly above the existing quickbar. Publish infrequent semantic events for level-up and chest choices; render moving pickups in Canvas. Add a core hover target whose information window lists active global perks. Keep all of these surfaces client-side and preserve the existing Canvas / React boundary.

### Tune Through Configuration and Deterministic Scenarios

Keep XP values by enemy/family, increasing XP thresholds, enemy-specific chest chances, the shared rarity distribution, weapon progression profiles, perk effects, and caps in typed configuration. Inject deterministic random sources for chest and rarity rolls. Validate that Elite chest chances exceed ordinary chances, rarity effects increase monotonically, and weapon profiles respect their configured caps.

Use seeded 10-minute scenarios and timed playtests to measure level-up cadence, chest frequency, rarity distribution, inventory pressure, damage output, and core survival at early, middle, and late run times. Keep exact numeric values out of the behavior contract until those checks establish a useful baseline.

## Risks / Trade-offs

- **Rare rewards and weapon milestones can compound with chips, Amplifiers, and global perks** → Preserve staged composition, configure caps, and test high-roll combinations as well as average runs.
- **Affix combinations can overwhelm balance or create invalid builds** → Use curated category/type pools, deterministic duplicate and capacity rules, final stat caps, and seeded reward tests.
- **High kill counts can create excessive pickup entities** → Keep pickup state lightweight and allow XP pickups to combine while preserving their total value.
- **A full stash can make ordinary item offers unusable** → Filter storage-only offers, use explicitly target-selected direct-apply upgrades when possible, and otherwise offer a confirmed stash replacement or explicit skip; never silently discard an item.
- **Restart semantics differ from the current preserve-current-loadout behavior** → Snapshot the pre-run loadout once and test both confirmed Restart and cancellation.
- **Three independent rarity rolls improve the chance of a high-tier option** → Calibrate the shared distribution against the probability of seeing at least one high-tier option in a three-choice offer.

## Migration Plan

No persisted inventory or progression data exists, so no storage migration is needed. The change updates the Settings Restart contract to restore the run-start loadout snapshot and discards attempt-earned progression.
