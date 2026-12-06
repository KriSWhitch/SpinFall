import { WEAPON_CHIP_CONFIGS } from "../config/game-config";
import type { WeaponChipType, WeaponType } from "../config/game-config.types";
import { RUN_PROGRESSION_CONFIG } from "../config/progression-config";
import { cloneRewardAffixInstances } from "../config/progression-config.helpers";
import type { RewardAffixInstance } from "../config/progression-config.types";
import type { RandomSource } from "../engine/random-source.types";
import { rollRewardAffixes } from "../engine/reward-affix-selection";
import { createWeaponInstance } from "./loadout-state";
import {
  addChipStack,
  assertSlotIndex,
  assertStashIndex,
  areAffixSetsEqual,
  createReforgeWeaponOptions,
  getValidWeaponAffixes,
  getWeaponAt,
  hasWeaponId,
  higherRarity,
  isSameWeaponSnapshot,
  mergeWeaponProgression,
  replaceWeaponAt,
  sameWeaponLocation,
} from "./loadout-operations.helpers";
import type {
  LoadoutOperationResult,
  LoadoutState,
  ReforgeOffer,
  ReforgeOfferResult,
  WeaponInstance,
  WeaponLocation,
} from "./loadout.types";

export function moveStashItem(
  state: LoadoutState,
  sourceIndex: number,
  destinationIndex: number,
): LoadoutOperationResult {
  assertStashIndex(sourceIndex);
  assertStashIndex(destinationIndex);
  if (sourceIndex === destinationIndex) {
    return { ok: true, state };
  }

  const source = state.stash[sourceIndex];
  if (!source) {
    return { ok: false, state, reason: "empty-source" };
  }

  const destination = state.stash[destinationIndex];
  const nextStash = [...state.stash];
  if (
    source.kind === "chip" &&
    destination?.kind === "chip" &&
    source.type === destination.type &&
    areAffixSetsEqual(source.affixes, destination.affixes)
  ) {
    nextStash[sourceIndex] = null;
    nextStash[destinationIndex] = {
      ...destination,
      count: destination.count + source.count,
    };
  } else {
    nextStash[sourceIndex] = destination;
    nextStash[destinationIndex] = source;
  }

  return { ok: true, state: { ...state, stash: nextStash } };
}

export function moveStashWeaponToSlot(
  state: LoadoutState,
  stashIndex: number,
  slotIndex: number,
): LoadoutOperationResult {
  assertStashIndex(stashIndex);
  assertSlotIndex(slotIndex);
  const cell = state.stash[stashIndex];
  if (!cell) {
    return { ok: false, state, reason: "empty-source" };
  }
  if (cell.kind !== "weapon") {
    return { ok: false, state, reason: "source-not-weapon" };
  }

  const nextStash = [...state.stash];
  const nextSlots = [...state.weaponSlots];
  const replacedWeapon = nextSlots[slotIndex];
  nextStash[stashIndex] = replacedWeapon
    ? { kind: "weapon", weapon: replacedWeapon }
    : null;
  nextSlots[slotIndex] = cell.weapon;
  return {
    ok: true,
    state: { ...state, stash: nextStash, weaponSlots: nextSlots },
  };
}

export function moveSlotWeaponToStash(
  state: LoadoutState,
  slotIndex: number,
  stashIndex: number,
): LoadoutOperationResult {
  assertSlotIndex(slotIndex);
  assertStashIndex(stashIndex);
  const weapon = state.weaponSlots[slotIndex];
  if (!weapon) {
    return { ok: false, state, reason: "empty-source" };
  }

  const destination = state.stash[stashIndex];
  if (destination && destination.kind !== "weapon") {
    return {
      ok: false,
      state,
      reason: "destination-cannot-store-weapon",
    };
  }

  const nextStash = [...state.stash];
  const nextSlots = [...state.weaponSlots];
  nextStash[stashIndex] = { kind: "weapon", weapon };
  nextSlots[slotIndex] =
    destination?.kind === "weapon" ? destination.weapon : null;
  return {
    ok: true,
    state: { ...state, stash: nextStash, weaponSlots: nextSlots },
  };
}

