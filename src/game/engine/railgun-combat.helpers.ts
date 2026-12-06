import { WEAPON_CONFIGS } from "../config/game-config";
import type { RailgunConfig } from "../config/game-config.types";
import type { CombatTarget } from "../entities/combat-target.types";
import { isEclipseObeliskTarget } from "../entities/combat-target";
import {
  getShortestAngleDifferenceDeg,
  normalizeAngleDegrees,
} from "./turret-angles";

function getTargetPriority(type: CombatTarget["type"]): number {
  switch (type) {
    case "conductor":
    case "phaser":
    case "bastion":
      return 3;
    case "tank":
      return 2;
    case "splitter":
    case "splitter-fragment":
      return 1;
    case "swarmer":
      return 0;
    case "eclipse-obelisk":
      return -1;
  }
}

export function findRailgunTarget(
  enemies: readonly CombatTarget[],
  coreX: number,
  coreY: number,
  turretAngleDeg: number,
  config: RailgunConfig = WEAPON_CONFIGS.railgun,
): CombatTarget | null {
  if (!Number.isFinite(coreX) || !Number.isFinite(coreY)) {
    throw new RangeError("Core coordinates must be finite numbers.");
  }

  const bearingDeg = normalizeAngleDegrees(turretAngleDeg);
  let selectedTarget: CombatTarget | null = null;
  let selectedPriority = -1;
  let selectedDistanceSquared = config.range * config.range;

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
    if (distanceSquared > config.range * config.range) {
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

    const priority = isEclipseObeliskTarget(enemy)
      ? -1
      : getTargetPriority(enemy.type);
    if (
      priority > selectedPriority ||
      (priority === selectedPriority &&
        distanceSquared < selectedDistanceSquared)
    ) {
      selectedTarget = enemy;
      selectedPriority = priority;
      selectedDistanceSquared = distanceSquared;
    }
  }

  return selectedTarget;
}
