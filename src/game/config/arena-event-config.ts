export interface ArenaEventConfig {
  readonly eclipseStartMs: number;
  readonly eclipseBreachDurationMs: number;
  readonly eclipseObeliskRadiusRatio: number;
  readonly eclipseVisibilityRadiusRatio: number;
  readonly eclipseSpawnIntervalMultiplier: number;
  readonly eclipseObeliskHealth: number;
  readonly eclipseCompletionXp: number;
  readonly finalAssaultStartMs: number;
  readonly finalAssaultEndMs: number;
  readonly finalAssaultSpawnIntervalMs: number;
}

export const ARENA_EVENT_CONFIG: Readonly<ArenaEventConfig> = Object.freeze({
  eclipseStartMs: 300_000,
  eclipseBreachDurationMs: 60_000,
  eclipseObeliskRadiusRatio: 0.75,
  eclipseVisibilityRadiusRatio: 0.5,
  eclipseSpawnIntervalMultiplier: 1.3,
  eclipseObeliskHealth: 1_140,
  eclipseCompletionXp: 100,
  finalAssaultStartMs: 600_000,
  finalAssaultEndMs: 660_000,
  finalAssaultSpawnIntervalMs: 250,
});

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
