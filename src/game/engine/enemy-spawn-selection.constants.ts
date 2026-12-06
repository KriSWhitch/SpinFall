import type { SpawnableEnemyType } from "../config/game-config.types";

export const ALL_SPAWNABLE_ENEMY_TYPES: readonly SpawnableEnemyType[] = [
  "swarmer",
  "tank",
  "splitter",
  "conductor",
  "phaser",
  "bastion",
];
export const ELITE_ENEMY_TYPES: readonly SpawnableEnemyType[] = [
  "conductor",
  "phaser",
  "bastion",
];
export const ORDINARY_ENEMY_TYPES: readonly SpawnableEnemyType[] = [
  "swarmer",
  "tank",
  "splitter",
];
