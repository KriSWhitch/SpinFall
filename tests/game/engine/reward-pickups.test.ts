import { describe, expect, it } from "vitest";

import { RUN_PROGRESSION_CONFIG } from "../../../src/game/config/progression-config";
import { ELITE_REWARD_ENEMY_TYPES, ORDINARY_REWARD_ENEMY_TYPES } from "../../../src/game/config/progression-config.constants";
import { RewardPickupSystem } from "../../../src/game/engine/reward-pickups";
import type { RewardEligibilityEvent } from "../../../src/game/engine/reward-eligibility.types";
import { SplitterFamilyTracker } from "../../../src/game/engine/splitter-family-tracker";

describe("reward pickups", () => {
  it("creates one combined XP pickup and chest roll for a completed Splitter family", () => {
    let randomCalls = 0;
    const pickups = new RewardPickupSystem(() => {
      randomCalls += 1;
      return 0;
    });

    const families = new SplitterFamilyTracker();
    families.registerFamily("splitter-1", ["fragment-1", "fragment-2", "fragment-3"]);

    expect(families.recordFragmentDefeated("fragment-1")).toBeNull();
    expect(families.recordFragmentDefeated("fragment-2")).toBeNull();
    const familyEvent = families.recordFragmentDefeated("fragment-3");
    expect(familyEvent).toEqual({
      type: "reward-eligibility",
      enemyType: "splitter",
      familyId: "splitter-1",
    });
    if (!familyEvent) {
      throw new Error("Expected the completed family reward event.");
    }

    const created = pickups.createForRewardEligibility(familyEvent, {
      x: 40,
      y: 70,
    });
    expect(families.recordFragmentDefeated("fragment-3")).toBeNull();
    expect(
      pickups.createForRewardEligibility(familyEvent, { x: 40, y: 70 }),
    ).toEqual([]);
    expect(randomCalls).toBe(1);
    expect(created).toEqual([
      {
        id: "reward-pickup-0",
        kind: "xp",
        amount: RUN_PROGRESSION_CONFIG.enemyRewards.splitter.xp,
        x: 40,
        y: 70,
      },
      {
        id: "reward-pickup-1",
        kind: "booster-chest",
        x: 40,
        y: 70,
      },
    ]);
  });

  it("creates exactly one configured XP pickup and guaranteed chest for Eclipse completion", () => {
    const pickups = new RewardPickupSystem(() => 1);
    const position = { x: 207, y: 154 };

    expect(
      pickups.createEclipseCompletionRewards(position, 100),
    ).toEqual([
      {
        id: "reward-pickup-0",
        kind: "xp",
        amount: 100,
        ...position,
      },
      {
        id: "reward-pickup-1",
        kind: "booster-chest",
        ...position,
      },
    ]);
    expect(
      pickups.createEclipseCompletionRewards(position, 100),
    ).toEqual([]);
    expect(pickups.getSnapshot()).toHaveLength(2);

    expect(pickups.update(1_000, "running", 200, 200)).toEqual([
      expect.objectContaining({ kind: "xp", amount: 100 }),
      expect.objectContaining({ kind: "booster-chest" }),
    ]);
    expect(pickups.getSnapshot()).toEqual([]);
  });

  it("attracts pickups only while running and collects them inside the core area", () => {
    const pickups = new RewardPickupSystem(() => 1);
    pickups.createForRewardEligibility(
      {
        type: "reward-eligibility",
        enemyType: "swarmer",
        enemyId: "swarmer-1",
      },
      { x: 100, y: 50 },
    );

    expect(pickups.update(1_000, "paused", 200, 200)).toEqual([]);
    expect(pickups.getSnapshot()[0]).toMatchObject({ x: 100, y: 50 });

    expect(pickups.update(50, "running", 200, 200)).toEqual([]);
    expect(pickups.getSnapshot()[0]).toMatchObject({ x: 100, y: 63 });

    const collected = pickups.update(1_000, "running", 200, 200);
    expect(collected).toHaveLength(1);
    expect(collected[0]).toMatchObject({
      kind: "xp",
      amount: RUN_PROGRESSION_CONFIG.enemyRewards.swarmer.xp,
      x: 100,
      y: 100,
    });
    expect(pickups.getSnapshot()).toEqual([]);
  });

  it("orders Elite chest chances above ordinary drops without guaranteeing them", () => {
    for (const enemyType of ORDINARY_REWARD_ENEMY_TYPES) {
      const event: RewardEligibilityEvent =
        enemyType === "splitter"
          ? {
              type: "reward-eligibility",
              enemyType,
              familyId: `${enemyType}-family`,
            }
          : {
              type: "reward-eligibility",
              enemyType,
              enemyId: `${enemyType}-1`,
            };
      const created = new RewardPickupSystem(
        () => 0.05,
      ).createForRewardEligibility(event, { x: 0, y: 0 });

      expect(created.map((pickup) => pickup.kind)).toEqual(["xp"]);
    }

    for (const enemyType of ELITE_REWARD_ENEMY_TYPES) {
      const created = new RewardPickupSystem(
        () => 0.05,
      ).createForRewardEligibility(
        {
          type: "reward-eligibility",
          enemyType,
          enemyId: `${enemyType}-1`,
        },
        { x: 0, y: 0 },
      );

      expect(created.map((pickup) => pickup.kind)).toEqual([
        "xp",
        "booster-chest",
      ]);
    }

    const noDrop = new RewardPickupSystem(
      () => 1,
    ).createForRewardEligibility(
      {
        type: "reward-eligibility",
        enemyType: "bastion",
        enemyId: "bastion-1",
      },
      { x: 0, y: 0 },
    );
    expect(noDrop.map((pickup) => pickup.kind)).toEqual(["xp"]);
  });

  it("clears active pickups and reward deduplication on reset", () => {
    const pickups = new RewardPickupSystem(() => 1);
    const event = {
      type: "reward-eligibility",
      enemyType: "tank",
      enemyId: "tank-1",
    } as const;

    pickups.createForRewardEligibility(event, { x: 0, y: 0 });
    pickups.reset();

    expect(pickups.getSnapshot()).toEqual([]);
    expect(pickups.createForRewardEligibility(event, { x: 0, y: 0 })).toHaveLength(1);
  });
});
