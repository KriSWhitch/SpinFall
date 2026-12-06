import { describe, expect, it } from "vitest";

import { ENEMY_CONFIGS, WEAPON_CONFIGS } from "../../../src/game/config/game-config";
import type { EnemyState } from "../../../src/game/entities/enemy-state.types";
import { Bastion } from "../../../src/game/entities/bastion";
import { applyWeaponDamage } from "../../../src/game/engine/damage-resolution";

function createEnemy(id: string, x: number, y: number): EnemyState {
  return {
    id,
    type: "swarmer",
    x,
    y,
    health: ENEMY_CONFIGS.swarmer.maxHealth,
    config: ENEMY_CONFIGS.swarmer,
  };
}

describe("Base weapon damage", () => {
  it("defeats a standard Tank in three direct Railgun hits", () => {
    const tank: EnemyState = {
      id: "tank",
      type: "tank",
      x: 120,
      y: 0,
      health: ENEMY_CONFIGS.tank.maxHealth,
      config: ENEMY_CONFIGS.tank,
    };

    const results = Array.from({ length: 3 }, () =>
      applyWeaponDamage(tank, WEAPON_CONFIGS.railgun.damage),
    );

    expect(results.map((result) => result.damageDealt)).toEqual([40, 40, 40]);
    expect(results.at(-1)?.defeated).toBe(true);
    expect(tank.health).toBe(0);
  });
});

describe("Bastion shield damage resolution", () => {
  it("reduces damage to enemies inside the shield radius", () => {
    const bastion = new Bastion("bastion", 0, 0);
    const protectedEnemy = createEnemy("protected", 90, 0);
    const outsideEnemy = createEnemy("outside", 91, 0);

    expect(
      applyWeaponDamage(protectedEnemy, 10, [bastion]).damageDealt,
    ).toBeCloseTo(1);
    expect(protectedEnemy.health).toBeCloseTo(
      ENEMY_CONFIGS.swarmer.maxHealth - 1,
    );
    expect(applyWeaponDamage(outsideEnemy, 10, [bastion]).damageDealt).toBe(10);
  });

  it("protects the Bastion itself", () => {
    const bastion = new Bastion("bastion", 0, 0);

    expect(applyWeaponDamage(bastion, 10, [bastion]).damageDealt).toBeCloseTo(1);
    expect(bastion.health).toBeCloseTo(ENEMY_CONFIGS.bastion.maxHealth - 1);
  });

  it("does not stack overlapping shields and stops protecting after defeat", () => {
    const first = new Bastion("first", 0, 0);
    const second = new Bastion("second", 20, 0);
    const target = createEnemy("target", 10, 0);

    expect(
      applyWeaponDamage(target, 10, [first, second]).damageDealt,
    ).toBeCloseTo(1);
    first.health = 0;
    second.health = 0;
    expect(applyWeaponDamage(target, 10, [first, second]).damageDealt).toBe(10);
  });

  it("returns to full damage during the vulnerable phase", () => {
    const bastion = new Bastion("bastion", 0, 0);
    const protectedEnemy = createEnemy("protected", 20, 0);
    bastion.updateShield(2_500);

    expect(applyWeaponDamage(protectedEnemy, 10, [bastion]).damageDealt).toBe(10);
  });

  it("applies shield reduction to damage when a moving attack impacts", () => {
    const bastion = new Bastion("bastion", 60, 0);
    const baseWeaponDamages = [
      WEAPON_CONFIGS.gatling.damage,
      WEAPON_CONFIGS.scatter.damage,
      WEAPON_CONFIGS.railgun.damage,
      WEAPON_CONFIGS.tesla.damage,
    ];
    for (const [index, damage] of baseWeaponDamages.entries()) {
      const target = createEnemy(`target-${index}`, 60, 0);
      expect(applyWeaponDamage(target, damage, [bastion]).damageDealt).toBeCloseTo(
        damage * 0.1,
      );
    }
  });
});
