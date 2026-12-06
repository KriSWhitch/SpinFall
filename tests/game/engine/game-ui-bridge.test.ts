import { describe, expect, it } from "vitest";

import {
  GameUiBridge,
} from "../../../src/game/engine/game-ui-bridge";
import type {
  ArenaAudioCue,
  GameSemanticEvent,
  HudSnapshot,
} from "../../../src/game/engine/game-ui-bridge.types";

const createSnapshot = (elapsedMs: number): HudSnapshot => ({
  elapsedMs,
  coreHealth: 100,
  maxCoreHealth: 100,
  level: 1,
  xpIntoCurrentLevel: 0,
  xpForNextLevel: 24,
  globalPerks: [],
});

describe("GameUiBridge", () => {
  it("throttles HUD snapshots to the configured interval", () => {
    const bridge = new GameUiBridge();
    const snapshots: HudSnapshot[] = [];
    bridge.subscribeToHud((snapshot) => snapshots.push(snapshot));

    expect(bridge.publishHud(createSnapshot(0), 0)).toBe(true);
    expect(bridge.publishHud(createSnapshot(50), 50)).toBe(false);
    expect(bridge.publishHud(createSnapshot(99), 99)).toBe(false);
    expect(bridge.publishHud(createSnapshot(100), 100)).toBe(true);
    expect(bridge.publishHud(createSnapshot(200), 200)).toBe(true);
    expect(snapshots.map((snapshot) => snapshot.elapsedMs)).toEqual([
      0, 100, 200,
    ]);
  });

  it("publishes semantic events immediately between HUD snapshots", () => {
    const bridge = new GameUiBridge();
    const events: GameSemanticEvent[] = [];
    bridge.subscribeToEvents((event) => events.push(event));
    bridge.publishHud(createSnapshot(0), 0);

    bridge.publishEvent({ type: "run-paused" });
    bridge.publishEvent({ type: "run-defeated" });
    bridge.publishEvent({ type: "run-won" });
    bridge.publishEvent({
      type: "run-result",
      result: {
        outcome: "victory",
        elapsedMs: 100,
        level: 2,
        completedEnemyDefeats: 3,
      },
    });
    bridge.publishEvent({
      type: "reward-eligibility",
      enemyType: "phaser",
      enemyId: "phaser-7",
    });

    expect(events).toEqual([
      { type: "run-paused" },
      { type: "run-defeated" },
      { type: "run-won" },
      {
        type: "run-result",
        result: {
          outcome: "victory",
          elapsedMs: 100,
          level: 2,
          completedEnemyDefeats: 3,
        },
      },
      {
        type: "reward-eligibility",
        enemyType: "phaser",
        enemyId: "phaser-7",
      },
    ]);
  });

  it("publishes audio cues independently from React-facing semantic events", () => {
    const bridge = new GameUiBridge();
    const cues: ArenaAudioCue[] = [];
    const unsubscribe = bridge.subscribeToAudioCues((cue) => cues.push(cue));

    bridge.publishAudioCue({ type: "weapon-fire", weaponType: "gatling" });
    bridge.publishAudioCue({ type: "weapon-fire", weaponType: "scatter" });
    bridge.publishAudioCue({ type: "weapon-fire", weaponType: "railgun" });
    bridge.publishAudioCue({ type: "weapon-fire", weaponType: "tesla" });
    bridge.publishAudioCue("core-damaged");
    unsubscribe();
    bridge.publishAudioCue("run-won");

    expect(cues).toEqual([
      { type: "weapon-fire", weaponType: "gatling" },
      { type: "weapon-fire", weaponType: "scatter" },
      { type: "weapon-fire", weaponType: "railgun" },
      { type: "weapon-fire", weaponType: "tesla" },
      "core-damaged",
    ]);
  });

  it("can publish a terminal HUD snapshot before the throttle interval", () => {
    const bridge = new GameUiBridge();
    const snapshots: HudSnapshot[] = [];
    bridge.subscribeToHud((snapshot) => snapshots.push(snapshot));
    bridge.publishHud(createSnapshot(0), 0);

    expect(
      bridge.publishHud(
        {
          ...createSnapshot(16),
          coreHealth: 0,
        },
        16,
        true,
      ),
    ).toBe(true);
    expect(snapshots.at(-1)?.coreHealth).toBe(0);
  });

  it("resets HUD throttling for a new run whose game clock starts at zero", () => {
    const bridge = new GameUiBridge();
    expect(bridge.publishHud(createSnapshot(500), 500)).toBe(true);

    bridge.resetHudThrottle();

    expect(bridge.publishHud(createSnapshot(0), 0)).toBe(true);
  });

  it("rejects timestamps that move backwards", () => {
    const bridge = new GameUiBridge();
    bridge.publishHud(createSnapshot(100), 100);

    expect(() => bridge.publishHud(createSnapshot(99), 99)).toThrow(
      RangeError,
    );
  });

  it("stops notifying a listener after unsubscribe", () => {
    const bridge = new GameUiBridge();
    const snapshots: HudSnapshot[] = [];
    const unsubscribe = bridge.subscribeToHud((snapshot) =>
      snapshots.push(snapshot),
    );

    unsubscribe();
    bridge.publishHud(createSnapshot(0), 0);

    expect(snapshots).toHaveLength(0);
  });
});
