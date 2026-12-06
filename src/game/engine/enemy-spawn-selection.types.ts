import type { SpawnableEnemyType } from "../config/game-config.types";

export interface EnemySpawnPressure {
  activeEliteCount: number;
  totalEnemyCount: number;
}

export type EnemySpawnWeights = Record<SpawnableEnemyType, number>;
