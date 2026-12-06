import { ARENA_EVENT_CONFIG } from "./arena-event-config.constants";
import type { ArenaEventConfig } from "./arena-event-config.types";

export function createArenaEventConfig(
  overrides: Partial<ArenaEventConfig> = {},
): Readonly<ArenaEventConfig> {
  const config = { ...ARENA_EVENT_CONFIG, ...overrides };
  validateArenaEventConfig(config);
  return Object.freeze(config);
}

export function validateArenaEventConfig(
  config: ArenaEventConfig,
): void {
  if (
    !Number.isSafeInteger(config.eclipseStartMs) ||
    config.eclipseStartMs < 0 ||
    !Number.isSafeInteger(config.eclipseBreachDurationMs) ||
    config.eclipseBreachDurationMs <= 0 ||
    !Number.isSafeInteger(config.eclipseObeliskHealth) ||
    config.eclipseObeliskHealth <= 0 ||
    !Number.isSafeInteger(config.eclipseCompletionXp) ||
    config.eclipseCompletionXp <= 0 ||
    !Number.isSafeInteger(config.finalAssaultStartMs) ||
    config.finalAssaultStartMs <= 0 ||
    !Number.isSafeInteger(config.finalAssaultEndMs) ||
    config.finalAssaultEndMs <= config.finalAssaultStartMs
  ) {
    throw new RangeError("Arena event time and health values are invalid.");
  }

  if (
    !Number.isFinite(config.eclipseObeliskRadiusRatio) ||
    config.eclipseObeliskRadiusRatio < 0.7 ||
    config.eclipseObeliskRadiusRatio > 0.8 ||
    !Number.isFinite(config.eclipseVisibilityRadiusRatio) ||
    config.eclipseVisibilityRadiusRatio <= 0 ||
    config.eclipseVisibilityRadiusRatio >= config.eclipseObeliskRadiusRatio
  ) {
    throw new RangeError("Arena event radius ratios are invalid.");
  }

  if (
    !Number.isFinite(config.eclipseSpawnIntervalMultiplier) ||
    config.eclipseSpawnIntervalMultiplier < 1.15 ||
    config.eclipseSpawnIntervalMultiplier > 1.3
  ) {
    throw new RangeError(
      "Eclipse spawn interval increase must be between 15% and 30%.",
    );
  }

  if (
    !Number.isSafeInteger(config.finalAssaultSpawnIntervalMs) ||
    config.finalAssaultSpawnIntervalMs <= 0 ||
    config.finalAssaultSpawnIntervalMs > 2_200 ||
    config.eclipseStartMs + config.eclipseBreachDurationMs >=
      config.finalAssaultStartMs
  ) {
    throw new RangeError("Final assault timing or spawn interval is invalid.");
  }
}
