import { RUN_PROGRESSION_CONFIG } from "@/game/config/progression-config";
import { REWARD_RARITIES } from "@/game/config/progression-config.constants";
import type { ReforgeOffer, WeaponInstance, WeaponLocation } from "@/game/loadout/loadout.types";
import { capitalize } from "@/features/shared/presentation-formatters";

export function getForgeSourceLabel(
  location: WeaponLocation,
  weapon: WeaponInstance,
): string {
  const sourceLabel =
    location.kind === "stash"
      ? `Quickbar ${location.index === 9 ? 0 : location.index + 1}`
      : `Drum slot ${location.index + 1}`;
  return `${sourceLabel} · ${capitalize(weapon.type)} (${capitalize(weapon.rarity)}, Lv. ${weapon.level})`;
}

export function getReforgeRarity(
  offer: ReforgeOffer,
): ReforgeOffer["firstWeapon"]["rarity"] {
  const firstRank = REWARD_RARITIES.indexOf(offer.firstWeapon.rarity);
  const secondRank = REWARD_RARITIES.indexOf(offer.secondWeapon.rarity);
  return (
    REWARD_RARITIES[Math.max(firstRank, secondRank)] ??
    offer.firstWeapon.rarity
  );
}

export function getReforgeLevel(offer: ReforgeOffer): number {
  return Math.min(
    offer.firstWeapon.level + offer.secondWeapon.level,
    RUN_PROGRESSION_CONFIG.caps.maxWeaponLevel,
  );
}
