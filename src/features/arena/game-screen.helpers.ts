import { RUN_PROGRESSION_CONFIG } from "@/game/config/progression-config";
import type { GlobalPerkType } from "@/game/config/progression-config.types";
import type { GlobalPerkStacks } from "@/game/engine/run-progression-state.types";
import type { HudSnapshot } from "@/game/engine/game-ui-bridge.types";
import { getForgeSourceLabel } from "@/features/loadout/forge-dialog.helpers";
import type { ForgeWeaponSource } from "@/features/loadout/forge-dialog.types";
import type { LoadoutOperationFailure, LoadoutState } from "@/game/loadout/loadout.types";
import { formatPercent } from "@/features/shared/presentation-formatters";

export function getForgeWeaponSources(loadout: LoadoutState): ForgeWeaponSource[] {
  const stashSources = loadout.stash.flatMap((cell, index) => {
    if (cell?.kind !== "weapon") {
      return [];
    }

    const location = { kind: "stash", index } as const;
    return [{
      id: cell.weapon.id,
      location,
      weapon: cell.weapon,
      label: getForgeSourceLabel(location, cell.weapon),
    }];
  });
  const equippedSources = loadout.weaponSlots.flatMap((weapon, index) => {
    if (!weapon) {
      return [];
    }

    const location = { kind: "slot", index } as const;
    return [{
      id: weapon.id,
      location,
      weapon,
      label: getForgeSourceLabel(location, weapon),
    }];
  });
  return [...stashSources, ...equippedSources];
}

export function getGlobalPerkStacks(
  perks: HudSnapshot["globalPerks"],
): GlobalPerkStacks {
  return {
    damage: perks.filter((perk) => perk.type === "damage").length,
    "attack-speed": perks.filter((perk) => perk.type === "attack-speed").length,
    range: perks.filter((perk) => perk.type === "range").length,
  };
}

export function getGlobalPerkName(type: GlobalPerkType): string {
  switch (type) {
    case "damage":
      return "Damage";
    case "attack-speed":
      return "Attack Speed";
    case "range":
      return "Range";
  }
}

export function getGlobalPerkEffect(type: GlobalPerkType, stacks: number): string {
  const amount =
    RUN_PROGRESSION_CONFIG.globalPerks[type].bonusPerStack * stacks;
  return `+${formatPercent(amount)} ${getGlobalPerkName(type).toLowerCase()}`;
}

export function getLoadoutFailureMessage(
  reason: LoadoutOperationFailure,
): string {
  switch (reason) {
    case "run-not-stopped":
      return "Pause the run before changing equipment.";
    case "cancelled":
      return "The operation was cancelled; both weapons remain unchanged.";
    case "empty-source":
      return "That source cell or weapon slot is empty.";
    case "source-not-weapon":
      return "Only weapons can be moved into a drum slot.";
    case "source-not-chip":
      return "Select a chip stack to apply it to a weapon.";
    case "source-not-attacking-weapon":
      return "Choose Gatling, Scatter, Railgun, or Tesla; Amplifiers cannot hold chips.";
    case "destination-cannot-store-weapon":
      return "Choose an empty stash cell or another weapon slot.";
    case "same-source":
      return "Choose two different weapon copies.";
    case "incompatible-weapons":
      return "Only two weapons of the same type can be fused or reforged.";
    case "invalid-reward":
      return "That reward is invalid.";
    case "invalid-reward-target":
      return "Choose an equipped weapon matching the reward's type.";
    case "invalid-reforge-type":
      return "Choose one of the offered reforge types.";
    case "stale-operation":
      return "The selected weapons changed; reopen the operation and try again.";
    case "duplicate-weapon-id":
      return "That weapon instance already exists.";
  }
}