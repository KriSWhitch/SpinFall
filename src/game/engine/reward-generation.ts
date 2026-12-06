import { RUN_PROGRESSION_CONFIG } from "../config/progression-config";
import { LOADOUT_STASH_CAPACITY } from "../loadout/loadout.constants";
import { REWARD_BASE_CHOICES, REWARD_OPTION_COUNT } from "./reward-generation.constants";
import { areAffixSetsEqual, generateRewardOption, sampleIndex } from "./reward-generation.helpers";
import type { RewardOffer, RewardOfferContext, RewardOption, RewardOptionDelivery, RewardOptionFields } from "./reward-generation.types";
import type { RandomSource } from "./random-source.types";

export function generateRewardOffer(
  random: RandomSource,
  context: RewardOfferContext,
): RewardOffer {
  const choices = [...REWARD_BASE_CHOICES];
  for (let index = choices.length - 1; index > 0; index -= 1) {
    const swapIndex = sampleIndex(random, index + 1);
    [choices[index], choices[swapIndex]] = [choices[swapIndex]!, choices[index]!];
  }

  const eligibleChoices = choices.filter(
    (choice) =>
      choice.kind !== "global-perk" ||
      context.globalPerkStacks[choice.type] <
        RUN_PROGRESSION_CONFIG.globalPerks[choice.type].maxStacks,
  );
  const options: RewardOption[] = [];
  for (const choice of eligibleChoices) {
    const option = generateRewardOption(choice, random);
    const delivery = getRewardOptionDelivery(option, context);
    if (!delivery) {
      continue;
    }

    options.push({ ...option, delivery });
    if (options.length === REWARD_OPTION_COUNT) {
      break;
    }
  }
  if (options.length !== REWARD_OPTION_COUNT) {
    throw new RangeError("Reward catalog cannot satisfy a three-option offer.");
  }

  return {
    options,
  };
}

export function getRewardOptionDelivery(
  option: RewardOptionFields,
  context: RewardOfferContext,
): RewardOptionDelivery | null {
  const { loadout } = context;
  if (option.kind === "global-perk") {
    return context.globalPerkStacks[option.perkType] <
      RUN_PROGRESSION_CONFIG.globalPerks[option.perkType].maxStacks
      ? { kind: "global-perk" }
      : null;
  }

  const emptyStashIndices = loadout.stash.flatMap((cell, index) =>
    cell === null ? [index] : [],
  );
  let mergeableChipIndices: number[] = [];
  if (option.kind === "chip") {
    mergeableChipIndices = loadout.stash.flatMap((cell, index) =>
      cell?.kind === "chip" &&
      cell.type === option.chipType &&
      areAffixSetsEqual(cell.affixes, option.affixes)
        ? [index]
        : [],
    );
  }
  const stashIndices = [...emptyStashIndices, ...mergeableChipIndices];
  if (stashIndices.length > 0) {
    return { kind: "stash", stashIndices };
  }

  const targetSlotIndices = loadout.weaponSlots.flatMap((weapon, index) => {
    if (!weapon) {
      return [];
    }
    if (option.kind === "weapon") {
      return weapon.type === option.weaponType ? [index] : [];
    }
    return weapon.type === "amplifier" ? [] : [index];
  });
  if (targetSlotIndices.length > 0) {
    return { kind: "direct-apply", targetSlotIndices };
  }

  return {
    kind: "replace-stash",
    stashIndices: Array.from(
      { length: LOADOUT_STASH_CAPACITY },
      (_, index) => index,
    ),
  };
}
