import type { GlobalPerkType, RewardAffixInstance } from "../config/progression-config.types";

export type GlobalPerkStacks = Record<GlobalPerkType, number>;

export interface GlobalPerkInstance {
  readonly type: GlobalPerkType;
  readonly affixes: readonly RewardAffixInstance[];
}

export interface RunProgressionSnapshot {
  readonly totalXp: number;
  readonly level: number;
  readonly xpIntoCurrentLevel: number;
  readonly xpForNextLevel: number | null;
  readonly pendingLevelUpChoices: readonly number[];
  readonly globalPerkStacks: Readonly<GlobalPerkStacks>;
  readonly globalPerkInstances: readonly GlobalPerkInstance[];
}
