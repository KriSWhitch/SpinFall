import { describe, expect, it } from "vitest";

import { CORE_CONFIG, ENEMY_CONFIGS } from "../../../src/game/config/game-config";
import { GatlingCombatSystem } from "../../../src/game/engine/gatling-combat";
import { Phaser } from "../../../src/game/entities/phaser";

describe("Phaser", () => {
  it("announces a direction before teleporting and hides its landing point", () => {
    const phaser = new Phaser("phaser-1", 650, 300, undefined, undefined, () => 0.5);

    expect(phaser.updateTeleport(2_000, 800, 600)).toBe(false);
    expect(phaser.getRenderBehaviorState()).toEqual({
      kind: "phaser-warning",
      directionDeg: 180,
      sectorAngleDeg: 60,
      maxDisplacementPx: 165.6,
    });
    expect(phaser.x).toBe(650);
    expect(phaser.y).toBe(300);
    expect(phaser.updateTeleport(399, 800, 600)).toBe(false);
    expect(phaser.getRenderBehaviorState().kind).toBe("phaser-warning");
    expect(phaser.updateTeleport(1, 800, 600)).toBe(true);
    expect(phaser.getRenderBehaviorState()).toEqual({ kind: "none" });
  });

  it("lands within the configured maximum distance and legal arena bounds", () => {
    const phaser = new Phaser("phaser-1", 650, 300, undefined, undefined, () => 0.5);
    const before = { x: phaser.x, y: phaser.y };
    phaser.updateTeleport(2_000, 800, 600);
    const warning = phaser.getRenderBehaviorState();
    expect(warning).toMatchObject({
      kind: "phaser-warning",
      maxDisplacementPx: 165.6,
    });
    phaser.updateTeleport(400, 800, 600);

    const displacement = Math.hypot(phaser.x - before.x, phaser.y - before.y);
    const arenaRadius = Math.min(800, 600) * 0.46;
    const coreRadius = Math.min(800, 600) * CORE_CONFIG.radiusRatio;
    const distanceFromCore = Math.hypot(phaser.x - 400, phaser.y - 300);
    const distanceFromArenaCenter = distanceFromCore;

    expect(displacement).toBeGreaterThan(0);
    expect(displacement).toBeLessThanOrEqual(165.6);
    expect(distanceFromCore).toBeGreaterThanOrEqual(
      coreRadius + phaser.config.radius,
    );
    expect(distanceFromArenaCenter).toBeLessThanOrEqual(
      arenaRadius - phaser.config.radius,
    );
    expect(phaser.x).toBeLessThan(before.x);
  });

  it("aims its warning toward the core instead of a random heading", () => {
    const phaser = new Phaser("phaser-1", 650, 300, undefined, undefined, () => 0);

    phaser.updateTeleport(2_000, 800, 600);

    expect(phaser.getRenderBehaviorState()).toEqual({
      kind: "phaser-warning",
      directionDeg: 180,
      sectorAngleDeg: 60,
      maxDisplacementPx: 165.6,
    });
  });

  it("uses the landing limit as the warning extent at multiple arena sizes", () => {
    const arenas = [
      { width: 360, height: 800, x: 300, y: 400, maxDisplacementPx: 99.36 },
      { width: 800, height: 600, x: 650, y: 300, maxDisplacementPx: 165.6 },
      { width: 1_600, height: 900, x: 1_050, y: 450, maxDisplacementPx: 180 },
    ];

    for (const arena of arenas) {
      const phaser = new Phaser(
        "phaser-1",
        arena.x,
        arena.y,
        undefined,
        undefined,
        () => 0.5,
      );
      phaser.updateTeleport(2_000, arena.width, arena.height);
      const warning = phaser.getRenderBehaviorState();
      expect(warning).toMatchObject({
        kind: "phaser-warning",
        maxDisplacementPx: arena.maxDisplacementPx,
      });
      phaser.updateTeleport(400, arena.width, arena.height);

      expect(
        Math.hypot(phaser.x - arena.x, phaser.y - arena.y),
      ).toBeLessThanOrEqual(arena.maxDisplacementPx);
    }
  });

  it("remains targetable during its warning without taking pre-impact damage", () => {
    const phaser = new Phaser("phaser-1", 100, 0);
    phaser.updateTeleport(2_000, 800, 600);
    const healthBefore = phaser.health;

    const hit = new GatlingCombatSystem().update(
      0,
      "running",
      [phaser],
      0,
      0,
      0,
    );

    expect(phaser.health).toBe(healthBefore);
    expect(hit).toMatchObject({
      weaponType: "gatling",
      targetId: "phaser-1",
    });
    expect(phaser.config.maxHealth).toBe(ENEMY_CONFIGS.phaser.maxHealth);
  });

  it("does not start another warning before the teleport cooldown expires", () => {
    const phaser = new Phaser("phaser-1", 650, 300, undefined, undefined, () => 0.5);

    phaser.updateTeleport(2_000, 800, 600);
    phaser.updateTeleport(400, 800, 600);
    phaser.updateTeleport(1_999, 800, 600);

    expect(phaser.getRenderBehaviorState()).toEqual({ kind: "none" });
    phaser.updateTeleport(1, 800, 600);
    expect(phaser.getRenderBehaviorState().kind).toBe("phaser-warning");
  });
});
