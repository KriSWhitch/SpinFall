import { ATTACK_TRAVEL_SPEEDS, WEAPON_CONFIGS } from "../config/game-config";
import type { RailgunConfig } from "../config/game-config.types";
import type { CombatTarget } from "../entities/combat-target.types";
import type { RunPhase } from "./run-state.types";
import { findRailgunTarget } from "./railgun-combat.helpers";
import { getUnitAttackDirection } from "./weapon-attack-launch";
import type { WeaponAttackLaunch } from "./weapon-attack-launch.types";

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
