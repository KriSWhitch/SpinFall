import { ATTACK_TRAVEL_SPEEDS, STARTER_GATLING_CONFIG } from "../config/game-config";
import type { GatlingConfig } from "../config/game-config.types";
import { RUN_PROGRESSION_CONFIG } from "../config/progression-config";
import type { CombatTarget } from "../entities/combat-target.types";
import type { RunPhase } from "./run-state.types";
import { findGatlingTargets } from "./gatling-combat.helpers";
import { getUnitAttackDirection } from "./weapon-attack-launch";
import type { WeaponAttackLaunch } from "./weapon-attack-launch.types";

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
