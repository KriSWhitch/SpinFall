import { describe, expect, it } from "vitest";

import { WEAPON_CONFIGS } from "../../../src/game/config/game-config";
import type { WeaponDefinition } from "../../../src/game/config/game-config.types";
import type { GlobalPerkInstance } from "../../../src/game/engine/run-progression-state.types";
import {
  applyAmplifierBonuses,
  applyGlobalPerkBonuses,
  capWeaponDefinition,
  getAmplifierBonuses,
} from "../../../src/game/engine/amplifier-bonuses";

function createSlots(): (WeaponDefinition | null)[] {
  return Array.from({ length: 6 }, () => null);
}

describe("Amplifier bonuses", () => {
  it("supports a neighboring weapon across the ring boundary", () => {
    const slots = createSlots();
    slots[0] = { type: "gatling", config: WEAPON_CONFIGS.gatling };
    slots[5] = { type: "amplifier", config: WEAPON_CONFIGS.amplifier };

    expect(getAmplifierBonuses(slots, 0)).toEqual({
      damageBonus: 0.1,
      attackSpeedBonus: 0.1,
    });
  });

  it("sums two sources and reduces their combined bonuses by ten percent", () => {
    const slots = createSlots();
    slots[0] = { type: "gatling", config: WEAPON_CONFIGS.gatling };
    slots[1] = { type: "amplifier", config: WEAPON_CONFIGS.amplifier };
    slots[5] = { type: "amplifier", config: WEAPON_CONFIGS.amplifier };

    const bonuses = getAmplifierBonuses(slots, 0);

    expect(bonuses.damageBonus).toBeCloseTo(0.18);
    expect(bonuses.attackSpeedBonus).toBeCloseTo(0.18);
  });

  it("applies damage and attack speed bonuses independently", () => {
    const config = applyAmplifierBonuses(WEAPON_CONFIGS.gatling, {
      damageBonus: 0.1,
      attackSpeedBonus: 0.1,
    });

    expect(config.damage).toBeCloseTo(8.8);
    expect(config.attackIntervalMs).toBeCloseTo(350 / 1.1);
    expect(config.range).toBe(WEAPON_CONFIGS.gatling.range);
  });

  it("applies global perks after Amplifiers and caps the final weapon profile", () => {
    const amplifiedConfig = applyAmplifierBonuses(WEAPON_CONFIGS.gatling, {
      damageBonus: 0.1,
      attackSpeedBonus: 0.1,
    });
    const withPerks = applyGlobalPerkBonuses(
      { type: "gatling", config: amplifiedConfig },
      { damage: 2, "attack-speed": 3, range: 4 },
    );

    expect(withPerks.type).toBe("gatling");
    if (withPerks.type !== "gatling") {
      throw new Error("Expected a Gatling profile.");
    }
    expect(withPerks.config.damage).toBeCloseTo(8.8 * 1.08);
    expect(withPerks.config.attackIntervalMs).toBeCloseTo(
      (350 / 1.1) / 1.09,
    );
    expect(withPerks.config.range).toBeCloseTo(270 * 1.1);

    const capped = capWeaponDefinition(withPerks, {
      type: "gatling",
      config: WEAPON_CONFIGS.gatling,
    });
    if (capped.type !== "gatling") {
      throw new Error("Expected a capped Gatling profile.");
    }
    expect(capped.config.damage).toBeLessThanOrEqual(8 * 2.5);
    expect(capped.config.attackIntervalMs).toBeGreaterThanOrEqual(350 / 2);
    expect(capped.config.range).toBeLessThanOrEqual(270 * 1.5);
  });

  it("adds global perk affix effects in the global-perk stage", () => {
    const perks: readonly GlobalPerkInstance[] = [
      {
        type: "damage",
        affixes: [
          {
            id: "perk-force",
            group: "force",
            slot: "prefix",
            category: "global-perk",
            tier: 4,
            effect: { kind: "damage-bonus", amount: 0.045 },
          },
        ],
      },
      {
        type: "attack-speed",
        affixes: [
          {
            id: "perk-tempo",
            group: "tempo",
            slot: "suffix",
            category: "global-perk",
            tier: 2,
            effect: { kind: "attack-speed-bonus", amount: 0.02 },
          },
        ],
      },
      {
        type: "range",
        affixes: [
          {
            id: "perk-reach",
            group: "reach",
            slot: "prefix",
            category: "global-perk",
            tier: 3,
            effect: { kind: "range-bonus", amount: 0.03 },
          },
        ],
      },
    ];
    const modified = applyGlobalPerkBonuses(
      { type: "gatling", config: WEAPON_CONFIGS.gatling },
      { damage: 1, "attack-speed": 1, range: 1 },
      perks,
    );

    expect(modified.type).toBe("gatling");
    if (modified.type !== "gatling") {
      throw new Error("Expected a Gatling profile.");
    }
    expect(modified.config.damage).toBeCloseTo(8 * (1 + 0.04 + 0.045));
    expect(modified.config.attackIntervalMs).toBeCloseTo(350 / (1 + 0.03 + 0.02));
    expect(modified.config.range).toBeCloseTo(270 * (1 + 0.025 + 0.03));
  });

  it("does not apply offensive global perks to a passive Amplifier", () => {
    const amplifier = {
      type: "amplifier" as const,
      config: WEAPON_CONFIGS.amplifier,
    };

    expect(
      applyGlobalPerkBonuses(amplifier, {
        damage: 2,
        "attack-speed": 3,
        range: 4,
      }),
    ).toEqual(amplifier);
  });

  it("does not attack with or relay bonuses through an Amplifier", () => {
    const slots = createSlots();
    slots[0] = { type: "amplifier", config: WEAPON_CONFIGS.amplifier };
    slots[1] = { type: "amplifier", config: WEAPON_CONFIGS.amplifier };

    expect(getAmplifierBonuses(slots, 0)).toEqual({
      damageBonus: 0,
      attackSpeedBonus: 0,
    });
    expect(getAmplifierBonuses(slots, 2)).toEqual({
      damageBonus: 0,
      attackSpeedBonus: 0,
    });
  });

  it("requires a complete six-slot ring and valid weapon slot", () => {
    expect(() => getAmplifierBonuses(createSlots().slice(0, 5), 0)).toThrow(
      RangeError,
    );
    expect(() => getAmplifierBonuses(createSlots(), 6)).toThrow(RangeError);
  });
});
