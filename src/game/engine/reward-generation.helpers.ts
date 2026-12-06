import { RUN_PROGRESSION_CONFIG } from "../config/progression-config";
import { REWARD_RARITIES } from "../config/progression-config.constants";
import type {
  RewardAffixInstance,
  RewardAffixTarget,
  RewardRarity,
} from "../config/progression-config.types";
import { rollRewardAffixes } from "./reward-affix-selection";
import { sampleRandomValue } from "./random-source";
import type { RandomSource } from "./random-source.types";
import type {
  RewardBaseChoice,
  RewardOptionFields,
} from "./reward-generation.types";

export function generateRewardOption(
  choice: RewardBaseChoice,
  random: RandomSource,
): RewardOptionFields {
  const rarity = rollRewardRarity(random);
  const target = getAffixTarget(choice, rarity);
  const affixes = rollRewardAffixes(target, rarity, random);

  switch (choice.kind) {
    case "weapon":
      return {
        kind: "weapon",
        weaponType: choice.type,
        rarity,
        level: 1,
        affixes,
      };
    case "chip":
      return {
        kind: "chip",
        chipType: choice.type,
        rarity,
        affixes,
      };
    case "global-perk":
      return {
        kind: "global-perk",
        perkType: choice.type,
        rarity,
        affixes,
      };
  }
}

export function getAffixTarget(
  choice: RewardBaseChoice,
  rarity: RewardRarity,
): RewardAffixTarget {
  switch (choice.kind) {
    case "weapon":
      return { category: "weapon", type: choice.type, rarity };
    case "chip":
      return { category: "chip", type: choice.type };
    case "global-perk":
      return { category: "global-perk", type: choice.type };
  }
}

export function rollRewardRarity(random: RandomSource): RewardRarity {
  const totalWeight = REWARD_RARITIES.reduce(
    (total, rarity) => total + RUN_PROGRESSION_CONFIG.rarityWeights[rarity],
    0,
  );
  let roll = sampleRandomValue(random) * totalWeight;

  for (const rarity of REWARD_RARITIES) {
    const weight = RUN_PROGRESSION_CONFIG.rarityWeights[rarity];
    if (roll < weight) {
      return rarity;
    }
    roll -= weight;
  }

  return REWARD_RARITIES[REWARD_RARITIES.length - 1];
}

export function sampleIndex(random: RandomSource, length: number): number {
  return Math.min(
    Math.floor(sampleRandomValue(random) * length),
    length - 1,
  );
}

export function areAffixSetsEqual(
  first: readonly RewardAffixInstance[],
  second: readonly RewardAffixInstance[],
): boolean {
  return (
    first.length === second.length &&
    first.every((affix) =>
      second.some(
        (candidate) =>
          candidate.id === affix.id && candidate.tier === affix.tier,
      ),
    )
  );
}
