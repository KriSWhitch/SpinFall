import { describe, expect, it } from "vitest";

import { ENEMY_CONFIGS } from "../../../src/game/config/game-config";
import type { EnemyState } from "../../../src/game/entities/enemy-state.types";
import {
  createActiveWeaponAttacks,
  updateActiveWeaponAttacks,
} from "../../../src/game/engine/active-weapon-attacks";
import type { ActiveWeaponAttack } from "../../../src/game/engine/active-weapon-attacks.types";
import type { WeaponAttackLaunch } from "../../../src/game/engine/weapon-attack-launch.types";

function createEnemy(id: string, x: number, y = 0): EnemyState {
  return {
    id,
    type: "swarmer",
    x,
    y,
    health: 100,
    config: { ...ENEMY_CONFIGS.swarmer, maxHealth: 100 },
  };
}

function getBounds(enemies: readonly EnemyState[]) {
  return enemies.map((enemy) => ({
    id: enemy.id,
    previousPosition: { x: enemy.x, y: enemy.y },
    currentPosition: { x: enemy.x, y: enemy.y },
    radius: enemy.config.radius,
  }));
}

function createAttacks(
  launch: WeaponAttackLaunch,
): readonly ActiveWeaponAttack[] {
  return createActiveWeaponAttacks(launch, 0, "test-attack");
}

describe("active weapon attacks", () => {
  it("applies Gatling damage only after its projectile reaches the target", () => {
    const target = createEnemy("target", 50);
    const enemies = [target];
    const [attack] = createAttacks({
      weaponType: "gatling",
      targetId: "target",
      origin: { x: 0, y: 0 },
      direction: { x: 1, y: 0 },
      damage: 8,
      range: 100,
      speedPxPerSecond: 100,
    });

    if (!attack) {
      throw new Error("Expected a Gatling projectile.");
    }

    const beforeImpact = updateActiveWeaponAttacks(
      [attack],
      300,
      getBounds(enemies),
      enemies,
      [],
      () => undefined,
    );
    expect(target.health).toBe(100);
    expect(beforeImpact).toHaveLength(1);

    const afterImpact = updateActiveWeaponAttacks(
      beforeImpact,
      200,
      getBounds(enemies),
      enemies,
      [],
      () => undefined,
    );
    expect(target.health).toBe(92);
    expect(afterImpact).toHaveLength(0);
  });

  it("resolves each additional Gatling target as a separate core-origin projectile", () => {
    const first = createEnemy("first", 50, 0);
    const second = createEnemy("second", 0, 50);
    const enemies = [first, second];
    const attacks = createAttacks({
      weaponType: "gatling",
      targetId: "first",
      origin: { x: 0, y: 0 },
      direction: { x: 1, y: 0 },
      additionalTargets: [
        { targetId: "second", direction: { x: 0, y: 1 } },
      ],
      damage: 8,
      range: 100,
      speedPxPerSecond: 100,
    });

    expect(attacks).toHaveLength(2);
    expect(attacks.map((attack) => attack.source)).toEqual([
      { x: 0, y: 0 },
      { x: 0, y: 0 },
    ]);

    const remaining = updateActiveWeaponAttacks(
      attacks,
      500,
      getBounds(enemies),
      enemies,
      [],
      () => undefined,
    );
    expect(first.health).toBe(92);
    expect(second.health).toBe(92);
    expect(remaining).toHaveLength(0);
  });

  it("stops each Scatter pellet at its first enemy", () => {
    const near = createEnemy("near", 40);
    const far = createEnemy("far", 80);
    const enemies = [far, near];
    const attacks = createAttacks({
      weaponType: "scatter",
      origin: { x: 0, y: 0 },
      pellets: [{ x: 1, y: 0 }],
      damage: 4,
      range: 100,
      speedPxPerSecond: 100,
    });

    const remaining = updateActiveWeaponAttacks(
      attacks,
      1_000,
      getBounds(enemies),
      enemies,
      [],
      () => undefined,
    );

    expect(near.health).toBe(96);
    expect(far.health).toBe(100);
    expect(remaining).toHaveLength(0);
  });

  it("pierces Railgun targets in travel order with damage falloff and a hit cap", () => {
    const front = createEnemy("front", 20);
    const middle = createEnemy("middle", 45);
    const rear = createEnemy("rear", 70);
    const enemies = [rear, middle, front];
    const attacks = createAttacks({
      weaponType: "railgun",
      targetId: "rear",
      origin: { x: 0, y: 0 },
      direction: { x: 1, y: 0 },
      damage: 20,
      range: 100,
      speedPxPerSecond: 100,
      maxHits: 2,
      damageRetention: 0.5,
    });

    const remaining = updateActiveWeaponAttacks(
      attacks,
      1_000,
      getBounds(enemies),
      enemies,
      [],
      () => undefined,
    );

    expect(front.health).toBe(80);
    expect(middle.health).toBe(90);
    expect(rear.health).toBe(100);
    expect(remaining).toHaveLength(0);
  });

  it("chains Tesla links up to the configured jump limit", () => {
    const initial = createEnemy("initial", 20);
    const second = createEnemy("second", 35);
    const third = createEnemy("third", 50);
    const enemies = [initial, second, third];
    const launch: WeaponAttackLaunch = {
      weaponType: "tesla",
      targetId: "initial",
      targetPosition: { x: 20, y: 0 },
      origin: { x: 0, y: 0 },
      direction: { x: 1, y: 0 },
      damage: 12,
      range: 100,
      speedPxPerSecond: 100,
      maxJumps: 1,
      jumpDistance: 20,
      damageRetention: 0.5,
    };
    const attacks = createAttacks(launch);

    const nextLink = updateActiveWeaponAttacks(
      attacks,
      1_000,
      getBounds(enemies),
      enemies,
      [],
      () => undefined,
    );
    expect(initial.health).toBe(88);
    expect(nextLink).toHaveLength(1);
    expect(nextLink[0]).toMatchObject({
      kind: "tesla",
      targetId: "second",
      damage: 6,
      jumpsRemaining: 0,
    });

    const finished = updateActiveWeaponAttacks(
      nextLink,
      1_000,
      getBounds(enemies),
      enemies,
      [],
      () => undefined,
    );
    expect(second.health).toBe(94);
    expect(third.health).toBe(100);
    expect(finished).toHaveLength(0);
  });
});
