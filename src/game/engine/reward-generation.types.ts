import type {
  GlobalPerkType,
  RewardAffixInstance,
  RewardRarity,
} from "../config/progression-config.types";
import type { WeaponChipType, WeaponType } from "../config/game-config.types";
import type { LoadoutState } from "../loadout/loadout.types";
import type { GlobalPerkStacks } from "./run-progression-state.types";

export type RewardBaseChoice =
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

export type RewardOptionFields =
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
