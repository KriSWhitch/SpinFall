import { describe, expect, it } from "vitest";

import { ENEMY_CONFIGS, WEAPON_CONFIGS } from "../../../src/game/config/game-config";
import type { ScatterConfig } from "../../../src/game/config/game-config.types";
import type { EnemyState } from "../../../src/game/entities/enemy-state.types";
import { ScatterCombatSystem } from "../../../src/game/engine/scatter-combat";

function createSwarmer(
  id: string,
  x: number,
  y: number,
  health = ENEMY_CONFIGS.swarmer.maxHealth,
): EnemyState {
  return {
    id,
    type: "swarmer",
    x,
    y,
    health,
    config: ENEMY_CONFIGS.swarmer,
  };
}

describe("Scatter combat", () => {
  it("launches all pellets from the core center without applying damage", () => {
    const enemy = createSwarmer("target", 60, 0);
    const scatter = new ScatterCombatSystem();

    const launch = scatter.launch(0, "running", [enemy], 0, 0, 0);

    expect(launch?.weaponType).toBe("scatter");
    if (launch?.weaponType === "scatter") {
      expect(launch.origin).toEqual({ x: 0, y: 0 });
      expect(launch.pellets).toHaveLength(WEAPON_CONFIGS.scatter.pelletCount);
      expect(launch.pellets[0]?.y).toBeLessThan(0);
      expect(launch.pellets.at(-1)?.y).toBeGreaterThan(0);
    }
    expect(enemy.health).toBe(ENEMY_CONFIGS.swarmer.maxHealth);
  });

  it("launches every pellet simultaneously without applying damage", () => {
    const enemy = createSwarmer("close", 60, 0);
    const enemies = [enemy];
    const scatter = new ScatterCombatSystem();

    const volley = scatter.update(0, "running", enemies, 0, 0, 0);

    expect(volley?.weaponType).toBe("scatter");
    if (volley?.weaponType === "scatter") {
      expect(volley.pellets).toHaveLength(WEAPON_CONFIGS.scatter.pelletCount);
      expect(volley.pellets[0]?.y).toBeLessThan(0);
      expect(volley.pellets.at(-1)?.y).toBeGreaterThan(0);
    }
    expect(enemy.health).toBe(ENEMY_CONFIGS.swarmer.maxHealth);
  });

  it("does not make the close-target concentration available at maximum range", () => {
    const enemy = createSwarmer("far", 180, 0);
    const scatter = new ScatterCombatSystem();

    expect(scatter.update(0, "running", [enemy], 0, 0, 0)).toBeNull();
    expect(enemy.health).toBe(ENEMY_CONFIGS.swarmer.maxHealth);
  });

  it("stops each pellet at the first enemy on its path", () => {
    const config: ScatterConfig = {
      damage: 4,
      attackIntervalMs: 700,
      range: 180,
      sectorAngleDeg: 60,
      pelletCount: 1,
    };
    const near = createSwarmer("near", 80, 0);
    const far = createSwarmer("far", 140, 0);
    const enemies = [far, near];
    const scatter = new ScatterCombatSystem(config);

    const launch = scatter.update(0, "running", enemies, 0, 0, 0);

    expect(launch?.weaponType).toBe("scatter");
    if (launch?.weaponType === "scatter") {
      expect(launch.pellets).toEqual([{ x: 1, y: 0 }]);
    }
    expect(far.health).toBe(ENEMY_CONFIGS.swarmer.maxHealth);
    expect(near.health).toBe(ENEMY_CONFIGS.swarmer.maxHealth);
  });

  it("honors the firing cooldown and reset behavior", () => {
    const scatter = new ScatterCombatSystem();
    const first = createSwarmer("first", 60, 0);

    expect(scatter.update(0, "running", [first], 0, 0, 0)).not.toBeNull();
    expect(
      scatter.update(
        WEAPON_CONFIGS.scatter.attackIntervalMs - 1,
        "running",
        [createSwarmer("second", 60, 0)],
        0,
        0,
        0,
      ),
    ).toBeNull();
    scatter.reset();
    expect(
      scatter.update(0, "running", [createSwarmer("third", 60, 0)], 0, 0, 0),
    ).not.toBeNull();
  });
});