export function swapWeaponSlots(
  state: LoadoutState,
  sourceIndex: number,
  destinationIndex: number,
): LoadoutOperationResult {
  assertSlotIndex(sourceIndex);
  assertSlotIndex(destinationIndex);
  const source = state.weaponSlots[sourceIndex];
  if (!source) {
    return { ok: false, state, reason: "empty-source" };
  }
  if (sourceIndex === destinationIndex) {
    return { ok: true, state };
  }

  const nextSlots = [...state.weaponSlots];
  nextSlots[sourceIndex] = nextSlots[destinationIndex];
  nextSlots[destinationIndex] = source;
  return { ok: true, state: { ...state, weaponSlots: nextSlots } };
}

export function applyChipToWeapon(
  state: LoadoutState,
  stashIndex: number,
  slotIndex: number,
): LoadoutOperationResult {
  assertStashIndex(stashIndex);
  assertSlotIndex(slotIndex);
  const cell = state.stash[stashIndex];
  if (!cell) {
    return { ok: false, state, reason: "empty-source" };
  }
  if (cell.kind !== "chip") {
    return { ok: false, state, reason: "source-not-chip" };
  }

  const weapon = state.weaponSlots[slotIndex];
  if (!weapon || weapon.type === "amplifier") {
    return {
      ok: false,
      state,
      reason: "source-not-attacking-weapon",
    };
  }

  const nextStash = [...state.stash];
  const nextSlots = [...state.weaponSlots];
  nextStash[stashIndex] =
    cell.count === 1 ? null : { ...cell, count: cell.count - 1 };
  nextSlots[slotIndex] = {
    ...weapon,
    chips: addChipStack(weapon.chips, cell.type, cell.affixes),
  };
  return {
    ok: true,
    state: { ...state, stash: nextStash, weaponSlots: nextSlots },
  };
}

export function applyChipRewardToWeapon(
  state: LoadoutState,
  chipType: WeaponChipType,
  slotIndex: number,
  affixes: readonly RewardAffixInstance[] = [],
): LoadoutOperationResult {
  assertSlotIndex(slotIndex);
  if (!Object.hasOwn(WEAPON_CHIP_CONFIGS, chipType)) {
    return { ok: false, state, reason: "invalid-reward" };
  }

  const weapon = state.weaponSlots[slotIndex];
  if (!weapon || weapon.type === "amplifier") {
    return {
      ok: false,
      state,
      reason: "source-not-attacking-weapon",
    };
  }

  return {
    ok: true,
    state: replaceWeaponAt(state, { kind: "slot", index: slotIndex }, {
      ...weapon,
      chips: addChipStack(weapon.chips, chipType, affixes),
    }),
  };
}

export function applyWeaponRewardToSlot(
  state: LoadoutState,
  reward: Pick<WeaponInstance, "type" | "rarity" | "level"> &
    Partial<Pick<WeaponInstance, "affixes">>,
  slotIndex: number,
): LoadoutOperationResult {
  assertSlotIndex(slotIndex);
  const rewardAffixes = getValidWeaponAffixes(reward);
  if (!rewardAffixes) {
    return { ok: false, state, reason: "invalid-reward" };
  }

  const target = state.weaponSlots[slotIndex];
  if (!target || target.type !== reward.type) {
    return { ok: false, state, reason: "invalid-reward-target" };
  }

  return {
    ok: true,
    state: replaceWeaponAt(
      state,
      { kind: "slot", index: slotIndex },
      mergeWeaponProgression(target, { ...reward, affixes: rewardAffixes }),
    ),
  };
}

