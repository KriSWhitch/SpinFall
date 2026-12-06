import type { WeaponChipType } from "../config/game-config.types";
import type { RewardRarity } from "../config/progression-config.types";
import { createInitialLoadout, createWeaponInstance } from "./loadout-state";
import type { LoadoutState } from "./loadout.types";

export function createTimedEventTestLoadout(profile: {
  readonly attackingRarity: RewardRarity;
  readonly attackingLevel: number;
  readonly amplifierRarity: RewardRarity;
  readonly amplifierLevel: number;
  readonly chipStackCount: number;
  readonly gatlingRarity: RewardRarity;
  readonly gatlingLevel: number;
}): LoadoutState {
  const initialLoadout = createInitialLoadout("test");
  return {
    ...initialLoadout,
    stash: initialLoadout.stash.map(() => null),
    weaponSlots: initialLoadout.weaponSlots.map((weapon) => {
      if (!weapon) {
        return null;
      }

      const isAmplifier = weapon.type === "amplifier";
      const isGatling = weapon.type === "gatling";
      const upgradedWeapon = createWeaponInstance(
        weapon.type,
        `timed-test-${weapon.type}`,
        {
          rarity: isGatling
            ? profile.gatlingRarity
            : isAmplifier
              ? profile.amplifierRarity
              : profile.attackingRarity,
          level: isGatling
            ? profile.gatlingLevel
            : isAmplifier
              ? profile.amplifierLevel
              : profile.attackingLevel,
        },
      );
      if (isAmplifier) {
        return upgradedWeapon;
      }

      const chipType: WeaponChipType =
        weapon.type === "gatling" || weapon.type === "tesla"
          ? "attack-speed"
          : "damage";
      return {
        ...upgradedWeapon,
        chips: [
          {
            type: chipType,
            count: profile.chipStackCount,
            affixes: [],
          },
        ],
      };
    }),
  };
}
