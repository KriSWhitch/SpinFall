import { describe, expect, it } from "vitest";

import { ENEMY_CONFIGS, WEAPON_CONFIGS } from "../../../src/game/config/game-config";
import type { EnemyType, TeslaConfig } from "../../../src/game/config/game-config.types";
import type { EnemyState } from "../../../src/game/entities/enemy-state.types";
import { findTeslaInitialTarget } from "../../../src/game/engine/tesla-combat.helpers";
import { TeslaCombatSystem } from "../../../src/game/engine/tesla-combat";

function createEnemy(type: EnemyType, id: string, x: number, y = 0): EnemyState {
  return {
    id,
    type,
    x,
    y,
    health: ENEMY_CONFIGS[type].maxHealth,
    config: ENEMY_CONFIGS[type],
  };
}

describe("Tesla combat", () => {
  it("launches the initial chain link without applying damage", () => {
    const target = createEnemy("swarmer", "initial", 80);
    const tesla = new TeslaCombatSystem();

    const launch = tesla.launch(0, "running", [target], 0, 0, 0);

    expect(launch).toMatchObject({
      weaponType: "tesla",
      targetId: "initial",
      targetPosition: { x: 80, y: 0 },
      direction: { x: 1, y: 0 },
      maxJumps: WEAPON_CONFIGS.tesla.maxJumps,
      jumpDistance: WEAPON_CONFIGS.tesla.jumpDistance,
      damageRetention: WEAPON_CONFIGS.tesla.damageRetention,
    });
    expect(target.health).toBe(ENEMY_CONFIGS.swarmer.maxHealth);
  });

  it("selects the nearest living initial target within its sector and range", () => {
    const near = createEnemy("swarmer", "near", 100, 0);
    const far = createEnemy("tank", "far", 180, 0);
    const outsideSector = createEnemy("conductor", "outside-sector", 80, 80);

    expect(
      findTeslaInitialTarget([far, outsideSector, near], 0, 0, 0),
    ).toBe(near);
  });

  it("launches toward the selected initial target without applying damage", () => {
    const initial = createEnemy("swarmer", "initial", 80, 0);
    const outsideSector = createEnemy("tank", "outside-sector", 100, 80);
    const enemies = [initial, outsideSector];
    const tesla = new TeslaCombatSystem();

    const launch = tesla.update(0, "running", enemies, 0, 0, 0);

    expect(launch).toMatchObject({
      weaponType: "tesla",
      targetId: "initial",
      targetPosition: { x: 80, y: 0 },
    });
    expect(enemies.map((enemy) => enemy.health)).toEqual([
      ENEMY_CONFIGS.swarmer.maxHealth,
      ENEMY_CONFIGS.tank.maxHealth,
    ]);
  });

  it("includes the configured chain limit and falloff in the launch", () => {
    const initial = createEnemy("swarmer", "initial", 60);
    const nearest = createEnemy("tank", "nearest", 120);
    const farther = createEnemy("splitter", "farther", 140);
    const third = createEnemy("conductor", "third", 180);
    const beyondLimit = createEnemy("phaser", "beyond-limit", 240);
    const enemies = [beyondLimit, farther, third, initial, nearest];
    const tesla = new TeslaCombatSystem();

    const launch = tesla.update(0, "running", enemies, 0, 0, 0);

    expect(launch).toMatchObject({
      weaponType: "tesla",
      targetId: "initial",
      maxJumps: WEAPON_CONFIGS.tesla.maxJumps,
      damageRetention: WEAPON_CONFIGS.tesla.damageRetention,
    });
    expect(
      [initial, nearest, farther, third, beyondLimit].map(
        (enemy) => enemy.health,
      ),
    ).toEqual([
      ENEMY_CONFIGS.swarmer.maxHealth,
      ENEMY_CONFIGS.tank.maxHealth,
      ENEMY_CONFIGS.splitter.maxHealth,
      ENEMY_CONFIGS.conductor.maxHealth,
      ENEMY_CONFIGS.phaser.maxHealth,
    ]);
  });

  it("allows the maximum jump count to be configured as zero", () => {
    const config: TeslaConfig = {
      ...WEAPON_CONFIGS.tesla,
      maxJumps: 0,
    };
    const enemies = [
      createEnemy("swarmer", "initial", 80),
      createEnemy("tank", "other", 100),
    ];

    const launch = new TeslaCombatSystem(config).update(
      0,
      "running",
      enemies,
      0,
      0,
      0,
    );

    expect(launch).toMatchObject({
      weaponType: "tesla",
      targetId: "initial",
      maxJumps: 0,
    });
    expect(enemies[0]?.health).toBe(ENEMY_CONFIGS.swarmer.maxHealth);
  });

  it("does not attack when no initial target is eligible", () => {
    const outsideRange = createEnemy("swarmer", "outside-range", 300);
    const tesla = new TeslaCombatSystem();

    expect(
      tesla.update(0, "running", [outsideRange], 0, 0, 0),
    ).toBeNull();
    expect(outsideRange.health).toBe(ENEMY_CONFIGS.swarmer.maxHealth);
  });
});
