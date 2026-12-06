import { RUN_PROGRESSION_CONFIG } from "../config/progression-config";
import { cloneRewardAffixInstances } from "../config/progression-config.helpers";
import type { GlobalPerkType, RewardAffixInstance } from "../config/progression-config.types";
import { createPerkStacks, getLevelXpThreshold } from "./run-progression-state.helpers";
import type {
  GlobalPerkInstance,
  RunProgressionSnapshot,
} from "./run-progression-state.types";

export class RunProgressionState {
  private totalXpValue = 0;
  private levelValue = 1;
  private xpIntoCurrentLevelValue = 0;
  private pendingLevelUpChoicesValue: number[] = [];
  private globalPerkInstancesValue: GlobalPerkInstance[] = [];

  getSnapshot(): RunProgressionSnapshot {
    return {
      totalXp: this.totalXpValue,
      level: this.levelValue,
      xpIntoCurrentLevel: this.xpIntoCurrentLevelValue,
      xpForNextLevel:
        this.levelValue < RUN_PROGRESSION_CONFIG.level.maxLevel
          ? getLevelXpThreshold(this.levelValue)
          : null,
      pendingLevelUpChoices: [...this.pendingLevelUpChoicesValue],
      globalPerkStacks: createPerkStacks(this.globalPerkInstancesValue),
      globalPerkInstances: this.globalPerkInstancesValue.map((perk) => ({
        type: perk.type,
        affixes: cloneRewardAffixInstances(perk.affixes, {
          category: "global-perk",
          type: perk.type,
        }),
      })),
    };
  }

  addExperience(xp: number): readonly number[] {
    if (!Number.isSafeInteger(xp) || xp <= 0) {
      throw new RangeError("Experience must be a positive safe integer.");
    }
    if (!Number.isSafeInteger(this.totalXpValue + xp)) {
      throw new RangeError("Total experience exceeds the safe integer limit.");
    }

    this.totalXpValue += xp;
    if (this.levelValue >= RUN_PROGRESSION_CONFIG.level.maxLevel) {
      return [];
    }

    this.xpIntoCurrentLevelValue += xp;
    const gainedLevels: number[] = [];
    while (this.levelValue < RUN_PROGRESSION_CONFIG.level.maxLevel) {
      const threshold = getLevelXpThreshold(this.levelValue);
      if (this.xpIntoCurrentLevelValue < threshold) {
        break;
      }

      this.xpIntoCurrentLevelValue -= threshold;
      this.levelValue += 1;
      this.pendingLevelUpChoicesValue.push(this.levelValue);
      gainedLevels.push(this.levelValue);
    }
    if (this.levelValue >= RUN_PROGRESSION_CONFIG.level.maxLevel) {
      this.xpIntoCurrentLevelValue = 0;
    }
    return gainedLevels;
  }

  resolveNextLevelUpChoice(): number | null {
    return this.pendingLevelUpChoicesValue.shift() ?? null;
  }

  addGlobalPerk(
    type: GlobalPerkType,
    affixes: readonly RewardAffixInstance[] = [],
  ): boolean {
    const config = RUN_PROGRESSION_CONFIG.globalPerks[type];
    const currentCount = this.globalPerkInstancesValue.filter(
      (perk) => perk.type === type,
    ).length;
    if (currentCount >= config.maxStacks) {
      return false;
    }
    this.globalPerkInstancesValue.push({
      type,
      affixes: cloneRewardAffixInstances(affixes, {
        category: "global-perk",
        type,
      }),
    });
    return true;
  }

  reset(): void {
    this.totalXpValue = 0;
    this.levelValue = 1;
    this.xpIntoCurrentLevelValue = 0;
    this.pendingLevelUpChoicesValue = [];
    this.globalPerkInstancesValue = [];
  }
}
