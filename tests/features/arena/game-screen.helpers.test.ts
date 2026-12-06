import { describe, expect, it } from "vitest";

import type { HudSnapshot } from "../../../src/game/engine/game-ui-bridge.types";
import {
  getGlobalPerkEffect,
  getGlobalPerkName,
  getGlobalPerkStacks,
  getLoadoutFailureMessage,
} from "../../../src/features/arena/game-screen.helpers";

describe("arena game screen helpers", () => {
  it("counts global perk stacks from the HUD snapshot", () => {
    const perks: HudSnapshot["globalPerks"] = [
      { type: "damage", affixes: [] },
      { type: "damage", affixes: [] },
      { type: "attack-speed", affixes: [] },
    ];

    expect(getGlobalPerkStacks(perks)).toEqual({
      damage: 2,
      "attack-speed": 1,
      range: 0,
    });
  });

  it("formats perk names and effects from the shared progression config", () => {
    expect(getGlobalPerkName("attack-speed")).toBe("Attack Speed");
    expect(getGlobalPerkEffect("damage", 2)).toBe("+8% damage");
  });

  it("explains stale loadout operations", () => {
    expect(getLoadoutFailureMessage("stale-operation")).toBe(
      "The selected weapons changed; reopen the operation and try again.",
    );
  });
});
