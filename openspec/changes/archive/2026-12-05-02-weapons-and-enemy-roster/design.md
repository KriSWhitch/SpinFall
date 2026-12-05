# Design

## Context

See `proposal.md` for the motivation and scope. The current runtime owns a `Swarmer[]`, a single `EnemySpawner`, and a `GatlingCombatSystem` in `ArenaSession`. Combat configuration is typed but currently contains only the starter Gatling and Swarmer. Canvas render state does not identify enemy types.

The project requires simulation rules to remain in framework-independent TypeScript, balance parameters to be configurable, and game state to stay outside React's per-frame state.

## Goals / Non-Goals

**Goals:**

- Support the five weapon types and four enemy families, including three Elite variants, through testable simulation contracts.
- Provide a separate Test Arena run that exposes every weapon and enemy type immediately without changing the normal run.
- Preserve the existing Gatling/Swarmer behavior while making type-specific rules explicit.
- Keep balance parameters independent from combat and rendering logic.
- Support future upgrades to Tesla chain parameters and Amplifier bonuses without implementing progression in this change.

**Non-Goals:**

- Implement stash, loadout, weapon swapping, chips, XP, booster drops, or player-facing upgrade selection.
- Implement player-configurable weapon loadouts or persistent test configuration; Test Arena uses one fixed preset.
- Implement the 5:00 boss/Eclipse event or the 10:00 final assault.
- Finalize numeric balance before the new behaviors can be tested and playtested.
- Add React or browser dependencies to the simulation.

## Decisions

### Keep shared contracts and type-specific behavior separate

Use explicit weapon and enemy types with shared data needed by the arena, and keep each archetype's targeting, attack, movement, or special behavior independently testable. This extends the current single-Gatling/single-Swarmer model without forcing all types into identical rules.

Alternatives considered:

- Continue adding Gatling-specific branches to `ArenaSession`: minimal initially, but makes every new type expand the same orchestration code.
- Use one generic formula for every type: simpler configuration, but cannot express Scatter spread, Railgun piercing, Tesla chaining, or enemy-specific behavior.

### Keep balance parameters in game configuration

Store base statistics and behavior limits with the existing game configuration rather than embedding balance values in rendering or UI code. Keep upgradeable values such as Tesla's maximum jumps and jump distance independently adjustable; progression effects themselves remain out of scope.

Alternatives considered:

- Hard-code values in combat systems: easy to start, but makes balancing and isolated tests harder.
- Add a generic modifier framework now: unnecessary before the roster and later progression requirements are settled.

### Separate Test Arena from the normal run

Expose a separate Test Arena entry point from the ready screen. Starting it creates a test-configured arena session with Gatling, Amplifier, Scatter, Railgun, and Tesla in distinct slots, and makes Swarmer, Tank, Splitter, Conductor, Phaser, and Bastion eligible from the start. Use the existing spawn selection and pressure behavior without forcing an initial lineup; the test mode bypasses only progressive enemy-type unlock timing. Starting or restarting a normal run continues to use its existing Gatling-only setup and progressive spawn schedule.

Alternatives considered:

- Replace the normal starting loadout with the full weapon roster: makes ordinary playtesting unrepresentative and conflicts with keeping this test setup separate.
- Force one of every enemy to spawn immediately: makes the roster visible at once but does not match the requested pool-only test case.
- Add a configurable loadout editor: expands the work into player-facing loadout management rather than a focused test entry point.

### Extend the existing slot hover readout

Extend the Canvas readout already shown at the upper-left when a slot is hovered; do not add a separate tooltip panel. Supply it with the occupied slot's weapon identity and effective configuration from the arena session so the displayed values match combat, including adjacent Amplifier effects. Hover detection SHALL include every occupied slot, including Amplifier slots that do not have an attack sector.

Show the weapon name, effective damage, and effective attack interval. Describe multi-hit damage in weapon terms: damage per pellet and pellet count for Scatter, and per-hit damage with the configured hit or jump limit for Railgun and Tesla. For Amplifier, show its passive damage and attack-speed bonuses instead of direct damage or an attack interval. Do not display DPS.

Alternatives considered:

- Add a separate DOM tooltip: duplicates the existing Canvas hover readout and splits slot feedback across two surfaces.
- Reconstruct statistics from weapon names in the UI: risks showing values different from those used by combat, especially when Amplifier modifies a neighboring weapon.

### Render weapon attacks as transient Canvas effects

Combat remains authoritative for target selection and damage. When an attack resolves, publish a typed, short-lived render effect containing the weapon type, slot index as metadata, the fixed core-center origin, and the actual resolved projectile paths or ordered hit points. The radial slot cells identify installed equipment; they are not physical turret locations and never determine an attack's visual origin. Future slot interactions such as dragging upgrades must not move that origin. The Canvas animates and removes the effect after its presentation lifetime; it does not delay or alter combat.

