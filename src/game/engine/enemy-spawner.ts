import {
  SPAWN_SCHEDULE_CONFIG,
  type EnemyType,
  type SpawnableEnemyType,
  type SpawnIntervalCheckpoint,
  type SpawnScheduleConfig,
} from "../config/game-config";
import { Bastion } from "../entities/bastion";
import { Conductor } from "../entities/conductor";
import type { EnemyState } from "../entities/enemy-state";
import { Phaser } from "../entities/phaser";
import { Splitter } from "../entities/splitter";
import { Swarmer } from "../entities/swarmer";
import { Tank } from "../entities/tank";
import {
  ALL_SPAWNABLE_ENEMY_TYPES,
  getEnemySpawnWeights,
  getUnlockedEnemyTypesAt,
  selectEnemyType,
  type EnemySpawnPressure,
} from "./enemy-spawn-selection";
import {
  sampleRandomValue,
  type RandomSource,
} from "./random-source";
import type { RunPhase } from "./run-state";

export class EnemySpawner {
  private elapsedRunMs = 0;
  private timeUntilNextSpawnMs: number;
  private nextEnemyId = 1;
  private scheduledIntervalMs: number | null = null;
  private previousPacing: SpawnIntervalPacing = {};
  private hasSpawned = false;
  private initialDelayFromRunClock = false;

  constructor(
    private readonly schedule: SpawnScheduleConfig = SPAWN_SCHEDULE_CONFIG,
    private readonly random: RandomSource = Math.random,
    private readonly allEnemyTypesAvailable = false,
  ) {
    if (
      !Number.isFinite(schedule.firstSpawnDelayMs) ||
      schedule.firstSpawnDelayMs < 0 ||
      !Number.isFinite(schedule.initialIntervalMs) ||
      schedule.initialIntervalMs <= 0 ||
      !Number.isFinite(schedule.minimumIntervalMs) ||
      schedule.minimumIntervalMs <= 0 ||
      schedule.minimumIntervalMs > schedule.initialIntervalMs ||
      !Number.isFinite(schedule.rampDurationMs) ||
      schedule.rampDurationMs <= 0 ||
      (schedule.intervalCheckpoints !== undefined &&
        !isValidIntervalCheckpoints(schedule.intervalCheckpoints))
    ) {
      throw new RangeError("Enemy spawn schedule configuration is invalid.");
    }
    this.timeUntilNextSpawnMs = schedule.firstSpawnDelayMs;
  }

  reset(elapsedRunMs = 0): void {
    if (!Number.isFinite(elapsedRunMs) || elapsedRunMs < 0) {
      throw new RangeError("Initial spawn time must be finite and non-negative.");
    }

    this.elapsedRunMs = elapsedRunMs;
    this.timeUntilNextSpawnMs =
      elapsedRunMs === 0 ? this.schedule.firstSpawnDelayMs : 0;
    this.nextEnemyId = 1;
    this.scheduledIntervalMs = null;
    this.previousPacing = {};
    this.hasSpawned = false;
    this.initialDelayFromRunClock = elapsedRunMs > 0;
  }

  getUnlockedEnemyTypes(): SpawnableEnemyType[] {
    if (this.allEnemyTypesAvailable) {
      return [...ALL_SPAWNABLE_ENEMY_TYPES];
    }

    return getUnlockedEnemyTypesAt(this.elapsedRunMs);
  }

  update(
    deltaMs: number,
    phase: RunPhase,
    width: number,
    height: number,
    pressure: EnemySpawnPressure = { activeEliteCount: 0, totalEnemyCount: 0 },
    pacing: SpawnIntervalPacing = {},
  ): EnemyState[] {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new RangeError("Spawn delta must be a finite, non-negative number.");
    }
    validateSpawnIntervalPacing(pacing);
    if (phase !== "running" || deltaMs === 0) {
      return [];
    }
    if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
      throw new RangeError("Arena dimensions must be positive finite numbers.");
    }

    if (this.initialDelayFromRunClock) {
      const intervalMs = this.getSpawnIntervalMs(this.elapsedRunMs, pacing);
      this.timeUntilNextSpawnMs = intervalMs;
      this.scheduledIntervalMs = intervalMs;
      this.previousPacing = { ...pacing };
      this.hasSpawned = true;
      this.initialDelayFromRunClock = false;
    } else {
      this.adjustPendingInterval(pacing);
    }
    this.elapsedRunMs += deltaMs;
    this.timeUntilNextSpawnMs -= deltaMs;
    const spawned: EnemyState[] = [];
    let activeEliteCount = pressure.activeEliteCount;
    let totalEnemyCount = pressure.totalEnemyCount;
    const eligibleTypes = this.allEnemyTypesAvailable
      ? ALL_SPAWNABLE_ENEMY_TYPES
      : undefined;
    getEnemySpawnWeights(this.elapsedRunMs, pressure, undefined, eligibleTypes);

    while (this.timeUntilNextSpawnMs <= 0) {
      const spawnTimeMs = this.elapsedRunMs + this.timeUntilNextSpawnMs;
      const enemyType = selectEnemyType(
        getEnemySpawnWeights(spawnTimeMs, {
          activeEliteCount,
          totalEnemyCount,
        }, undefined, eligibleTypes),
        this.random,
      );
      spawned.push(this.spawnAtBoundary(enemyType, width, height));
      totalEnemyCount += 1;
      if (isEliteType(enemyType)) {
        activeEliteCount += 1;
      }
      const intervalMs = this.getSpawnIntervalMs(
        spawnTimeMs,
        pacing,
      );
      this.timeUntilNextSpawnMs += intervalMs;
      this.scheduledIntervalMs = intervalMs;
      this.previousPacing = { ...pacing };
      this.hasSpawned = true;
    }

    return spawned;
  }

  private getSpawnIntervalMs(
    elapsedMs: number,
    pacing: SpawnIntervalPacing,
  ): number {
    if (pacing.intervalOverrideMs !== undefined) {
      return pacing.intervalOverrideMs;
    }

    const baseIntervalMs = getSpawnIntervalAt(elapsedMs, this.schedule);
    return (
      baseIntervalMs * (pacing.intervalMultiplier ?? 1)
    );
  }

  private adjustPendingInterval(pacing: SpawnIntervalPacing): void {
    if (!this.hasSpawned || this.scheduledIntervalMs === null) {
      this.previousPacing = { ...pacing };
      return;
    }

    if (
      this.previousPacing.intervalMultiplier === pacing.intervalMultiplier &&
      this.previousPacing.intervalOverrideMs === pacing.intervalOverrideMs
    ) {
      return;
    }

    const intervalMs = this.getSpawnIntervalMs(this.elapsedRunMs, pacing);
    if (this.timeUntilNextSpawnMs > 0) {
      this.timeUntilNextSpawnMs =
        (this.timeUntilNextSpawnMs / this.scheduledIntervalMs) * intervalMs;
    }
    this.scheduledIntervalMs = intervalMs;
    this.previousPacing = { ...pacing };
  }

  private spawnAtBoundary(
    type: SpawnableEnemyType,
    width: number,
    height: number,
  ): EnemyState {
    const sample = sampleRandomValue(this.random);
    const angle = sample * Math.PI * 2;
    const radius = Math.min(width, height) * 0.46;
    const id = `${type}-${this.nextEnemyId++}`;
    const x = width / 2 + Math.cos(angle) * radius;
    const y = height / 2 + Math.sin(angle) * radius;
    return createEnemy(type, id, x, y, this.random);
  }
}

