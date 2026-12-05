import type { SplitterFamilyRewardEvent } from "./reward-eligibility";

export type { SplitterFamilyRewardEvent } from "./reward-eligibility";

interface SplitterFamilyState {
  readonly remainingFragmentIds: Set<string>;
}

export class SplitterFamilyTracker {
  private readonly families = new Map<string, SplitterFamilyState>();
  private readonly fragmentFamilies = new Map<string, string>();
  private readonly completedFamilies = new Set<string>();

  reset(): void {
    this.families.clear();
    this.fragmentFamilies.clear();
    this.completedFamilies.clear();
  }

  registerFamily(
    familyId: string,
    fragmentIds: readonly string[],
  ): void {
    if (
      familyId.length === 0 ||
      fragmentIds.length !== 3 ||
      new Set(fragmentIds).size !== fragmentIds.length ||
      fragmentIds.some((id) => id.length === 0) ||
      this.families.has(familyId) ||
      this.completedFamilies.has(familyId) ||
      fragmentIds.some((id) => this.fragmentFamilies.has(id))
    ) {
      throw new RangeError("Splitter family registration is invalid.");
    }

    this.families.set(familyId, {
      remainingFragmentIds: new Set(fragmentIds),
    });
    for (const fragmentId of fragmentIds) {
      this.fragmentFamilies.set(fragmentId, familyId);
    }
  }

  recordFragmentDefeated(
    fragmentId: string,
  ): SplitterFamilyRewardEvent | null {
    const familyId = this.fragmentFamilies.get(fragmentId);
    if (!familyId || this.completedFamilies.has(familyId)) {
      return null;
    }

    const family = this.families.get(familyId);
    if (!family || !family.remainingFragmentIds.delete(fragmentId)) {
      return null;
    }
    if (family.remainingFragmentIds.size > 0) {
      return null;
    }

    this.families.delete(familyId);
    this.completedFamilies.add(familyId);
    return {
      type: "reward-eligibility",
      enemyType: "splitter",
      familyId,
    };
  }
}
