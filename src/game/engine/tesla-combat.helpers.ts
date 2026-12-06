import { WEAPON_CONFIGS } from "../config/game-config";
import type { TeslaConfig } from "../config/game-config.types";
import type { CombatTarget } from "../entities/combat-target.types";
import { isEclipseObeliskTarget } from "../entities/combat-target";
import {
  getShortestAngleDifferenceDeg,
  normalizeAngleDegrees,
} from "./turret-angles";

export function findTeslaInitialTarget(
  enemies: readonly CombatTarget[],
  coreX: number,
  coreY: number,
  turretAngleDeg: number,
  config: TeslaConfig = WEAPON_CONFIGS.tesla,
): CombatTarget | null {
  if (!Number.isFinite(coreX) || !Number.isFinite(coreY)) {
    throw new RangeError("Core coordinates must be finite numbers.");
  }

  const bearingDeg = normalizeAngleDegrees(turretAngleDeg);
  let selectedTarget: CombatTarget | null = null;
  let closestDistanceSquared = config.range * config.range;

  for (const enemy of enemies) {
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
    const isObelisk = isEclipseObeliskTarget(enemy);
    if (distanceSquared > config.range * config.range) {
      continue;
    }
    if (
      selectedTarget &&
      (!isEclipseObeliskTarget(selectedTarget) && isObelisk ||
        isEclipseObeliskTarget(selectedTarget) === isObelisk &&
          distanceSquared > closestDistanceSquared)
    ) {
      continue;
    }

    const targetAngleDeg = (Math.atan2(deltaY, deltaX) * 180) / Math.PI;
    const angleDifference = getShortestAngleDifferenceDeg(
      targetAngleDeg,
      bearingDeg,
    );
    if (Math.abs(angleDifference) > config.sectorAngleDeg / 2) {
      continue;
    }

    if (
      !selectedTarget ||
      (isEclipseObeliskTarget(selectedTarget) && !isObelisk) ||
      (isEclipseObeliskTarget(selectedTarget) === isObelisk &&
        distanceSquared < closestDistanceSquared)
    ) {
      selectedTarget = enemy;
      closestDistanceSquared = distanceSquared;
    }
  }

  return selectedTarget;
}