Use weapon-specific shapes: Gatling emits bullet/tracer streaks from the core center toward each selected target; Scatter emits all pellet streaks simultaneously from the core center along their distinct configured paths, stopping at their first hit or maximum range; Railgun draws one bright, strong beam from the core center along its piercing shot line; Tesla draws a bolt from the core center to its first target followed by lightning segments between chained targets in hit order. Do not draw separate generic hit or defeat indicators; only these weapon-specific effects communicate attacks. Keep effects geometrical and readable over the arena.

Render Amplifier as an energized occupied slot with its own glyph or glow. It remains absent from attack sectors and creates no attack effect. Keep effect state in the engine/render snapshot rather than React per-frame state; use no external assets.

Alternatives considered:

- Draw a static flash at the target: does not communicate projectile travel or Scatter's fan.
- Reconstruct effects from current targets during rendering: can diverge from the actual shot and Tesla chain order.

### Resolve Amplifier adjacency on the six-slot ring

An Amplifier occupies a slot, does not attack, and supports the two adjacent attacking weapons. Adjacency wraps around at the ring boundary. Its independently configured damage and attack-speed bonuses both apply. If two Amplifiers support one weapon, sum their bonuses per stat and reduce the total by 10% for each source after the first. Amplifiers do not relay or recursively increase another Amplifier's output.

Alternatives considered:

- Support only one neighbor: inconsistent with the agreed two-neighbor role.
- Support every slot: removes the positional trade-off and exceeds the agreed behavior.

### Bound Tesla chains independently of its firing sector

Validate Tesla's initial target by its sector and range, choosing the nearest eligible enemy. Each later jump chooses the nearest unhit enemy within the configured jump distance; later targets may lie outside the sector. Stop after a configured maximum number of jumps and apply the configured damage falloff per hop. Use an initial test profile of 12 damage, an 850 ms interval, a 60-degree sector, 260 px range, two jumps, 90 px per jump, and 60% damage retention per hop. These values are tunable balance hypotheses, not final balance requirements. Keep upgrade ceilings out of this change because player-facing progression is handled later.

Alternatives considered:

- Require every chain target to remain in the sector: simpler, but weakens the agreed chain identity.
- Allow an unlimited chain: unpredictable power and difficult-to-bound balance.
- Choose arbitrary chain targets: less predictable and less consistent with the agreed nearest-target policy.

### Apply Amplifier bonuses independently

Amplifier occupies a slot, does not attack, and increases both damage and attack speed for the two neighboring attacking weapons. Each Amplifier's damage and attack-speed bonuses are independently configurable so future upgrades can specialize them; when two Amplifiers support one weapon, both sources apply. Sum each stat's source bonuses, then reduce the combined bonus by 10% for every source after the first. With two sources, a combined +40% bonus becomes +36%. Use +10% damage and +10% attack speed per Amplifier as the initial test profile; these values remain tunable. Amplifiers do not relay or recursively increase another Amplifier's output.

Alternatives considered:

- Apply only one adjacent Amplifier: would make the second source ineffective and contradict the agreed stacking behavior.
- Multiply the source bonuses: produces a stronger compounding effect than the agreed additive model.
- Hard-code one universal bonus: would prevent different Amplifiers or upgrades from prioritizing different stats.

### Use a simultaneous spread for Scatter

Scatter fires a volley of pellets at once along a wide fan. Each pellet damages only the first enemy intersecting its path and does not pierce; at close range several trajectories may hit one enemy, while the fan naturally spreads farther apart at longer distances. This leaves multi-target piercing to Railgun. Use the following initial tuning hypothesis: eight pellets, 4 damage per pellet, a 90-degree fan, 180 px range, and a 700 ms interval. Pellet count remains configurable for later progression; this change does not implement upgrades.

Alternatives considered:

- Apply one area-damage event to every enemy in the cone: easier to resolve, but removes the close-range pellet concentration that defines the weapon.
- Cap hits per enemy: makes damage more predictable, but conflicts with the intended close-range burst.

### Prioritize threats for Railgun

Railgun fires a high-damage narrow shot through up to three enemies. It selects a valid target in its sector and range using the priority Elite, Tank, Splitter, then Swarmer; ties within a type choose the nearest. The shot follows a line toward that target and can hit other enemies along that line. Initial tuning hypothesis: 24 damage, 1,200 ms interval, 330 px range, 24-degree sector, and 70% damage retention per subsequent hit.

Alternatives considered:

- Always target the nearest enemy: simpler, but can leave high-threat enemies behind weaker targets.
- Fire only at one target: easier to balance, but loses the intended piercing identity.

### Keep Tank durable without hidden armor

