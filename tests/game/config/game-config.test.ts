import { describe, expect, it } from "vitest";

import {
  BASTION_BEHAVIOR_CONFIG,
  CORE_CONFIG,
  CONDUCTOR_BEHAVIOR_CONFIG,
  ENEMY_MOVEMENT_SPEED_MULTIPLIER,
  ENEMY_CONFIGS,
  PHASER_BEHAVIOR_CONFIG,
  SPAWN_SCHEDULE_CONFIG,
  SPLITTER_BEHAVIOR_CONFIG,
  STARTER_GATLING_CONFIG,
  SWARMER_CONFIG,
  WEAPON_CONFIGS,
} from "../../../src/game/config/game-config";

describe("game configuration", () => {
  it("provides engine-safe starter combat parameters", () => {
    expect(typeof globalThis.document).toBe("undefined");
    expect(STARTER_GATLING_CONFIG).toMatchObject({
      attackIntervalMs: 350,
      range: 270,
      sectorAngleDeg: 75,
    });
    expect(SWARMER_CONFIG).toMatchObject({
      maxHealth: 24,
      speedPxPerSecond: 52,
      coreDamage: 8,
    });
    expect(ENEMY_MOVEMENT_SPEED_MULTIPLIER).toBe(0.8);
    expect(SPAWN_SCHEDULE_CONFIG).toMatchObject({
      firstSpawnDelayMs: 1_000,
      initialIntervalMs: 2_500,
      minimumIntervalMs: 375,
      intervalCheckpoints: [
        { elapsedMs: 0, intervalMs: 2_500 },
        { elapsedMs: 300_000, intervalMs: 700 },
        { elapsedMs: 600_000, intervalMs: 375 },
      ],
      earlyIntervalEasing: {
        intervalMultiplier: 1.1,
        holdThroughMs: 300_000,
        taperEndMs: 360_000,
      },
    });
    expect(CORE_CONFIG.maxHealth).toBe(100);
  });

  it("provides typed tuning profiles for the complete base weapon and enemy rosters", () => {
    expect(Object.keys(WEAPON_CONFIGS)).toEqual([
      "gatling",
      "scatter",
      "railgun",
      "tesla",
      "amplifier",
    ]);
    expect(Object.keys(ENEMY_CONFIGS)).toEqual([
      "swarmer",
      "tank",
      "splitter",
      "splitter-fragment",
      "conductor",
      "phaser",
      "bastion",
    ]);
    expect(WEAPON_CONFIGS.tesla).toMatchObject({
      damage: 12,
      maxJumps: 2,
      jumpDistance: 90,
      damageRetention: 0.6,
    });
    expect(WEAPON_CONFIGS.scatter).toMatchObject({
      damage: 5,
      attackIntervalMs: 700,
      range: 180,
      sectorAngleDeg: 90,
      pelletCount: 12,
    });
    expect(WEAPON_CONFIGS.railgun).toMatchObject({
      damage: 40,
      attackIntervalMs: 1_200,
      range: 330,
      sectorAngleDeg: 24,
      maxHits: 3,
      damageRetention: 0.7,
    });
    expect(WEAPON_CONFIGS.amplifier).toEqual({
      damageBonus: 0.1,
      attackSpeedBonus: 0.1,
    });
    expect(SPLITTER_BEHAVIOR_CONFIG.fragmentCount).toBe(3);
    expect(CONDUCTOR_BEHAVIOR_CONFIG.movementSpeedBonus).toBe(0.2);
    expect(ENEMY_CONFIGS.phaser.speedPxPerSecond).toBe(14);
    expect(PHASER_BEHAVIOR_CONFIG).toMatchObject({
      warningDurationMs: 400,
      teleportCooldownMs: 2_000,
      maxDistance: 180,
      warningSectorAngleDeg: 60,
    });
    expect(BASTION_BEHAVIOR_CONFIG.damageReduction).toBe(0.9);
    for (const config of Object.values(ENEMY_CONFIGS)) {
      expect(config.maxHealth).toBeGreaterThan(0);
      expect(config.speedPxPerSecond).toBeGreaterThan(0);
      expect(config.radius).toBeGreaterThan(0);
      expect(config.coreDamage).toBeGreaterThan(0);
    }
  });
});
