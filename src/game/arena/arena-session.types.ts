import type { ArenaEventConfig } from "../config/arena-event-config.types";
import type { SpawnScheduleConfig, WeaponDefinition } from "../config/game-config.types";
import type { GameSemanticEvent } from "../engine/game-ui-bridge.types";
import type { RandomSource } from "../engine/random-source.types";
import type { LoadoutState } from "../loadout/loadout.types";

export interface ArenaSessionOptions {
  readonly mode?: ArenaSessionMode;
  readonly testScenario?: ArenaTestScenario;
  readonly eventConfig?: Partial<ArenaEventConfig>;
  readonly weaponSlots?: readonly (WeaponDefinition | null)[];
  readonly loadout?: LoadoutState;
  readonly spawnSchedule?: SpawnScheduleConfig;
  readonly random?: RandomSource;
}

export type ArenaSessionMode = "normal" | "test";
export type ArenaTestScenario = "eclipse-boss" | "final-assault";

export type RewardChoiceEvent = Extract<
  GameSemanticEvent,
  { readonly type: "booster-chest-collected" | "level-up-queued" }
>;
