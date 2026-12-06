import type {
  EnemyType,
  SpawnableEnemyType,
  SpawnIntervalCheckpoint,
  SpawnIntervalEasingConfig,
  SpawnScheduleConfig,
} from "../config/game-config.types";
import { Bastion } from "../entities/bastion";
import { Conductor } from "../entities/conductor";
import type { EnemyState } from "../entities/enemy-state.types";
import { Phaser } from "../entities/phaser";
import { Splitter } from "../entities/splitter";
import { Swarmer } from "../entities/swarmer";
import { Tank } from "../entities/tank";
import type { SpawnIntervalPacing } from "./enemy-spawner.types";

export function getSpawnIntervalAt(
  elapsedMs: number,
  schedule: SpawnScheduleConfig,
): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) {
    throw new RangeError("Elapsed run time must be finite and non-negative.");
  }

  const baseIntervalMs = getBaseSpawnIntervalAt(elapsedMs, schedule);
  const easing = schedule.earlyIntervalEasing;
  if (!easing) {
    return baseIntervalMs;
  }

  return baseIntervalMs * getEarlyIntervalMultiplierAt(elapsedMs, easing);
}

function getBaseSpawnIntervalAt(
  elapsedMs: number,
  schedule: SpawnScheduleConfig,
): number {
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

function getEarlyIntervalMultiplierAt(
  elapsedMs: number,
  easing: SpawnIntervalEasingConfig,
): number {
  if (elapsedMs <= easing.holdThroughMs) {
    return easing.intervalMultiplier;
  }
  if (elapsedMs >= easing.taperEndMs) {
    return 1;
  }

  const taperProgress =
    (elapsedMs - easing.holdThroughMs) /
    (easing.taperEndMs - easing.holdThroughMs);
  return easing.intervalMultiplier +
    (1 - easing.intervalMultiplier) * taperProgress;
}

export function isValidIntervalCheckpoints(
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

export function validateSpawnIntervalPacing(
  pacing: SpawnIntervalPacing,
): void {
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

export function isEliteType(type: EnemyType): boolean {
  return type === "conductor" || type === "phaser" || type === "bastion";
}

export function createEnemy(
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
