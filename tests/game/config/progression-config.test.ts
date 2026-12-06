import { describe, expect, it } from "vitest";

import { RUN_PROGRESSION_CONFIG } from "../../../src/game/config/progression-config";
import { ELITE_REWARD_ENEMY_TYPES, ORDINARY_REWARD_ENEMY_TYPES, REWARD_RARITIES } from "../../../src/game/config/progression-config.constants";
import type { GlobalPerkType, RewardAffixCategory, RewardAffixDefinition, RewardAffixEffect } from "../../../src/game/config/progression-config.types";
import { ENEMY_CONFIGS, WEAPON_CHIP_CONFIGS, WEAPON_CONFIGS } from "../../../src/game/config/game-config";
import type { SpawnableEnemyType, WeaponChipType, WeaponType } from "../../../src/game/config/game-config.types";

describe("run progression configuration", () => {
  it("covers every spawnable enemy and gives Elite variants higher chest odds", () => {
    const config = RUN_PROGRESSION_CONFIG.enemyRewards;
    const spawnableTypes = Object.keys(ENEMY_CONFIGS).filter(
      (type): type is SpawnableEnemyType => type !== "splitter-fragment",
    );

    expect(Object.keys(config).sort()).toEqual(spawnableTypes.sort());
    for (const reward of Object.values(config)) {
      expect(reward.xp).toBeGreaterThan(0);
      expect(reward.chestDropChance).toBeGreaterThanOrEqual(0);
      expect(reward.chestDropChance).toBeLessThanOrEqual(1);
    }

    const highestOrdinaryChance = Math.max(
      ...ORDINARY_REWARD_ENEMY_TYPES.map(
        (type) => config[type].chestDropChance,
      ),
    );
    const lowestEliteChance = Math.min(
      ...ELITE_REWARD_ENEMY_TYPES.map((type) => config[type].chestDropChance),
    );
    expect(lowestEliteChance).toBeGreaterThan(highestOrdinaryChance);
  });

  it("defines one shared positive rarity distribution and progressively stronger profiles", () => {
    const weights = REWARD_RARITIES.map(
      (rarity) => RUN_PROGRESSION_CONFIG.rarityWeights[rarity],
    );
    expect(weights.every((weight) => weight > 0)).toBe(true);
    expect(weights.reduce((sum, weight) => sum + weight, 0)).toBe(100);

    for (const key of [
      "damageMultiplier",
      "attackSpeedMultiplier",
      "rangeMultiplier",
      "amplifierMultiplier",
    ] as const) {
      const values = REWARD_RARITIES.map(
        (rarity) => RUN_PROGRESSION_CONFIG.rarityProfiles[rarity][key],
      );
      expect(values).toEqual([...values].sort((a, b) => a - b));
    }
  });

  it("covers every weapon with bounded progression and curated milestones", () => {
    const weaponTypes = Object.keys(WEAPON_CONFIGS) as WeaponType[];
    expect(Object.keys(RUN_PROGRESSION_CONFIG.weaponProgression).sort()).toEqual(
      weaponTypes.sort(),
    );

    for (const profile of Object.values(
      RUN_PROGRESSION_CONFIG.weaponProgression,
    )) {
      expect(profile.damageBonusPerLevel).toBeGreaterThanOrEqual(0);
      expect(profile.attackSpeedBonusPerLevel).toBeGreaterThanOrEqual(0);
      expect(profile.rangeBonusPerLevel).toBeGreaterThanOrEqual(0);
      expect(profile.milestones.length).toBeGreaterThan(0);
      for (const milestone of profile.milestones) {
        expect(milestone.effect.amount).toBeGreaterThan(0);
      }
    }

    expect(RUN_PROGRESSION_CONFIG.level.maxLevel).toBeGreaterThan(1);
    expect(RUN_PROGRESSION_CONFIG.level.thresholdGrowth).toBeGreaterThan(1);
    for (const perk of Object.values(RUN_PROGRESSION_CONFIG.globalPerks)) {
      expect(perk.bonusPerStack).toBeGreaterThan(0);
      expect(perk.maxStacks).toBeGreaterThan(0);
    }
    for (const cap of Object.values(RUN_PROGRESSION_CONFIG.caps)) {
      expect(cap).toBeGreaterThan(0);
    }
  });

  it("defines compatible affix pools and sufficient capacity for every reward type", () => {
    const categories: readonly RewardAffixCategory[] = [
      "weapon",
      "chip",
      "global-perk",
    ];
    const weaponTypes = Object.keys(WEAPON_CONFIGS) as WeaponType[];
    const chipTypes = Object.keys(WEAPON_CHIP_CONFIGS) as WeaponChipType[];
    const perkTypes = Object.keys(
      RUN_PROGRESSION_CONFIG.globalPerks,
    ) as GlobalPerkType[];
    const catalog: readonly RewardAffixDefinition[] =
      RUN_PROGRESSION_CONFIG.affixes.catalog;
    const affixIds = catalog.map((affix) => affix.id);

    expect(new Set(affixIds).size).toBe(affixIds.length);

    for (const category of categories) {
      const profiles =
        RUN_PROGRESSION_CONFIG.affixes.rarityProfiles[category];
      const maxAffixCounts = REWARD_RARITIES.map(
        (rarity) => profiles[rarity].maxAffixes,
      );
      const maxTiers = REWARD_RARITIES.map(
        (rarity) => profiles[rarity].maxTier,
      );
      expect(maxAffixCounts).toEqual(
        [...maxAffixCounts].sort((a, b) => a - b),
      );
      expect(maxTiers).toEqual([...maxTiers].sort((a, b) => a - b));

      for (const rarity of REWARD_RARITIES) {
        const profile = profiles[rarity];
        expect(profile.minAffixes).toBeGreaterThanOrEqual(0);
        expect(profile.maxAffixes).toBeGreaterThanOrEqual(
          profile.minAffixes,
        );
        expect(profile.maxTier).toBeGreaterThanOrEqual(profile.minTier);

        const eligibleTypes =
          category === "weapon"
            ? weaponTypes
            : category === "chip"
              ? chipTypes
              : perkTypes;
        for (const type of eligibleTypes) {
          const eligibleAffixes = catalog.filter((affix) => {
            if (
              affix.category !== category ||
              affix.tierEffects.length < profile.maxTier
            ) {
              return false;
            }

            if (category === "weapon") {
              return (
                !affix.weaponTypes ||
                affix.weaponTypes.includes(type as WeaponType)
              );
            }
            if (category === "chip") {
              return (
                !affix.chipTypes ||
                affix.chipTypes.includes(type as WeaponChipType)
              );
            }
            return (
              !affix.perkTypes ||
              affix.perkTypes.includes(type as GlobalPerkType)
            );
          });
          const distinctGroups = new Set(
            eligibleAffixes.map((affix) => affix.group),
          );
          expect(distinctGroups.size).toBeGreaterThanOrEqual(
            profile.maxAffixes,
          );
        }
      }
    }

    for (const affix of catalog) {
      expect(affix.id.trim()).not.toBe("");
      expect(affix.group.trim()).not.toBe("");
      expect(["prefix", "suffix"]).toContain(affix.slot);
      expect(affix.tierEffects).toHaveLength(4);
      expect(new Set(affix.tierEffects.map((effect) => effect.kind)).size).toBe(
        1,
      );

      if (affix.category === "weapon") {
        expect(affix.weaponTypes?.length).toBeGreaterThan(0);
        for (const type of affix.weaponTypes ?? []) {
          expect(weaponTypes).toContain(type);
        }
        expect(affix.chipTypes).toBeUndefined();
        expect(affix.perkTypes).toBeUndefined();
      } else if (affix.category === "chip") {
        expect(affix.chipTypes?.length).toBeGreaterThan(0);
        for (const type of affix.chipTypes ?? []) {
          expect(chipTypes).toContain(type);
        }
        expect(affix.weaponTypes).toBeUndefined();
        expect(affix.perkTypes).toBeUndefined();
      } else {
        expect(affix.perkTypes?.length).toBeGreaterThan(0);
        for (const type of affix.perkTypes ?? []) {
          expect(perkTypes).toContain(type);
        }
        expect(affix.weaponTypes).toBeUndefined();
        expect(affix.chipTypes).toBeUndefined();
      }

      const amounts = affix.tierEffects.map((effect) => effect.amount);
      expect(amounts.every((amount) => Number.isFinite(amount) && amount > 0))
        .toBe(true);
      expect(amounts).toEqual([...amounts].sort((a, b) => a - b));

      for (const effect of affix.tierEffects) {
        if (affix.category !== "weapon") {
          expect(
            ["damage-bonus", "attack-speed-bonus", "range-bonus"],
          ).toContain(effect.kind);
        }
        if (
          effect.kind === "additional-targets" ||
          effect.kind === "additional-pellets" ||
          effect.kind === "additional-pierces" ||
          effect.kind === "additional-jumps"
        ) {
          expect(Number.isInteger(effect.amount)).toBe(true);
        }

        const expectedWeaponTypeByEffect: Partial<
          Record<RewardAffixEffect["kind"], WeaponType>
        > = {
          "additional-targets": "gatling",
          "additional-pellets": "scatter",
          "additional-pierces": "railgun",
          "additional-jumps": "tesla",
          "amplifier-damage-bonus": "amplifier",
          "amplifier-attack-speed-bonus": "amplifier",
        };
        const expectedWeaponType = expectedWeaponTypeByEffect[effect.kind];
        if (expectedWeaponType) {
          expect(affix.category).toBe("weapon");
          expect(affix.weaponTypes).toContain(expectedWeaponType);
        }
      }
    }
  });
});
