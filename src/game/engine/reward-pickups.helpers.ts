import type { RewardEligibilityEvent } from "./reward-eligibility.types";

export function getRewardSourceKey(event: RewardEligibilityEvent): string {
  return event.enemyType === "splitter"
    ? `splitter-family:${event.familyId}`
    : `enemy:${event.enemyId}`;
}
