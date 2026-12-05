import { describe, expect, it } from "vitest";

import { WEAPON_CONFIGS } from "../config/game-config";
import { EclipseObelisk } from "../entities/eclipse-obelisk";
import type { EnemyState } from "../entities/enemy-state";
import { ENEMY_CONFIGS } from "../config/game-config";
import type { CombatTarget } from "../entities/combat-target";
import {
  createActiveWeaponAttacks,
  updateActiveWeaponAttacks,
} from "./active-weapon-attacks";
import { findGatlingTarget } from "./gatling-combat";
import { findRailgunTarget } from "./railgun-combat";
import { ScatterCombatSystem } from "./scatter-combat";
import { findTeslaInitialTarget } from "./tesla-combat";
import type { WeaponAttackLaunch } from "./weapon-attack-launch";

const createEnemy = (id: string, x: number): EnemyState => ({
  id,
  type: "swarmer",
  x,
  y: 0,
  health: 100,
  config: ENEMY_CONFIGS.swarmer,
});

function getTargetBounds(targets: readonly CombatTarget[]) {
  return targets.map((target) => ({
    id: target.id,
    previousPosition: { x: target.x, y: target.y },
    currentPosition: { x: target.x, y: target.y },
    radius: target.config.radius,
  }));
}

describe("Eclipse obelisk combat", () => {
  it("allows all weapons to damage and defeat stationary objectives", () => {
    const launches: WeaponAttackLaunch[] = [
      {
        weaponType: "gatling",
        targetId: "obelisk",
        origin: { x: 0, y: 0 },
        direction: { x: 1, y: 0 },
        damage: 8,
        range: 270,
        speedPxPerSecond: 640,
      },
      {
        weaponType: "scatter",
        origin: { x: 0, y: 0 },
        pellets: [{ x: 1, y: 0 }],
        damage: 4,
        range: 180,
        speedPxPerSecond: 520,
      },
      {
        weaponType: "railgun",
        targetId: "obelisk",
        origin: { x: 0, y: 0 },
        direction: { x: 1, y: 0 },
        damage: 24,
        range: 330,
        speedPxPerSecond: 900,
        maxHits: 3,
        damageRetention: 0.7,
      },
      {
        weaponType: "tesla",
        targetId: "obelisk",
        targetPosition: { x: 80, y: 0 },
        origin: { x: 0, y: 0 },
        direction: { x: 1, y: 0 },
        damage: 12,
        range: 260,
        speedPxPerSecond: 700,
        maxJumps: 0,
        jumpDistance: 90,
        damageRetention: 0.6,
      },
    ];

    for (const launch of launches) {
      const obelisk = new EclipseObelisk("obelisk", 80, 0, 1);
      const targets: CombatTarget[] = [obelisk];
      const defeatedTargets: CombatTarget[] = [];
      const attacks = createActiveWeaponAttacks(
        launch,
        0,
        `test-${launch.weaponType}`,
      );

      const remainingAttacks = updateActiveWeaponAttacks(
        attacks,
        1_000,
        getTargetBounds(targets),
        targets,
        [],
        (target) => defeatedTargets.push(target),
      );

      expect(obelisk.health, launch.weaponType).toBe(0);
      expect(targets, launch.weaponType).toEqual([]);
      expect(defeatedTargets, launch.weaponType).toEqual([obelisk]);
      expect(remainingAttacks, launch.weaponType).toEqual([]);
    }
  });

  it("keeps sector and range rules and prefers ordinary targets where applicable", () => {
    const obelisk = new EclipseObelisk("obelisk", 207, 0, 40);
    const enemy = createEnemy("enemy", 200);

    expect(findGatlingTarget([obelisk, enemy], 0, 0, 0)).toBe(enemy);
    expect(findRailgunTarget([obelisk, enemy], 0, 0, 0)).toBe(enemy);
    expect(findTeslaInitialTarget([obelisk, enemy], 0, 0, 0)).toBe(enemy);

    const scatter = new ScatterCombatSystem({
      ...WEAPON_CONFIGS.scatter,
      pelletCount: 1,
    });
    expect(scatter.launch(0, "running", [obelisk], 0, 0, 0)).toBeNull();
    expect(
      scatter.launch(
        0,
        "running",
        [new EclipseObelisk("near-obelisk", 170, 0, 40)],
        0,
        0,
        0,
      ),
    ).not.toBeNull();
  });
});
