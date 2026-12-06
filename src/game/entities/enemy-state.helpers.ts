import { ENEMY_MOVEMENT_SPEED_MULTIPLIER } from "../config/game-config";
import type { CorePosition, EnemyState } from "./enemy-state.types";

export function moveEnemyTowardCore(
  enemy: Pick<EnemyState, "x" | "y" | "config">,
  core: CorePosition,
  deltaMs: number,
  speedMultiplier = 1,
): void {
  if (
    !Number.isFinite(enemy.x) ||
    !Number.isFinite(enemy.y) ||
    !Number.isFinite(core.x) ||
    !Number.isFinite(core.y) ||
    !Number.isFinite(deltaMs) ||
    deltaMs < 0 ||
    !Number.isFinite(speedMultiplier) ||
    speedMultiplier < 0
  ) {
    throw new RangeError(
      "Enemy and core values and speed multiplier must be finite and valid.",
    );
  }

  const deltaX = core.x - enemy.x;
  const deltaY = core.y - enemy.y;
  const distance = Math.hypot(deltaX, deltaY);
  if (distance === 0 || deltaMs === 0) {
    return;
  }

  const distanceToMove = Math.min(
    (enemy.config.speedPxPerSecond *
      speedMultiplier *
      ENEMY_MOVEMENT_SPEED_MULTIPLIER *
      deltaMs) /
      1_000,
    distance,
  );
  enemy.x += (deltaX / distance) * distanceToMove;
  enemy.y += (deltaY / distance) * distanceToMove;
}
