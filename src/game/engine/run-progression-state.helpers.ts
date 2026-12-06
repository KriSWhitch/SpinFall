import { RUN_PROGRESSION_CONFIG } from "../config/progression-config";
import type {
  GlobalPerkInstance,
  GlobalPerkStacks,
} from "./run-progression-state.types";

export function getLevelXpThreshold(level: number): number {
  if (
    !Number.isSafeInteger(level) ||
    level < 1 ||
    level >= RUN_PROGRESSION_CONFIG.level.maxLevel
  ) {
    throw new RangeError("XP threshold level is outside its configured limits.");
  }
  return Math.ceil(
    RUN_PROGRESSION_CONFIG.level.firstThresholdXp *
      RUN_PROGRESSION_CONFIG.level.thresholdGrowth ** (level - 1),
  );
}

export function createPerkStacks(
  perks: readonly GlobalPerkInstance[],
): GlobalPerkStacks {
  const stacks: GlobalPerkStacks = {
    damage: 0,
    "attack-speed": 0,
    range: 0,
  };
  for (const perk of perks) {
    stacks[perk.type] += 1;
  }
  return stacks;
}
