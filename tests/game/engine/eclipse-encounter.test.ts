import { describe, expect, it } from "vitest";

import { WEAPON_CONFIGS } from "../../../src/game/config/game-config";
import { createArenaEventConfig } from "../../../src/game/config/arena-event-config";
import { ArenaSession } from "../../../src/game/arena/arena-session";
import { EclipseEncounter } from "../../../src/game/engine/eclipse-encounter";

describe("Eclipse encounter", () => {
  const config = createArenaEventConfig({
    eclipseStartMs: 100,
    eclipseBreachDurationMs: 1_000,
    finalAssaultStartMs: 2_000,
    finalAssaultEndMs: 3_000,
  });

  it("starts at the configured game-time threshold with four stationary obelisks", () => {
    const encounter = new EclipseEncounter(config);

    expect(encounter.update(99, 600, 800)).toBe(false);
    expect(encounter.getRenderState()).toBeNull();
    expect(encounter.update(100, 600, 800)).toBe(false);

    const eclipse = encounter.getRenderState();
    expect(eclipse?.obelisks).toHaveLength(4);
    expect(eclipse?.boss.breachProgress).toBe(0);
    expect(eclipse?.boss.breachRemainingMs).toBe(1_000);
    for (const obelisk of eclipse?.obelisks ?? []) {
      expect(Math.hypot(obelisk.x - 300, obelisk.y - 400)).toBeCloseTo(
        276 * 0.75,
      );
    }

    expect(encounter.update(600, 600, 800)).toBe(false);
    expect(encounter.getRenderState()?.boss.breachProgress).toBe(0.5);
    expect(encounter.getRenderState()?.boss.breachRemainingMs).toBe(500);
  });

  it("resolves immediately when the fourth obelisk is destroyed", () => {
    const encounter = new EclipseEncounter(config);
    encounter.update(100, 600, 600);
    const obeliskIds = encounter.damageableObelisks.map(
      (obelisk) => obelisk.id,
    );

    for (const id of obeliskIds.slice(0, -1)) {
      expect(encounter.defeatObelisk(id)).toBe(false);
    }
    expect(encounter.defeatObelisk(obeliskIds.at(-1) ?? "")).toBe(true);
    expect(encounter.isActive).toBe(false);
    expect(encounter.getRenderState()).toBeNull();
  });

  it("breaches at the configured deadline and can be reset", () => {
    const encounter = new EclipseEncounter(config);
    encounter.update(100, 600, 600);

    expect(encounter.update(1_099, 600, 600)).toBe(false);
    expect(encounter.update(1_100, 600, 600)).toBe(true);
    expect(encounter.isActive).toBe(false);

    encounter.reset();
    expect(encounter.update(100, 600, 600)).toBe(false);
    expect(encounter.isActive).toBe(true);
  });

  it("freezes breach progress while the run is paused", () => {
    const session = new ArenaSession({
      eventConfig: config,
      spawnSchedule: {
        firstSpawnDelayMs: 10_000,
        initialIntervalMs: 10_000,
        minimumIntervalMs: 10_000,
        rampDurationMs: 10_000,
      },
    });
    session.start();
    session.runState.advanceTime(100);
    session.update(100, 600, 600);
    session.runState.advanceTime(250);
    session.update(250, 600, 600);
    const beforePause = session.getRenderState().eclipse;

    expect(session.pause()).toBe(true);
    session.runState.advanceTime(500);
    session.update(500, 600, 600);
    expect(session.getRenderState().eclipse).toEqual(beforePause);

    expect(session.resume()).toBe(true);
    session.runState.advanceTime(250);
    session.update(250, 600, 600);
    expect(session.getRenderState().eclipse?.boss.breachProgress).toBe(0.5);
  });

  it("defeats the run immediately when the boss reaches the core", () => {
    const session = new ArenaSession({
      eventConfig: {
        ...config,
        eclipseBreachDurationMs: 100,
      },
    });
    const events: string[] = [];
    session.uiBridge.subscribeToEvents((event) => events.push(event.type));
    session.start();
    session.runState.advanceTime(100);
    session.update(100, 600, 600);
    session.runState.advanceTime(100);
    session.update(100, 600, 600);

    expect(session.runState.phase).toBe("ended");
    expect(events).toContain("run-defeated");
  });

  it("awards the configured completion rewards once when all obelisks are destroyed", () => {
    const scatter = {
      type: "scatter" as const,
      config: {
        ...WEAPON_CONFIGS.scatter,
        range: 270,
        sectorAngleDeg: 90,
        pelletCount: 9,
      },
    };
    const session = new ArenaSession({
      eventConfig: {
        ...config,
        eclipseBreachDurationMs: 5_000,
        eclipseObeliskHealth: 1,
        eclipseCompletionXp: 100,
        finalAssaultStartMs: 10_000,
        finalAssaultEndMs: 11_000,
      },
      weaponSlots: [scatter, null, null, scatter, null, null],
      spawnSchedule: {
        firstSpawnDelayMs: 100_000,
        initialIntervalMs: 100_000,
        minimumIntervalMs: 100_000,
        rampDurationMs: 100_000,
      },
    });
    session.start();
    session.runState.advanceTime(100);
    session.update(1, 600, 600);
    session.runState.advanceTime(500);
    session.update(500, 600, 600);

    expect(session.getRenderState().eclipse).toBeNull();
    expect(session.getRenderState().rewardPickups).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: "xp", amount: 100 }),
        expect.objectContaining({ kind: "booster-chest" }),
      ]),
    );
    expect(session.getRenderState().rewardPickups).toHaveLength(2);
  });
});
