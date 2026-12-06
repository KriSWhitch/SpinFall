import { CONDUCTOR_BEHAVIOR_CONFIG, ENEMY_CONFIGS } from "../config/game-config";
import type { ConductorBehaviorConfig, EnemyConfig } from "../config/game-config.types";
import {
  moveEnemyTowardCore,
} from "./enemy-state.helpers";
import type { CorePosition, EnemyState } from "./enemy-state.types";

export class Conductor implements EnemyState {
  readonly type = "conductor";
  health: number;

  constructor(
    readonly id: string,
    public x: number,
    public y: number,
    readonly config: EnemyConfig = ENEMY_CONFIGS.conductor,
    readonly auraConfig: ConductorBehaviorConfig = CONDUCTOR_BEHAVIOR_CONFIG,
  ) {
    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      !Number.isFinite(auraConfig.auraRadius) ||
      auraConfig.auraRadius < 0 ||
      !Number.isFinite(auraConfig.movementSpeedBonus) ||
      auraConfig.movementSpeedBonus < 0
    ) {
      throw new RangeError("Conductor coordinates must be finite numbers.");
    }
    this.health = config.maxHealth;
  }

  moveToward(core: CorePosition, deltaMs: number): void {
    moveEnemyTowardCore(this, core, deltaMs);
  }
}
