import { WEAPON_CHIP_CONFIGS, WEAPON_CONFIGS } from "../config/game-config";
import type { WeaponType, WeaponDefinition } from "../config/game-config.types";
import { RUN_PROGRESSION_CONFIG } from "../config/progression-config";
import { cloneRewardAffixInstances, getActiveWeaponMilestones } from "../config/progression-config.helpers";
import type { AttachedChipStack, WeaponInstance } from "./loadout.types";
import {
  applyChipBonuses,
  applyWeaponAffixBonuses,
  applyWeaponProgression,
  getNumericAffixBonuses,
  sumAffixAmounts,
  sumMilestoneAmounts,
} from "./weapon-progression.helpers";
import type { WeaponChipBonuses } from "./weapon-progression.types";

export function getWeaponChipBonuses(
  chips: readonly AttachedChipStack[],
): WeaponChipBonuses {
  let damageBonus = 0;
  let attackSpeedBonus = 0;
  let rangeBonus = 0;
  for (const chip of chips) {
    if (!Number.isInteger(chip.count) || chip.count <= 0) {
      throw new RangeError("Attached chip counts must be positive integers.");
    }

    const affixBonuses = getNumericAffixBonuses(
      cloneRewardAffixInstances(chip.affixes, {
        category: "chip",
        type: chip.type,
      }),
    );
    switch (chip.type) {
      case "damage":
        damageBonus +=
          (WEAPON_CHIP_CONFIGS.damage.damageBonus +
            affixBonuses.damageBonus) *
          chip.count;
        break;
      case "attack-speed":
        attackSpeedBonus +=
          (WEAPON_CHIP_CONFIGS["attack-speed"].attackSpeedBonus +
            affixBonuses.attackSpeedBonus) *
          chip.count;
        break;
    }
    rangeBonus += affixBonuses.rangeBonus * chip.count;
  }
  return { damageBonus, attackSpeedBonus, rangeBonus };
}