export function getSpawnIntervalAt(
  elapsedMs: number,
  schedule: SpawnScheduleConfig,
): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) {
    throw new RangeError("Elapsed run time must be finite and non-negative.");
  }

  const checkpoints = schedule.intervalCheckpoints;
  if (!checkpoints) {
    const progress = Math.min(elapsedMs / schedule.rampDurationMs, 1);
    return (
      schedule.initialIntervalMs +
      (schedule.minimumIntervalMs - schedule.initialIntervalMs) * progress
    );
  }

  if (elapsedMs <= checkpoints[0].elapsedMs) {
    return checkpoints[0].intervalMs;
  }
  for (let index = 1; index < checkpoints.length; index += 1) {
    const current = checkpoints[index];
    if (elapsedMs <= current.elapsedMs) {
      const previous = checkpoints[index - 1];
      const progress =
        (elapsedMs - previous.elapsedMs) /
        (current.elapsedMs - previous.elapsedMs);
      return (
        previous.intervalMs +
        (current.intervalMs - previous.intervalMs) * progress
      );
    }
  }

  return checkpoints[checkpoints.length - 1].intervalMs;
}

function isValidIntervalCheckpoints(
  checkpoints: readonly SpawnIntervalCheckpoint[],
): boolean {
  return (
    checkpoints.length >= 2 &&
    checkpoints[0].elapsedMs === 0 &&
    checkpoints.every(
      (checkpoint, index) =>
        Number.isSafeInteger(checkpoint.elapsedMs) &&
        checkpoint.elapsedMs >= 0 &&
        Number.isSafeInteger(checkpoint.intervalMs) &&
        checkpoint.intervalMs > 0 &&
        (index === 0 ||
          (checkpoint.elapsedMs > checkpoints[index - 1].elapsedMs &&
            checkpoint.intervalMs <= checkpoints[index - 1].intervalMs)),
    )
  );
}

export interface SpawnIntervalPacing {
  readonly intervalMultiplier?: number;
  readonly intervalOverrideMs?: number;
}

function validateSpawnIntervalPacing(pacing: SpawnIntervalPacing): void {
  if (
    pacing.intervalMultiplier !== undefined &&
    (!Number.isFinite(pacing.intervalMultiplier) ||
      pacing.intervalMultiplier <= 0)
  ) {
    throw new RangeError("Spawn interval multiplier must be positive and finite.");
  }
  if (
    pacing.intervalOverrideMs !== undefined &&
    (!Number.isFinite(pacing.intervalOverrideMs) ||
      pacing.intervalOverrideMs <= 0)
  ) {
    throw new RangeError("Spawn interval override must be positive and finite.");
  }
  if (
    pacing.intervalMultiplier !== undefined &&
    pacing.intervalOverrideMs !== undefined
  ) {
    throw new RangeError(
      "Spawn interval pacing cannot use a multiplier and an override together.",
    );
  }
}

function isEliteType(type: EnemyType): boolean {
  return type === "conductor" || type === "phaser" || type === "bastion";
}

function createEnemy(
  type: SpawnableEnemyType,
  id: string,
  x: number,
  y: number,
  random: () => number,
): EnemyState {
  switch (type) {
    case "swarmer":
      return new Swarmer(id, x, y);
    case "tank":
      return new Tank(id, x, y);
    case "splitter":
      return new Splitter(id, x, y);
    case "conductor":
      return new Conductor(id, x, y);
    case "phaser":
      return new Phaser(id, x, y, undefined, undefined, random);
    case "bastion":
      return new Bastion(id, x, y);
  }
}
