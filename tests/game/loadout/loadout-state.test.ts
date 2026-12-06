import { describe, expect, it } from "vitest";

import {
  TEST_ARENA_WEAPON_SLOTS,
  WEAPON_CHIP_CONFIGS,
  WEAPON_CONFIGS,
} from "../../../src/game/config/game-config";
import { RUN_PROGRESSION_CONFIG } from "../../../src/game/config/progression-config";
import type { RewardAffixInstance } from "../../../src/game/config/progression-config.types";
import {
  createInitialLoadout,
  createWeaponInstance,
} from "../../../src/game/loadout/loadout-state";
import {
  createEclipseEventTestLoadout,
  createFinalAssaultTestLoadout,
  createFullStashRewardTestLoadout,
  createUpgradedEventTestLoadout,
} from "../../../src/game/loadout/loadout-test-presets";
import {
  LOADOUT_STASH_CAPACITY,
  TEST_ARENA_CHIP_STACK_SIZE,
} from "../../../src/game/loadout/loadout.constants";
import {
  applyChipToWeapon,
  applyChipRewardToWeapon,
  applyWeaponRewardToSlot,
  commitReforge,
  createReforgeOffer,
  fuseDuplicateWeapons,
  moveSlotWeaponToStash,
  moveStashItem,
  moveStashWeaponToSlot,
  swapWeaponSlots,
} from "../../../src/game/loadout/loadout-operations";
import {
  getEffectiveWeaponDefinition,
  getWeaponChipBonuses,
} from "../../../src/game/loadout/weapon-progression";
import { TURRET_SLOT_COUNT } from "../../../src/game/engine/turret-angles";

const WEAPON_FORCE_AFFIX: RewardAffixInstance = {
  id: "weapon-force",
  group: "force",
  slot: "prefix",
  category: "weapon",
  tier: 2,
  effect: { kind: "damage-bonus", amount: 0.05 },
};

const WEAPON_TEMPO_AFFIX: RewardAffixInstance = {
  id: "weapon-tempo",
  group: "tempo",
  slot: "suffix",
  category: "weapon",
  tier: 1,
  effect: { kind: "attack-speed-bonus", amount: 0.02 },
};

const CHIP_FORCE_AFFIX: RewardAffixInstance = {
  id: "chip-force",
  group: "force",
  slot: "prefix",
  category: "chip",
  tier: 1,
  effect: { kind: "damage-bonus", amount: 0.02 },
};

const CHIP_REACH_AFFIX: RewardAffixInstance = {
  id: "chip-reach",
  group: "reach",
  slot: "prefix",
  category: "chip",
  tier: 1,
  effect: { kind: "range-bonus", amount: 0.02 },
};

const WEAPON_FORCE_TIER3_AFFIX: RewardAffixInstance = {
  id: "weapon-force",
  group: "force",
  slot: "prefix",
  category: "weapon",
  tier: 3,
  effect: { kind: "damage-bonus", amount: 0.08 },
};

const WEAPON_TEMPO_TIER2_AFFIX: RewardAffixInstance = {
  id: "weapon-tempo",
  group: "tempo",
  slot: "suffix",
  category: "weapon",
  tier: 2,
  effect: { kind: "attack-speed-bonus", amount: 0.04 },
};

const WEAPON_REACH_TIER2_AFFIX: RewardAffixInstance = {
  id: "weapon-reach",
  group: "reach",
  slot: "prefix",
  category: "weapon",
  tier: 2,
  effect: { kind: "range-bonus", amount: 0.04 },
};

