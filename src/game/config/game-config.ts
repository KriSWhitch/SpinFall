import type {
  BastionBehaviorConfig,
  CoreConfig,
  ConductorBehaviorConfig,
  EnemyConfig,
  EnemySpawnWeightConfig,
  EnemyType,
  EnemyUnlockScheduleEntry,
  GatlingConfig,
  PhaserBehaviorConfig,
  SpawnScheduleConfig,
  SplitterBehaviorConfig,
  WeaponChipConfigByType,
  WeaponDefinition,
  WeaponType,
  WeaponConfigByType,
} from "./game-config.types";

export const ENEMY_MOVEMENT_SPEED_MULTIPLIER = 0.8;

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
  earlyIntervalEasing: {
    intervalMultiplier: 1.1,
    holdThroughMs: 300_000,
    taperEndMs: 360_000,
  },
} as const satisfies SpawnScheduleConfig;

export const CORE_CONFIG = {
  maxHealth: 100,
  radiusRatio: 0.07,
} as const satisfies CoreConfig;
