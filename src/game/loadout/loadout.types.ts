import type { WeaponChipType, WeaponType } from "../config/game-config.types";
import type { RewardAffixInstance, RewardRarity } from "../config/progression-config.types";

export interface AttachedChipStack {
  readonly type: WeaponChipType;
  readonly count: number;
  readonly affixes: readonly RewardAffixInstance[];
}

export interface WeaponInstance {
  readonly id: string;
  readonly type: WeaponType;
  readonly rarity: RewardRarity;
  readonly level: number;
  readonly affixes: readonly RewardAffixInstance[];
  readonly chips: readonly AttachedChipStack[];
}

export interface WeaponInstanceProgression {
  readonly rarity?: RewardRarity;
  readonly level?: number;
  readonly affixes?: readonly RewardAffixInstance[];
}

export type StashCell =
  | { readonly kind: "weapon"; readonly weapon: WeaponInstance }
  | {
      readonly kind: "chip";
      readonly type: WeaponChipType;
      readonly count: number;
      readonly affixes: readonly RewardAffixInstance[];
    }
  | null;

export interface LoadoutState {
  readonly stash: readonly StashCell[];
  readonly weaponSlots: readonly (WeaponInstance | null)[];
}

export type WeaponLocation =
  | { readonly kind: "stash"; readonly index: number }
  | { readonly kind: "slot"; readonly index: number };

export type LoadoutMode = "normal" | "test";

export type LoadoutOperationFailure =
  | "run-not-stopped"
  | "cancelled"
  | "empty-source"
  | "source-not-weapon"
  | "source-not-chip"
  | "source-not-attacking-weapon"
  | "destination-cannot-store-weapon"
  | "same-source"
  | "incompatible-weapons"
  | "invalid-reward"
  | "invalid-reward-target"
  | "invalid-reforge-type"
  | "stale-operation"
  | "duplicate-weapon-id";

export type LoadoutOperationResult =
  | { readonly ok: true; readonly state: LoadoutState }
  | {
      readonly ok: false;
      readonly state: LoadoutState;
      readonly reason: LoadoutOperationFailure;
    };

export interface ReforgeOffer {
  readonly firstLocation: WeaponLocation;
  readonly secondLocation: WeaponLocation;
  readonly firstWeapon: WeaponInstance;
  readonly secondWeapon: WeaponInstance;
  readonly options: readonly WeaponType[];
  readonly optionAffixes: readonly {
    readonly type: WeaponType;
    readonly affixes: readonly RewardAffixInstance[];
  }[];
}

export type ReforgeOfferResult =
  | { readonly ok: true; readonly offer: ReforgeOffer }
  | {
      readonly ok: false;
      readonly state: LoadoutState;
      readonly reason: LoadoutOperationFailure;
    };
