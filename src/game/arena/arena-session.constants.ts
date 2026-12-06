import type { ArenaTestScenario } from "./arena-session.types";

export const TEST_SCENARIO_PROGRESSION = {
  "eclipse-boss": {
    level: 12,
    globalPerkStacks: { damage: 3, "attack-speed": 2, range: 2 },
  },
  "final-assault": {
    level: 21,
    globalPerkStacks: { damage: 4, "attack-speed": 3, range: 3 },
  },
} as const satisfies Record<
  ArenaTestScenario,
  {
    readonly level: number;
    readonly globalPerkStacks: {
      readonly damage: number;
      readonly "attack-speed": number;
      readonly range: number;
    };
  }
>;
