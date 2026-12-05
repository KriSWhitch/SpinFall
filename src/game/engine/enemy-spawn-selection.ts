import {
  ENEMY_SPAWN_WEIGHT_CONFIG,
  ENEMY_UNLOCK_SCHEDULE,
  type EnemySpawnWeightConfig,
  type SpawnableEnemyType,
} from "../config/game-config";
import {
  sampleRandomValue,
  type RandomSource,
} from "./random-source";

export const ALL_SPAWNABLE_ENEMY_TYPES: readonly SpawnableEnemyType[] = [
  "swarmer",
  "tank",
  "splitter",
  "conductor",
  "phaser",
  "bastion",
];
const ELITE_ENEMY_TYPES: readonly SpawnableEnemyType[] = [
  "conductor",
  "phaser",
  "bastion",
];
const ORDINARY_ENEMY_TYPES: readonly SpawnableEnemyType[] = [
  "swarmer",
  "tank",
  "splitter",
];

export interface EnemySpawnPressure {
  activeEliteCount: number;
  totalEnemyCount: number;
}

export type EnemySpawnWeights = Record<SpawnableEnemyType, number>;

export function getUnlockedEnemyTypesAt(
  elapsedRunMs: number,
): SpawnableEnemyType[] {
  if (!Number.isFinite(elapsedRunMs) || elapsedRunMs < 0) {
    throw new RangeError("Elapsed run time must be finite and non-negative.");
  }

  return ENEMY_UNLOCK_SCHEDULE.filter(
    (entry) => entry.unlockAtMs <= elapsedRunMs,
  ).map((entry) => entry.type);
}

export function getEnemySpawnWeights(
  elapsedRunMs: number,
  pressure: EnemySpawnPressure,
  config: EnemySpawnWeightConfig = ENEMY_SPAWN_WEIGHT_CONFIG,
  eligibleTypes: readonly SpawnableEnemyType[] = getUnlockedEnemyTypesAt(
    elapsedRunMs,
  ),
): EnemySpawnWeights {
  validateInputs(elapsedRunMs, pressure, config);

  const unlockedTypes = new Set(eligibleTypes);
  const timeProgress = Math.min(
    elapsedRunMs / config.eliteTimeRampDurationMs,
    1,
  );
  const eliteTimeMultiplier =
    1 + (config.eliteMaxTimeMultiplier - 1) * timeProgress;
  const excessEnemyCount = Math.max(
    0,
    pressure.totalEnemyCount - config.enemyDensityThreshold,
  );
  const pressureDivisor =
    1 +
    pressure.activeEliteCount * config.activeElitePenalty +
    excessEnemyCount * config.enemyDensityPenalty;
  const timeBonus = eliteTimeMultiplier - 1;
  const eliteWeightMultiplier =
    1 +
    Math.max(
      timeBonus / pressureDivisor,
      timeBonus * config.minimumEliteTimeBonusShare,
    );
  const weights: EnemySpawnWeights = {
    swarmer: 0,
    tank: 0,
    splitter: 0,
    conductor: 0,
    phaser: 0,
    bastion: 0,
  };

  for (const type of ALL_SPAWNABLE_ENEMY_TYPES) {
    if (!unlockedTypes.has(type)) {
      continue;
    }

    weights[type] =
      config.baseWeights[type] *
      (ELITE_ENEMY_TYPES.includes(type) ? eliteWeightMultiplier : 1);
  }

  return weights;
}

export function selectEnemyType(
  weights: EnemySpawnWeights,
  random: RandomSource = Math.random,
): SpawnableEnemyType {
  let totalWeight = 0;
  let lastEligibleType: SpawnableEnemyType | null = null;
  for (const type of ALL_SPAWNABLE_ENEMY_TYPES) {
    const weight = weights[type];
    if (!Number.isFinite(weight) || weight < 0) {
      throw new RangeError("Enemy spawn weights must be finite and non-negative.");
    }
    if (weight > 0) {
      totalWeight += weight;
      lastEligibleType = type;
    }
  }
  if (!Number.isFinite(totalWeight) || totalWeight <= 0 || !lastEligibleType) {
    throw new RangeError("At least one enemy spawn weight must be positive.");
  }

  const sample = sampleRandomValue(random);
  const selectionPoint = sample * totalWeight;
  let cumulativeWeight = 0;
  for (const type of ALL_SPAWNABLE_ENEMY_TYPES) {
    const weight = weights[type];
    cumulativeWeight += weight;
    if (weight > 0 && selectionPoint < cumulativeWeight) {
      return type;
    }
  }

  return lastEligibleType;
}

function validateInputs(
  elapsedRunMs: number,
  pressure: EnemySpawnPressure,
  config: EnemySpawnWeightConfig,
): void {
  if (!Number.isFinite(elapsedRunMs) || elapsedRunMs < 0) {
    throw new RangeError("Elapsed run time must be finite and non-negative.");
  }
  if (
    !Number.isSafeInteger(pressure.activeEliteCount) ||
    pressure.activeEliteCount < 0 ||
    !Number.isSafeInteger(pressure.totalEnemyCount) ||
    pressure.totalEnemyCount < 0 ||
    pressure.activeEliteCount > pressure.totalEnemyCount
  ) {
    throw new RangeError("Enemy pressure counts must be non-negative integers.");
  }
  if (
    !Number.isFinite(config.eliteTimeRampDurationMs) ||
    config.eliteTimeRampDurationMs <= 0 ||
    !Number.isFinite(config.eliteMaxTimeMultiplier) ||
    config.eliteMaxTimeMultiplier < 1 ||
    !Number.isFinite(config.activeElitePenalty) ||
    config.activeElitePenalty < 0 ||
    !Number.isFinite(config.enemyDensityThreshold) ||
    config.enemyDensityThreshold < 0 ||
    !Number.isFinite(config.enemyDensityPenalty) ||
    config.enemyDensityPenalty < 0 ||
    !Number.isFinite(config.minimumEliteTimeBonusShare) ||
    config.minimumEliteTimeBonusShare <= 0 ||
    config.minimumEliteTimeBonusShare > 1
  ) {
    throw new RangeError("Enemy spawn weight configuration is invalid.");
  }

  for (const type of ALL_SPAWNABLE_ENEMY_TYPES) {
    if (!Number.isFinite(config.baseWeights[type]) || config.baseWeights[type] <= 0) {
      throw new RangeError("Base enemy spawn weights must be positive and finite.");
    }
  }

  const minimumOrdinaryWeight = Math.min(
    ...ORDINARY_ENEMY_TYPES.map((type) => config.baseWeights[type]),
  );
  const maximumEliteWeight = Math.max(
    ...ELITE_ENEMY_TYPES.map(
      (type) => config.baseWeights[type] * config.eliteMaxTimeMultiplier,
    ),
  );
  if (maximumEliteWeight >= minimumOrdinaryWeight) {
    throw new RangeError(
      "Elite variants must remain less likely than ordinary enemies.",
    );
  }
}
