import { createInitialLoadout, createWeaponInstance } from "./loadout-state";
import { createTimedEventTestLoadout } from "./loadout-state.helpers";
import type { LoadoutState, StashCell } from "./loadout.types";

export function createFullStashRewardTestLoadout(): LoadoutState {
  const initialLoadout = createInitialLoadout("test");
  const stash = [...initialLoadout.stash];
  const weaponSlots = initialLoadout.weaponSlots.map((weapon) =>
    weapon?.type === "tesla" ? null : weapon,
  );
  const additionalItems: readonly StashCell[] = [
    {
      kind: "weapon",
      weapon: createWeaponInstance("gatling", "reward-test-gatling"),
    },
    {
      kind: "weapon",
      weapon: createWeaponInstance("scatter", "reward-test-scatter"),
    },
    {
      kind: "weapon",
      weapon: createWeaponInstance("railgun", "reward-test-railgun"),
    },
    {
      kind: "weapon",
      weapon: createWeaponInstance("tesla", "reward-test-tesla"),
    },
    {
      kind: "weapon",
      weapon: createWeaponInstance("amplifier", "reward-test-amplifier"),
    },
    { kind: "chip", type: "damage", count: 1, affixes: [] },
    { kind: "chip", type: "attack-speed", count: 1, affixes: [] },
    {
      kind: "weapon",
      weapon: createWeaponInstance("gatling", "reward-test-spare-gatling"),
    },
  ];

  for (const [index, item] of additionalItems.entries()) {
    stash[index + 2] = item;
  }

  return { stash, weaponSlots };
}

export function createUpgradedEventTestLoadout(): LoadoutState {
  const initialLoadout = createInitialLoadout("test");
  return {
    ...initialLoadout,
    weaponSlots: initialLoadout.weaponSlots.map((weapon, slotIndex) =>
      weapon
        ? createWeaponInstance(
            weapon.type,
            `event-test-${slotIndex}-${weapon.type}`,
            { rarity: "epic", level: 4 },
          )
        : null,
    ),
  };
}

export function createEclipseEventTestLoadout(): LoadoutState {
  return createTimedEventTestLoadout({
    attackingRarity: "rare",
    attackingLevel: 3,
    amplifierRarity: "rare",
    amplifierLevel: 2,
    chipStackCount: 2,
    gatlingRarity: "epic",
    gatlingLevel: 4,
  });
}

export function createFinalAssaultTestLoadout(): LoadoutState {
  return createTimedEventTestLoadout({
    attackingRarity: "epic",
    attackingLevel: 5,
    amplifierRarity: "epic",
    amplifierLevel: 4,
    chipStackCount: 2,
    gatlingRarity: "epic",
    gatlingLevel: 5,
  });
}
