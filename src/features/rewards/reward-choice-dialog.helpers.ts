import type { RewardOption, RewardOptionDelivery } from "@/game/engine/reward-generation.types";
import {
  capitalize,
  formatCatalogName,
} from "@/features/shared/presentation-formatters";

export function getRewardOptionName(option: RewardOption): string {
  switch (option.kind) {
    case "weapon":
      return `${capitalize(option.weaponType)} Weapon`;
    case "chip":
      return `${formatCatalogName(option.chipType)} Chip`;
    case "global-perk":
      return `${formatCatalogName(option.perkType)} Global Perk`;
  }
}

export function getRewardDeliveryLabel(
  kind: RewardOptionDelivery["kind"],
): string {
  switch (kind) {
    case "stash":
      return "Stores in the quickbar";
    case "direct-apply":
      return "Applies to an equipped weapon";
    case "replace-stash":
      return "Replaces a selected quickbar item";
    case "global-perk":
      return "Applied immediately";
  }
}
