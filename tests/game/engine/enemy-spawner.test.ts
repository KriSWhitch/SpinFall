import { describe, expect, it } from "vitest";

import { SPAWN_SCHEDULE_CONFIG } from "../../../src/game/config/game-config";
import { EnemySpawner } from "../../../src/game/engine/enemy-spawner";
import { getSpawnIntervalAt } from "../../../src/game/engine/enemy-spawner.helpers";
import { ALL_SPAWNABLE_ENEMY_TYPES } from "../../../src/game/engine/enemy-spawn-selection.constants";

describe("EnemySpawner", () => {
  it.each([
    [0, 2_750],
    [300_000, 770],
    [330_000, 700.875],
    [360_000, 635],
    [420_000, 570],
    [600_000, 375],
  ])("uses the eased spawn interval at %i ms", (elapsedMs, intervalMs) => {
    expect(getSpawnIntervalAt(elapsedMs, SPAWN_SCHEDULE_CONFIG)).toBeCloseTo(
      intervalMs,
      8,
    );
  });

  it("interpolates between checkpoints and holds the final interval", () => {
    expect(getSpawnIntervalAt(150_000, SPAWN_SCHEDULE_CONFIG)).toBeCloseTo(
      1_760,
      8,
    );
    expect(getSpawnIntervalAt(900_000, SPAWN_SCHEDULE_CONFIG)).toBe(375);
  });

  it.each([
    { name: "empty", checkpoints: [] },
    { name: "single", checkpoints: [{ elapsedMs: 0, intervalMs: 2_500 }] },
    {
      name: "missing zero start",
      checkpoints: [
        { elapsedMs: 1, intervalMs: 2_500 },
        { elapsedMs: 300_000, intervalMs: 700 },
      ],
    },
    {
      name: "increasing interval",
      checkpoints: [
        { elapsedMs: 0, intervalMs: 700 },
        { elapsedMs: 300_000, intervalMs: 2_500 },
      ],
    },
    {
      name: "duplicate time",
      checkpoints: [
        { elapsedMs: 0, intervalMs: 2_500 },
        { elapsedMs: 0, intervalMs: 700 },
      ],
    },
  ])("rejects invalid spawn interval checkpoints: $name", ({ checkpoints }) => {
    expect(
      () =>
        new EnemySpawner({
          ...SPAWN_SCHEDULE_CONFIG,
          intervalCheckpoints: checkpoints,
        }),
    ).toThrow(RangeError);
  });

  it("spawns a Swarmer on the arena boundary", () => {
    const spawner = new EnemySpawner(SPAWN_SCHEDULE_CONFIG, () => 0.25);

    expect(spawner.update(999, "running", 800, 600)).toHaveLength(0);
    const spawned = spawner.update(1, "running", 800, 600);

    expect(spawned).toHaveLength(1);
    expect(
      Math.hypot(spawned[0].x - 400, spawned[0].y - 300),
    ).toBeCloseTo(600 * 0.46);
  });

  it("does not advance the spawn schedule while paused", () => {
    const spawner = new EnemySpawner(
      {
        ...SPAWN_SCHEDULE_CONFIG,
        firstSpawnDelayMs: 1_000,
      },
      () => 0,
    );

    expect(spawner.update(600, "running", 800, 600)).toHaveLength(0);
    expect(spawner.update(5_000, "paused", 800, 600)).toHaveLength(0);
    expect(spawner.update(399, "running", 800, 600)).toHaveLength(0);
    expect(spawner.update(1, "running", 800, 600)).toHaveLength(1);
  });

  it("resets the spawn delay, elapsed schedule, and enemy identifiers", () => {
    const spawner = new EnemySpawner(
      {
        ...SPAWN_SCHEDULE_CONFIG,
        firstSpawnDelayMs: 100,
      },
      () => 0,
    );

    expect(spawner.update(100, "running", 800, 600)[0].id).toBe("swarmer-1");
    spawner.reset();

    expect(spawner.update(99, "running", 800, 600)).toHaveLength(0);
    expect(spawner.update(1, "running", 800, 600)[0].id).toBe("swarmer-1");
  });

  it("seeds quick-start cadence and Elite composition from the run clock", () => {
    const spawner = new EnemySpawner(
      { ...SPAWN_SCHEDULE_CONFIG, firstSpawnDelayMs: 0 },
      () => 0.94,
      true,
    );

    spawner.reset(300_000);
    const eclipsePacing = { intervalMultiplier: 1.3 };
    expect(
      spawner.update(1_000, "running", 600, 600, undefined, eclipsePacing),
    ).toHaveLength(0);
    expect(
      spawner.update(2, "running", 600, 600, undefined, eclipsePacing)[0]
        ?.type,
    ).toBe("conductor");

    spawner.reset(600_000);
    const assaultPacing = { intervalOverrideMs: 250 };
    expect(
      spawner.update(249, "running", 600, 600, undefined, assaultPacing),
    ).toHaveLength(0);
    expect(
      spawner.update(1, "running", 600, 600, undefined, assaultPacing)[0]
        ?.type,
    ).toBe("phaser");
  });

  it("keeps late-run Elite weighting meaningful under dense crowds", () => {
    const spawner = new EnemySpawner(
      { ...SPAWN_SCHEDULE_CONFIG, firstSpawnDelayMs: 0 },
      () => 0.94,
      true,
    );
    const highCrowdPressure = { activeEliteCount: 6, totalEnemyCount: 100 };

    spawner.reset(0);
    const earlyType = spawner.update(
      1,
      "running",
      600,
      600,
      highCrowdPressure,
      { intervalOverrideMs: 1 },
    )[0]?.type;
    spawner.reset(600_000);
    const lateType = spawner.update(
      1,
      "running",
      600,
      600,
      highCrowdPressure,
      { intervalOverrideMs: 1 },
    )[0]?.type;

    expect(earlyType).toBe("splitter");
    expect(lateType).toBe("conductor");
  });

  it("unlocks the configured base roster at its scheduled run times", () => {
    const spawner = new EnemySpawner(
      {
        ...SPAWN_SCHEDULE_CONFIG,
        firstSpawnDelayMs: 1_000_000,
      },
      () => 0,
    );

    expect(spawner.getUnlockedEnemyTypes()).toEqual(["swarmer"]);
    spawner.update(45_000, "running", 800, 600);
    expect(spawner.getUnlockedEnemyTypes()).toEqual(["swarmer", "tank"]);
    spawner.update(45_000, "running", 800, 600);
    expect(spawner.getUnlockedEnemyTypes()).toEqual([
      "swarmer",
      "tank",
      "splitter",
    ]);
    spawner.update(60_000, "running", 800, 600);
    expect(spawner.getUnlockedEnemyTypes()).toEqual([
      "swarmer",
      "tank",
      "splitter",
      "conductor",
    ]);
    spawner.update(45_000, "running", 800, 600);
    expect(spawner.getUnlockedEnemyTypes()).toEqual([
      "swarmer",
      "tank",
      "splitter",
      "conductor",
      "phaser",
    ]);
    spawner.update(45_000, "running", 800, 600);
    expect(spawner.getUnlockedEnemyTypes()).toEqual([
      "swarmer",
      "tank",
      "splitter",
      "conductor",
      "phaser",
      "bastion",
    ]);
  });

  it("makes every base enemy eligible immediately in Test Arena", () => {
    const spawner = new EnemySpawner(
      {
        ...SPAWN_SCHEDULE_CONFIG,
        firstSpawnDelayMs: 1,
        initialIntervalMs: 10_000_000,
        minimumIntervalMs: 10_000_000,
      },
      () => 1,
      true,
    );

    expect(spawner.getUnlockedEnemyTypes()).toEqual(ALL_SPAWNABLE_ENEMY_TYPES);
    expect(spawner.update(1, "running", 800, 600)[0].type).toBe("bastion");
  });

  it("continues increasing spawn pressure through ten minutes", () => {
    const spawner = new EnemySpawner(
      { ...SPAWN_SCHEDULE_CONFIG, firstSpawnDelayMs: 0 },
      () => 0,
    );

    const firstFiveMinutes = spawner.update(300_000, "running", 800, 600);
    const nextFiveMinutes = spawner.update(300_000, "running", 800, 600);

    expect(firstFiveMinutes.length).toBeGreaterThan(0);
    expect(nextFiveMinutes.length).toBeGreaterThan(firstFiveMinutes.length);
  });

  it("creates the selected enemy archetype at each roster unlock", () => {
    const unlocks = [
      { type: "swarmer", timeMs: 1 },
      { type: "tank", timeMs: 45_000 },
      { type: "splitter", timeMs: 90_000 },
      { type: "conductor", timeMs: 150_000 },
      { type: "phaser", timeMs: 195_000 },
      { type: "bastion", timeMs: 240_000 },
    ] as const;
    for (const unlock of unlocks) {
      const spawner = new EnemySpawner(
        {
          ...SPAWN_SCHEDULE_CONFIG,
          firstSpawnDelayMs: unlock.timeMs,
          initialIntervalMs: 10_000_000,
          minimumIntervalMs: 10_000_000,
        },
        () => 1,
      );
      const [spawned] = spawner.update(
        unlock.timeMs,
        "running",
        800,
        600,
      );

      expect(spawned.type).toBe(unlock.type);
    }
  });

  it("applies and immediately restores the Eclipse spawn interval modifier", () => {
    const spawner = new EnemySpawner(
      {
        firstSpawnDelayMs: 0,
        initialIntervalMs: 100,
        minimumIntervalMs: 100,
        rampDurationMs: 1_000_000,
      },
      () => 0,
    );

    expect(spawner.update(1, "running", 600, 600)[0]?.type).toBe("swarmer");
    expect(
      spawner.update(
        1,
        "running",
        600,
        600,
        undefined,
        { intervalMultiplier: 1.2 },
      ),
    ).toHaveLength(0);
    expect(
      spawner.update(
        117,
        "running",
        600,
        600,
        undefined,
        { intervalMultiplier: 1.2 },
      ),
    ).toHaveLength(0);
    expect(
      spawner.update(
        1,
        "running",
        600,
        600,
        undefined,
        { intervalMultiplier: 1.2 },
      )[0]?.type,
    ).toBe("swarmer");
    expect(spawner.update(99, "running", 600, 600)).toHaveLength(0);
    expect(spawner.update(1, "running", 600, 600)[0]?.type).toBe("swarmer");
  });

  it("uses a fixed 250 ms final-assault interval", () => {
    const spawner = new EnemySpawner(SPAWN_SCHEDULE_CONFIG, () => 0);
    spawner.reset(600_000);
    const assaultPacing = { intervalOverrideMs: 250 };
    expect(
      spawner.update(249, "running", 600, 600, undefined, assaultPacing),
    ).toHaveLength(0);
    expect(
      spawner.update(1, "running", 600, 600, undefined, assaultPacing),
    ).toHaveLength(1);
    expect(
      spawner.update(249, "running", 600, 600, undefined, assaultPacing),
    ).toHaveLength(0);
    expect(
      spawner.update(1, "running", 600, 600, undefined, assaultPacing),
    ).toHaveLength(1);
  });

  it("keeps the final-assault stream uncapped under high enemy pressure", () => {
    const spawner = new EnemySpawner(SPAWN_SCHEDULE_CONFIG, () => 0);
    spawner.reset(600_000);
    const pressure = { activeEliteCount: 0, totalEnemyCount: 1_000 };
    const assaultPacing = { intervalOverrideMs: 250 };

    expect(
      spawner.update(30_000, "running", 600, 600, pressure, assaultPacing),
    ).toHaveLength(120);
    expect(
      spawner.update(249, "running", 600, 600, pressure, assaultPacing),
    ).toHaveLength(0);
    expect(
      spawner.update(1, "running", 600, 600, pressure, assaultPacing),
    ).toHaveLength(1);
  });
});
