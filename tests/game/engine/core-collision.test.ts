import { describe, expect, it, vi } from "vitest";

import { CORE_CONFIG } from "../../../src/game/config/game-config";
import { Swarmer } from "../../../src/game/entities/swarmer";
import { CoreCollisionSystem } from "../../../src/game/engine/core-collision";
import { GameUiBridge } from "../../../src/game/engine/game-ui-bridge";

describe("CoreCollisionSystem", () => {
  it("applies core damage once and removes the colliding enemy", () => {
    const bridge = new GameUiBridge();
    const system = new CoreCollisionSystem(bridge);
    const enemy = new Swarmer(
      "impact",
      400 + 600 * CORE_CONFIG.radiusRatio + 9,
      300,
    );
    const enemies = [enemy];

    const result = system.update(enemies, 800, 600);

    expect(result).toEqual({
      damagedEnemyIds: ["impact"],
      health: CORE_CONFIG.maxHealth - enemy.config.coreDamage,
      defeated: false,
    });
    expect(enemies).toHaveLength(0);
    expect(system.update(enemies, 800, 600).health).toBe(result.health);
  });

  it("publishes the defeat event only once when core health reaches zero", () => {
    const bridge = new GameUiBridge();
    const publish = vi.spyOn(bridge, "publishEvent");
    const system = new CoreCollisionSystem(bridge, {
      ...CORE_CONFIG,
      maxHealth: 8,
    });
    const enemies = [
      new Swarmer("final-impact", 400, 300),
      new Swarmer("later-impact", 400, 300),
    ];

    const result = system.update(enemies, 800, 600);
    system.update(enemies, 800, 600);

    expect(result.health).toBe(0);
    expect(result.defeated).toBe(true);
    expect(result.damagedEnemyIds).toEqual(["final-impact"]);
    expect(enemies.map((enemy) => enemy.id)).toEqual(["later-impact"]);
    expect(publish).toHaveBeenCalledTimes(1);
    expect(publish).toHaveBeenCalledWith({ type: "run-defeated" });
  });

  it("restores core health and permits defeat publication in a fresh run", () => {
    const bridge = new GameUiBridge();
    const publish = vi.spyOn(bridge, "publishEvent");
    const system = new CoreCollisionSystem(bridge, {
      ...CORE_CONFIG,
      maxHealth: 8,
    });

    system.update([new Swarmer("last-hit", 400, 300)], 800, 600);
    expect(system.health).toBe(0);
    system.reset();
    expect(system.health).toBe(8);

    system.update([new Swarmer("restarted-hit", 400, 300)], 800, 600);
    expect(publish).toHaveBeenCalledTimes(2);
  });
});
