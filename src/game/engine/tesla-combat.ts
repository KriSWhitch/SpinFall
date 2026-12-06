import { ATTACK_TRAVEL_SPEEDS, WEAPON_CONFIGS } from "../config/game-config";
import type { TeslaConfig } from "../config/game-config.types";
import type { CombatTarget } from "../entities/combat-target.types";
import type { RunPhase } from "./run-state.types";
import { findTeslaInitialTarget } from "./tesla-combat.helpers";
import { getUnitAttackDirection } from "./weapon-attack-launch";
import type { WeaponAttackLaunch } from "./weapon-attack-launch.types";

export class TeslaCombatSystem {
  private cooldownRemainingMs = 0;

  constructor(
    private readonly config: TeslaConfig = WEAPON_CONFIGS.tesla,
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
      !Number.isInteger(config.maxJumps) ||
      config.maxJumps < 0 ||
      !Number.isFinite(config.jumpDistance) ||
      config.jumpDistance <= 0 ||
      !Number.isFinite(config.damageRetention) ||
      config.damageRetention < 0 ||
      config.damageRetention > 1
    ) {
      throw new RangeError("Tesla configuration is invalid.");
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

    const target = findTeslaInitialTarget(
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
      weaponType: "tesla",
      targetId: target.id,
      targetPosition: { x: target.x, y: target.y },
      origin,
      direction: getUnitAttackDirection(origin, target, turretAngleDeg),
      damage: this.config.damage,
      range: this.config.range,
      speedPxPerSecond: ATTACK_TRAVEL_SPEEDS.tesla,
      maxJumps: this.config.maxJumps,
      jumpDistance: this.config.jumpDistance,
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
