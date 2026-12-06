import { describe, expect, it } from "vitest";

import {
  ENEMY_CONFIGS,
  STARTER_GATLING_CONFIG,
  SWARMER_CONFIG,
} from "../../../src/game/config/game-config";
import type { EnemyState } from "../../../src/game/entities/enemy-state.types";
import { Swarmer } from "../../../src/game/entities/swarmer";
import {
  findGatlingTarget,
  findGatlingTargets,
} from "../../../src/game/engine/gatling-combat.helpers";
import { GatlingCombatSystem } from "../../../src/game/engine/gatling-combat";

describe("Gatling combat", () => {
  it("selects the nearest living target within its sector and range", () => {
    const inSector = new Swarmer("in-sector", 100, 0);
    const outsideSector = new Swarmer("outside-sector", 0, 100);
    const outsideRange = new Swarmer("outside-range", 271, 0);

    expect(
      findGatlingTarget(
        [outsideSector, outsideRange, inSector],
        0,
        0,
        0,
      ),
    ).toBe(inSector);
  });

  it("rotates the valid target sector with the turret", () => {
    const target = new Swarmer("rotated-target", 0, 100);

    expect(findGatlingTarget([target], 0, 0, 90)).toBe(target);
  });

  it("targets any enemy implementing the shared enemy-state contract", () => {
    const tank: EnemyState = {
      id: "tank-1",
      type: "tank",
      x: 100,
      y: 0,
      health: ENEMY_CONFIGS.tank.maxHealth,
      config: ENEMY_CONFIGS.tank,
    };
    const enemies = [tank];

    expect(findGatlingTarget(enemies, 0, 0, 0)).toBe(tank);
    expect(
      new GatlingCombatSystem().update(0, "running", enemies, 0, 0, 0),
    ).toMatchObject({
      weaponType: "gatling",
      targetId: "tank-1",
    });
    expect(tank.health).toBe(ENEMY_CONFIGS.tank.maxHealth);
  });

  it("launches a projectile without applying damage before collision", () => {
    const enemy = new Swarmer("target", 100, 0);
    const weapon = new GatlingCombatSystem();

    const launch = weapon.launch(0, "running", [enemy], 0, 0, 0);

    expect(launch).toMatchObject({
      weaponType: "gatling",
      targetId: "target",
      origin: { x: 0, y: 0 },
      direction: { x: 1, y: 0 },
      damage: 8,
      range: 270,
    });

    expect(enemy.health).toBe(ENEMY_CONFIGS.swarmer.maxHealth);
  });

  it("selects distinct targets and launches one core-origin projectile per target", () => {
    const first = new Swarmer("first", 80, 0);
    const second = new Swarmer("second", 120, 0);
    const third = new Swarmer("third", 160, 0);
    const config = { ...STARTER_GATLING_CONFIG, maxTargets: 3 };
    const targets = findGatlingTargets(
      [first, second, third],
      0,
      0,
      0,
      config,
      config.maxTargets,
    );

    expect(targets.map((target) => target.id)).toEqual([
      "first",
      "second",
      "third",
    ]);

    const launch = new GatlingCombatSystem(config).launch(
      0,
      "running",
      [first, second, third],
      0,
      0,
      0,
    );
    expect(launch).toMatchObject({
      weaponType: "gatling",
      targetId: "first",
      origin: { x: 0, y: 0 },
      additionalTargets: [
        { targetId: "second", direction: { x: 1, y: 0 } },
        { targetId: "third", direction: { x: 1, y: 0 } },
      ],
    });
  });

  it("uses the configured 75-degree starter sector for target selection", () => {
    const targetAngleRad = (36 * Math.PI) / 180;
    const target = new Swarmer(
      "wide-sector-target",
      Math.cos(targetAngleRad) * 100,
      Math.sin(targetAngleRad) * 100,
    );

    expect(findGatlingTarget([target], 0, 0, 0)).toBe(target);
  });

  it("fires on cooldown without resolving damage before projectile impact", () => {
    const enemy = new Swarmer("target", 100, 0);
    enemy.health = SWARMER_CONFIG.maxHealth - 8;
    const enemies = [enemy];
    const weapon = new GatlingCombatSystem();

    expect(weapon.update(0, "running", enemies, 0, 0, 0)).toMatchObject({
      weaponType: "gatling",
      targetId: "target",
    });
    expect(enemy.health).toBe(16);
    expect(weapon.update(349, "running", enemies, 0, 0, 0)).toBeNull();
    expect(weapon.update(1, "running", enemies, 0, 0, 0)).toMatchObject({
      targetId: "target",
    });
    expect(enemy.health).toBe(16);
    expect(enemies).toHaveLength(1);
  });

  it("does not advance firing or attack while paused", () => {
    const enemy = new Swarmer("target", 100, 0);
    const enemies = [enemy];
    const weapon = new GatlingCombatSystem();

    expect(weapon.update(350, "paused", enemies, 0, 0, 0)).toBeNull();
    expect(weapon.update(0, "running", enemies, 0, 0, 0)).not.toBeNull();
  });

  it("clears the firing cooldown when reset", () => {
    const enemy = new Swarmer("target", 100, 0);
    const enemies = [enemy];
    const weapon = new GatlingCombatSystem();
    weapon.update(0, "running", enemies, 0, 0, 0);

    weapon.reset();

    expect(weapon.update(0, "running", enemies, 0, 0, 0)).not.toBeNull();
  });
});
