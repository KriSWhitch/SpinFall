import {
  ATTACK_TRAVEL_SPEEDS,
  STARTER_GATLING_CONFIG,
  type GatlingConfig,
  type WeaponConfig,
} from "../config/game-config";
import { RUN_PROGRESSION_CONFIG } from "../config/progression-config";
import type { CombatTarget } from "../entities/combat-target";
import { isEclipseObeliskTarget } from "../entities/combat-target";
import {
  getShortestAngleDifferenceDeg,
  normalizeAngleDegrees,
} from "./turret-angles";
import type { RunPhase } from "./run-state";
import {
  getUnitAttackDirection,
  type WeaponAttackLaunch,
} from "./weapon-attack-launch";

export function findGatlingTarget<T extends CombatTarget>(
  enemies: readonly T[],
  coreX: number,
  coreY: number,
  turretAngleDeg: number,
  config: WeaponConfig = STARTER_GATLING_CONFIG,
): T | null {
  return (
    findGatlingTargets(enemies, coreX, coreY, turretAngleDeg, config, 1)[0] ??
    null
  );
}

export function findGatlingTargets<T extends CombatTarget>(
  enemies: readonly T[],
  coreX: number,
  coreY: number,
  turretAngleDeg: number,
  config: WeaponConfig = STARTER_GATLING_CONFIG,
  maxTargets = 1,
): T[] {
  if (!Number.isFinite(coreX) || !Number.isFinite(coreY)) {
    throw new RangeError("Core coordinates must be finite numbers.");
  }
  if (
    !Number.isSafeInteger(maxTargets) ||
    maxTargets < 1 ||
    maxTargets > RUN_PROGRESSION_CONFIG.caps.maxGatlingTargets
  ) {
    throw new RangeError("Gatling target count is outside its configured limits.");
  }

  const bearingDeg = normalizeAngleDegrees(turretAngleDeg);
  const candidates: {
    readonly target: T;
    readonly distanceSquared: number;
    readonly order: number;
  }[] = [];

  for (const [order, enemy] of enemies.entries()) {
    if (
      !Number.isFinite(enemy.x) ||
      !Number.isFinite(enemy.y) ||
      !Number.isFinite(enemy.health)
    ) {
      throw new RangeError("Enemy combat values must be finite numbers.");
    }
    if (enemy.health <= 0) {
      continue;
    }

    const deltaX = enemy.x - coreX;
    const deltaY = enemy.y - coreY;
    const distanceSquared = deltaX * deltaX + deltaY * deltaY;
    if (distanceSquared > config.range * config.range) {
      continue;
    }

    const targetAngleDeg =
      (Math.atan2(deltaY, deltaX) * 180) / Math.PI;
    const angleDifference = getShortestAngleDifferenceDeg(
      targetAngleDeg,
      bearingDeg,
    );
    if (Math.abs(angleDifference) > config.sectorAngleDeg / 2) {
      continue;
    }

    candidates.push({ target: enemy, distanceSquared, order });
  }

  candidates.sort(
    (left, right) => {
      const priorityDifference =
        Number(isEclipseObeliskTarget(left.target)) -
        Number(isEclipseObeliskTarget(right.target));
      return (
        priorityDifference ||
        left.distanceSquared - right.distanceSquared ||
        right.order - left.order
      );
    },
  );
  return candidates.slice(0, maxTargets).map(({ target }) => target);
}

export class GatlingCombatSystem {
  private cooldownRemainingMs = 0;

  constructor(
    private readonly config: GatlingConfig = STARTER_GATLING_CONFIG,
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
      !Number.isSafeInteger(config.maxTargets) ||
      config.maxTargets < 1 ||
      config.maxTargets > RUN_PROGRESSION_CONFIG.caps.maxGatlingTargets
    ) {
      throw new RangeError("Gatling configuration is invalid.");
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

    const targets = findGatlingTargets(
      enemies,
      coreX,
      coreY,
      turretAngleDeg,
      this.config,
      this.config.maxTargets,
    );
    const [target, ...additionalTargets] = targets;
    if (!target) {
      return null;
    }

    this.cooldownRemainingMs = this.config.attackIntervalMs;
    const origin = { x: coreX, y: coreY };
    return {
      weaponType: "gatling",
      targetId: target.id,
      origin,
      direction: getUnitAttackDirection(origin, target, turretAngleDeg),
      ...(additionalTargets.length > 0
        ? {
            additionalTargets: additionalTargets.map((additionalTarget) => ({
              targetId: additionalTarget.id,
              direction: getUnitAttackDirection(
                origin,
                additionalTarget,
                turretAngleDeg,
              ),
            })),
          }
        : {}),
      damage: this.config.damage,
      range: this.config.range,
      speedPxPerSecond: ATTACK_TRAVEL_SPEEDS.gatling,
    };
  }

  update<T extends CombatTarget>(
    deltaMs: number,
    phase: RunPhase,
    enemies: readonly T[],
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
}
