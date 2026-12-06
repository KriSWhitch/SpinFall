import { Conductor } from "../entities/conductor";
import type { EnemyState } from "../entities/enemy-state.types";

export class ConductorAuraSystem {
  getMovementSpeedMultiplier(
    enemy: EnemyState,
    conductors: readonly Conductor[],
  ): number {
    for (const conductor of conductors) {
      if (this.affects(conductor, enemy)) {
        return 1 + conductor.auraConfig.movementSpeedBonus;
      }
    }
    return 1;
  }

  private affects(conductor: Conductor, enemy: EnemyState): boolean {
    if (
      !Number.isFinite(conductor.health) ||
      !Number.isFinite(enemy.health) ||
      !Number.isFinite(conductor.x) ||
      !Number.isFinite(conductor.y) ||
      !Number.isFinite(enemy.x) ||
      !Number.isFinite(enemy.y)
    ) {
      throw new RangeError("Conductor aura values must be finite.");
    }
    if (conductor === enemy || conductor.health <= 0) {
      return false;
    }

    const deltaX = enemy.x - conductor.x;
    const deltaY = enemy.y - conductor.y;
    const radius = conductor.auraConfig.auraRadius;
    return deltaX * deltaX + deltaY * deltaY <= radius * radius;
  }
}
