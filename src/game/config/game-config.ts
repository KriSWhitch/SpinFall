export type WeaponType =
  | "gatling"
  | "scatter"
  | "railgun"
  | "tesla"
  | "amplifier";

export type WeaponChipType = "damage" | "attack-speed";

export type EnemyType =
  | "swarmer"
  | "tank"
  | "splitter"
  | "splitter-fragment"
  | "conductor"
  | "phaser"
  | "bastion";

export type SpawnableEnemyType = Exclude<EnemyType, "splitter-fragment">;

export interface WeaponConfig {
  damage: number;
  attackIntervalMs: number;
  range: number;
  sectorAngleDeg: number;
}

export interface GatlingConfig extends WeaponConfig {
  maxTargets: number;
}

export interface ScatterConfig extends WeaponConfig {
  pelletCount: number;
}

export interface RailgunConfig extends WeaponConfig {
  maxHits: number;
  damageRetention: number;
}

export interface TeslaConfig extends WeaponConfig {
  maxJumps: number;
  jumpDistance: number;
  damageRetention: number;
}

export interface AmplifierConfig {
  damageBonus: number;
  attackSpeedBonus: number;
}

export interface WeaponConfigByType {
  gatling: GatlingConfig;
  scatter: ScatterConfig;
  railgun: RailgunConfig;
  tesla: TeslaConfig;
  amplifier: AmplifierConfig;
}

export interface WeaponChipConfigByType {
  damage: { damageBonus: number };
  "attack-speed": { attackSpeedBonus: number };
}

export type WeaponChipConfig = {
  [T in WeaponChipType]: {
    type: T;
    config: WeaponChipConfigByType[T];
  };
}[WeaponChipType];

export type WeaponDefinition = {
  [T in WeaponType]: {
    type: T;
    config: WeaponConfigByType[T];
  };
}[WeaponType];

export interface EnemyConfig {
  maxHealth: number;
  speedPxPerSecond: number;
  radius: number;
  coreDamage: number;
}

export const ENEMY_MOVEMENT_SPEED_MULTIPLIER = 0.8;

export interface SplitterBehaviorConfig {
  fragmentCount: number;
  fragmentHealthRatio: number;
}

export interface ConductorBehaviorConfig {
  auraRadius: number;
  movementSpeedBonus: number;
}

export interface PhaserBehaviorConfig {
  warningDurationMs: number;
  teleportCooldownMs: number;
  maxArenaRadiusRatio: number;
  maxDistance: number;
  warningSectorAngleDeg: number;
}

export interface BastionBehaviorConfig {
  shieldRadius: number;
  damageReduction: number;
  shieldDurationMs: number;
  cycleDurationMs: number;
  shieldedSpeedRatio: number;
}

export interface SpawnScheduleConfig {
  firstSpawnDelayMs: number;
  initialIntervalMs: number;
  minimumIntervalMs: number;
  rampDurationMs: number;
  intervalCheckpoints?: readonly SpawnIntervalCheckpoint[];
}

export interface SpawnIntervalCheckpoint {
  elapsedMs: number;
  intervalMs: number;
}

export interface EnemyUnlockScheduleEntry {
  type: SpawnableEnemyType;
  unlockAtMs: number;
}

export interface EnemySpawnWeightConfig {
  baseWeights: Record<SpawnableEnemyType, number>;
  eliteTimeRampDurationMs: number;
  eliteMaxTimeMultiplier: number;
  activeElitePenalty: number;
  enemyDensityThreshold: number;
  enemyDensityPenalty: number;
  minimumEliteTimeBonusShare: number;
}

export interface CoreConfig {
  maxHealth: number;
  radiusRatio: number;
}

export const STARTER_GATLING_CONFIG = {
  damage: 8,
  attackIntervalMs: 350,
  range: 270,
  sectorAngleDeg: 75,
  maxTargets: 1,
} as const satisfies GatlingConfig;

export const WEAPON_CONFIGS = {
  gatling: STARTER_GATLING_CONFIG,
  scatter: {
    damage: 5,
    attackIntervalMs: 700,
    range: 180,
    sectorAngleDeg: 90,
    pelletCount: 12,
  },
  railgun: {
    damage: 40,
    attackIntervalMs: 1_200,
    range: 330,
    sectorAngleDeg: 24,
    maxHits: 3,
    damageRetention: 0.7,
  },
  tesla: {
    damage: 12,
    attackIntervalMs: 850,
    range: 260,
    sectorAngleDeg: 60,
    maxJumps: 2,
    jumpDistance: 90,
    damageRetention: 0.6,
  },
  amplifier: {
    damageBonus: 0.1,
    attackSpeedBonus: 0.1,
  },
} as const satisfies WeaponConfigByType;

