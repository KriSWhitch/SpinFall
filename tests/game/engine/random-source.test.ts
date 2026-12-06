import { describe, expect, it } from "vitest";

import { sampleRandomValue } from "../../../src/game/engine/random-source";

describe("sampleRandomValue", () => {
  it("returns an injected deterministic sample", () => {
    const samples = [0.2, 0.8];
    let index = 0;

    expect(sampleRandomValue(() => samples[index++])).toBe(0.2);
    expect(sampleRandomValue(() => samples[index++])).toBe(0.8);
  });

  it.each([-0.1, 1.1, Number.NaN, Number.POSITIVE_INFINITY])(
    "rejects an invalid sample (%s)",
    (sample) => {
      expect(() => sampleRandomValue(() => sample)).toThrow(RangeError);
    },
  );
});
