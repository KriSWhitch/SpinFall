import { describe, expect, it } from "vitest";

import { RUN_PROGRESSION_CONFIG } from "../../../src/game/config/progression-config";
import { rollRewardAffixes } from "../../../src/game/engine/reward-affix-selection";

describe("reward affix selection", () => {
  it("uses configured rarity capacity and tier bounds", () => {
    expect(
      rollRewardAffixes({ category: "weapon", type: "gatling" }, "common", () => 0),
    ).toEqual([]);

    const legendary = rollRewardAffixes(
      { category: "weapon", type: "gatling" },
      "legendary",
      () => 0.999,
    );
    const profile =
      RUN_PROGRESSION_CONFIG.affixes.rarityProfiles.weapon.legendary;

    expect(legendary).toHaveLength(profile.maxAffixes);
    expect(legendary.every((affix) => affix.tier === profile.maxTier)).toBe(true);
    expect(new Set(legendary.map((affix) => affix.group)).size).toBe(
      legendary.length,
    );
  });

  it("keeps every rolled affix compatible with its reward type", () => {
    const amplifierAffixes = rollRewardAffixes(
      { category: "weapon", type: "amplifier" },
      "legendary",
      () => 0,
    );
    const damageChipAffixes = rollRewardAffixes(
      { category: "chip", type: "damage" },
      "legendary",
      () => 0.999,
    );
    const rangePerkAffixes = rollRewardAffixes(
      { category: "global-perk", type: "range" },
      "epic",
      () => 0.999,
    );

    expect(amplifierAffixes.map((affix) => affix.id)).toEqual([
      "amplifier-force",
      "amplifier-tempo",
    ]);
    expect(damageChipAffixes).toHaveLength(2);
    expect(damageChipAffixes.every((affix) => affix.category === "chip")).toBe(
      true,
    );
    expect(rangePerkAffixes).toHaveLength(2);
    expect(
      rangePerkAffixes.every((affix) => affix.category === "global-perk"),
    ).toBe(true);
  });

  it("produces repeatable results from the supplied random source", () => {
    const first = rollRewardAffixes(
      { category: "weapon", type: "tesla" },
      "rare",
      () => 0.4,
    );
    const second = rollRewardAffixes(
      { category: "weapon", type: "tesla" },
      "rare",
      () => 0.4,
    );

    expect(first).toEqual(second);
    expect(
      rollRewardAffixes(
        { category: "chip", type: "damage" },
        "uncommon",
        () => 1,
      ),
    ).toHaveLength(1);
  });
});
