import {
  ENEMY_CONFIGS,
  type EnemyConfig,
} from "../config/game-config";
import {
  moveEnemyTowardCore,
  type CorePosition,
  type EnemyState,
} from "./enemy-state";

export class Tank implements EnemyState {
  readonly type = "tank";
  health: number;

  constructor(
    readonly id: string,
    public x: number,
    public y: number,
    readonly config: EnemyConfig = ENEMY_CONFIGS.tank,
  ) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new RangeError("Tank coordinates must be finite numbers.");
    }
    this.health = config.maxHealth;
  }

  moveToward(core: CorePosition, deltaMs: number): void {
    moveEnemyTowardCore(this, core, deltaMs);
  }
}
