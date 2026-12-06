import type { RandomSource } from "./random-source.types";

export function sampleRandomValue(random: RandomSource): number {
  const sample = random();
  if (!Number.isFinite(sample) || sample < 0 || sample > 1) {
    throw new RangeError("Random source must return a value between zero and one.");
  }
  return sample;
}
