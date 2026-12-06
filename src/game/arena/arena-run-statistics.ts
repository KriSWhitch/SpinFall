import type { RunStatisticsSnapshot } from "../engine/game-ui-bridge.types";
import type { RewardEligibilityEvent } from "../engine/reward-eligibility.types";

export class ArenaRunStatistics {
  private readonly completedDefeatIdentities = new Set<string>();
  private completedEnemyDefeats = 0;

  reset(): void {
    this.completedDefeatIdentities.clear();
    this.completedEnemyDefeats = 0;
  }

  recordCompletedEnemyDefeat(event: RewardEligibilityEvent): void {
    const identity =
      "enemyId" in event
        ? `enemy:${event.enemyId}`
        : `splitter-family:${event.familyId}`;
    if (this.completedDefeatIdentities.has(identity)) {
      return;
    }

    this.completedDefeatIdentities.add(identity);
    this.completedEnemyDefeats += 1;
  }

  getSnapshot(elapsedMs: number, level: number): RunStatisticsSnapshot {
    return {
      elapsedMs,
      level,
      completedEnemyDefeats: this.completedEnemyDefeats,
    };
  }
}
