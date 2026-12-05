import { WEAPON_CHIP_CONFIGS } from "../config/game-config";
import {
  cloneRewardAffixInstances,
  type RewardAffixInstance,
} from "../config/progression-config";
import {
  applyChipRewardToWeapon,
  applyWeaponRewardToSlot,
  createWeaponInstance,
  type LoadoutOperationFailure,
  type LoadoutState,
  type StashCell,
} from "./loadout-state";
import type { RunProgressionState } from "./run-progression-state";
import {
  getRewardOptionDelivery,
  type RewardOfferContext,
  type RewardOption,
} from "./reward-generation";

export type RewardChoiceAction =
  | { readonly kind: "store"; readonly stashIndex: number }
  | { readonly kind: "direct-apply"; readonly targetSlotIndex: number }
  | { readonly kind: "replace-stash"; readonly stashIndex: number }
  | { readonly kind: "claim-perk" }
  | { readonly kind: "skip" };

export type RewardChoiceResult =
  | {
      readonly ok: true;
      readonly state: LoadoutState;
      readonly skipped: boolean;
      readonly perkGranted: boolean;
    }
  | {
      readonly ok: false;
      readonly state: LoadoutState;
      readonly reason: LoadoutOperationFailure;
    };

export function resolveRewardChoice(
  state: LoadoutState,
  progression: RunProgressionState,
  option: RewardOption,
  action: RewardChoiceAction,
  weaponId: string,
): RewardChoiceResult {
  if (action.kind === "skip") {
    return { ok: true, state, skipped: true, perkGranted: false };
  }

  const context: RewardOfferContext = {
    loadout: state,
    globalPerkStacks: progression.getSnapshot().globalPerkStacks,
  };
  const delivery = getRewardOptionDelivery(option, context);
  if (!delivery) {
    return failure(state, "invalid-reward");
  }

  if (option.kind === "global-perk") {
    if (action.kind !== "claim-perk" || delivery.kind !== "global-perk") {
      return failure(state, "invalid-reward-target");
    }

    try {
      if (!progression.addGlobalPerk(option.perkType, option.affixes)) {
        return failure(state, "invalid-reward");
      }
    } catch (error) {
      if (error instanceof RangeError) {
        return failure(state, "invalid-reward");
      }
      throw error;
    }

    return { ok: true, state, skipped: false, perkGranted: true };
  }

  if (action.kind === "store") {
    if (
      delivery.kind !== "stash" ||
      !delivery.stashIndices.includes(action.stashIndex)
    ) {
      return failure(state, "invalid-reward-target");
    }
    const stored = storeRewardInStash(state, option, action.stashIndex, weaponId);
    return stored.ok
      ? success(stored.state)
      : failure(state, stored.reason);
  }

  if (action.kind === "replace-stash") {
    if (
      delivery.kind !== "replace-stash" ||
      !delivery.stashIndices.includes(action.stashIndex)
    ) {
      return failure(state, "invalid-reward-target");
    }
    if (option.kind === "weapon" && hasWeaponId(state, weaponId)) {
      return failure(state, "duplicate-weapon-id");
    }
    const replacement = createStashReward(option, weaponId);
    return replacement.ok
      ? success(replaceStashCell(state, action.stashIndex, replacement.cell))
      : failure(state, replacement.reason);
  }

  if (
    action.kind !== "direct-apply" ||
    delivery.kind !== "direct-apply" ||
    !delivery.targetSlotIndices.includes(action.targetSlotIndex)
  ) {
    return failure(state, "invalid-reward-target");
  }

  const applied =
    option.kind === "weapon"
      ? applyWeaponRewardToSlot(
          state,
          {
            type: option.weaponType,
            rarity: option.rarity,
            level: option.level,
            affixes: option.affixes,
          },
          action.targetSlotIndex,
        )
      : applyChipRewardToWeapon(
          state,
          option.chipType,
          action.targetSlotIndex,
          option.affixes,
        );
  return applied.ok
    ? success(applied.state)
    : failure(state, applied.reason);
}

function storeRewardInStash(
  state: LoadoutState,
  option: Exclude<RewardOption, { kind: "global-perk" }>,
  stashIndex: number,
  weaponId: string,
):
  | { readonly ok: true; readonly state: LoadoutState }
  | { readonly ok: false; readonly reason: LoadoutOperationFailure } {
  const current = state.stash[stashIndex];
  if (option.kind === "weapon") {
    if (current !== null || hasWeaponId(state, weaponId)) {
      return { ok: false, reason: "invalid-reward-target" };
    }
    const result = createStashReward(option, weaponId);
    return result.ok
      ? { ok: true, state: replaceStashCell(state, stashIndex, result.cell) }
      : result;
  }

  if (!Object.hasOwn(WEAPON_CHIP_CONFIGS, option.chipType)) {
    return { ok: false, reason: "invalid-reward" };
  }
  let affixes: readonly RewardAffixInstance[];
  try {
    affixes = cloneRewardAffixInstances(option.affixes, {
      category: "chip",
      type: option.chipType,
    });
  } catch (error) {
    if (error instanceof RangeError) {
      return { ok: false, reason: "invalid-reward" };
    }
    throw error;
  }

  if (current === null) {
    return {
      ok: true,
      state: replaceStashCell(state, stashIndex, {
        kind: "chip",
        type: option.chipType,
        count: 1,
        affixes,
      }),
    };
  }
  if (
    current.kind !== "chip" ||
    current.type !== option.chipType ||
    !areAffixSetsEqual(current.affixes, affixes)
  ) {
    return { ok: false, reason: "invalid-reward-target" };
  }

  return {
    ok: true,
    state: replaceStashCell(state, stashIndex, {
      ...current,
      count: current.count + 1,
    }),
  };
}

function createStashReward(
  option: Exclude<RewardOption, { kind: "global-perk" }>,
  weaponId: string,
):
  | { readonly ok: true; readonly cell: Exclude<StashCell, null> }
  | { readonly ok: false; readonly reason: LoadoutOperationFailure } {
  if (option.kind === "weapon") {
    try {
      return {
        ok: true,
        cell: {
          kind: "weapon",
          weapon: createWeaponInstance(option.weaponType, weaponId, {
            rarity: option.rarity,
            level: option.level,
            affixes: option.affixes,
          }),
        },
      };
    } catch (error) {
      if (error instanceof RangeError) {
        return { ok: false, reason: "invalid-reward" };
      }
      throw error;
    }
  }

  try {
    return {
      ok: true,
      cell: {
        kind: "chip",
        type: option.chipType,
        count: 1,
        affixes: cloneRewardAffixInstances(option.affixes, {
          category: "chip",
          type: option.chipType,
        }),
      },
    };
  } catch (error) {
    if (error instanceof RangeError) {
      return { ok: false, reason: "invalid-reward" };
    }
    throw error;
  }
}

function replaceStashCell(
  state: LoadoutState,
  stashIndex: number,
  cell: Exclude<StashCell, null> | null,
): LoadoutState {
  const stash = [...state.stash];
  stash[stashIndex] = cell;
  return { ...state, stash };
}

function hasWeaponId(state: LoadoutState, id: string): boolean {
  return (
    state.weaponSlots.some((weapon) => weapon?.id === id) ||
    state.stash.some(
      (cell) => cell?.kind === "weapon" && cell.weapon.id === id,
    )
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

function success(state: LoadoutState): RewardChoiceResult {
  return { ok: true, state, skipped: false, perkGranted: false };
}

function failure(
  state: LoadoutState,
  reason: LoadoutOperationFailure,
): RewardChoiceResult {
  return { ok: false, state, reason };
}
