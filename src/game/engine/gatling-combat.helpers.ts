import { STARTER_GATLING_CONFIG } from "../config/game-config";
import type { WeaponConfig } from "../config/game-config.types";
import { RUN_PROGRESSION_CONFIG } from "../config/progression-config";
import type { CombatTarget } from "../entities/combat-target.types";
import { isEclipseObeliskTarget } from "../entities/combat-target";
import {
  getShortestAngleDifferenceDeg,
  normalizeAngleDegrees,
} from "./turret-angles";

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
