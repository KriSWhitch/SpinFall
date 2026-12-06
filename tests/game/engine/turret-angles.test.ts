import { describe, expect, it } from "vitest";

import {
  getSlotWorldAngleDeg,
  normalizeAngleDegrees,
  TURRET_SLOT_COUNT,
  TURRET_SLOT_SPACING_DEG,
} from "../../../src/game/engine/turret-angles";

describe("turret slot angles", () => {
  it("defines six slots at 60-degree intervals", () => {
    expect(TURRET_SLOT_COUNT).toBe(6);
    expect(TURRET_SLOT_SPACING_DEG).toBe(60);
    expect(
      Array.from({ length: TURRET_SLOT_COUNT }, (_, index) =>
        getSlotWorldAngleDeg(0, index),
      ),
    ).toEqual([0, 60, 120, 180, 240, 300]);
  });

  it("normalizes angles across zero and 360 degrees", () => {
    expect(normalizeAngleDegrees(-1)).toBe(359);
    expect(normalizeAngleDegrees(360)).toBe(0);
    expect(normalizeAngleDegrees(721)).toBe(1);
    expect(getSlotWorldAngleDeg(330, 1)).toBe(30);
  });

  it("rejects non-finite angles and invalid slot indices", () => {
    expect(() => normalizeAngleDegrees(Number.NaN)).toThrow(RangeError);
    expect(() => getSlotWorldAngleDeg(0, -1)).toThrow(RangeError);
    expect(() => getSlotWorldAngleDeg(0, 6)).toThrow(RangeError);
  });
});
