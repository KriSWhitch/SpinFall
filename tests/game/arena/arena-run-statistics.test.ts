import { describe, expect, it } from "vitest";

import { ArenaRunStatistics } from "../../../src/game/arena/arena-run-statistics";
import { ArenaSession } from "../../../src/game/arena/arena-session";
import { SplitterFamilyTracker } from "../../../src/game/engine/splitter-family-tracker";

describe("ArenaSession run statistics", () => {
  it("counts each enemy identity only once and can reset the run total", () => {
    const statistics = new ArenaRunStatistics();
    const defeat = {
      type: "reward-eligibility" as const,
      enemyType: "swarmer" as const,
      enemyId: "ordinary-1",
    };

    statistics.recordCompletedEnemyDefeat(defeat);
    statistics.recordCompletedEnemyDefeat(defeat);

    expect(statistics.getSnapshot(1_234, 5)).toEqual({
      elapsedMs: 1_234,
      level: 5,
      completedEnemyDefeats: 1,
    });

    statistics.reset();
    expect(statistics.getSnapshot(0, 1).completedEnemyDefeats).toBe(0);
  });

  it("counts ordinary enemies once and only completed Splitter families", () => {
    const session = new ArenaSession({
      mode: "test",
      testScenario: "eclipse-boss",
      eventConfig: { eclipseStartMs: 0 },
      random: () => 0,
    });
    const tracker = new SplitterFamilyTracker();
    tracker.registerFamily("complete-family", ["c1", "c2", "c3"]);
    tracker.registerFamily("incomplete-family", ["i1", "i2", "i3"]);

    expect(session.start()).toBe(true);
    session.runState.advanceTime(1_234);

    const ordinaryDefeat = {
      type: "reward-eligibility" as const,
      enemyType: "swarmer" as const,
      enemyId: "ordinary-1",
    };
    session.uiBridge.publishEvent(ordinaryDefeat);
    session.uiBridge.publishEvent(ordinaryDefeat);

    for (const fragmentId of ["c1", "c2", "c3"]) {
      const event = tracker.recordFragmentDefeated(fragmentId);
      if (event) {
        session.uiBridge.publishEvent(event);
      }
    }
    for (const fragmentId of ["i1", "i2"]) {
      const event = tracker.recordFragmentDefeated(fragmentId);
      if (event) {
        session.uiBridge.publishEvent(event);
      }
    }

    expect(session.getRunStatisticsSnapshot()).toEqual({
      elapsedMs: 1_234,
      level: 12,
      completedEnemyDefeats: 2,
    });
  });

  it("clears run statistics when the session restarts", () => {
    const session = new ArenaSession({ mode: "test" });
    session.start();
    session.uiBridge.publishEvent({
      type: "reward-eligibility",
      enemyType: "swarmer",
      enemyId: "ordinary-1",
    });
    session.runState.advanceTime(1_234);
    session.pause();

    expect(session.restart()).toBe(true);
    expect(session.getRunStatisticsSnapshot()).toEqual({
      elapsedMs: 0,
      level: 1,
      completedEnemyDefeats: 0,
    });
  });

  it.each([
    ["run-defeated", "defeat"],
    ["run-won", "victory"],
  ] as const)("publishes a final %s result snapshot", (eventType, outcome) => {
    const session = new ArenaSession({
      mode: "test",
      testScenario: "eclipse-boss",
      eventConfig: { eclipseStartMs: 0 },
      random: () => 0,
    });
    const events: Array<{ readonly type: string; readonly result?: unknown }> =
      [];
    session.uiBridge.subscribeToEvents((event) => events.push(event));
    session.start();
    session.runState.advanceTime(1_234);
    session.uiBridge.publishEvent({ type: eventType });

    expect(events).toContainEqual({
      type: "run-result",
      result: {
        outcome,
        elapsedMs: 1_234,
        level: 12,
        completedEnemyDefeats: 0,
      },
    });
    expect(session.runState.phase).toBe("ended");
  });
});
