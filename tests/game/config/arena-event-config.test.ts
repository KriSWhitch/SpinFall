import { describe, expect, it } from "vitest";

import { ARENA_EVENT_CONFIG } from "../../../src/game/config/arena-event-config.constants";
import { createArenaEventConfig } from "../../../src/game/config/arena-event-config";

describe("arena event configuration", () => {
  it("defines the agreed Eclipse and final-assault defaults", () => {
    expect(ARENA_EVENT_CONFIG).toEqual({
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
  });

  it("supports validated balance overrides without mutating defaults", () => {
    const config = createArenaEventConfig({
      eclipseObeliskHealth: 60,
      eclipseSpawnIntervalMultiplier: 1.3,
      finalAssaultSpawnIntervalMs: 700,
    });

    expect(config.eclipseObeliskHealth).toBe(60);
    expect(config.eclipseSpawnIntervalMultiplier).toBe(1.3);
    expect(config.finalAssaultSpawnIntervalMs).toBe(700);
    expect(ARENA_EVENT_CONFIG.eclipseObeliskHealth).toBe(1_140);
  });

  it.each([
    { eclipseStartMs: -1 },
    { eclipseBreachDurationMs: 0 },
    { eclipseSpawnIntervalMultiplier: 1.14 },
    { eclipseSpawnIntervalMultiplier: 1.31 },
    { eclipseVisibilityRadiusRatio: 0.75 },
    { eclipseObeliskRadiusRatio: 0.9 },
    { eclipseObeliskHealth: 0 },
    { eclipseCompletionXp: 0 },
    { finalAssaultStartMs: 0 },
    { finalAssaultSpawnIntervalMs: 0 },
    { finalAssaultEndMs: 600_000 },
    { eclipseStartMs: 540_000 },
  ])("rejects out-of-bounds event configuration %#", (overrides) => {
    expect(() => createArenaEventConfig(overrides)).toThrow(RangeError);
  });
});
