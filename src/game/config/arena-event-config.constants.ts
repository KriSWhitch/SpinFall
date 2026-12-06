import type { ArenaEventConfig } from "./arena-event-config.types";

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
