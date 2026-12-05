import {
  ATTACK_TRAVEL_SPEEDS,
  WEAPON_CONFIGS,
  type ScatterConfig,
} from "../config/game-config";
import type { CombatTarget } from "../entities/combat-target";
import { isEclipseObeliskTarget } from "../entities/combat-target";
import { getRayCircleIntersectionDistance } from "./combat-geometry";
import { normalizeAngleDegrees } from "./turret-angles";
import type { RunPhase } from "./run-state";
import type { WeaponAttackLaunch } from "./weapon-attack-launch";

interface PelletTargetResult {
  readonly target: CombatTarget | null;
  readonly intersectionDistance: number;
}

function getPelletDirection(
  bearingDeg: number,
  config: ScatterConfig,
  pelletIndex: number,
): { directionX: number; directionY: number } {
  const angleStep =
    config.pelletCount === 1
      ? 0
      : config.sectorAngleDeg / (config.pelletCount - 1);
  const offsetDeg =
    config.pelletCount === 1
      ? 0
      : -config.sectorAngleDeg / 2 + angleStep * pelletIndex;
  const angleRad =
    (normalizeAngleDegrees(bearingDeg + offsetDeg) * Math.PI) / 180;
  return {
    directionX: Math.cos(angleRad),
    directionY: Math.sin(angleRad),
  };
}

export class ScatterCombatSystem {
  private cooldownRemainingMs = 0;

  constructor(
    private readonly config: ScatterConfig = WEAPON_CONFIGS.scatter,
  ) {
    if (
      !Number.isFinite(config.damage) ||
      config.damage <= 0 ||
      !Number.isFinite(config.attackIntervalMs) ||
      config.attackIntervalMs <= 0 ||
      !Number.isFinite(config.range) ||
      config.range <= 0 ||
      !Number.isFinite(config.sectorAngleDeg) ||
      config.sectorAngleDeg <= 0 ||
      config.sectorAngleDeg > 360 ||
      !Number.isInteger(config.pelletCount) ||
      config.pelletCount <= 0
    ) {
      throw new RangeError("Scatter configuration is invalid.");
    }
  }

  reset(): void {
    this.cooldownRemainingMs = 0;
  }

  launch(
    deltaMs: number,
    phase: RunPhase,
    enemies: readonly CombatTarget[],
    coreX: number,
    coreY: number,
    turretAngleDeg: number,
  ): WeaponAttackLaunch | null {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new RangeError("Combat delta must be a finite, non-negative number.");
    }
    if (phase !== "running") {
      return null;
    }

    this.cooldownRemainingMs = Math.max(
      0,
      this.cooldownRemainingMs - deltaMs,
    );
    if (this.cooldownRemainingMs > 0) {
      return null;
    }
    if (!Number.isFinite(coreX) || !Number.isFinite(coreY)) {
      throw new RangeError("Core coordinates must be finite numbers.");
    }

    const bearingDeg = normalizeAngleDegrees(turretAngleDeg);
    const potentialTargets = this.findPelletTargets(
      enemies,
      coreX,
      coreY,
      bearingDeg,
    );
    if (!potentialTargets.some(({ target }) => target !== null)) {
      return null;
    }

    this.cooldownRemainingMs = this.config.attackIntervalMs;
    const pellets = Array.from(
      { length: this.config.pelletCount },
      (_, pelletIndex) => {
        const { directionX, directionY } = getPelletDirection(
          bearingDeg,
          this.config,
          pelletIndex,
        );
        return { x: directionX, y: directionY };
      },
    );
    return {
      weaponType: "scatter",
      origin: { x: coreX, y: coreY },
      pellets,
      damage: this.config.damage,
      range: this.config.range,
      speedPxPerSecond: ATTACK_TRAVEL_SPEEDS.scatter,
    };
  }

  update(
    deltaMs: number,
    phase: RunPhase,
    enemies: readonly CombatTarget[],
    coreX: number,
    coreY: number,
    turretAngleDeg: number,
  ): WeaponAttackLaunch | null {
    return this.launch(
      deltaMs,
      phase,
      enemies,
      coreX,
      coreY,
      turretAngleDeg,
    );
  }

  private findPelletTargets(
    enemies: readonly CombatTarget[],
    coreX: number,
    coreY: number,
    bearingDeg: number,
  ): PelletTargetResult[] {
    const pelletTargets: PelletTargetResult[] = [];
    for (let pelletIndex = 0; pelletIndex < this.config.pelletCount; pelletIndex += 1) {
      const { directionX, directionY } = getPelletDirection(
        bearingDeg,
        this.config,
        pelletIndex,
      );
      let firstEnemy: CombatTarget | null = null;
      let firstEnemyDistance = this.config.range;
      let firstObelisk: CombatTarget | null = null;
      let firstObeliskDistance = this.config.range;

      for (const enemy of enemies) {
        if (
          !Number.isFinite(enemy.x) ||
          !Number.isFinite(enemy.y) ||
          !Number.isFinite(enemy.health) ||
          !Number.isFinite(enemy.config.radius) ||
          enemy.config.radius <= 0
        ) {
          throw new RangeError("Enemy combat values must be finite and valid.");
        }
        if (enemy.health <= 0) {
          continue;
        }

        const intersectionDistance = getRayCircleIntersectionDistance(
          coreX,
          coreY,
          directionX,
          directionY,
          this.config.range,
          enemy.x,
          enemy.y,
          enemy.config.radius,
        );
        if (intersectionDistance === null) {
          continue;
        }
        if (isEclipseObeliskTarget(enemy)) {
          if (intersectionDistance < firstObeliskDistance) {
            firstObelisk = enemy;
            firstObeliskDistance = intersectionDistance;
          }
        } else if (intersectionDistance < firstEnemyDistance) {
          firstEnemy = enemy;
          firstEnemyDistance = intersectionDistance;
        }
      }

      const target = firstEnemy ?? firstObelisk;
      pelletTargets.push({
        target,
        intersectionDistance: firstEnemy
          ? firstEnemyDistance
          : firstObeliskDistance,
      });
    }

    return pelletTargets;
  }
}
