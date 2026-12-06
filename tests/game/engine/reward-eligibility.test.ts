import { describe, expect, it } from "vitest";

import { ENEMY_CONFIGS } from "../../../src/game/config/game-config";
import type { EnemyState } from "../../../src/game/entities/enemy-state.types";
import { createRewardEligibilityEvent } from "../../../src/game/engine/reward-eligibility";

describe("reward eligibility", () => {
  it("identifies each non-Splitter enemy and Elite variant", () => {
    const types = [
      "swarmer",
      "tank",
      "conductor",
      "phaser",
      "bastion",
    ] as const;

    for (const type of types) {
      const enemy: EnemyState = {
        id: `${type}-17`,
        type,
        x: 0,
        y: 0,
        health: 0,
        config: ENEMY_CONFIGS[type],
      };

      expect(createRewardEligibilityEvent(enemy)).toEqual({
        type: "reward-eligibility",
        enemyType: type,
        enemyId: `${type}-17`,
      });
    }
  });

  it("defers Splitter eligibility to its completed fragment family", () => {
    const splitter: EnemyState = {
      id: "splitter-4",
      type: "splitter",
      x: 0,
      y: 0,
      health: 0,
      config: ENEMY_CONFIGS.splitter,
    };
    const fragment: EnemyState = {
      id: "splitter-4-fragment-1",
      type: "splitter-fragment",
      x: 0,
      y: 0,
      health: 0,
      config: ENEMY_CONFIGS["splitter-fragment"],
    };

    expect(createRewardEligibilityEvent(splitter)).toBeNull();
    expect(createRewardEligibilityEvent(fragment)).toBeNull();
  });
});
