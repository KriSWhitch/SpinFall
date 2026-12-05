import {
  ATTACK_TRAVEL_SPEEDS,
  WEAPON_CONFIGS,
  type RailgunConfig,
} from "../config/game-config";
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

export class RailgunCombatSystem {
  private cooldownRemainingMs = 0;

  constructor(
    private readonly config: RailgunConfig = WEAPON_CONFIGS.railgun,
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
      !Number.isInteger(config.maxHits) ||
      config.maxHits <= 0 ||
      !Number.isFinite(config.damageRetention) ||
      config.damageRetention < 0 ||
      config.damageRetention > 1
    ) {
      throw new RangeError("Railgun configuration is invalid.");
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

    const target = findRailgunTarget(
      enemies,
      coreX,
      coreY,
      turretAngleDeg,
      this.config,
    );
    if (!target) {
      return null;
    }

    this.cooldownRemainingMs = this.config.attackIntervalMs;
    const origin = { x: coreX, y: coreY };
    return {
      weaponType: "railgun",
      targetId: target.id,
      origin,
      direction: getUnitAttackDirection(origin, target, turretAngleDeg),
      damage: this.config.damage,
      range: this.config.range,
      speedPxPerSecond: ATTACK_TRAVEL_SPEEDS.railgun,
      maxHits: this.config.maxHits,
      damageRetention: this.config.damageRetention,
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
}
