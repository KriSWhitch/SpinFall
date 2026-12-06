import type { RewardEligibilityEvent } from "./reward-eligibility.types";
import type { RewardOffer } from "./reward-generation.types";
import type { GlobalPerkInstance } from "./run-progression-state.types";
import type { WeaponType } from "../config/game-config.types";

export type AttackingWeaponType = Exclude<WeaponType, "amplifier">;

export interface WeaponFireAudioCue {
  readonly type: "weapon-fire";
  readonly weaponType: AttackingWeaponType;
}

export type ArenaAudioCue =
  | "run-start"
  | "core-damaged"
  | "reward-collected"
  | "level-up"
  | "run-won"
  | "run-defeated"
  | WeaponFireAudioCue;

export interface HudSnapshot {
  readonly elapsedMs: number;
  readonly coreHealth: number;
  readonly maxCoreHealth: number;
  readonly level: number;
  readonly xpIntoCurrentLevel: number;
  readonly xpForNextLevel: number | null;
  readonly globalPerks: readonly GlobalPerkInstance[];
}

export interface RunStatisticsSnapshot {
  readonly elapsedMs: number;
  readonly level: number;
  readonly completedEnemyDefeats: number;
}

export interface RunResultSnapshot extends RunStatisticsSnapshot {
  readonly outcome: "victory" | "defeat";
}

export type GameSemanticEvent =
  | { readonly type: "run-started" }
  | { readonly type: "run-restarted" }
  | { readonly type: "run-paused" }
  | { readonly type: "run-resumed" }
  | { readonly type: "run-defeated" }
  | { readonly type: "run-won" }
  | { readonly type: "run-result"; readonly result: RunResultSnapshot }
  | {
      readonly type: "booster-chest-collected";
      readonly pickupId: string;
      readonly offer: RewardOffer;
    }
  | {
      readonly type: "level-up-queued";
      readonly level: number;
      readonly offer: RewardOffer;
    }
  | RewardEligibilityEvent;

export type EventListener = (event: GameSemanticEvent) => void;
export type AudioCueListener = (cue: ArenaAudioCue) => void;
export type HudListener = (snapshot: HudSnapshot) => void;
