import { SPAWN_SCHEDULE_CONFIG } from "../config/game-config";
import type { SpawnableEnemyType, SpawnScheduleConfig } from "../config/game-config.types";
import type { EnemyState } from "../entities/enemy-state.types";
import {
  getEnemySpawnWeights,
  getUnlockedEnemyTypesAt,
  selectEnemyType,
} from "./enemy-spawn-selection";
import { ALL_SPAWNABLE_ENEMY_TYPES } from "./enemy-spawn-selection.constants";
import type { EnemySpawnPressure } from "./enemy-spawn-selection.types";
import { sampleRandomValue } from "./random-source";
import type { RandomSource } from "./random-source.types";
import { SPAWN_ARENA_RADIUS_RATIO } from "./enemy-spawner.constants";
import {
  createEnemy,
  getSpawnIntervalAt,
  isEliteType,
  isValidIntervalCheckpoints,
  validateSpawnIntervalPacing,
} from "./enemy-spawner.helpers";
import type { SpawnIntervalPacing } from "./enemy-spawner.types";
import type { RunPhase } from "./run-state.types";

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
      (schedule.earlyIntervalEasing !== undefined &&
        (!Number.isFinite(schedule.earlyIntervalEasing.intervalMultiplier) ||
          schedule.earlyIntervalEasing.intervalMultiplier < 1 ||
          !Number.isSafeInteger(
            schedule.earlyIntervalEasing.holdThroughMs,
          ) ||
          schedule.earlyIntervalEasing.holdThroughMs < 0 ||
          !Number.isSafeInteger(schedule.earlyIntervalEasing.taperEndMs) ||
          schedule.earlyIntervalEasing.taperEndMs <=
            schedule.earlyIntervalEasing.holdThroughMs)) ||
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
    const radius = Math.min(width, height) * SPAWN_ARENA_RADIUS_RATIO;
    const id = `${type}-${this.nextEnemyId++}`;
    const x = width / 2 + Math.cos(angle) * radius;
    const y = height / 2 + Math.sin(angle) * radius;
    return createEnemy(type, id, x, y, this.random);
  }
}
