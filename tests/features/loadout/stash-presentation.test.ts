import { describe, expect, it } from "vitest";

import type { RewardAffixInstance } from "../../../src/game/config/progression-config.types";
import { createWeaponInstance } from "../../../src/game/loadout/loadout-state";
import type { WeaponInstance } from "../../../src/game/loadout/loadout.types";
import { getEffectiveWeaponDefinition } from "../../../src/game/loadout/weapon-progression";
import { getStashCellDetails } from "../../../src/features/loadout/stash-presentation";

const WEAPON_FORCE_AFFIX: RewardAffixInstance = {
  id: "weapon-force",
  group: "force",
  slot: "prefix",
  category: "weapon",
  tier: 2,
  effect: { kind: "damage-bonus", amount: 0.05 },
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

describe("stash item presentation", () => {
  it("shows effective weapon stats, attached chips, and affix effects", () => {
    const baseWeapon = createWeaponInstance("scatter", "stash-scatter", {
      rarity: "rare",
      level: 3,
      affixes: [WEAPON_FORCE_AFFIX],
    });
    const weapon: WeaponInstance = {
      ...baseWeapon,
      chips: [
        { type: "damage", count: 2, affixes: [CHIP_FORCE_AFFIX] },
        { type: "attack-speed", count: 1, affixes: [] },
      ],
    };

    const details = getStashCellDetails({ kind: "weapon", weapon });
    const effective = getEffectiveWeaponDefinition(weapon);

    if (effective.type !== "scatter") {
      throw new Error("Scatter weapon should keep its effective definition.");
    }

    expect(details).toMatchObject({
      title: "Scatter",
      subtitle: "Rare · Level 3",
    });
    expect(details?.lines).toContain(
      `Damage: ${Number(effective.config.damage.toFixed(1))} per pellet`,
    );
    expect(details?.lines).toContain(
      `Cooldown: ${Math.round(effective.config.attackIntervalMs)} ms`,
    );
    expect(details?.lines).toContain(`Pellets: ${effective.config.pelletCount}`);
    expect(details?.lines).toContain("Attached chips: Damage x2, Attack Speed x1");
    expect(details?.lines).toContain("Force Prefix T2 (weapon): +5% damage");
    expect(details?.lines).toContain(
      "Force Prefix T1 (Damage chip x2, per chip): +2% damage",
    );
  });

  it("shows the configured benefit, stack count, and affix effects for chips", () => {
    const details = getStashCellDetails({
      kind: "chip",
      type: "damage",
      count: 3,
      affixes: [CHIP_FORCE_AFFIX, CHIP_REACH_AFFIX],
    });

    expect(details).toEqual({
      title: "Damage Chip",
      subtitle: "Stack of 3",
      lines: [
        "Benefit: +10% damage per chip",
        "Force Prefix T1 (Damage chip, per chip): +2% damage",
        "Reach Prefix T1 (Damage chip, per chip): +2% range",
      ],
    });
  });

  it.each([
    ["gatling", "Targets: 1"],
    ["scatter", "Pellets: 12"],
    ["railgun", "Maximum hits: 3"],
    ["tesla", "Maximum jumps: 2"],
  ] as const)("shows %s-specific weapon characteristics", (type, detail) => {
    const weapon = createWeaponInstance(type, `stash-${type}`);

    expect(
      getStashCellDetails({ kind: "weapon", weapon })?.lines,
    ).toContain(detail);
  });

  it("shows passive amplifier bonuses without attack stats", () => {
    const weapon = createWeaponInstance("amplifier", "stash-amplifier");
    const details = getStashCellDetails({ kind: "weapon", weapon });

    expect(details?.lines).toContain("Passive support");
    expect(details?.lines).toContain("Damage bonus: +10%");
    expect(details?.lines).toContain("Attack-speed bonus: +10%");
    expect(details?.lines).toContain("No attack or cooldown");
    expect(details?.lines.some((line) => line.startsWith("Damage:"))).toBe(false);
  });

  it("returns no details for an empty stash cell", () => {
    expect(getStashCellDetails(null)).toBeNull();
  });
});
