import type { WeaponChipType, WeaponType } from "../config/game-config.types";
import { RUN_PROGRESSION_CONFIG } from "../config/progression-config";
import { cloneRewardAffixInstances } from "../config/progression-config.helpers";
import { REWARD_RARITIES } from "../config/progression-config.constants";
import type { RewardAffixInstance, RewardRarity } from "../config/progression-config.types";
import { sampleRandomValue } from "../engine/random-source";
import type { RandomSource } from "../engine/random-source.types";
import { TURRET_SLOT_COUNT } from "../engine/turret-angles";
import {
  LOADOUT_STASH_CAPACITY,
  REFORGE_WEAPON_TYPES,
} from "./loadout.constants";
import type {
  AttachedChipStack,
  LoadoutState,
  WeaponInstance,
  WeaponLocation,
} from "./loadout.types";

export function addChipStack(
  chips: readonly AttachedChipStack[],
  type: WeaponChipType,
  affixes: readonly RewardAffixInstance[] = [],
): readonly AttachedChipStack[] {
  const copiedAffixes = cloneRewardAffixInstances(affixes, {
    category: "chip",
    type,
  });
  const existingIndex = chips.findIndex(
    (chip) =>
      chip.type === type && areAffixSetsEqual(chip.affixes, copiedAffixes),
  );
  if (existingIndex < 0) {
    return [...chips, { type, count: 1, affixes: copiedAffixes }];
  }
  return chips.map((chip, index) =>
    index === existingIndex ? { ...chip, count: chip.count + 1 } : chip,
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
          candidate.id === affix.id &&
          candidate.group === affix.group &&
          candidate.slot === affix.slot &&
          candidate.category === affix.category &&
          candidate.tier === affix.tier &&
          candidate.effect.kind === affix.effect.kind &&
          candidate.effect.amount === affix.effect.amount,
      ),
    )
  );
}

function isValidWeaponProgression(
  progression: Pick<WeaponInstance, "rarity" | "level">,
): boolean {
  return (
    REWARD_RARITIES.includes(progression.rarity) &&
    Number.isSafeInteger(progression.level) &&
    progression.level >= 1 &&
    progression.level <= RUN_PROGRESSION_CONFIG.caps.maxWeaponLevel
  );
}

export function getValidWeaponAffixes(
  reward: Pick<WeaponInstance, "type" | "rarity" | "level"> &
    Partial<Pick<WeaponInstance, "affixes">>,
): readonly RewardAffixInstance[] | null {
  if (!isValidWeaponProgression(reward)) {
    return null;
  }
  try {
    return cloneRewardAffixInstances(reward.affixes ?? [], {
      category: "weapon",
      type: reward.type,
      rarity: reward.rarity,
    });
  } catch (error) {
    if (error instanceof RangeError) {
      return null;
    }
    throw error;
  }
}

export function mergeWeaponProgression(
  retained: WeaponInstance,
  consumed: Pick<WeaponInstance, "rarity" | "level"> &
    Partial<Pick<WeaponInstance, "affixes">>,
): WeaponInstance {
  const rarity = higherRarity(retained.rarity, consumed.rarity);
  return {
    ...retained,
    rarity,
    level: Math.min(
      retained.level + consumed.level,
      RUN_PROGRESSION_CONFIG.caps.maxWeaponLevel,
    ),
    affixes: mergeWeaponAffixes(retained, consumed.affixes ?? [], rarity),
  };
}

function mergeWeaponAffixes(
  retained: WeaponInstance,
  consumedAffixes: readonly RewardAffixInstance[],
  rarity: RewardRarity,
): readonly RewardAffixInstance[] {
  const retainedAffixes = cloneRewardAffixInstances(retained.affixes, {
    category: "weapon",
    type: retained.type,
    rarity: retained.rarity,
  });
  const copiedConsumedAffixes = cloneRewardAffixInstances(consumedAffixes, {
    category: "weapon",
    type: retained.type,
  });
  const bestByGroup = new Map<
    string,
    { readonly affix: RewardAffixInstance; readonly retained: boolean }
  >();

  for (const candidate of [
    ...retainedAffixes.map((affix) => ({ affix, retained: true })),
    ...copiedConsumedAffixes.map((affix) => ({ affix, retained: false })),
  ]) {
    const current = bestByGroup.get(candidate.affix.group);
    if (!current || compareAffixCandidates(candidate, current) < 0) {
      bestByGroup.set(candidate.affix.group, candidate);
    }
  }

  const capacity =
    RUN_PROGRESSION_CONFIG.affixes.rarityProfiles.weapon[rarity].maxAffixes;
  const affixes = [...bestByGroup.values()]
    .sort(compareAffixCandidates)
    .slice(0, capacity)
    .map(({ affix }) => affix);
  return cloneRewardAffixInstances(affixes, {
    category: "weapon",
    type: retained.type,
    rarity,
  });
}