describe("initial loadout state", () => {
  it("creates weapons with bounded Common level-one progression by default", () => {
    expect(createWeaponInstance("gatling", "fresh-gatling")).toEqual({
      id: "fresh-gatling",
      type: "gatling",
      rarity: "common",
      level: 1,
      affixes: [],
      chips: [],
    });
    expect(() =>
      createWeaponInstance("gatling", "invalid-level", {
        level: 0,
      }),
    ).toThrow(RangeError);
  });

  it("stores valid weapon affixes as defensive instance data", () => {
    const affixes = [WEAPON_FORCE_AFFIX];
    const weapon = createWeaponInstance("gatling", "affixed-gatling", {
      rarity: "rare",
      affixes,
    });

    expect(weapon.affixes).toEqual(affixes);
    expect(weapon.affixes).not.toBe(affixes);
    expect(weapon.affixes[0]?.effect).not.toBe(affixes[0]?.effect);
    expect(() =>
      createWeaponInstance("gatling", "too-strong-affix", { affixes }),
    ).toThrow(RangeError);
    expect(() =>
      createWeaponInstance("amplifier", "ineligible-affix", {
        rarity: "rare",
        affixes,
      }),
    ).toThrow(RangeError);
  });

  it("creates a normal run with one Gatling and an empty ten-cell stash", () => {
    const loadout = createInitialLoadout("normal");

    expect(loadout.stash).toHaveLength(LOADOUT_STASH_CAPACITY);
    expect(loadout.stash.every((cell) => cell === null)).toBe(true);
    expect(loadout.weaponSlots).toHaveLength(TURRET_SLOT_COUNT);
    expect(loadout.weaponSlots.map((weapon) => weapon?.type ?? null)).toEqual([
      "gatling",
      null,
      null,
      null,
      null,
      null,
    ]);
  });

  it("preserves the full Test Arena preset and supplies stackable test chips", () => {
    const loadout = createInitialLoadout("test");

    expect(loadout.weaponSlots).toHaveLength(TURRET_SLOT_COUNT);
    expect(loadout.weaponSlots.map((weapon) => weapon?.type ?? null)).toEqual(
      TEST_ARENA_WEAPON_SLOTS.map((weapon) => weapon?.type ?? null),
    );
    expect(loadout.stash).toHaveLength(LOADOUT_STASH_CAPACITY);
    expect(loadout.stash[0]).toEqual({
      kind: "chip",
      type: "damage",
      count: TEST_ARENA_CHIP_STACK_SIZE,
      affixes: [],
    });
    expect(loadout.stash[1]).toEqual({
      kind: "chip",
      type: "attack-speed",
      count: TEST_ARENA_CHIP_STACK_SIZE,
      affixes: [],
    });

    const weaponIds = loadout.weaponSlots.flatMap((weapon) =>
      weapon ? [weapon.id] : [],
    );
    expect(new Set(weaponIds).size).toBe(weaponIds.length);
  });

  it("creates a full-stash reward test loadout with no equipped Tesla", () => {
    const loadout = createFullStashRewardTestLoadout();

    expect(loadout.stash).toHaveLength(LOADOUT_STASH_CAPACITY);
    expect(loadout.stash.every((cell) => cell !== null)).toBe(true);
    expect(loadout.weaponSlots.map((weapon) => weapon?.type ?? null)).toEqual([
      "gatling",
      "amplifier",
      "scatter",
      "railgun",
      null,
      null,
    ]);
    expect(loadout.stash[5]).toMatchObject({
      kind: "weapon",
      weapon: { type: "tesla" },
    });
  });

  it("creates an upgraded event test loadout with all weapons and editable chip stacks", () => {
    const loadout = createUpgradedEventTestLoadout();

    expect(
      loadout.weaponSlots.filter((weapon) => weapon !== null),
    ).toHaveLength(5);
    expect(
      loadout.weaponSlots
        .filter((weapon) => weapon !== null)
        .every(
          (weapon) => weapon.rarity === "epic" && weapon.level === 4,
        ),
    ).toBe(true);
    expect(loadout.stash.slice(0, 2)).toEqual([
      { kind: "chip", type: "damage", count: TEST_ARENA_CHIP_STACK_SIZE, affixes: [] },
      { kind: "chip", type: "attack-speed", count: TEST_ARENA_CHIP_STACK_SIZE, affixes: [] },
    ]);
  });

  it("creates timed event loadouts with scenario-appropriate progression and installed chips", () => {
    const eclipseLoadout = createEclipseEventTestLoadout();
    const eclipseGatling = eclipseLoadout.weaponSlots[0];
    expect(eclipseGatling).toMatchObject({
      type: "gatling",
      rarity: "epic",
      level: 4,
      chips: [{ type: "attack-speed", count: 2 }],
    });
    expect(eclipseLoadout.weaponSlots[1]).toMatchObject({
      type: "amplifier",
      rarity: "rare",
      level: 2,
      chips: [],
    });
    expect(eclipseLoadout.weaponSlots[2]).toMatchObject({
      type: "scatter",
      rarity: "rare",
      level: 3,
      chips: [{ type: "damage", count: 2 }],
    });
    expect(eclipseLoadout.weaponSlots[3]).toMatchObject({
      type: "railgun",
      rarity: "rare",
      level: 3,
      chips: [{ type: "damage", count: 2 }],
    });
    expect(eclipseLoadout.weaponSlots[4]).toMatchObject({
      type: "tesla",
      rarity: "rare",
      level: 3,
      chips: [{ type: "attack-speed", count: 2 }],
    });
    expect(eclipseLoadout.stash.every((cell) => cell === null)).toBe(true);
    if (!eclipseGatling) {
      throw new Error("Expected an Eclipse Gatling.");
    }
    const eclipseGatlingConfig = getEffectiveWeaponDefinition(eclipseGatling);
    if (eclipseGatlingConfig.type !== "gatling") {
      throw new Error("Expected a Gatling definition.");
    }
    expect(eclipseGatlingConfig.config.range).toBeGreaterThan(
      840 * 0.46 * 0.75,
    );

    const finalAssaultLoadout = createFinalAssaultTestLoadout();
    expect(
      finalAssaultLoadout.weaponSlots.filter((weapon) => weapon !== null),
    ).toHaveLength(5);
    expect(finalAssaultLoadout.weaponSlots).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          type: "gatling",
          rarity: "epic",
          level: 5,
          chips: [{ type: "attack-speed", count: 2, affixes: [] }],
        }),
        expect.objectContaining({
          type: "amplifier",
          rarity: "epic",
          level: 4,
          chips: [],
        }),
        expect.objectContaining({
          type: "scatter",
          rarity: "epic",
          level: 5,
          chips: [{ type: "damage", count: 2, affixes: [] }],
        }),
        expect.objectContaining({
          type: "railgun",
          rarity: "epic",
          level: 5,
          chips: [{ type: "damage", count: 2, affixes: [] }],
        }),
        expect.objectContaining({
          type: "tesla",
          rarity: "epic",
          level: 5,
          chips: [{ type: "attack-speed", count: 2, affixes: [] }],
        }),
      ]),
    );
    expect(finalAssaultLoadout.stash.every((cell) => cell === null)).toBe(true);
  });

  it("provides positive configurable bonuses for each initial chip type", () => {
    expect(WEAPON_CHIP_CONFIGS.damage.damageBonus).toBeGreaterThan(0);
    expect(WEAPON_CHIP_CONFIGS["attack-speed"].attackSpeedBonus).toBeGreaterThan(
      0,
    );
  });

  it("merges identical stash chips and preserves other items through swaps", () => {
    const initial = createInitialLoadout("test");
    const stash = [...initial.stash];
    stash[2] = { kind: "chip", type: "damage", count: 3, affixes: [] };
    const state = { ...initial, stash };

    const merged = moveStashItem(state, 0, 2);
    expect(merged.ok).toBe(true);
    if (!merged.ok) {
      return;
    }
    expect(merged.state.stash[0]).toBeNull();
    expect(merged.state.stash[2]).toEqual({
      kind: "chip",
      type: "damage",
      count: TEST_ARENA_CHIP_STACK_SIZE + 3,
      affixes: [],
    });

    const weapon = createWeaponInstance("railgun", "reserve-railgun");
    const withWeapon = {
      ...merged.state,
      stash: merged.state.stash.map((cell, index) =>
        index === 3 ? { kind: "weapon" as const, weapon } : cell,
      ),
    };
    const swapped = moveStashItem(withWeapon, 3, 4);
    expect(swapped.ok).toBe(true);
    if (swapped.ok) {
      expect(swapped.state.stash[3]).toBeNull();
      expect(swapped.state.stash[4]).toEqual({ kind: "weapon", weapon });
    }
  });

  it("swaps weapons between stash and slots without losing attached chips", () => {
    const initial = createInitialLoadout("test");
    const attached = applyChipToWeapon(initial, 0, 0);
    expect(attached.ok).toBe(true);
    if (!attached.ok) {
      return;
    }
    const stash = [...attached.state.stash];
    stash[2] = {
      kind: "weapon",
      weapon: createWeaponInstance("railgun", "reserve-railgun"),
    };
    const state = { ...attached.state, stash };

    const equipped = moveStashWeaponToSlot(state, 2, 0);
    expect(equipped.ok).toBe(true);
    if (!equipped.ok) {
      return;
    }
    expect(equipped.state.weaponSlots[0]).toMatchObject({
      id: "reserve-railgun",
      type: "railgun",
      chips: [],
    });
    expect(equipped.state.stash[2]).toMatchObject({
      kind: "weapon",
      weapon: {
        id: "test-0-gatling",
        chips: [{ type: "damage", count: 1 }],
      },
    });

    const movedBack = moveSlotWeaponToStash(equipped.state, 0, 2);
    expect(movedBack.ok).toBe(true);
    if (movedBack.ok) {
      expect(movedBack.state.weaponSlots[0]).toMatchObject({
        id: "test-0-gatling",
        chips: [{ type: "damage", count: 1 }],
      });
    }
  });

  it("applies one chip at a time and stacks bonuses additively", () => {
    let state = createInitialLoadout("test");
    const first = applyChipToWeapon(state, 0, 0);
    expect(first.ok).toBe(true);
    if (!first.ok) {
      return;
    }
    state = first.state;
    expect(state.stash[0]).toMatchObject({ type: "damage", count: 1 });
    expect(state.weaponSlots[0]?.chips).toEqual([
      { type: "damage", count: 1, affixes: [] },
    ]);

    const second = applyChipToWeapon(state, 0, 0);
    expect(second.ok).toBe(true);
    if (!second.ok) {
      return;
    }
    expect(second.state.stash[0]).toBeNull();
    expect(second.state.weaponSlots[0]?.chips).toEqual([
      { type: "damage", count: 2, affixes: [] },
    ]);

    const third = applyChipToWeapon(second.state, 1, 0);
    expect(third.ok).toBe(true);
    if (!third.ok) {
      return;
    }
    const fourth = applyChipToWeapon(third.state, 1, 0);
    expect(fourth.ok).toBe(true);
    if (!fourth.ok) {
      return;
    }
    expect(fourth.state.weaponSlots[0]?.chips).toEqual([
      { type: "damage", count: 2, affixes: [] },
      { type: "attack-speed", count: 2, affixes: [] },
    ]);

    const weapon = fourth.state.weaponSlots[0];
    if (!weapon) {
      throw new Error("Expected the Gatling to remain equipped.");
    }
    const effectiveWeapon = getEffectiveWeaponDefinition(weapon);
    expect(effectiveWeapon.type).toBe("gatling");
    if (effectiveWeapon.type === "gatling") {
      expect(effectiveWeapon.config.damage).toBeCloseTo(8 * 1.2);
      expect(effectiveWeapon.config.attackIntervalMs).toBeCloseTo(
        WEAPON_CONFIGS.gatling.attackIntervalMs /
          (1 + WEAPON_CHIP_CONFIGS["attack-speed"].attackSpeedBonus * 2),
      );
    }
    expect(
      getWeaponChipBonuses([
        { type: "attack-speed", count: 2, affixes: [] },
        { type: "damage", count: 1, affixes: [] },
      ]),
    ).toEqual({
      damageBonus: WEAPON_CHIP_CONFIGS.damage.damageBonus,
      attackSpeedBonus:
        WEAPON_CHIP_CONFIGS["attack-speed"].attackSpeedBonus * 2,
      rangeBonus: 0,
    });
  });

  it("composes weapon and chip affixes before applying final stat caps", () => {
    const weapon = createWeaponInstance("gatling", "affixed-profile", {
      rarity: "rare",
      level: 3,
      affixes: [WEAPON_FORCE_AFFIX, WEAPON_TEMPO_AFFIX],
    });
    const withoutAffixes = getEffectiveWeaponDefinition(
      createWeaponInstance("gatling", "plain-profile", {
        rarity: "rare",
        level: 3,
      }),
    );
    const effective = getEffectiveWeaponDefinition({
      ...weapon,
      chips: [
        {
          type: "damage",
          count: 100,
          affixes: [CHIP_FORCE_AFFIX, CHIP_REACH_AFFIX],
        },
      ],
    });

    expect(effective.type).toBe("gatling");
    if (effective.type !== "gatling" || withoutAffixes.type !== "gatling") {
      throw new Error("Expected Gatling profiles.");
    }
    expect(effective.config.damage).toBeGreaterThan(
      withoutAffixes.config.damage,
    );
    expect(effective.config.attackIntervalMs).toBeLessThan(
      withoutAffixes.config.attackIntervalMs,
    );
    expect(effective.config.range).toBeGreaterThan(
      withoutAffixes.config.range,
    );
    expect(effective.config.damage).toBeLessThanOrEqual(
      WEAPON_CONFIGS.gatling.damage *
        RUN_PROGRESSION_CONFIG.caps.maxDamageMultiplier,
    );
    expect(effective.config.attackIntervalMs).toBeGreaterThanOrEqual(
      WEAPON_CONFIGS.gatling.attackIntervalMs /
        RUN_PROGRESSION_CONFIG.caps.maxAttackSpeedMultiplier,
    );
    expect(effective.config.range).toBeLessThanOrEqual(
      WEAPON_CONFIGS.gatling.range *
        RUN_PROGRESSION_CONFIG.caps.maxRangeMultiplier,
    );
  });

  it("stacks chips only when their complete affix sets match", () => {
    const initial = createInitialLoadout("test");
    const stash = [...initial.stash];
    stash[0] = {
      kind: "chip",
      type: "damage",
      count: 1,
      affixes: [CHIP_FORCE_AFFIX],
    };
    stash[2] = {
      kind: "chip",
      type: "damage",
      count: 3,
      affixes: [CHIP_FORCE_AFFIX],
    };
    stash[3] = {
      kind: "chip",
      type: "damage",
      count: 2,
      affixes: [CHIP_REACH_AFFIX],
    };

    const merged = moveStashItem({ ...initial, stash }, 0, 2);
    expect(merged.ok).toBe(true);
    if (!merged.ok) {
      return;
    }
    expect(merged.state.stash[2]).toEqual({
      kind: "chip",
      type: "damage",
      count: 4,
      affixes: [CHIP_FORCE_AFFIX],
    });

    const distinct = moveStashItem(merged.state, 2, 3);
    expect(distinct.ok).toBe(true);
    if (!distinct.ok) {
      return;
    }
    expect(distinct.state.stash[2]).toEqual({
      kind: "chip",
      type: "damage",
      count: 2,
      affixes: [CHIP_REACH_AFFIX],
    });
    expect(distinct.state.stash[3]).toEqual({
      kind: "chip",
      type: "damage",
      count: 4,
      affixes: [CHIP_FORCE_AFFIX],
    });
    const attached = applyChipToWeapon(distinct.state, 3, 0);
    expect(attached.ok).toBe(true);
    if (attached.ok) {
      expect(attached.state.weaponSlots[0]?.chips).toContainEqual({
        type: "damage",
        count: 1,
        affixes: [CHIP_FORCE_AFFIX],
      });
    }
  });

  it("applies a chip reward directly to a selected compatible weapon", () => {
    const state = createInitialLoadout("normal");
    const applied = applyChipRewardToWeapon(state, "damage", 0, [
      CHIP_FORCE_AFFIX,
    ]);

    expect(applied.ok).toBe(true);
    if (!applied.ok) {
      return;
    }
    expect(applied.state.stash).toEqual(state.stash);
    expect(applied.state.weaponSlots[0]?.chips).toEqual([
      { type: "damage", count: 1, affixes: [CHIP_FORCE_AFFIX] },
    ]);

    const incompatibleState = {
      ...state,
      weaponSlots: state.weaponSlots.map((weapon, index) =>
        index === 0 ? createWeaponInstance("amplifier", "target-amplifier") : weapon,
      ),
    };
    const rejected = applyChipRewardToWeapon(
      incompatibleState,
      "attack-speed",
      0,
    );
    expect(rejected).toEqual({
      ok: false,
      state: incompatibleState,
      reason: "source-not-attacking-weapon",
    });
  });

  it("directly fuses a same-type weapon reward into its selected equipped target", () => {
    const initial = createInitialLoadout("normal");
    const target = createWeaponInstance("gatling", "equipped-gatling", {
      level: 5,
      rarity: "rare",
      affixes: [WEAPON_FORCE_AFFIX],
    });
    const state = {
      ...initial,
      weaponSlots: initial.weaponSlots.map((weapon, index) =>
        index === 0
          ? {
              ...target,
              chips: [{ type: "damage" as const, count: 2, affixes: [] }],
            }
          : weapon,
      ),
    };
    const applied = applyWeaponRewardToSlot(
      state,
      {
        type: "gatling",
        level: 3,
        rarity: "epic",
        affixes: [WEAPON_FORCE_TIER3_AFFIX, WEAPON_REACH_TIER2_AFFIX],
      },
      0,
    );

    expect(applied.ok).toBe(true);
    if (!applied.ok) {
      return;
    }
    expect(applied.state.weaponSlots[0]).toMatchObject({
      id: "equipped-gatling",
      level: RUN_PROGRESSION_CONFIG.caps.maxWeaponLevel,
      rarity: "epic",
      affixes: [WEAPON_FORCE_TIER3_AFFIX, WEAPON_REACH_TIER2_AFFIX],
      chips: [{ type: "damage", count: 2, affixes: [] }],
    });
    expect(applied.state.stash).toEqual(state.stash);

    const rejected = applyWeaponRewardToSlot(
      state,
      { type: "scatter", level: 1, rarity: "rare" },
      0,
    );
    expect(rejected).toEqual({
      ok: false,
      state,
      reason: "invalid-reward-target",
    });

    expect(
      applyWeaponRewardToSlot(
        state,
        {
          type: "gatling",
          level: 1,
          rarity: "common",
          affixes: [WEAPON_FORCE_AFFIX],
        },
        0,
      ),
    ).toEqual({ ok: false, state, reason: "invalid-reward" });
  });

  it("fuses duplicate weapons atomically, retaining the chosen copy and higher rarity", () => {
    const initial = createInitialLoadout("normal");
    const retained = createWeaponInstance("gatling", "retained-gatling", {
      level: 5,
      rarity: "rare",
      affixes: [WEAPON_FORCE_AFFIX, WEAPON_TEMPO_TIER2_AFFIX],
    });
    const consumed = createWeaponInstance("gatling", "consumed-gatling", {
      level: 3,
      rarity: "epic",
      affixes: [WEAPON_FORCE_TIER3_AFFIX, WEAPON_REACH_TIER2_AFFIX],
    });
    const stash = [...initial.stash];
    stash[0] = { kind: "weapon", weapon: consumed };
    const state = {
      ...initial,
      stash,
      weaponSlots: initial.weaponSlots.map((weapon, index) =>
        index === 0 ? retained : weapon,
      ),
    };

    const fused = fuseDuplicateWeapons(
      state,
      { kind: "slot", index: 0 },
      { kind: "stash", index: 0 },
    );
    expect(fused.ok).toBe(true);
    if (!fused.ok) {
      return;
    }
    expect(fused.state.weaponSlots[0]).toMatchObject({
      id: "retained-gatling",
      level: RUN_PROGRESSION_CONFIG.caps.maxWeaponLevel,
      rarity: "epic",
      affixes: [WEAPON_FORCE_TIER3_AFFIX, WEAPON_TEMPO_TIER2_AFFIX],
    });
    expect(fused.state.stash[0]).toBeNull();
    expect(state.weaponSlots[0]).toEqual(retained);
    expect(state.stash[0]).toEqual({ kind: "weapon", weapon: consumed });

    const incompatible = {
      ...state,
      stash: state.stash.map((cell, index) =>
        index === 0
          ? {
              kind: "weapon" as const,
              weapon: createWeaponInstance("scatter", "scatter-duplicate"),
            }
          : cell,
      ),
    };
    expect(
      fuseDuplicateWeapons(
        incompatible,
        { kind: "slot", index: 0 },
        { kind: "stash", index: 0 },
      ),
    ).toEqual({
      ok: false,
      state: incompatible,
      reason: "incompatible-weapons",
    });
  });

  it("offers three distinct reforge types and commits only a confirmed selection", () => {
    const initial = createInitialLoadout("normal");
    const firstWeapon = createWeaponInstance("amplifier", "first-amplifier", {
      level: 4,
      rarity: "rare",
      affixes: [
        {
          id: "amplifier-force",
          group: "force",
          slot: "prefix",
          category: "weapon",
          tier: 2,
          effect: { kind: "amplifier-damage-bonus", amount: 0.04 },
        },
      ],
    });
    const secondWeapon = createWeaponInstance("amplifier", "second-amplifier", {
      level: 4,
      rarity: "legendary",
      affixes: [
        {
          id: "amplifier-tempo",
          group: "tempo",
          slot: "suffix",
          category: "weapon",
          tier: 4,
          effect: {
            kind: "amplifier-attack-speed-bonus",
            amount: 0.09,
          },
        },
      ],
    });
    const stash = [...initial.stash];
    stash[0] = { kind: "weapon", weapon: secondWeapon };
    const state = {
      ...initial,
      stash,
      weaponSlots: initial.weaponSlots.map((weapon, index) =>
        index === 0 ? firstWeapon : weapon,
      ),
    };
    const prepared = createReforgeOffer(
      state,
      { kind: "slot", index: 0 },
      { kind: "stash", index: 0 },
      () => 0,
    );

    expect(prepared.ok).toBe(true);
    if (!prepared.ok) {
      return;
    }
    expect(prepared.offer.options).toHaveLength(3);
    expect(new Set(prepared.offer.options).size).toBe(3);
    expect(prepared.offer.options).not.toContain("amplifier");
    expect(prepared.offer.optionAffixes).toHaveLength(3);
    for (const option of prepared.offer.optionAffixes) {
      expect(option.affixes).toHaveLength(2);
      expect(
        option.affixes.some((affix) => affix.id.startsWith("amplifier-")),
      ).toBe(false);
    }

    expect(
      commitReforge(state, prepared.offer, null, "cancelled-reforge"),
    ).toEqual({ ok: false, state, reason: "cancelled" });
    expect(
      commitReforge(state, prepared.offer, "amplifier", "invalid-reforge"),
    ).toEqual({ ok: false, state, reason: "invalid-reforge-type" });

    const selectedType = prepared.offer.options[0];
    if (!selectedType) {
      throw new Error("Expected a reforge option.");
    }
    const committed = commitReforge(
      state,
      prepared.offer,
      selectedType,
      "reforged-weapon",
    );
    expect(committed.ok).toBe(true);
    if (!committed.ok) {
      return;
    }
    expect(committed.state.weaponSlots[0]).toMatchObject({
      id: "reforged-weapon",
      type: selectedType,
      level: RUN_PROGRESSION_CONFIG.caps.maxWeaponLevel,
      rarity: "legendary",
      affixes: prepared.offer.optionAffixes.find(
        (option) => option.type === selectedType,
      )?.affixes,
    });
    expect(committed.state.stash[0]).toBeNull();
    expect(state.weaponSlots[0]).toEqual(firstWeapon);
    expect(state.stash[0]).toEqual({
      kind: "weapon",
      weapon: secondWeapon,
    });
  });

  it("derives rarity and level profiles before chips and enforces stat caps", () => {
    const baseWeapon = createWeaponInstance("gatling", "base-gatling");
    const progressedWeapon = createWeaponInstance("gatling", "rare-gatling", {
      rarity: "legendary",
      level: RUN_PROGRESSION_CONFIG.caps.maxWeaponLevel,
    });
    const base = getEffectiveWeaponDefinition(baseWeapon);
    const progressed = getEffectiveWeaponDefinition(progressedWeapon);

    expect(base.type).toBe("gatling");
    expect(progressed.type).toBe("gatling");
    if (base.type !== "gatling" || progressed.type !== "gatling") {
      throw new Error("Expected Gatling profiles.");
    }
    expect(progressed.config.damage).toBeGreaterThan(base.config.damage);
    expect(progressed.config.attackIntervalMs).toBeLessThan(
      base.config.attackIntervalMs,
    );
    expect(progressed.config.range).toBeGreaterThan(base.config.range);

    const capped = getEffectiveWeaponDefinition({
      ...progressedWeapon,
      chips: [
        { type: "damage", count: 100, affixes: [] },
        { type: "attack-speed", count: 100, affixes: [] },
      ],
    });
    if (capped.type !== "gatling") {
      throw new Error("Expected a capped Gatling profile.");
    }
    expect(capped.config.damage).toBeLessThanOrEqual(
      WEAPON_CONFIGS.gatling.damage *
        RUN_PROGRESSION_CONFIG.caps.maxDamageMultiplier,
    );
    expect(capped.config.attackIntervalMs).toBeGreaterThanOrEqual(
      WEAPON_CONFIGS.gatling.attackIntervalMs /
        RUN_PROGRESSION_CONFIG.caps.maxAttackSpeedMultiplier,
    );
    expect(capped.config.range).toBeLessThanOrEqual(
      WEAPON_CONFIGS.gatling.range *
        RUN_PROGRESSION_CONFIG.caps.maxRangeMultiplier,
    );
  });

    it("scales Amplifier passive effects with weapon rarity", () => {
      const common = getEffectiveWeaponDefinition(
        createWeaponInstance("amplifier", "common-amplifier"),
      );
      const epic = getEffectiveWeaponDefinition(
        createWeaponInstance("amplifier", "epic-amplifier", {
          rarity: "epic",
        }),
      );

      if (common.type !== "amplifier" || epic.type !== "amplifier") {
        throw new Error("Expected Amplifier profiles.");
      }
      expect(epic.config.damageBonus).toBeGreaterThan(common.config.damageBonus);
      expect(epic.config.attackSpeedBonus).toBeGreaterThan(
        common.config.attackSpeedBonus,
      );
  });

  it("applies bounded Amplifier-specific weapon affixes", () => {
    const common = getEffectiveWeaponDefinition(
      createWeaponInstance("amplifier", "plain-amplifier"),
    );
    const affixed = getEffectiveWeaponDefinition(
      createWeaponInstance("amplifier", "affixed-amplifier", {
        rarity: "legendary",
        affixes: [
          {
            id: "amplifier-force",
            group: "force",
            slot: "prefix",
            category: "weapon",
            tier: 4,
            effect: { kind: "amplifier-damage-bonus", amount: 0.09 },
          },
          {
            id: "amplifier-tempo",
            group: "tempo",
            slot: "suffix",
            category: "weapon",
            tier: 4,
            effect: {
              kind: "amplifier-attack-speed-bonus",
              amount: 0.09,
            },
          },
        ],
      }),
    );

    expect(common.type).toBe("amplifier");
    expect(affixed.type).toBe("amplifier");
    if (common.type !== "amplifier" || affixed.type !== "amplifier") {
      throw new Error("Expected Amplifier profiles.");
    }
    expect(affixed.config.damageBonus).toBeGreaterThan(
      common.config.damageBonus,
    );
    expect(affixed.config.attackSpeedBonus).toBeGreaterThan(
      common.config.attackSpeedBonus,
    );
    expect(affixed.config.damageBonus).toBeLessThanOrEqual(
      RUN_PROGRESSION_CONFIG.caps.maxAmplifierBonus,
    );
    expect(affixed.config.attackSpeedBonus).toBeLessThanOrEqual(
      RUN_PROGRESSION_CONFIG.caps.maxAmplifierBonus,
    );
  });

  it("adds weapon-specific affix effects within configured ability caps", () => {
    const gatling = getEffectiveWeaponDefinition(
      createWeaponInstance("gatling", "targeting-gatling", {
        rarity: "legendary",
        affixes: [
          {
            id: "gatling-targeting",
            group: "targeting",
            slot: "suffix",
            category: "weapon",
            tier: 4,
            effect: { kind: "additional-targets", amount: 2 },
          },
        ],
      }),
    );

    expect(gatling.type).toBe("gatling");
    if (gatling.type !== "gatling") {
      throw new Error("Expected a Gatling profile.");
    }
    expect(gatling.config.maxTargets).toBe(
      RUN_PROGRESSION_CONFIG.caps.maxGatlingTargets,
    );
  });

  it("activates curated Rare-plus milestones within per-weapon limits", () => {
    const rareGatling = getEffectiveWeaponDefinition(
      createWeaponInstance("gatling", "rare-gatling", { rarity: "rare" }),
    );
    const rareScatter = getEffectiveWeaponDefinition(
      createWeaponInstance("scatter", "rare-scatter", { rarity: "rare" }),
    );
    const epicScatter = getEffectiveWeaponDefinition(
      createWeaponInstance("scatter", "epic-scatter", { rarity: "epic" }),
    );
    const rareRailgun = getEffectiveWeaponDefinition(
      createWeaponInstance("railgun", "rare-railgun", { rarity: "rare" }),
    );
    const epicTesla = getEffectiveWeaponDefinition(
      createWeaponInstance("tesla", "epic-tesla", { rarity: "epic" }),
    );
    const legendaryTesla = getEffectiveWeaponDefinition(
      createWeaponInstance("tesla", "legendary-tesla", {
        rarity: "legendary",
      }),
    );
    const rareAmplifier = getEffectiveWeaponDefinition(
      createWeaponInstance("amplifier", "rare-amplifier", {
        rarity: "rare",
      }),
    );

    expect(rareGatling).toMatchObject({
      type: "gatling",
      config: { maxTargets: 2 },
    });
    expect(rareScatter).toMatchObject({
      type: "scatter",
      config: { pelletCount: 14 },
    });
    expect(epicScatter).toMatchObject({
      type: "scatter",
      config: { pelletCount: 16 },
    });
    expect(rareRailgun).toMatchObject({
      type: "railgun",
      config: { maxHits: 4 },
    });
    expect(epicTesla).toMatchObject({
      type: "tesla",
      config: { maxJumps: 4 },
    });
    expect(legendaryTesla).toMatchObject({
      type: "tesla",
      config: { maxJumps: 4 },
    });
    expect(legendaryTesla.type === "tesla" && legendaryTesla.config.range)
      .toBeGreaterThan(WEAPON_CONFIGS.tesla.range);
    expect(rareAmplifier).toMatchObject({
      type: "amplifier",
      config: {
        damageBonus: expect.any(Number),
        attackSpeedBonus: expect.any(Number),
      },
    });
    if (rareAmplifier.type !== "amplifier") {
      throw new Error("Expected an Amplifier profile.");
    }
    expect(rareAmplifier.config.damageBonus).toBeGreaterThan(
      WEAPON_CONFIGS.amplifier.damageBonus,
    );
    expect(rareAmplifier.config.damageBonus).toBeLessThanOrEqual(
      RUN_PROGRESSION_CONFIG.caps.maxAmplifierBonus,
    );
  });

  it("rejects invalid operations without consuming or moving items", () => {
    const state = createInitialLoadout("test");
    const emptySource = moveStashWeaponToSlot(state, 9, 0);
    expect(emptySource).toEqual({
      ok: false,
      state,
      reason: "empty-source",
    });

    const incompatibleTarget = applyChipToWeapon(state, 0, 1);
    expect(incompatibleTarget).toEqual({
      ok: false,
      state,
      reason: "source-not-attacking-weapon",
    });

    const weaponCellState = {
      ...state,
      stash: state.stash.map((cell, index) =>
        index === 2
          ? {
              kind: "weapon" as const,
              weapon: createWeaponInstance("gatling", "stash-gatling"),
            }
          : cell,
      ),
    };
    const blockedMove = moveSlotWeaponToStash(weaponCellState, 0, 0);
    expect(blockedMove.ok).toBe(false);
    expect(blockedMove.state).toEqual(weaponCellState);

    expect(() => moveStashItem(state, -1, 0)).toThrow(RangeError);
    const swapped = swapWeaponSlots(state, 0, 1);
    expect(swapped.ok).toBe(true);
    if (swapped.ok) {
      expect(swapped.state.weaponSlots[0]).toMatchObject({
        id: "test-1-amplifier",
      });
      expect(swapped.state.weaponSlots[1]).toMatchObject({
        id: "test-0-gatling",
      });
      expect(swapped.state.weaponSlots[2]).toMatchObject({
        id: "test-2-scatter",
      });
    }
  });
});