Tank is slower, has high health and core damage, and has no separate damage-reduction rule. This makes its durability understandable and keeps every weapon able to damage it normally.

Alternatives considered:

- Add armor or a damage threshold: creates extra weapon-specific exceptions before the basic roster is established.

### Limit Splitter division to one generation

When defeated, Splitter creates three weaker, faster fragments that cannot split again. Start with the fragments' combined health near 75% of the parent's as a balance hypothesis, so the mechanic adds target count and urgency without tripling the remaining health budget.

Alternatives considered:

- Let fragments split recursively: can cause runaway enemy counts and unpredictable frame load.
- Spawn two fragments: safer, but does not match the agreed three-way split.

### Introduce roster types progressively

Make each type available in stages, then select from the unlocked pool. The initial availability hypothesis is Swarmer at 0:00, Tank at 0:45, Splitter at 1:30, Conductor at 2:30, Phaser at 3:15, and Bastion at 4:00. This makes the complete roster available by 5:00. Continue increasing normal enemy pressure through 10:00; the 5:00 boss/Eclipse event and the final assault remain owned by later changes.

Elite spawn weight increases with run time and is adjusted smoothly downward as active Elite count or overall arena enemy density grows. Keep the base weights and density response configurable; exact values are for balance testing. Do not use a hard active-Elite cap or a fixed cooldown. Each Elite variant remains less likely to spawn than each ordinary enemy type.

Alternatives considered:

- Make every type available from the start: reduces the learning curve and makes early-run balance harder.
- Add a hard Elite cap or cooldown: conflicts with the agreed ability for Elites to stack as the run becomes more difficult.

### Model Elite as a rare family of three variants

Treat Elite as the rarest base enemy family with three distinct variants: Conductor, Phaser, and Bastion. Conductor is more durable than Tank and moves faster than Tank but slower than Swarmer and Splitter; it accelerates nearby enemies. Phaser teleports over a long distance after a 400 ms warning that reveals direction but not the exact landing point. Its health is above regular enemies but below Tank, and its strength comes from speed and relocation. Bastion uses a periodic shield with vulnerable windows.

Initial tuning hypotheses:

- Aura variant: 20% movement-speed bonus within a 120 px radius; it does not buff itself, and overlapping auras do not stack.
- Teleport variant: move up to 60% of the arena radius, capped at 180 px, on an approximately 4,500 ms cooldown. It must not land outside the arena or inside the core, remains vulnerable during the wind-up, and receives no post-teleport invulnerability. Its base movement speed is approximately 70 px/s, with health above regular enemies but below Tank.
- Shield variant: Tank-like base movement and high health; while its shield is active, it and other enemies within a 90 px radius receive 90% less damage. The shield is active for approximately 1,250 ms in a 4,000 ms cycle. Only the carrier slows to 10% of its base movement speed during that phase; other protected enemies keep their movement speed. Overlapping shields do not stack.

These values are starting points for balance tests, not final balance requirements. Phaser selects a random legal landing point within the warned direction sector; the sector width is configurable and the exact point is not revealed.

Alternatives considered:

- Use one generic Elite with only higher statistics: easier to implement, but does not provide the requested variety of combat situations.
- Make Elite common: increases pressure and weakens its role as a rare threat.

### Hand off Elite rewards to progression

Publish a reward-eligibility event identifying the defeated enemy type or Elite variant. For an ordinary enemy, publish after its defeat. For Splitter, publish exactly once for the parent family only after all three fragments are defeated; do not publish reward-eligibility events for the parent split or individual fragments. Change 4 consumes these events and performs the drop roll; this change creates no booster, reward choice, or inventory item.

Initial reward-probability hypotheses for change 4 are 1% for an ordinary enemy/family and 15% for an Elite. These odds are not implemented or validated in this change and may be adjusted during progression balancing.

Alternatives considered:

- Implement booster drops here: would pull reward selection and inventory concerns forward from the roadmap's progression change.
- Emit no enemy type/variant identity: would prevent later reward balancing from differentiating ordinary enemies, Splitter families, and Elite variants.

## Risks / Trade-offs

- **[Risk] Shared combat contracts become overly generic** → Keep type-specific behavior explicit and add abstractions only where multiple weapon or enemy types share a real rule.
- **[Risk] Area and chain attacks create excessive burst damage** → Tune them against the existing Gatling baseline and test both isolated and clustered targets.
- **[Risk] Amplifier bonuses compound with multiple neighboring support slots** → Apply the agreed diminishing-return formula and test one- and two-source cases.
- **[Risk] New enemy silhouettes are difficult to distinguish** → Include enemy identity in render state and validate readable Canvas presentation for each archetype.
- **[Risk] Initial tuning values are mistaken for approved balance requirements** → Keep hypotheses in this design and make balance parameters configurable; specs define required behavior rather than final numbers.
