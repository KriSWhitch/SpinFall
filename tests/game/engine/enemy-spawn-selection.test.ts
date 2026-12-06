import { describe, expect, it } from "vitest";

import { ENEMY_SPAWN_WEIGHT_CONFIG } from "../../../src/game/config/game-config";
import {
  getEnemySpawnWeights,
  getUnlockedEnemyTypesAt,
  selectEnemyType,
} from "../../../src/game/engine/enemy-spawn-selection";
import { ALL_SPAWNABLE_ENEMY_TYPES } from "../../../src/game/engine/enemy-spawn-selection.constants";

const noPressure = { activeEliteCount: 0, totalEnemyCount: 0 };
const eliteTypes = ["conductor", "phaser", "bastion"] as const;
const ordinaryTypes = ["swarmer", "tank", "splitter"] as const;

describe("enemy spawn selection", () => {
  it("only assigns weight to roster types unlocked by the current run time", () => {
    expect(getUnlockedEnemyTypesAt(0)).toEqual(["swarmer"]);
    expect(getUnlockedEnemyTypesAt(150_000)).toEqual([
      "swarmer",
      "tank",
      "splitter",
      "conductor",
    ]);

    const weights = getEnemySpawnWeights(300_000, noPressure);
    expect(Object.values(weights).every((weight) => weight > 0)).toBe(true);
    expect(weights).not.toHaveProperty("splitter-fragment");
  });

  it("can assign the full enemy pool positive weight at run start", () => {
    const weights = getEnemySpawnWeights(
      0,
      noPressure,
      undefined,
      ALL_SPAWNABLE_ENEMY_TYPES,
    );

    for (const type of ALL_SPAWNABLE_ENEMY_TYPES) {
      expect(weights[type]).toBeGreaterThan(0);
    }
  });

  it("increases Elite weights over time while keeping each variant rarer", () => {
    const earlier = getEnemySpawnWeights(300_000, noPressure);
    const later = getEnemySpawnWeights(600_000, noPressure);
    const minimumOrdinaryWeight = Math.min(
      ...ordinaryTypes.map((type) => later[type]),
    );

    for (const type of eliteTypes) {
      expect(later[type]).toBeGreaterThan(earlier[type]);
      expect(later[type]).toBeLessThan(minimumOrdinaryWeight);
    }
  });

  it("reduces Elite weights smoothly under active-Elite and density pressure", () => {
    const baseline = getEnemySpawnWeights(600_000, noPressure);
    const activeElites = getEnemySpawnWeights(600_000, {
      activeEliteCount: 2,
      totalEnemyCount: 2,
    });
    const highDensity = getEnemySpawnWeights(600_000, {
      activeEliteCount: 0,
      totalEnemyCount: 60,
    });

    for (const type of eliteTypes) {
      expect(activeElites[type]).toBeLessThan(baseline[type]);
      expect(activeElites[type]).toBeGreaterThan(0);
      expect(highDensity[type]).toBeLessThan(baseline[type]);
      expect(highDensity[type]).toBeGreaterThan(0);
    }
  });

  it("preserves a late-run Elite increase under high crowd pressure", () => {
    const pressure = { activeEliteCount: 6, totalEnemyCount: 100 };
    const early = getEnemySpawnWeights(0, pressure);
    const late = getEnemySpawnWeights(600_000, pressure);
    const minimumOrdinaryWeight = Math.min(
      ...ordinaryTypes.map((type) => late[type]),
    );

    for (const type of eliteTypes) {
      expect(late[type]).toBeGreaterThan(early[type]);
      expect(late[type]).toBeGreaterThan(
        ENEMY_SPAWN_WEIGHT_CONFIG.baseWeights[type],
      );
      expect(late[type]).toBeLessThan(minimumOrdinaryWeight);
    }
  });

  it("allows repeated Elite selections without a cap or cooldown", () => {
    const selected = [0, 1, 2].map((activeEliteCount) => {
      const weights = getEnemySpawnWeights(600_000, {
        activeEliteCount,
        totalEnemyCount: activeEliteCount,
      });
      return selectEnemyType(weights, () => 0.999_999);
    });

    expect(selected).toEqual(["bastion", "bastion", "bastion"]);
  });

  it("rejects invalid pressure, weight configuration, and random samples", () => {
    expect(() =>
      getEnemySpawnWeights(600_000, {
        activeEliteCount: 1,
        totalEnemyCount: 0,
      }),
    ).toThrow(RangeError);
    expect(() =>
      getEnemySpawnWeights(600_000, noPressure, {
        ...ENEMY_SPAWN_WEIGHT_CONFIG,
        eliteMaxTimeMultiplier: 100,
      }),
    ).toThrow(RangeError);
    expect(() =>
      getEnemySpawnWeights(600_000, noPressure, {
        ...ENEMY_SPAWN_WEIGHT_CONFIG,
        minimumEliteTimeBonusShare: 0,
      }),
    ).toThrow(RangeError);
    expect(() =>
      selectEnemyType(
        getEnemySpawnWeights(0, noPressure),
        () => 1.1,
      ),
    ).toThrow(RangeError);
  });
});
