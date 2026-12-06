import { describe, expect, it } from "vitest";

import {
  BASTION_BEHAVIOR_CONFIG,
  ENEMY_MOVEMENT_SPEED_MULTIPLIER,
  ENEMY_CONFIGS,
} from "../../../src/game/config/game-config";
import { Bastion } from "../../../src/game/entities/bastion";
import { Tank } from "../../../src/game/entities/tank";

describe("Bastion", () => {
  it("starts shielded, slows only its own movement, then returns to normal speed", () => {
    const bastion = new Bastion("bastion-1", 0, 0);

    bastion.moveToward({ x: 100, y: 0 }, 1_000);
    expect(bastion.x).toBe(
      ENEMY_CONFIGS.bastion.speedPxPerSecond *
        ENEMY_MOVEMENT_SPEED_MULTIPLIER *
        0.1,
    );
    expect(bastion.getRenderBehaviorState()).toMatchObject({
      kind: "bastion-shield",
      active: true,
    });

    bastion.updateShield(2_499);
    expect(bastion.shieldActive).toBe(true);
    bastion.updateShield(1);
    expect(bastion.shieldActive).toBe(false);
    expect(bastion.getRenderBehaviorState()).toMatchObject({
      kind: "bastion-shield",
      active: false,
    });
    bastion.moveToward({ x: 100, y: 0 }, 1_000);
    expect(bastion.x).toBeCloseTo(
      ENEMY_CONFIGS.bastion.speedPxPerSecond *
        ENEMY_MOVEMENT_SPEED_MULTIPLIER *
        1.1,
    );

    bastion.updateShield(1_499);
    expect(bastion.shieldActive).toBe(false);
    bastion.updateShield(1);
    expect(bastion.shieldActive).toBe(true);
    expect(BASTION_BEHAVIOR_CONFIG).toMatchObject({
      shieldDurationMs: 2_500,
      cycleDurationMs: 4_000,
      damageReduction: 0.9,
    });
    expect(ENEMY_CONFIGS.bastion.speedPxPerSecond).toBe(
      ENEMY_CONFIGS.tank.speedPxPerSecond,
    );
  });

  it("does not slow other enemies protected by its shield", () => {
    const tank = new Tank("tank-1", 0, 0);

    tank.moveToward({ x: 100, y: 0 }, 1_000);

    expect(tank.x).toBe(
      ENEMY_CONFIGS.tank.speedPxPerSecond * ENEMY_MOVEMENT_SPEED_MULTIPLIER,
    );
  });
});
