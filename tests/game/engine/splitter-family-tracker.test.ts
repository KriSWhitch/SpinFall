import { describe, expect, it } from "vitest";

import { SplitterFamilyTracker } from "../../../src/game/engine/splitter-family-tracker";

describe("SplitterFamilyTracker", () => {
  it("publishes one eligibility event only after all three fragments are defeated", () => {
    const tracker = new SplitterFamilyTracker();
    tracker.registerFamily("family-1", ["fragment-1", "fragment-2", "fragment-3"]);

    expect(tracker.recordFragmentDefeated("fragment-1")).toBeNull();
    expect(tracker.recordFragmentDefeated("fragment-1")).toBeNull();
    expect(tracker.recordFragmentDefeated("fragment-2")).toBeNull();
    expect(tracker.recordFragmentDefeated("fragment-3")).toEqual({
      type: "reward-eligibility",
      enemyType: "splitter",
      familyId: "family-1",
    });
    expect(tracker.recordFragmentDefeated("fragment-3")).toBeNull();
  });

  it("tracks separate families independently", () => {
    const tracker = new SplitterFamilyTracker();
    tracker.registerFamily("family-1", ["a1", "a2", "a3"]);
    tracker.registerFamily("family-2", ["b1", "b2", "b3"]);

    tracker.recordFragmentDefeated("a1");
    tracker.recordFragmentDefeated("a2");
    tracker.recordFragmentDefeated("b1");
    tracker.recordFragmentDefeated("b2");

    expect(tracker.recordFragmentDefeated("b3")?.familyId).toBe("family-2");
    expect(tracker.recordFragmentDefeated("a3")?.familyId).toBe("family-1");
  });

  it("rejects malformed or duplicate family registrations", () => {
    const tracker = new SplitterFamilyTracker();
    tracker.registerFamily("family-1", ["a1", "a2", "a3"]);

    expect(() => tracker.registerFamily("family-1", ["b1", "b2", "b3"])).toThrow(
      RangeError,
    );
    expect(() =>
      tracker.registerFamily("family-2", ["b1", "b1", "b3"]),
    ).toThrow(RangeError);
  });

  it("clears family state when a run is reset", () => {
    const tracker = new SplitterFamilyTracker();
    tracker.registerFamily("family-1", ["a1", "a2", "a3"]);
    tracker.recordFragmentDefeated("a1");

    tracker.reset();

    tracker.registerFamily("family-1", ["a1", "a2", "a3"]);
    tracker.recordFragmentDefeated("a1");
    tracker.recordFragmentDefeated("a2");
    expect(tracker.recordFragmentDefeated("a3")).toEqual({
      type: "reward-eligibility",
      enemyType: "splitter",
      familyId: "family-1",
    });
  });
});
