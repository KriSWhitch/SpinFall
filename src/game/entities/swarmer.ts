import { SWARMER_CONFIG } from "../config/game-config";
import type { EnemyConfig } from "../config/game-config.types";
import { moveEnemyTowardCore } from "./enemy-state.helpers";
import type { CorePosition, EnemyState } from "./enemy-state.types";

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