export function getEffectiveWeaponDefinition(
  weapon: WeaponInstance,
  baseDefinition: WeaponDefinition = getBaseWeaponDefinition(weapon.type),
): WeaponDefinition {
  if (baseDefinition.type !== weapon.type) {
    throw new RangeError("Weapon instance and base definition types differ.");
  }
  const rarity = RUN_PROGRESSION_CONFIG.rarityProfiles[weapon.rarity];
  const progression = RUN_PROGRESSION_CONFIG.weaponProgression[weapon.type];
  const levelOffset = weapon.level - 1;
  const weaponAffixes = cloneRewardAffixInstances(weapon.affixes, {
    category: "weapon",
    type: weapon.type,
    rarity: weapon.rarity,
  });
  const weaponAffixBonuses = getNumericAffixBonuses(weaponAffixes);

  if (baseDefinition.type === "amplifier") {
    if (weapon.chips.length > 0) {
      throw new RangeError("Amplifiers cannot equip direct attack chips.");
    }
    const levelDamageMultiplier =
      1 + levelOffset * progression.damageBonusPerLevel;
    const levelAttackSpeedMultiplier =
      1 + levelOffset * progression.attackSpeedBonusPerLevel;
    const milestones = getActiveWeaponMilestones(weapon.type, weapon.rarity);
    const damageMilestoneBonus = sumMilestoneAmounts(
      milestones,
      "amplifier-damage-bonus",
    );
    const attackSpeedMilestoneBonus = sumMilestoneAmounts(
      milestones,
      "amplifier-attack-speed-bonus",
    );
    return {
      type: "amplifier",
      config: {
        damageBonus: Math.min(
          baseDefinition.config.damageBonus *
            rarity.amplifierMultiplier *
            levelDamageMultiplier +
            damageMilestoneBonus +
            sumAffixAmounts(weaponAffixes, "amplifier-damage-bonus"),
          RUN_PROGRESSION_CONFIG.caps.maxAmplifierBonus,
        ),
        attackSpeedBonus: Math.min(
          baseDefinition.config.attackSpeedBonus *
            rarity.amplifierMultiplier *
            levelAttackSpeedMultiplier +
            attackSpeedMilestoneBonus +
            sumAffixAmounts(
              weaponAffixes,
              "amplifier-attack-speed-bonus",
            ),
          RUN_PROGRESSION_CONFIG.caps.maxAmplifierBonus,
        ),
      },
    };
  }

  const bonuses = getWeaponChipBonuses(weapon.chips);
  switch (baseDefinition.type) {
    case "gatling": {
      const config = applyChipBonuses(
        applyWeaponAffixBonuses(
          applyWeaponProgression(
            baseDefinition.config,
            rarity,
            progression,
            levelOffset,
          ),
          baseDefinition.config,
          weaponAffixBonuses,
        ),
        baseDefinition.config,
        bonuses,
      );
      const maxTargets = Math.min(
        baseDefinition.config.maxTargets +
          sumMilestoneAmounts(
            getActiveWeaponMilestones(weapon.type, weapon.rarity),
            "additional-targets",
          ) + sumAffixAmounts(weaponAffixes, "additional-targets"),
        RUN_PROGRESSION_CONFIG.caps.maxGatlingTargets,
      );
      return {
        type: "gatling",
        config: { ...config, maxTargets },
      };
    }
    case "scatter": {
      const config = applyChipBonuses(
        applyWeaponAffixBonuses(
          applyWeaponProgression(
            baseDefinition.config,
            rarity,
            progression,
            levelOffset,
          ),
          baseDefinition.config,
          weaponAffixBonuses,
        ),
        baseDefinition.config,
        bonuses,
      );
      const pelletCount = Math.min(
        baseDefinition.config.pelletCount +
          sumMilestoneAmounts(
            getActiveWeaponMilestones(weapon.type, weapon.rarity),
            "additional-pellets",
          ) + sumAffixAmounts(weaponAffixes, "additional-pellets"),
        RUN_PROGRESSION_CONFIG.caps.maxScatterPellets,
      );
      return {
        type: "scatter",
        config: { ...config, pelletCount },
      };
    }
    case "railgun": {
      const config = applyChipBonuses(
        applyWeaponAffixBonuses(
          applyWeaponProgression(
            baseDefinition.config,
            rarity,
            progression,
            levelOffset,
          ),
          baseDefinition.config,
          weaponAffixBonuses,
        ),
        baseDefinition.config,
        bonuses,
      );
      const maxHits = Math.min(
        baseDefinition.config.maxHits +
          sumMilestoneAmounts(
            getActiveWeaponMilestones(weapon.type, weapon.rarity),
            "additional-pierces",
          ) + sumAffixAmounts(weaponAffixes, "additional-pierces"),
        RUN_PROGRESSION_CONFIG.caps.maxRailgunHits,
      );
      return {
        type: "railgun",
        config: { ...config, maxHits },
      };
    }
    case "tesla": {
      const config = applyChipBonuses(
        applyWeaponAffixBonuses(
          applyWeaponProgression(
            baseDefinition.config,
            rarity,
            progression,
            levelOffset,
          ),
          baseDefinition.config,
          weaponAffixBonuses,
        ),
        baseDefinition.config,
        bonuses,
      );
      const milestones = getActiveWeaponMilestones(weapon.type, weapon.rarity);
      const maxJumps = Math.min(
        baseDefinition.config.maxJumps +
          sumMilestoneAmounts(milestones, "additional-jumps") +
          sumAffixAmounts(weaponAffixes, "additional-jumps"),
        RUN_PROGRESSION_CONFIG.caps.maxTeslaJumps,
      );
      const rangeMultiplier =
        1 +
        sumMilestoneAmounts(milestones, "range-bonus") +
        sumAffixAmounts(weaponAffixes, "range-bonus");
      return {
        type: "tesla",
        config: {
          ...config,
          maxJumps,
          range: Math.min(
            config.range * rangeMultiplier,
            baseDefinition.config.range *
              RUN_PROGRESSION_CONFIG.caps.maxRangeMultiplier,
          ),
        },
      };
    }
  }
}

export function getBaseWeaponDefinition(type: WeaponType): WeaponDefinition {
  switch (type) {
    case "gatling":
      return { type, config: { ...WEAPON_CONFIGS.gatling } };
    case "scatter":
      return { type, config: { ...WEAPON_CONFIGS.scatter } };
    case "railgun":
      return { type, config: { ...WEAPON_CONFIGS.railgun } };
    case "tesla":
      return { type, config: { ...WEAPON_CONFIGS.tesla } };
    case "amplifier":
      return { type, config: { ...WEAPON_CONFIGS.amplifier } };
  }
}
