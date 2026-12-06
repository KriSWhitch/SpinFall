import type { WeaponType } from "../config/game-config.types";

export const LOADOUT_STASH_CAPACITY = 10;

export const TEST_ARENA_CHIP_STACK_SIZE = 2;

export const REFORGE_WEAPON_TYPES = [
  "gatling",
  "scatter",
  "railgun",
  "tesla",
  "amplifier",
] satisfies readonly WeaponType[];