function compareAffixCandidates(
  first: { readonly affix: RewardAffixInstance; readonly retained: boolean },
  second: { readonly affix: RewardAffixInstance; readonly retained: boolean },
): number {
  return (
    second.affix.tier - first.affix.tier ||
    Number(second.retained) - Number(first.retained) ||
    first.affix.id.localeCompare(second.affix.id)
  );
}

export function higherRarity(
  first: RewardRarity,
  second: RewardRarity,
): RewardRarity {
  return REWARD_RARITIES.indexOf(first) >= REWARD_RARITIES.indexOf(second)
    ? first
    : second;
}

export function createReforgeWeaponOptions(
  sourceType: WeaponType,
  random: RandomSource,
): readonly WeaponType[] {
  const options = REFORGE_WEAPON_TYPES.filter((type) => type !== sourceType);
  for (let index = options.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(sampleRandomValue(random) * (index + 1));
    [options[index], options[swapIndex]] = [options[swapIndex]!, options[index]!];
  }
  return options.slice(0, 3);
}

export function getWeaponAt(
  state: LoadoutState,
  location: WeaponLocation,
):
  | { readonly ok: true; readonly weapon: WeaponInstance }
  | {
      readonly ok: false;
      readonly reason: "empty-source" | "source-not-weapon";
    } {
  if (location.kind === "stash") {
    assertStashIndex(location.index);
    const cell = state.stash[location.index];
    if (!cell) {
      return { ok: false, reason: "empty-source" };
    }
    return cell.kind === "weapon"
      ? { ok: true, weapon: cell.weapon }
      : { ok: false, reason: "source-not-weapon" };
  }

  assertSlotIndex(location.index);
  const weapon = state.weaponSlots[location.index];
  return weapon
    ? { ok: true, weapon }
    : { ok: false, reason: "empty-source" };
}

export function replaceWeaponAt(
  state: LoadoutState,
  location: WeaponLocation,
  weapon: WeaponInstance | null,
): LoadoutState {
  if (location.kind === "stash") {
    const stash = [...state.stash];
    stash[location.index] = weapon ? { kind: "weapon", weapon } : null;
    return { ...state, stash };
  }

  const weaponSlots = [...state.weaponSlots];
  weaponSlots[location.index] = weapon;
  return { ...state, weaponSlots };
}

export function sameWeaponLocation(
  first: WeaponLocation,
  second: WeaponLocation,
): boolean {
  return first.kind === second.kind && first.index === second.index;
}

export function isSameWeaponSnapshot(
  current: WeaponInstance,
  snapshot: WeaponInstance,
): boolean {
  return (
    current.id === snapshot.id &&
    current.type === snapshot.type &&
    current.rarity === snapshot.rarity &&
    current.level === snapshot.level &&
    areAffixSetsEqual(current.affixes, snapshot.affixes) &&
    current.chips.length === snapshot.chips.length &&
    current.chips.every(
      (chip, index) =>
        chip.type === snapshot.chips[index]?.type &&
        chip.count === snapshot.chips[index]?.count &&
        areAffixSetsEqual(
          chip.affixes,
          snapshot.chips[index]?.affixes ?? [],
        ),
    )
  );
}

export function hasWeaponId(state: LoadoutState, id: string): boolean {
  return (
    state.weaponSlots.some((weapon) => weapon?.id === id) ||
    state.stash.some(
      (cell) => cell?.kind === "weapon" && cell.weapon.id === id,
    )
  );
}

export function assertStashIndex(index: number): void {
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= LOADOUT_STASH_CAPACITY
  ) {
    throw new RangeError("Stash index is outside the ten-cell quickbar.");
  }
}

export function assertSlotIndex(index: number): void {
  if (!Number.isInteger(index) || index < 0 || index >= TURRET_SLOT_COUNT) {
    throw new RangeError("Weapon slot index is outside the six-slot drum.");
  }
}
