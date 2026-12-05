import {
  CORE_CONFIG,
  type CoreConfig,
} from "../config/game-config";
import type { EnemyState } from "../entities/enemy-state";
import { GameUiBridge } from "./game-ui-bridge";

export interface CoreCollisionResult {
  readonly damagedEnemyIds: readonly string[];
  readonly health: number;
  readonly defeated: boolean;
}

export class CoreCollisionSystem {
  private currentHealth: number;
  private defeatPublished = false;

  constructor(
    private readonly bridge: GameUiBridge,
    private readonly config: CoreConfig = CORE_CONFIG,
  ) {
    if (
      !Number.isFinite(config.maxHealth) ||
      config.maxHealth <= 0 ||
      !Number.isFinite(config.radiusRatio) ||
      config.radiusRatio <= 0
    ) {
      throw new RangeError("Core configuration is invalid.");
    }
    this.currentHealth = config.maxHealth;
  }

  get health(): number {
    return this.currentHealth;
  }

  get maxHealth(): number {
    return this.config.maxHealth;
  }

  reset(): void {
    this.currentHealth = this.config.maxHealth;
    this.defeatPublished = false;
  }

  update(
    enemies: EnemyState[],
    width: number,
    height: number,
  ): CoreCollisionResult {
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
      throw new RangeError("Arena dimensions must be positive finite numbers.");
    }
    if (this.defeatPublished) {
      return {
        damagedEnemyIds: [],
        health: this.currentHealth,
        defeated: true,
      };
    }

    const coreX = width / 2;
    const coreY = height / 2;
    const coreRadius = Math.min(width, height) * this.config.radiusRatio;
    const damagedEnemyIds: string[] = [];

    for (let index = 0; index < enemies.length; ) {
      const enemy = enemies[index];
      const collisionRadius = coreRadius + enemy.config.radius;
      const deltaX = enemy.x - coreX;
      const deltaY = enemy.y - coreY;

      if (deltaX * deltaX + deltaY * deltaY > collisionRadius * collisionRadius) {
        index += 1;
        continue;
      }

      this.currentHealth = Math.max(
        0,
        this.currentHealth - enemy.config.coreDamage,
      );
      damagedEnemyIds.push(enemy.id);
      enemies.splice(index, 1);
      this.bridge.publishAudioCue("core-damaged");

      if (this.currentHealth === 0) {
        this.defeatPublished = true;
        this.bridge.publishEvent({ type: "run-defeated" });
        break;
      }
    }

    return {
      damagedEnemyIds,
      health: this.currentHealth,
      defeated: this.defeatPublished,
    };
  }
}
