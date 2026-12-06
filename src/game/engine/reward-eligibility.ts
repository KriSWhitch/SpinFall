import type { EnemyState } from "../entities/enemy-state.types";
import type { IndividualRewardEligibilityEvent } from "./reward-eligibility.types";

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
