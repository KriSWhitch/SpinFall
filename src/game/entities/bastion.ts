import { BASTION_BEHAVIOR_CONFIG, ENEMY_CONFIGS } from "../config/game-config";
import type { BastionBehaviorConfig, EnemyConfig } from "../config/game-config.types";
import {
  moveEnemyTowardCore,
} from "./enemy-state.helpers";
import type { CorePosition, EnemyState } from "./enemy-state.types";

export class Bastion implements EnemyState {
  readonly type = "bastion";
  health: number;
  shieldActive = true;
  private cycleElapsedMs = 0;

  constructor(
    readonly id: string,
    public x: number,
    public y: number,
    readonly config: EnemyConfig = ENEMY_CONFIGS.bastion,
    readonly shieldConfig: BastionBehaviorConfig = BASTION_BEHAVIOR_CONFIG,
  ) {
    if (
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      !Number.isFinite(shieldConfig.shieldRadius) ||
      shieldConfig.shieldRadius < 0 ||
      !Number.isFinite(shieldConfig.damageReduction) ||
      shieldConfig.damageReduction < 0 ||
      shieldConfig.damageReduction > 1 ||
      !Number.isFinite(shieldConfig.shieldDurationMs) ||
      shieldConfig.shieldDurationMs <= 0 ||
      !Number.isFinite(shieldConfig.cycleDurationMs) ||
      shieldConfig.cycleDurationMs <= 0 ||
      shieldConfig.shieldDurationMs > shieldConfig.cycleDurationMs ||
      !Number.isFinite(shieldConfig.shieldedSpeedRatio) ||
      shieldConfig.shieldedSpeedRatio < 0
    ) {
      throw new RangeError("Bastion coordinates or shield configuration are invalid.");
    }
    this.health = config.maxHealth;
  }

  moveToward(core: CorePosition, deltaMs: number): void {
    moveEnemyTowardCore(
      this,
      core,
      deltaMs,
      this.shieldActive ? this.shieldConfig.shieldedSpeedRatio : 1,
    );
  }

  updateShield(deltaMs: number): void {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new RangeError("Shield delta must be finite and non-negative.");
    }
    this.cycleElapsedMs =
      (this.cycleElapsedMs + deltaMs) % this.shieldConfig.cycleDurationMs;
    this.shieldActive =
      this.cycleElapsedMs < this.shieldConfig.shieldDurationMs;
  }

  getRenderBehaviorState():
    | { kind: "bastion-shield"; active: boolean; radius: number }
    | { kind: "none" } {
    return {
      kind: "bastion-shield",
      active: this.shieldActive,
      radius: this.shieldConfig.shieldRadius,
    };
  }
}
