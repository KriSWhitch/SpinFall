import type {
  LoadoutOperationFailure,
  LoadoutState,
} from "../loadout/loadout.types";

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
