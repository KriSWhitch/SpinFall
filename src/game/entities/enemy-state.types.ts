import type { EnemyConfig, EnemyType } from "../config/game-config.types";

export interface CorePosition {
  x: number;
  y: number;
}

export interface EnemyState {
  readonly id: string;
  readonly type: EnemyType;
  x: number;
  y: number;
  health: number;
  readonly config: EnemyConfig;
}
