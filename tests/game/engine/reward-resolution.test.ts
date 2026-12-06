import { describe, expect, it } from "vitest";

import { createInitialLoadout } from "../../../src/game/loadout/loadout-state";
import { LOADOUT_STASH_CAPACITY } from "../../../src/game/loadout/loadout.constants";
import { RunProgressionState } from "../../../src/game/engine/run-progression-state";
import { rollRewardAffixes } from "../../../src/game/engine/reward-affix-selection";
import { generateRewardOffer } from "../../../src/game/engine/reward-generation";
import type { RewardOption } from "../../../src/game/engine/reward-generation.types";
import { resolveRewardChoice } from "../../../src/game/engine/reward-resolution";

describe("reward resolution", () => {
  it("stores weapons with their rolled rarity, level, and affixes", () => {
    const state = createInitialLoadout("normal");
    const progression = new RunProgressionState();
    const option = generateRewardOffer(() => 1, {
      loadout: state,
      globalPerkStacks: progression.getSnapshot().globalPerkStacks,
    }).options[0];
    if (!option || option.kind !== "weapon") {
      throw new Error("Expected a weapon reward option.");
    }

    const result = resolveRewardChoice(
      state,
      progression,
      option,
      { kind: "store", stashIndex: 0 },
      "rewarded-weapon",
    );

    expect(result.ok).toBe(true);
    if (!result.ok) {
      return;
    }
    expect(result.state.stash[0]).toMatchObject({
      kind: "weapon",
      weapon: {
        type: option.weaponType,
        rarity: option.rarity,
        level: option.level,
        affixes: option.affixes,
      },
    });
  });

  it("requires a compatible target for direct apply and preserves affixes", () => {
    const initial = createInitialLoadout("normal");
    const fullState = {
      ...initial,
      stash: initial.stash.map(() => ({
        kind: "chip" as const,
        type: "damage" as const,
        count: 1,
        affixes: [],
      })),
    };
    const progression = new RunProgressionState();
    const offer = generateRewardOffer(() => 1, {
      loadout: fullState,
      globalPerkStacks: progression.getSnapshot().globalPerkStacks,
    });
    const option = offer.options[0];
    if (!option || option.kind !== "weapon") {
      throw new Error("Expected a weapon reward option.");
    }

    const invalidTarget = resolveRewardChoice(
      fullState,
      progression,
      option,
      { kind: "direct-apply", targetSlotIndex: 1 },
      "",
    );
    expect(invalidTarget).toEqual({
      ok: false,
      state: fullState,
      reason: "invalid-reward-target",
    });

    const applied = resolveRewardChoice(
      fullState,
      progression,
      option,
      { kind: "direct-apply", targetSlotIndex: 0 },
      "",
    );
    expect(applied.ok).toBe(true);
    if (!applied.ok) {
      return;
    }
    expect(applied.state.weaponSlots[0]).toMatchObject({
      rarity: option.rarity,
      level: 2,
    });
    expect(applied.state.weaponSlots[0]?.affixes).toEqual(
      expect.arrayContaining([...option.affixes]),
    );
    expect(applied.state.stash).toEqual(fullState.stash);
  });

  it("replaces a stash item only by explicit selection and skips without mutation", () => {
    const initial = createInitialLoadout("normal");
    const fullState = {
      ...initial,
      stash: initial.stash.map(() => ({
        kind: "chip" as const,
        type: "damage" as const,
        count: 1,
        affixes: [],
      })),
    };
    const progression = new RunProgressionState();
    const option = generateRewardOffer(() => 1, {
      loadout: fullState,
      globalPerkStacks: progression.getSnapshot().globalPerkStacks,
    }).options[1];
    if (!option || option.kind !== "weapon") {
      throw new Error("Expected a replacement weapon option.");
    }

    const skipped = resolveRewardChoice(
      fullState,
      progression,
      option,
      { kind: "skip" },
      "",
    );
    expect(skipped).toEqual({
      ok: true,
      state: fullState,
      skipped: true,
      perkGranted: false,
    });

    const replaced = resolveRewardChoice(
      fullState,
      progression,
      option,
      { kind: "replace-stash", stashIndex: 0 },
      "replacement-weapon",
    );
    expect(replaced.ok).toBe(true);
    if (!replaced.ok) {
      return;
    }
    expect(replaced.state.stash[0]).toMatchObject({
      kind: "weapon",
      weapon: { type: option.weaponType },
    });
    expect(replaced.state.stash).toHaveLength(LOADOUT_STASH_CAPACITY);
  });

  it("stores and applies affixed chips and grants affixed global perks", () => {
    const progression = new RunProgressionState();
    const state = createInitialLoadout("normal");
    const chipAffixes = rollRewardAffixes(
      { category: "chip", type: "damage" },
      "uncommon",
      () => 0,
    );
    const chipOption: RewardOption = {
      kind: "chip",
      chipType: "damage",
      rarity: "uncommon",
      affixes: chipAffixes,
      delivery: { kind: "stash", stashIndices: [0] },
    };

    const storedChip = resolveRewardChoice(
      state,
      progression,
      chipOption,
      { kind: "store", stashIndex: 0 },
      "",
    );
    expect(storedChip.ok).toBe(true);
    if (storedChip.ok) {
      expect(storedChip.state.stash[0]).toMatchObject({
        kind: "chip",
        affixes: chipAffixes,
      });
    }

    const fullState = {
      ...state,
      stash: state.stash.map(() => ({
        kind: "chip" as const,
        type: "damage" as const,
        count: 1,
        affixes: [],
      })),
    };
    const appliedChip = resolveRewardChoice(
      fullState,
      progression,
      chipOption,
      { kind: "direct-apply", targetSlotIndex: 0 },
      "",
    );
    expect(appliedChip.ok).toBe(true);
    if (appliedChip.ok) {
      expect(appliedChip.state.weaponSlots[0]?.chips[0]?.affixes).toEqual(
        chipAffixes,
      );
    }

    const perkAffixes = rollRewardAffixes(
      { category: "global-perk", type: "damage" },
      "uncommon",
      () => 0,
    );
    const perkOption: RewardOption = {
      kind: "global-perk",
      perkType: "damage",
      rarity: "common",
      affixes: perkAffixes,
      delivery: { kind: "global-perk" },
    };
    const granted = resolveRewardChoice(
      state,
      progression,
      perkOption,
      { kind: "claim-perk" },
      "",
    );
    expect(granted).toMatchObject({ ok: true, perkGranted: true });
    expect(progression.getSnapshot().globalPerkInstances).toEqual([
      { type: "damage", affixes: perkAffixes },
    ]);
  });
});
