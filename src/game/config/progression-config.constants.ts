import type { SpawnableEnemyType } from "./game-config.types";

export const REWARD_RARITIES = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
] as const;

export const REWARD_AFFIX_TIERS = [1, 2, 3, 4] as const;

export const ELITE_REWARD_ENEMY_TYPES = [
  "conductor",
  "phaser",
  "bastion",
] as const satisfies readonly SpawnableEnemyType[];

export const ORDINARY_REWARD_ENEMY_TYPES = [
  "swarmer",
  "tank",
  "splitter",
] as const satisfies readonly SpawnableEnemyType[];