export function fuseDuplicateWeapons(
  state: LoadoutState,
  retainedLocation: WeaponLocation,
  consumedLocation: WeaponLocation,
): LoadoutOperationResult {
  if (sameWeaponLocation(retainedLocation, consumedLocation)) {
    return { ok: false, state, reason: "same-source" };
  }

  const retained = getWeaponAt(state, retainedLocation);
  if (!retained.ok) {
    return { ok: false, state, reason: retained.reason };
  }
  const consumed = getWeaponAt(state, consumedLocation);
  if (!consumed.ok) {
    return { ok: false, state, reason: consumed.reason };
  }
  if (retained.weapon.type !== consumed.weapon.type) {
    return { ok: false, state, reason: "incompatible-weapons" };
  }

  const fusedWeapon = mergeWeaponProgression(retained.weapon, consumed.weapon);
  const withRetainedWeapon = replaceWeaponAt(
    state,
    retainedLocation,
    fusedWeapon,
  );
  return {
    ok: true,
    state: replaceWeaponAt(withRetainedWeapon, consumedLocation, null),
  };
}

export function createReforgeOffer(
  state: LoadoutState,
  firstLocation: WeaponLocation,
  secondLocation: WeaponLocation,
  random: RandomSource,
): ReforgeOfferResult {
  if (sameWeaponLocation(firstLocation, secondLocation)) {
    return { ok: false, state, reason: "same-source" };
  }

  const first = getWeaponAt(state, firstLocation);
  if (!first.ok) {
    return { ok: false, state, reason: first.reason };
  }
  const second = getWeaponAt(state, secondLocation);
  if (!second.ok) {
    return { ok: false, state, reason: second.reason };
  }
  if (first.weapon.type !== second.weapon.type) {
    return { ok: false, state, reason: "incompatible-weapons" };
  }

  const options = createReforgeWeaponOptions(first.weapon.type, random);
  const rarity = higherRarity(first.weapon.rarity, second.weapon.rarity);
  return {
    ok: true,
    offer: {
      firstLocation,
      secondLocation,
      firstWeapon: first.weapon,
      secondWeapon: second.weapon,
      options,
      optionAffixes: options.map((type) => ({
        type,
        affixes: rollRewardAffixes(
          { category: "weapon", type, rarity },
          rarity,
          random,
        ),
      })),
    },
  };
}

export function commitReforge(
  state: LoadoutState,
  offer: ReforgeOffer,
  selectedType: WeaponType | null,
  weaponId: string,
): LoadoutOperationResult {
  if (selectedType === null) {
    return { ok: false, state, reason: "cancelled" };
  }
  if (!offer.options.includes(selectedType)) {
    return { ok: false, state, reason: "invalid-reforge-type" };
  }

  const first = getWeaponAt(state, offer.firstLocation);
  const second = getWeaponAt(state, offer.secondLocation);
  if (
    !first.ok ||
    !second.ok ||
    !isSameWeaponSnapshot(first.weapon, offer.firstWeapon) ||
    !isSameWeaponSnapshot(second.weapon, offer.secondWeapon)
  ) {
    return { ok: false, state, reason: "stale-operation" };
  }

  if (hasWeaponId(state, weaponId)) {
    return { ok: false, state, reason: "duplicate-weapon-id" };
  }

  const affixSet = offer.optionAffixes.find(
    (option) => option.type === selectedType,
  );
  if (!affixSet) {
    return { ok: false, state, reason: "invalid-reforge-type" };
  }
  const rarity = higherRarity(first.weapon.rarity, second.weapon.rarity);
  let affixes: readonly RewardAffixInstance[];
  try {
    affixes = cloneRewardAffixInstances(affixSet.affixes, {
      category: "weapon",
      type: selectedType,
      rarity,
    });
  } catch (error) {
    if (error instanceof RangeError) {
      return { ok: false, state, reason: "invalid-reforge-type" };
    }
    throw error;
  }

  const result = createWeaponInstance(selectedType, weaponId, {
    rarity,
    level: Math.min(
      first.weapon.level + second.weapon.level,
      RUN_PROGRESSION_CONFIG.caps.maxWeaponLevel,
    ),
    affixes,
  });
  const withResult = replaceWeaponAt(state, offer.firstLocation, result);
  return {
    ok: true,
    state: replaceWeaponAt(withResult, offer.secondLocation, null),
  };
}
