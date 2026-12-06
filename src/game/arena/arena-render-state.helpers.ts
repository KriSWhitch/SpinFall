import type { EnemyState } from "../entities/enemy-state.types";
import type {
  ArenaEnemyRenderState,
  EnemyBehaviorRenderState,
} from "./arena-render-state.types";

export function toArenaEnemyRenderState(
  enemy: EnemyState,
  behavior: EnemyBehaviorRenderState = { kind: "none" },
): ArenaEnemyRenderState {
  return {
    type: enemy.type,
    x: enemy.x,
    y: enemy.y,
    radius: enemy.config.radius,
    health: enemy.health,
    maxHealth: enemy.config.maxHealth,
    behavior,
  };
}
