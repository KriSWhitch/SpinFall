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
