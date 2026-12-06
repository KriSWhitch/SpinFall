import { CORE_CONFIG, ENEMY_CONFIGS, PHASER_BEHAVIOR_CONFIG } from "../config/game-config";
import type { EnemyConfig, PhaserBehaviorConfig } from "../config/game-config.types";
import { moveEnemyTowardCore } from "./enemy-state.helpers";
import type { CorePosition, EnemyState } from "./enemy-state.types";
import {
  PHASER_ARENA_RADIUS_RATIO,
  PHASER_LANDING_ATTEMPT_LIMIT,
} from "./phaser.constants";

export class Phaser implements EnemyState {
  readonly type = "phaser";
  health: number;
  private cooldownRemainingMs: number;
  private warningRemainingMs = 0;
  private warningDirectionDeg: number | null = null;
  private maxDisplacementPx = 0;

  constructor(
    readonly id: string,
    public x: number,
    public y: number,
    readonly config: EnemyConfig = ENEMY_CONFIGS.phaser,
    readonly teleportConfig: PhaserBehaviorConfig = PHASER_BEHAVIOR_CONFIG,
    private readonly random: () => number = Math.random,
  ) {
    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      !Number.isFinite(teleportConfig.warningDurationMs) ||
      teleportConfig.warningDurationMs <= 0 ||
      !Number.isFinite(teleportConfig.teleportCooldownMs) ||
      teleportConfig.teleportCooldownMs <= 0 ||
      !Number.isFinite(teleportConfig.maxArenaRadiusRatio) ||
      teleportConfig.maxArenaRadiusRatio <= 0 ||
      teleportConfig.maxArenaRadiusRatio > 1 ||
      !Number.isFinite(teleportConfig.maxDistance) ||
      teleportConfig.maxDistance <= 0 ||
      !Number.isFinite(teleportConfig.warningSectorAngleDeg) ||
      teleportConfig.warningSectorAngleDeg <= 0 ||
      teleportConfig.warningSectorAngleDeg > 360
    ) {
      throw new RangeError("Phaser coordinates or teleport configuration are invalid.");
    }
    this.health = config.maxHealth;
    this.cooldownRemainingMs = teleportConfig.teleportCooldownMs;
  }

  moveToward(core: CorePosition, deltaMs: number): void {
    moveEnemyTowardCore(this, core, deltaMs);
  }

  updateTeleport(deltaMs: number, width: number, height: number): boolean {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new RangeError("Teleport delta must be finite and non-negative.");
    }
    if (
      !Number.isFinite(width) ||
      !Number.isFinite(height) ||
      width <= 0 ||
      height <= 0
    ) {
      throw new RangeError("Arena dimensions must be positive finite numbers.");
    }

    const maxDisplacementPx = this.getMaximumDisplacement(width, height);
    this.maxDisplacementPx = maxDisplacementPx;

    if (this.warningRemainingMs > 0) {
      this.warningRemainingMs = Math.max(
        0,
        this.warningRemainingMs - deltaMs,
      );
      if (this.warningRemainingMs > 0) {
        return false;
      }

      const directionDeg = this.warningDirectionDeg;
      this.warningDirectionDeg = null;
      this.cooldownRemainingMs = this.teleportConfig.teleportCooldownMs;
      const landingPoint =
        directionDeg === null
          ? null
          : this.findLegalLandingPoint(
              directionDeg,
              width,
              height,
              maxDisplacementPx,
            );
      if (!landingPoint) {
        return false;
      }

      this.x = landingPoint.x;
      this.y = landingPoint.y;
      return true;
    }

    this.cooldownRemainingMs = Math.max(
      0,
      this.cooldownRemainingMs - deltaMs,
    );
    if (this.cooldownRemainingMs > 0) {
      return false;
    }

    this.warningDirectionDeg =
      (Math.atan2(height / 2 - this.y, width / 2 - this.x) * 180) / Math.PI;
    this.warningDirectionDeg =
      (this.warningDirectionDeg + 360) % 360;
    this.warningRemainingMs = this.teleportConfig.warningDurationMs;
    return false;
  }

  getRenderBehaviorState():
    | {
        kind: "phaser-warning";
        directionDeg: number;
        sectorAngleDeg: number;
        maxDisplacementPx: number;
      }
    | { kind: "none" } {
    if (this.warningDirectionDeg === null) {
      return { kind: "none" };
    }
    return {
      kind: "phaser-warning",
      directionDeg: this.warningDirectionDeg,
      sectorAngleDeg: this.teleportConfig.warningSectorAngleDeg,
      maxDisplacementPx: this.maxDisplacementPx,
    };
  }

  private getMaximumDisplacement(width: number, height: number): number {
    const arenaRadius = Math.min(width, height) * PHASER_ARENA_RADIUS_RATIO;
    return Math.min(
      arenaRadius * this.teleportConfig.maxArenaRadiusRatio,
      this.teleportConfig.maxDistance,
    );
  }

  private findLegalLandingPoint(
    warningDirectionDeg: number,
    width: number,
    height: number,
    maxDisplacementPx: number,
  ): CorePosition | null {
    const arenaCenterX = width / 2;
    const arenaCenterY = height / 2;
    const arenaRadius = Math.min(width, height) * PHASER_ARENA_RADIUS_RATIO;
    const minimumCoreDistance =
      Math.min(width, height) * CORE_CONFIG.radiusRatio + this.config.radius;
    const maximumCoreDistance = arenaRadius - this.config.radius;
    if (minimumCoreDistance > maximumCoreDistance) {
      return null;
    }

    for (
      let attempt = 0;
      attempt < PHASER_LANDING_ATTEMPT_LIMIT;
      attempt += 1
    ) {
      const angleOffset =
        (this.randomSample() - 0.5) *
        this.teleportConfig.warningSectorAngleDeg;
      const angleRad =
        ((warningDirectionDeg + angleOffset) * Math.PI) / 180;
      const distance = this.randomSample() * maxDisplacementPx;
      if (distance <= Number.EPSILON) {
        continue;
      }

      const x = this.x + Math.cos(angleRad) * distance;
      const y = this.y + Math.sin(angleRad) * distance;
      const distanceFromCenter = Math.hypot(
        x - arenaCenterX,
        y - arenaCenterY,
      );
      const distanceFromCore = Math.hypot(
        x - arenaCenterX,
        y - arenaCenterY,
      );
      if (
        distanceFromCenter <= maximumCoreDistance &&
        distanceFromCore >= minimumCoreDistance
      ) {
        return { x, y };
      }
    }

    return null;
  }

  private randomSample(): number {
    const sample = this.random();
    if (!Number.isFinite(sample) || sample < 0 || sample > 1) {
      throw new RangeError("Random source must return a value between zero and one.");
    }
    return sample;
  }
}
