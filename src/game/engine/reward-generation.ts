import {
  REWARD_RARITIES,
  RUN_PROGRESSION_CONFIG,
  type GlobalPerkType,
  type RewardAffixInstance,
  type RewardAffixTarget,
  type RewardRarity,
} from "../config/progression-config";
import type { WeaponChipType, WeaponType } from "../config/game-config";
import { rollRewardAffixes } from "./reward-affix-selection";
import { sampleRandomValue, type RandomSource } from "./random-source";
import { LOADOUT_STASH_CAPACITY, type LoadoutState } from "./loadout-state";
import type { GlobalPerkStacks } from "./run-progression-state";

type RewardBaseChoice =
  | { readonly kind: "weapon"; readonly type: WeaponType }
  | { readonly kind: "chip"; readonly type: WeaponChipType }
  | { readonly kind: "global-perk"; readonly type: GlobalPerkType };

export type RewardOption =
  | {
      readonly kind: "weapon";
      readonly weaponType: WeaponType;
      readonly rarity: RewardRarity;
      readonly level: 1;
      readonly affixes: readonly RewardAffixInstance[];
      readonly delivery: RewardOptionDelivery;
    }
  | {
      readonly kind: "chip";
      readonly chipType: WeaponChipType;
      readonly rarity: RewardRarity;
      readonly affixes: readonly RewardAffixInstance[];
      readonly delivery: RewardOptionDelivery;
    }
  | {
      readonly kind: "global-perk";
      readonly perkType: GlobalPerkType;
      readonly rarity: RewardRarity;
      readonly affixes: readonly RewardAffixInstance[];
      readonly delivery: RewardOptionDelivery;
    };

export type RewardOptionDelivery =
  | {
      readonly kind: "stash";
      readonly stashIndices: readonly number[];
    }
  | {
      readonly kind: "direct-apply";
      readonly targetSlotIndices: readonly number[];
    }
  | {
      readonly kind: "replace-stash";
      readonly stashIndices: readonly number[];
    }
  | { readonly kind: "global-perk" };

export interface RewardOfferContext {
  readonly loadout: LoadoutState;
  readonly globalPerkStacks: Readonly<GlobalPerkStacks>;
}

export interface RewardOffer {
  readonly options: readonly RewardOption[];
}

type RewardOptionFields =
  | {
      readonly kind: "weapon";
      readonly weaponType: WeaponType;
      readonly rarity: RewardRarity;
      readonly level: 1;
      readonly affixes: readonly RewardAffixInstance[];
    }
  | {
      readonly kind: "chip";
      readonly chipType: WeaponChipType;
      readonly rarity: RewardRarity;
      readonly affixes: readonly RewardAffixInstance[];
    }
  | {
      readonly kind: "global-perk";
      readonly perkType: GlobalPerkType;
      readonly rarity: RewardRarity;
      readonly affixes: readonly RewardAffixInstance[];
    };

const REWARD_BASE_CHOICES = [
  { kind: "weapon", type: "gatling" },
  { kind: "weapon", type: "scatter" },
  { kind: "weapon", type: "railgun" },
  { kind: "weapon", type: "tesla" },
  { kind: "weapon", type: "amplifier" },
  { kind: "chip", type: "damage" },
  { kind: "chip", type: "attack-speed" },
  { kind: "global-perk", type: "damage" },
  { kind: "global-perk", type: "attack-speed" },
  { kind: "global-perk", type: "range" },
] as const satisfies readonly RewardBaseChoice[];

const REWARD_OPTION_COUNT = 3;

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

function generateRewardOption(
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

function getAffixTarget(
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

function rollRewardRarity(random: RandomSource): RewardRarity {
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

function sampleIndex(random: RandomSource, length: number): number {
  return Math.min(
    Math.floor(sampleRandomValue(random) * length),
    length - 1,
  );
}

function areAffixSetsEqual(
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
