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
  earlyIntervalEasing?: SpawnIntervalEasingConfig;
}

export interface SpawnIntervalEasingConfig {
  intervalMultiplier: number;
  holdThroughMs: number;
  taperEndMs: number;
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
