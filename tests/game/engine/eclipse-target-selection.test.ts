import { describe, expect, it } from "vitest";

import { WEAPON_CONFIGS } from "../../../src/game/config/game-config";
import { getCombatTargetCandidates } from "../../../src/game/entities/combat-target";
import { EclipseObelisk } from "../../../src/game/entities/eclipse-obelisk";
import type { EnemyState } from "../../../src/game/entities/enemy-state.types";
import { ENEMY_CONFIGS } from "../../../src/game/config/game-config";
import { findGatlingTarget } from "../../../src/game/engine/gatling-combat.helpers";
import { findRailgunTarget } from "../../../src/game/engine/railgun-combat.helpers";
import { ScatterCombatSystem } from "../../../src/game/engine/scatter-combat";
import { findTeslaInitialTarget } from "../../../src/game/engine/tesla-combat.helpers";

function createEnemy(id: string, x: number): EnemyState {
  return {
    id,
    type: "swarmer",
    x,
    y: 0,
    health: ENEMY_CONFIGS.swarmer.maxHealth,
    config: ENEMY_CONFIGS.swarmer,
  };
}

describe("Eclipse weapon target eligibility", () => {
  it("excludes hidden enemies while keeping visible enemies ahead of obelisks", () => {
    const hiddenEnemy = createEnemy("hidden", 200);
    const visibleEnemy = createEnemy("visible", 100);
    const obelisk = new EclipseObelisk("obelisk", 50, 0, 40);
    const candidates = getCombatTargetCandidates(
      [hiddenEnemy, visibleEnemy],
      [obelisk],
      0,
      0,
      138,
    );

    expect(candidates.map((target) => target.id)).toEqual([
      "visible",
      "obelisk",
    ]);
    expect(findGatlingTarget(candidates, 0, 0, 0)).toBe(visibleEnemy);
    expect(findRailgunTarget(candidates, 0, 0, 0)).toBe(visibleEnemy);
    expect(findTeslaInitialTarget(candidates, 0, 0, 0)).toBe(visibleEnemy);
  });

  it("keeps obelisks eligible outside visibility but applies each weapon's range", () => {
    const outOfVisibilityObelisk = new EclipseObelisk(
      "outer-obelisk",
      207,
      0,
      40,
    );
    const candidates = getCombatTargetCandidates(
      [],
      [outOfVisibilityObelisk],
      0,
      0,
      138,
    );

    expect(findGatlingTarget(candidates, 0, 0, 0)).toBe(
      outOfVisibilityObelisk,
    );
    expect(findRailgunTarget(candidates, 0, 0, 0)).toBe(
      outOfVisibilityObelisk,
    );
    expect(findTeslaInitialTarget(candidates, 0, 0, 0)).toBe(
      outOfVisibilityObelisk,
    );

    const scatter = new ScatterCombatSystem({
      ...WEAPON_CONFIGS.scatter,
      pelletCount: 1,
    });
    expect(scatter.launch(0, "running", candidates, 0, 0, 0)).toBeNull();
  });

  it("restores normal enemy eligibility after the Eclipse ends", () => {
    const hiddenEnemy = createEnemy("hidden", 200);
    const candidates = getCombatTargetCandidates(
      [hiddenEnemy],
      [],
      0,
      0,
      null,
    );

    expect(candidates).toEqual([hiddenEnemy]);
  });
});
