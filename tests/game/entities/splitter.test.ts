import { describe, expect, it } from "vitest";

import {
  ENEMY_CONFIGS,
  SPLITTER_BEHAVIOR_CONFIG,
} from "../../../src/game/config/game-config";
import { Splitter } from "../../../src/game/entities/splitter";

describe("Splitter", () => {
  it("creates three weaker, faster fragments that cannot split", () => {
    const splitter = new Splitter("splitter-1", 100, 100);
    splitter.health = 0;

    const fragments = splitter.split();

    expect(fragments).toHaveLength(SPLITTER_BEHAVIOR_CONFIG.fragmentCount);
    expect(fragments.every((fragment) => fragment.type === "splitter-fragment")).toBe(
      true,
    );
    expect(
      fragments.reduce((total, fragment) => total + fragment.health, 0),
    ).toBeCloseTo(splitter.config.maxHealth * 0.75);
    expect(fragments.every((fragment) => fragment.health < splitter.config.maxHealth)).toBe(
      true,
    );
    expect(
      fragments.every(
        (fragment) =>
          fragment.config.speedPxPerSecond >
          ENEMY_CONFIGS.splitter.speedPxPerSecond,
      ),
    ).toBe(true);
    expect("split" in fragments[0]).toBe(false);
  });

  it("cannot split before defeat or more than once", () => {
    const splitter = new Splitter("splitter-1", 100, 100);

    expect(() => splitter.split()).toThrow(RangeError);
    splitter.health = 0;
    splitter.split();
    expect(() => splitter.split()).toThrow(RangeError);
  });
});
