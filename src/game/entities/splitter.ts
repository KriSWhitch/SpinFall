import {
  ENEMY_CONFIGS,
  SPLITTER_BEHAVIOR_CONFIG,
  type EnemyConfig,
} from "../config/game-config";
import {
  moveEnemyTowardCore,
  type CorePosition,
  type EnemyState,
} from "./enemy-state";

export class Splitter implements EnemyState {
  readonly type = "splitter";
  health: number;
  private hasSplit = false;

  constructor(
    readonly id: string,
    public x: number,
    public y: number,
    readonly config: EnemyConfig = ENEMY_CONFIGS.splitter,
  ) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new RangeError("Splitter coordinates must be finite numbers.");
    }
    this.health = config.maxHealth;
  }

  moveToward(core: CorePosition, deltaMs: number): void {
    moveEnemyTowardCore(this, core, deltaMs);
  }

  split(): SplitterFragment[] {
    if (this.health > 0) {
      throw new RangeError("A Splitter must be defeated before it can split.");
    }
    if (this.hasSplit) {
      throw new RangeError("A Splitter can split only once.");
    }
    this.hasSplit = true;

    return Array.from(
      { length: SPLITTER_BEHAVIOR_CONFIG.fragmentCount },
      (_, index) => {
        const angle = (index * Math.PI * 2) / SPLITTER_BEHAVIOR_CONFIG.fragmentCount;
        const separation = this.config.radius + ENEMY_CONFIGS["splitter-fragment"].radius;
        const fragmentConfig = {
          ...ENEMY_CONFIGS["splitter-fragment"],
          maxHealth:
            this.config.maxHealth *
            SPLITTER_BEHAVIOR_CONFIG.fragmentHealthRatio,
        };
        return new SplitterFragment(
          `${this.id}-fragment-${index + 1}`,
          this.id,
          this.x + Math.cos(angle) * separation,
          this.y + Math.sin(angle) * separation,
          fragmentConfig,
        );
      },
    );
  }
}

export class SplitterFragment implements EnemyState {
  readonly type = "splitter-fragment";
  health: number;

  constructor(
    readonly id: string,
    readonly familyId: string,
    public x: number,
    public y: number,
    readonly config: EnemyConfig = ENEMY_CONFIGS["splitter-fragment"],
  ) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new RangeError("Splitter fragment coordinates must be finite numbers.");
    }
    this.health = config.maxHealth;
  }

  moveToward(core: CorePosition, deltaMs: number): void {
    moveEnemyTowardCore(this, core, deltaMs);
  }
}
