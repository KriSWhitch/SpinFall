import { describe, expect, it } from "vitest";

import { RUN_PROGRESSION_CONFIG } from "../../../src/game/config/progression-config";
import type { RewardAffixInstance } from "../../../src/game/config/progression-config.types";
import { RunProgressionState } from "../../../src/game/engine/run-progression-state";
import { getLevelXpThreshold } from "../../../src/game/engine/run-progression-state.helpers";

describe("RunProgressionState", () => {
  it("starts at level one with no XP or global perks", () => {
    expect(new RunProgressionState().getSnapshot()).toEqual({
      totalXp: 0,
      level: 1,
      xpIntoCurrentLevel: 0,
      xpForNextLevel: RUN_PROGRESSION_CONFIG.level.firstThresholdXp,
      pendingLevelUpChoices: [],
      globalPerkStacks: {
        damage: 0,
        "attack-speed": 0,
        range: 0,
      },
      globalPerkInstances: [],
    });
  });

  it("tracks run progression and resets all fields", () => {
    const progression = new RunProgressionState();
    progression.addExperience(40);
    const perkAffix: RewardAffixInstance = {
      id: "perk-force",
      group: "force",
      slot: "prefix",
      category: "global-perk",
      tier: 2,
      effect: { kind: "damage-bonus", amount: 0.02 },
    };
    progression.addGlobalPerk("damage", [perkAffix]);
    progression.addGlobalPerk("range");

    expect(progression.getSnapshot()).toMatchObject({
      totalXp: 40,
      level: 2,
      xpIntoCurrentLevel: 16,
      xpForNextLevel: 29,
      pendingLevelUpChoices: [2],
      globalPerkStacks: { damage: 1, range: 1 },
      globalPerkInstances: [
        { type: "damage", affixes: [perkAffix] },
        { type: "range", affixes: [] },
      ],
    });

    progression.reset();
    expect(progression.getSnapshot()).toEqual({
      totalXp: 0,
      level: 1,
      xpIntoCurrentLevel: 0,
      xpForNextLevel: RUN_PROGRESSION_CONFIG.level.firstThresholdXp,
      pendingLevelUpChoices: [],
      globalPerkStacks: {
        damage: 0,
        "attack-speed": 0,
        range: 0,
      },
      globalPerkInstances: [],
    });
  });

  it("enforces XP validity, the configured level limit, and perk stack caps", () => {
    const progression = new RunProgressionState();
    expect(() => progression.addExperience(0)).toThrow(RangeError);
    expect(() => progression.addExperience(Number.NaN)).toThrow(RangeError);
    expect(() => getLevelXpThreshold(0)).toThrow(RangeError);
    expect(() =>
      getLevelXpThreshold(RUN_PROGRESSION_CONFIG.level.maxLevel),
    ).toThrow(RangeError);

    let xpToMaxLevel = 0;
    for (
      let level = 1;
      level < RUN_PROGRESSION_CONFIG.level.maxLevel;
      level += 1
    ) {
      xpToMaxLevel += getLevelXpThreshold(level);
    }
    const gainedLevels = progression.addExperience(xpToMaxLevel);
    expect(gainedLevels).toHaveLength(
      RUN_PROGRESSION_CONFIG.level.maxLevel - 1,
    );
    expect(progression.getSnapshot()).toMatchObject({
      level: RUN_PROGRESSION_CONFIG.level.maxLevel,
      xpIntoCurrentLevel: 0,
      xpForNextLevel: null,
    });

    for (
      let stack = 0;
      stack < RUN_PROGRESSION_CONFIG.globalPerks.damage.maxStacks;
      stack += 1
    ) {
      expect(progression.addGlobalPerk("damage")).toBe(true);
    }
    expect(progression.addGlobalPerk("damage")).toBe(false);
  });

  it("uses rising thresholds and advances exactly at each threshold", () => {
    expect(getLevelXpThreshold(1)).toBe(24);
    expect(getLevelXpThreshold(2)).toBe(29);
    expect(getLevelXpThreshold(3)).toBe(34);

    const progression = new RunProgressionState();
    expect(progression.addExperience(23)).toEqual([]);
    expect(progression.getSnapshot()).toMatchObject({
      level: 1,
      xpIntoCurrentLevel: 23,
      pendingLevelUpChoices: [],
    });

    expect(progression.addExperience(1)).toEqual([2]);
    expect(progression.getSnapshot()).toMatchObject({
      level: 2,
      xpIntoCurrentLevel: 0,
      pendingLevelUpChoices: [2],
    });
    expect(progression.addExperience(28)).toEqual([]);
    expect(progression.addExperience(1)).toEqual([3]);
  });

  it("queues one choice per level gained from a multi-level XP award", () => {
    const progression = new RunProgressionState();
    expect(progression.addExperience(24 + 29 + 34 + 5)).toEqual([2, 3, 4]);
    expect(progression.getSnapshot()).toMatchObject({
      level: 4,
      xpIntoCurrentLevel: 5,
      pendingLevelUpChoices: [2, 3, 4],
    });

    expect(progression.resolveNextLevelUpChoice()).toBe(2);
    expect(progression.resolveNextLevelUpChoice()).toBe(3);
    expect(progression.resolveNextLevelUpChoice()).toBe(4);
    expect(progression.resolveNextLevelUpChoice()).toBeNull();
    expect(progression.getSnapshot().pendingLevelUpChoices).toEqual([]);
  });

  it("returns defensive progression snapshots", () => {
    const progression = new RunProgressionState();
    const perkAffix: RewardAffixInstance = {
      id: "perk-force",
      group: "force",
      slot: "prefix",
      category: "global-perk",
      tier: 1,
      effect: { kind: "damage-bonus", amount: 0.01 },
    };
    progression.addGlobalPerk("damage", [perkAffix]);
    const snapshot = progression.getSnapshot();
    Reflect.set(snapshot.globalPerkStacks, "damage", 99);
    Reflect.set(
      snapshot.globalPerkInstances[0]?.affixes[0]?.effect,
      "amount",
      99,
    );

    expect(progression.getSnapshot().globalPerkStacks.damage).toBe(1);
    expect(
      progression.getSnapshot().globalPerkInstances[0]?.affixes[0]?.effect
        .amount,
    ).toBe(0.01);
  });
});
