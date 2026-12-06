import type { SpawnableEnemyType } from "../config/game-config.types";

type IndividualRewardEnemyType = Exclude<SpawnableEnemyType, "splitter">;

export type RewardEligibilityEvent =
  | {
      readonly type: "reward-eligibility";
      readonly enemyType: IndividualRewardEnemyType;
      readonly enemyId: string;
    }
  | {
      readonly type: "reward-eligibility";
      readonly enemyType: "splitter";
      readonly familyId: string;
    };

export type IndividualRewardEligibilityEvent = Extract<
  RewardEligibilityEvent,
  { enemyId: string }
>;

export type SplitterFamilyRewardEvent = Extract<
  RewardEligibilityEvent,
  { enemyType: "splitter" }
>;
