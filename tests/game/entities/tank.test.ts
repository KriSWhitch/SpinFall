import { describe, expect, it } from "vitest";

import {
  ENEMY_MOVEMENT_SPEED_MULTIPLIER,
  ENEMY_CONFIGS,
} from "../../../src/game/config/game-config";
import { GatlingCombatSystem } from "../../../src/game/engine/gatling-combat";
import { Tank } from "../../../src/game/entities/tank";

describe("Tank", () => {
  it("uses its configured movement speed without overshooting the core", () => {
    const tank = new Tank("tank-1", 0, 0);

    tank.moveToward({ x: 100, y: 0 }, 1_000);

    expect(tank.x).toBe(
      ENEMY_CONFIGS.tank.speedPxPerSecond * ENEMY_MOVEMENT_SPEED_MULTIPLIER,
    );
    expect(tank.y).toBe(0);
    tank.moveToward({ x: 100, y: 0 }, 10_000);
    expect(tank.x).toBe(100);
  });

  it("does not take Gatling damage until its projectile impacts", () => {
    const tank = new Tank("tank-1", 100, 0);
    const combat = new GatlingCombatSystem();

    const hit = combat.update(0, "running", [tank], 0, 0, 0);

    expect(hit?.damage).toBe(8);
    expect(tank.health).toBe(ENEMY_CONFIGS.tank.maxHealth);
    expect(tank.config.coreDamage).toBeGreaterThan(0);
  });
});
