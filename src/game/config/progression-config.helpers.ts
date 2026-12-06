import {
  REWARD_AFFIX_TIERS,
  REWARD_RARITIES,
} from "./progression-config.constants";
import { RUN_PROGRESSION_CONFIG } from "./progression-config";
import type {
  RewardAffixDefinition,
  RewardAffixInstance,
  RewardAffixTarget,
  RewardRarity,
  WeaponMilestoneEffect,
} from "./progression-config.types";
import type { WeaponType } from "./game-config.types";

export function cloneRewardAffixInstances(
  affixes: readonly RewardAffixInstance[],
  target: RewardAffixTarget,
): readonly RewardAffixInstance[] {
  if (target.category === "weapon" && target.rarity) {
    if (!REWARD_RARITIES.includes(target.rarity)) {
      throw new RangeError("Weapon rarity is invalid.");
    }
    const profile =
      RUN_PROGRESSION_CONFIG.affixes.rarityProfiles.weapon[target.rarity];
    if (
      affixes.length > profile.maxAffixes ||
      affixes.some(
        (affix) =>
          affix.tier < profile.minTier || affix.tier > profile.maxTier,
      )
    ) {
      throw new RangeError("Weapon affixes exceed their rarity limits.");
    }
  }

  const catalog: readonly RewardAffixDefinition[] =
    RUN_PROGRESSION_CONFIG.affixes.catalog;
  const groups = new Set<string>();

  return affixes.map((affix) => {
    const definition = catalog.find((candidate) => candidate.id === affix.id);
    if (
      !definition ||
      definition.category !== target.category ||
      affix.category !== definition.category ||
      affix.group !== definition.group ||
      affix.slot !== definition.slot ||
      !REWARD_AFFIX_TIERS.includes(affix.tier)
    ) {
      throw new RangeError("Affix is not valid for this reward category.");
    }

    const expectedEffect = definition.tierEffects[affix.tier - 1];
    if (
      !expectedEffect ||
      expectedEffect.kind !== affix.effect.kind ||
      expectedEffect.amount !== affix.effect.amount
    ) {
      throw new RangeError("Affix effect does not match its configured tier.");
    }

    if (
      (target.category === "weapon" &&
        definition.weaponTypes &&
        !definition.weaponTypes.includes(target.type)) ||
      (target.category === "chip" &&
        definition.chipTypes &&
        !definition.chipTypes.includes(target.type)) ||
      (target.category === "global-perk" &&
        definition.perkTypes &&
        !definition.perkTypes.includes(target.type)) ||
      groups.has(affix.group)
    ) {
      throw new RangeError("Affix is not eligible for this reward type.");
    }

    groups.add(affix.group);
    return { ...affix, effect: { ...affix.effect } };
  });
}

export function getActiveWeaponMilestones(
  weaponType: WeaponType,
  rarity: RewardRarity,
): readonly WeaponMilestoneEffect[] {
  const rarityRank = REWARD_RARITIES.indexOf(rarity);
  return RUN_PROGRESSION_CONFIG.weaponProgression[weaponType].milestones
    .filter(
      (milestone) =>
        REWARD_RARITIES.indexOf(milestone.rarity) <= rarityRank,
    )
    .map((milestone) => milestone.effect);
}
