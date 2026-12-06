import { TEST_ARENA_WEAPON_SLOTS } from "../config/game-config";
import type { WeaponType } from "../config/game-config.types";
import { RUN_PROGRESSION_CONFIG } from "../config/progression-config";
import { cloneRewardAffixInstances } from "../config/progression-config.helpers";
import { REWARD_RARITIES } from "../config/progression-config.constants";
import { TURRET_SLOT_COUNT } from "../engine/turret-angles";
import {
  LOADOUT_STASH_CAPACITY,
  TEST_ARENA_CHIP_STACK_SIZE,
} from "./loadout.constants";
import type {
  LoadoutMode,
  LoadoutState,
  StashCell,
  WeaponInstance,
  WeaponInstanceProgression,
} from "./loadout.types";

export function createWeaponInstance(
  type: WeaponType,
  id: string,
  progression: WeaponInstanceProgression = {},
): WeaponInstance {
  if (id.trim().length === 0) {
    throw new RangeError("Weapon instance id must not be empty.");
  }
  const rarity = progression.rarity ?? "common";
  const level = progression.level ?? 1;
  if (!REWARD_RARITIES.includes(rarity)) {
    throw new RangeError("Weapon rarity is invalid.");
  }
  if (
    !Number.isSafeInteger(level) ||
    level < 1 ||
    level > RUN_PROGRESSION_CONFIG.caps.maxWeaponLevel
  ) {
    throw new RangeError("Weapon level is outside its configured limits.");
  }
  return {
    id,
    type,
    rarity,
    level,
    affixes: cloneRewardAffixInstances(progression.affixes ?? [], {
      category: "weapon",
      type,
      rarity,
    }),
    chips: [],
  };
}

export function createInitialLoadout(mode: LoadoutMode): LoadoutState {
  const stash = Array.from(
    { length: LOADOUT_STASH_CAPACITY },
    (): StashCell => null,
  );
  const weaponSlots = Array.from(
    { length: TURRET_SLOT_COUNT },
    (): WeaponInstance | null => null,
  );

  if (mode === "normal") {
    weaponSlots[0] = createWeaponInstance("gatling", "starter-gatling");
    return { stash, weaponSlots };
  }

  if (mode !== "test") {
    throw new RangeError(`Unsupported loadout mode: ${mode}`);
  }

  for (const [slotIndex, definition] of TEST_ARENA_WEAPON_SLOTS.entries()) {
    if (definition) {
      weaponSlots[slotIndex] = createWeaponInstance(
        definition.type,
        `test-${slotIndex}-${definition.type}`,
      );
    }
  }

  stash[0] = {
    kind: "chip",
    type: "damage",
    count: TEST_ARENA_CHIP_STACK_SIZE,
    affixes: [],
  };
  stash[1] = {
    kind: "chip",
    type: "attack-speed",
    count: TEST_ARENA_CHIP_STACK_SIZE,
    affixes: [],
  };

  return { stash, weaponSlots };
}
