import { describe, expect, it } from "vitest";

import {
  ENEMY_MOVEMENT_SPEED_MULTIPLIER,
  ENEMY_CONFIGS,
} from "../../../src/game/config/game-config";
import { ConductorAuraSystem } from "../../../src/game/engine/conductor-aura";
import { Conductor } from "../../../src/game/entities/conductor";
import { moveEnemyTowardCore } from "../../../src/game/entities/enemy-state.helpers";
import { Swarmer } from "../../../src/game/entities/swarmer";

describe("Conductor", () => {
  it("is more durable than Tank and moves between Tank and ordinary enemies", () => {
    expect(ENEMY_CONFIGS.conductor.maxHealth).toBeGreaterThan(
      ENEMY_CONFIGS.tank.maxHealth,
    );
    expect(ENEMY_CONFIGS.conductor.speedPxPerSecond).toBeGreaterThan(
      ENEMY_CONFIGS.tank.speedPxPerSecond,
    );
    expect(ENEMY_CONFIGS.conductor.speedPxPerSecond).toBeLessThan(
      ENEMY_CONFIGS.swarmer.speedPxPerSecond,
    );
    expect(ENEMY_CONFIGS.conductor.speedPxPerSecond).toBeLessThan(
      ENEMY_CONFIGS.splitter.speedPxPerSecond,
    );
  });

  it("applies and removes the movement bonus as an enemy enters and leaves the aura", () => {
    const conductor = new Conductor("conductor", 0, 0);
    const enemy = new Swarmer("swarmer", 100, 0);
    const aura = new ConductorAuraSystem();

    expect(aura.getMovementSpeedMultiplier(enemy, [conductor])).toBe(1.2);
    moveEnemyTowardCore(enemy, { x: 0, y: 0 }, 1_000, 1.2);
    expect(enemy.x).toBe(
      100 -
        ENEMY_CONFIGS.swarmer.speedPxPerSecond *
          1.2 *
          ENEMY_MOVEMENT_SPEED_MULTIPLIER,
    );

    enemy.x = 121;
    expect(aura.getMovementSpeedMultiplier(enemy, [conductor])).toBe(1);
  });

  it("does not grant a Conductor its own aura but allows another Conductor to affect it", () => {
    const conductor = new Conductor("conductor", 0, 0);
    const nearbyConductor = new Conductor("nearby", 100, 0);
    const aura = new ConductorAuraSystem();

    expect(aura.getMovementSpeedMultiplier(conductor, [conductor])).toBe(1);
    expect(
      aura.getMovementSpeedMultiplier(conductor, [conductor, nearbyConductor]),
    ).toBe(1.2);
  });

  it("does not stack overlapping auras and removes effects from defeated Conductors", () => {
    const enemy = new Swarmer("swarmer", 50, 0);
    const conductors = [
      new Conductor("first", 0, 0),
      new Conductor("second", 100, 0),
    ];
    const aura = new ConductorAuraSystem();

    expect(aura.getMovementSpeedMultiplier(enemy, conductors)).toBe(1.2);
    conductors[0].health = 0;
    expect(aura.getMovementSpeedMultiplier(enemy, conductors)).toBe(1.2);
    conductors[1].health = 0;
    expect(aura.getMovementSpeedMultiplier(enemy, conductors)).toBe(1);
  });
});
