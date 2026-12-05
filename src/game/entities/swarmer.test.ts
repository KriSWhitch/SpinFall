import { describe, expect, it } from "vitest";

import {
  ENEMY_MOVEMENT_SPEED_MULTIPLIER,
  SWARMER_CONFIG,
} from "../config/game-config";
import { Swarmer } from "./swarmer";

describe("Swarmer", () => {
  it("moves toward the core at its configured speed without overshooting", () => {
    const enemy = new Swarmer("swarmer-1", 0, 0);

    expect(enemy.type).toBe("swarmer");
    enemy.moveToward({ x: 100, y: 0 }, 1_000);

    expect(enemy.x).toBe(
      SWARMER_CONFIG.speedPxPerSecond * ENEMY_MOVEMENT_SPEED_MULTIPLIER,
    );
    expect(enemy.y).toBe(0);

    enemy.moveToward({ x: 100, y: 0 }, 10_000);

    expect(enemy.x).toBe(100);
    expect(enemy.y).toBe(0);
  });
});
