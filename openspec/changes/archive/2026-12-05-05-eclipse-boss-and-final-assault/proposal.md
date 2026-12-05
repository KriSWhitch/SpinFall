# Proposal

## Why

The run currently has no timed climax or victory state. This change adds a clear mid-run Eclipse objective and a final survival-and-clear phase, while keeping their timing, threat, and reward rules consistent with the existing client-side simulation.

## What Changes

- Add the 5:00 Eclipse: a visible boss advances toward the core and causes defeat on contact unless four stationary obelisks are destroyed first. Set configurable health to 1,140 HP per obelisk to target a 40–50-second objective fight with the Epic level-four benchmark loadout while retaining the 60-second breach deadline. The level-12 quick-start preset must still clear them before breach. Destroying the fourth obelisk immediately defeats the boss, restores normal lighting, and grants one configured XP payout plus a guaranteed booster chest; obelisks do not grant individual rewards.
- During the boss event, continue ordinary enemy spawns at a slightly reduced, configurable rate. Apply limited visibility to ordinary enemies: they are visible and targetable only within half the arena radius. Keep the boss and obelisks illuminated; obelisks remain targetable by weapon sector and range regardless of visibility. Visible ordinary enemies take targeting priority over obelisks.
- Add a readable atmospheric layer to the Eclipse using procedural moving haze or particles and pulsing light, without obscuring the boss, obelisks, or visible enemies.
- Keep the four obelisks symmetrically placed at approximately 75% of the canonical arena radius, including in the enlarged arena. Keep gameplay distances and rendering uniformly scaled across viewport sizes; range upgrades are expected to let short-range weapons reach the objectives.
- Set the canonical arena minimum dimension to 840 world units so all base weapon ranges fit inside the arena perimeter, and reduce ordinary enemy movement to 80% while preserving behavior-specific modifiers.
- Increase spawn pressure through the run with configurable interval checkpoints of 2,500 ms at run start, 700 ms at 5:00, and 375 ms at 10:00. The calmer opening gives way to substantially denser later waves. From 10:00 to 11:00, spawn continuously every 250 ms without an artificial active-enemy cap. At 11:00, stop spawning, continue simulating existing enemies, and show victory as soon as the last enemy is defeated. Clear uncollected pickups when the run ends; do not delay victory for pending drops.
- Ensure late-run enemy composition reflects elapsed game time in quick-start test scenarios and that active-crowd scaling does not erase the intended increase in late-run threat.
- Make the two timed test scenarios representative quick-starts. Start the 5:00 Eclipse at level 12 with an Epic level-four Gatling, Rare level-three attacking weapons, a Rare level-two Amplifier, two suitable chip stacks on each attacking weapon, and global perks of damage 3, attack speed 2, and range 2. Start the 10:00 assault at level 21 with level-five Epic attacking weapons, a level-four Epic Amplifier, two suitable chip stacks on each attacking weapon, and global perks of damage 4, attack speed 3, and range 3. Display the global-perk stacks on the core; the additional damage, attack-speed stack, and chip stacks are part of the final Eclipse preset, while the 10:00 preset remains unchanged.
- Use game time for the Eclipse deadline, final assault, and post-assault clear. Pauses and reward choices stop the timer and simulation. Communicate event progress through the arena rather than adding dedicated HUD counters.
- **BREAKING:** XP and booster-chest drops continue normally during the final assault and post-11:00 clear, replacing the roadmap's planned XP suppression during the assault.

## Capabilities

### New Capabilities

### Modified Capabilities

- `arena-runtime`: Add timed event states, Eclipse visibility and pause behavior, post-11:00 enemy clearing, and victory on the last enemy's defeat.
- `enemy-roster`: Add the Eclipse boss and stationary obelisk behaviors, their movement/defeat conditions, and their interaction with ordinary enemy spawns.
- `run-progression`: Define the Eclipse completion reward and preserve normal XP and chest drops during the final assault and clear.
- `weapon-combat`: Restrict ordinary enemy targeting by Eclipse visibility and allow attacks to damage obelisks according to weapon sector and range.

## Impact

- Extends typed run/event state, enemy and objective simulation, spawn pacing, target eligibility, collision damage, Canvas rendering, and victory/defeat UI events.
- Updates the Canvas viewport transform so gameplay coordinates and weapon ranges remain consistent across mobile and desktop sizes.
- Adds configurable and deterministic tests for timed transitions, boss breach, obelisk completion, visibility and target eligibility, spawn pacing, rewards, cleanup, and victory.
- Updates `openspec/roadmap.md` to reflect the agreed XP and final-clear behavior.
