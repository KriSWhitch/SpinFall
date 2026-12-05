import {
  SWARMER_CONFIG,
  type EnemyConfig,
} from "../config/game-config";
import {
  moveEnemyTowardCore,
  type CorePosition,
  type EnemyState,
} from "./enemy-state";

export type { CorePosition } from "./enemy-state";

export class Swarmer implements EnemyState {
  readonly type = "swarmer";
  health: number;

  constructor(
    readonly id: string,
    public x: number,
    public y: number,
    readonly config: EnemyConfig = SWARMER_CONFIG,
  ) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new RangeError("Swarmer coordinates must be finite numbers.");
    }
    this.health = config.maxHealth;
  }

  moveToward(core: CorePosition, deltaMs: number): void {
    moveEnemyTowardCore(this, core, deltaMs);
  }
}
