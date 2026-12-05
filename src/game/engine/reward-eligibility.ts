import type { SpawnableEnemyType } from "../config/game-config";
import type { EnemyState } from "../entities/enemy-state";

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

export function createRewardEligibilityEvent(
  enemy: Pick<EnemyState, "id" | "type">,
): IndividualRewardEligibilityEvent | null {
  if (enemy.type === "splitter" || enemy.type === "splitter-fragment") {
    return null;
  }

  return {
    type: "reward-eligibility",
    enemyType: enemy.type,
    enemyId: enemy.id,
  };
}
