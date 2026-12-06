import { describe, expect, it } from "vitest";

import { ENEMY_CONFIGS, WEAPON_CONFIGS } from "../../../src/game/config/game-config";
import type { EnemyType, RailgunConfig } from "../../../src/game/config/game-config.types";
import type { EnemyState } from "../../../src/game/entities/enemy-state.types";
import { findRailgunTarget } from "../../../src/game/engine/railgun-combat.helpers";
import { RailgunCombatSystem } from "../../../src/game/engine/railgun-combat";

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

describe("Railgun combat", () => {
  it("launches one beam with its piercing rules and delays damage", () => {
    const target = createEnemy("phaser", "target", 100);
    const railgun = new RailgunCombatSystem();

    const launch = railgun.launch(0, "running", [target], 0, 0, 0);

    expect(launch).toMatchObject({
      weaponType: "railgun",
      targetId: "target",
      direction: { x: 1, y: 0 },
      maxHits: WEAPON_CONFIGS.railgun.maxHits,
      damageRetention: WEAPON_CONFIGS.railgun.damageRetention,
    });
    expect(target.health).toBe(ENEMY_CONFIGS.phaser.maxHealth);
  });

  it("prioritizes enemy type over distance within the firing sector", () => {
    const swarmer = createEnemy("swarmer", "swarmer", 40);
    const tank = createEnemy("tank", "tank", 80);
    const phaser = createEnemy("phaser", "phaser", 160);

    expect(
      findRailgunTarget([phaser, swarmer, tank], 0, 0, 0),
    ).toBe(phaser);
  });

  it("selects the nearest enemy when eligible targets share a priority", () => {
    const farConductor = createEnemy("conductor", "far", 150);
    const nearBastion = createEnemy("bastion", "near", 100);

    expect(
      findRailgunTarget([farConductor, nearBastion], 0, 0, 0),
    ).toBe(nearBastion);
  });

  it("launches a beam carrying its piercing and falloff configuration", () => {
    const swarmer = createEnemy("swarmer", "swarmer", 40);
    const tank = createEnemy("tank", "tank", 80);
    const conductor = createEnemy("conductor", "conductor", 200);
    const rearEnemy = createEnemy("splitter", "rear", 260);
    const enemies = [conductor, rearEnemy, tank, swarmer];
    const railgun = new RailgunCombatSystem();

    const launch = railgun.update(0, "running", enemies, 0, 0, 0);

    expect(launch).toMatchObject({
      weaponType: "railgun",
      targetId: "conductor",
      direction: { x: 1, y: 0 },
      maxHits: WEAPON_CONFIGS.railgun.maxHits,
      damage: WEAPON_CONFIGS.railgun.damage,
      damageRetention: WEAPON_CONFIGS.railgun.damageRetention,
    });
    expect(enemies.map((enemy) => enemy.health)).toEqual([
      ENEMY_CONFIGS.conductor.maxHealth,
      ENEMY_CONFIGS.splitter.maxHealth,
      ENEMY_CONFIGS.tank.maxHealth,
      ENEMY_CONFIGS.swarmer.maxHealth,
    ]);
  });

  it("can configure the maximum piercing count", () => {
    const config: RailgunConfig = {
      ...WEAPON_CONFIGS.railgun,
      maxHits: 1,
    };
    const enemies = [
      createEnemy("swarmer", "front", 40),
      createEnemy("phaser", "target", 100),
    ];
    const railgun = new RailgunCombatSystem(config);

    const launch = railgun.update(0, "running", enemies, 0, 0, 0);

    expect(launch).toMatchObject({
      weaponType: "railgun",
      targetId: "target",
      maxHits: 1,
    });
    expect(enemies.map((enemy) => enemy.health)).toEqual([
      ENEMY_CONFIGS.swarmer.maxHealth,
      ENEMY_CONFIGS.phaser.maxHealth,
    ]);
  });

  it("ignores candidates outside the configured sector and range", () => {
    expect(
      findRailgunTarget(
        [
          createEnemy("conductor", "outside-sector", 100, 50),
          createEnemy("tank", "outside-range", 331),
        ],
        0,
        0,
        0,
      ),
    ).toBeNull();
  });
});