export const WEAPON_CHIP_CONFIGS = {
  damage: {
    damageBonus: 0.1,
  },
  "attack-speed": {
    attackSpeedBonus: 0.1,
  },
} as const satisfies WeaponChipConfigByType;

export const ATTACK_TRAVEL_SPEEDS = {
  gatling: 640,
  scatter: 520,
  railgun: 900,
  tesla: 700,
} as const satisfies Record<Exclude<WeaponType, "amplifier">, number>;

export const TEST_ARENA_WEAPON_SLOTS = [
  { type: "gatling", config: WEAPON_CONFIGS.gatling },
  { type: "amplifier", config: WEAPON_CONFIGS.amplifier },
  { type: "scatter", config: WEAPON_CONFIGS.scatter },
  { type: "railgun", config: WEAPON_CONFIGS.railgun },
  { type: "tesla", config: WEAPON_CONFIGS.tesla },
  null,
] as const satisfies readonly (WeaponDefinition | null)[];

export const ENEMY_CONFIGS = {
  swarmer: {
    maxHealth: 24,
    speedPxPerSecond: 52,
    radius: 9,
    coreDamage: 8,
  },
  tank: {
    maxHealth: 120,
    speedPxPerSecond: 28,
    radius: 14,
    coreDamage: 20,
  },
  splitter: {
    maxHealth: 64,
    speedPxPerSecond: 58,
    radius: 12,
    coreDamage: 12,
  },
  "splitter-fragment": {
    maxHealth: 16,
    speedPxPerSecond: 70,
    radius: 6,
    coreDamage: 4,
  },
  conductor: {
    maxHealth: 180,
    speedPxPerSecond: 40,
    radius: 14,
    coreDamage: 20,
  },
  phaser: {
    maxHealth: 72,
    speedPxPerSecond: 14,
    radius: 10,
    coreDamage: 12,
  },
  bastion: {
    maxHealth: 200,
    speedPxPerSecond: 28,
    radius: 16,
    coreDamage: 24,
  },
} as const satisfies Record<EnemyType, EnemyConfig>;

export const ENEMY_UNLOCK_SCHEDULE = [
  { type: "swarmer", unlockAtMs: 0 },
  { type: "tank", unlockAtMs: 45_000 },
  { type: "splitter", unlockAtMs: 90_000 },
  { type: "conductor", unlockAtMs: 150_000 },
  { type: "phaser", unlockAtMs: 195_000 },
  { type: "bastion", unlockAtMs: 240_000 },
] as const satisfies readonly EnemyUnlockScheduleEntry[];

export const ENEMY_SPAWN_WEIGHT_CONFIG = {
  baseWeights: {
    swarmer: 100,
    tank: 55,
    splitter: 35,
    conductor: 4,
    phaser: 3,
    bastion: 2,
  },
  eliteTimeRampDurationMs: 600_000,
  eliteMaxTimeMultiplier: 3,
  activeElitePenalty: 0.5,
  enemyDensityThreshold: 20,
  enemyDensityPenalty: 0.025,
  minimumEliteTimeBonusShare: 0.25,
} as const satisfies EnemySpawnWeightConfig;

export const SWARMER_CONFIG = ENEMY_CONFIGS.swarmer;

export const SPLITTER_BEHAVIOR_CONFIG = {
  fragmentCount: 3,
  fragmentHealthRatio: 0.25,
} as const satisfies SplitterBehaviorConfig;

export const CONDUCTOR_BEHAVIOR_CONFIG = {
  auraRadius: 120,
  movementSpeedBonus: 0.2,
} as const satisfies ConductorBehaviorConfig;

export const PHASER_BEHAVIOR_CONFIG = {
  warningDurationMs: 400,
  teleportCooldownMs: 2_000,
  maxArenaRadiusRatio: 0.6,
  maxDistance: 180,
  warningSectorAngleDeg: 60,
} as const satisfies PhaserBehaviorConfig;

export const BASTION_BEHAVIOR_CONFIG = {
  shieldRadius: 90,
  damageReduction: 0.9,
  shieldDurationMs: 2_500,
  cycleDurationMs: 4_000,
  shieldedSpeedRatio: 0.1,
} as const satisfies BastionBehaviorConfig;

export const SPAWN_SCHEDULE_CONFIG = {
  firstSpawnDelayMs: 1_000,
  initialIntervalMs: 2_500,
  minimumIntervalMs: 375,
  rampDurationMs: 600_000,
  intervalCheckpoints: [
    { elapsedMs: 0, intervalMs: 2_500 },
    { elapsedMs: 300_000, intervalMs: 700 },
    { elapsedMs: 600_000, intervalMs: 375 },
  ],
} as const satisfies SpawnScheduleConfig;

export const CORE_CONFIG = {
  maxHealth: 100,
  radiusRatio: 0.07,
} as const satisfies CoreConfig;
