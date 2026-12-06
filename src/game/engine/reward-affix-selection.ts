import { RUN_PROGRESSION_CONFIG } from "../config/progression-config";
import { cloneRewardAffixInstances } from "../config/progression-config.helpers";
import { REWARD_AFFIX_TIERS } from "../config/progression-config.constants";
import type { RewardAffixDefinition, RewardAffixInstance, RewardAffixTarget, RewardRarity } from "../config/progression-config.types";
import { sampleRandomValue } from "./random-source";
import type { RandomSource } from "./random-source.types";

export function rollRewardAffixes(
  target: RewardAffixTarget,
  rarity: RewardRarity,
  random: RandomSource,
): readonly RewardAffixInstance[] {
  const profile =
    RUN_PROGRESSION_CONFIG.affixes.rarityProfiles[target.category][rarity];
  if (profile.maxAffixes === 0) {
    return [];
  }

  const candidates: RewardAffixDefinition[] = [
    ...RUN_PROGRESSION_CONFIG.affixes.catalog,
  ]
    .filter(
      (definition) =>
        definition.category === target.category &&
        definition.tierEffects.length >= profile.maxTier &&
        isEligibleForTarget(definition, target),
    )
    .sort((first, second) => first.id.localeCompare(second.id));
  const availableGroups = new Set(candidates.map((definition) => definition.group));
  if (availableGroups.size < profile.maxAffixes) {
    throw new RangeError("Affix catalog cannot satisfy the configured capacity.");
  }

  const affixCount =
    profile.minAffixes +
    sampleIndex(random, profile.maxAffixes - profile.minAffixes + 1);
  const remaining = [...candidates];
  const selected: RewardAffixInstance[] = [];

  for (let index = 0; index < affixCount; index += 1) {
    const definitionIndex = sampleIndex(random, remaining.length);
    const [definition] = remaining.splice(definitionIndex, 1);
    if (!definition) {
      throw new RangeError("Affix selection exhausted its compatible pool.");
    }

    const eligibleTiers = REWARD_AFFIX_TIERS.filter(
      (candidateTier) =>
        candidateTier >= profile.minTier &&
        candidateTier <= profile.maxTier,
    );
    const tier = eligibleTiers[sampleIndex(random, eligibleTiers.length)];
    if (!tier) {
      throw new RangeError("Rarity profile has no eligible affix tiers.");
    }
    const effect = definition.tierEffects[tier - 1];
    if (!effect) {
      throw new RangeError("Affix definition is missing a configured tier.");
    }
    selected.push({
      id: definition.id,
      group: definition.group,
      slot: definition.slot,
      category: definition.category,
      tier,
      effect,
    });
  }

  const validationTarget =
    target.category === "weapon"
      ? { ...target, rarity }
      : target;
  return cloneRewardAffixInstances(selected, validationTarget);
}

function sampleIndex(random: RandomSource, length: number): number {
  return Math.min(
    Math.floor(sampleRandomValue(random) * length),
    length - 1,
  );
}

function isEligibleForTarget(
  definition: RewardAffixDefinition,
  target: RewardAffixTarget,
): boolean {
  switch (target.category) {
    case "weapon":
      return (
        !definition.weaponTypes ||
        definition.weaponTypes.includes(target.type)
      );
    case "chip":
      return !definition.chipTypes || definition.chipTypes.includes(target.type);
    case "global-perk":
      return !definition.perkTypes || definition.perkTypes.includes(target.type);
  }
}
