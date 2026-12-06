import { describe, expect, it } from "vitest";

import { RUN_PROGRESSION_CONFIG } from "../../../src/game/config/progression-config";
import type { RandomSource } from "../../../src/game/engine/random-source.types";
import { createFullStashRewardTestLoadout } from "../../../src/game/loadout/loadout-test-presets";
import { createInitialLoadout } from "../../../src/game/loadout/loadout-state";
import { generateRewardOffer } from "../../../src/game/engine/reward-generation";

describe("reward generation", () => {
  it("creates three distinct complete options with compatible affixes", () => {
    const offer = generateRewardOffer(() => 1, createOfferContext());

    expect(offer.options).toHaveLength(3);
    expect(offer.options.every((option) => option.rarity === "legendary")).toBe(
      true,
    );

    const baseChoices = offer.options.map((option) => {
      switch (option.kind) {
        case "weapon":
          return `${option.kind}:${option.weaponType}`;
        case "chip":
          return `${option.kind}:${option.chipType}`;
        case "global-perk":
          return `${option.kind}:${option.perkType}`;
      }
    });
    expect(new Set(baseChoices).size).toBe(3);

    for (const option of offer.options) {
      expect(option.affixes).toHaveLength(2);
      expect(
        option.affixes.every((affix) => affix.category === option.kind),
      ).toBe(true);
    }
  });

  it("rolls rarity independently for each option from the shared distribution", () => {
    let sampleIndex = 0;
    const offer = generateRewardOffer(
      () => {
        const currentIndex = sampleIndex++;
        if (currentIndex < 10) {
          return 0;
        }
        return 1;
      },
      createOfferContext(),
    );

    expect(offer.options.map((option) => option.rarity)).toEqual([
      "common",
      "legendary",
      "legendary",
    ]);
  });

  it("repeats the same complete offer for the same seeded random source", () => {
    expect(
      generateRewardOffer(createSeededRandom(42), createOfferContext()),
    ).toEqual(
      generateRewardOffer(createSeededRandom(42), createOfferContext()),
    );
  });

  it("uses direct-apply targets and replacement paths when the stash is full", () => {
    const initial = createInitialLoadout("normal");
    const fullLoadout = {
      ...initial,
      stash: initial.stash.map(() => ({
        kind: "chip" as const,
        type: "damage" as const,
        count: 1,
        affixes: [],
      })),
    };
    const offer = generateRewardOffer(() => 1, {
      loadout: fullLoadout,
      globalPerkStacks: { damage: 0, "attack-speed": 0, range: 0 },
    });

    expect(offer.options[0]).toMatchObject({
      kind: "weapon",
      weaponType: "gatling",
      delivery: { kind: "direct-apply", targetSlotIndices: [0] },
    });
    expect(
      offer.options
        .filter((option) => option.kind !== "global-perk")
        .every(
          (option) =>
            option.delivery.kind === "direct-apply" ||
            option.delivery.kind === "replace-stash",
        ),
    ).toBe(true);
  });

  it("offers direct application and replacement in the full-stash test preset", () => {
    const deliveryKinds = new Set<string>();
    const context = {
      loadout: createFullStashRewardTestLoadout(),
      globalPerkStacks: { damage: 0, "attack-speed": 0, range: 0 },
    };

    for (let seed = 1; seed <= 100; seed += 1) {
      const offer = generateRewardOffer(createSeededRandom(seed), context);
      for (const option of offer.options) {
        deliveryKinds.add(option.delivery.kind);
      }
    }

    expect(deliveryKinds.has("direct-apply")).toBe(true);
    expect(deliveryKinds.has("replace-stash")).toBe(true);
  });

  it("excludes global perks that have reached their configured stack limit", () => {
    const stacks = {
      damage: RUN_PROGRESSION_CONFIG.globalPerks.damage.maxStacks,
      "attack-speed":
        RUN_PROGRESSION_CONFIG.globalPerks["attack-speed"].maxStacks,
      range: RUN_PROGRESSION_CONFIG.globalPerks.range.maxStacks,
    };
    const offer = generateRewardOffer(() => 0, {
      loadout: createInitialLoadout("normal"),
      globalPerkStacks: stacks,
    });

    expect(offer.options.every((option) => option.kind !== "global-perk")).toBe(
      true,
    );
  });
});

function createOfferContext() {
  return {
    loadout: createInitialLoadout("normal"),
    globalPerkStacks: { damage: 0, "attack-speed": 0, range: 0 },
  };
}

function createSeededRandom(seed: number): RandomSource {
  let state = seed;
  return () => {
    state = (state * 16_807) % 2_147_483_647;
    return (state - 1) / 2_147_483_646;
  };
}
