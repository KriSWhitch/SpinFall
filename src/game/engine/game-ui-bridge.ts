import type { RewardEligibilityEvent } from "./reward-eligibility";
import type { RewardOffer } from "./reward-generation";
import type { GlobalPerkInstance } from "./run-progression-state";

export type ArenaAudioCue =
  | "run-start"
  | "weapon-fire"
  | "core-damaged"
  | "reward-collected"
  | "level-up"
  | "run-won"
  | "run-defeated";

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

type EventListener = (event: GameSemanticEvent) => void;
type AudioCueListener = (cue: ArenaAudioCue) => void;
type HudListener = (snapshot: HudSnapshot) => void;

export class GameUiBridge {
  private readonly eventListeners = new Set<EventListener>();
  private readonly audioCueListeners = new Set<AudioCueListener>();
  private readonly hudListeners = new Set<HudListener>();
  private readonly hudIntervalMs: number;
  private lastHudTimestampMs: number | null = null;

  constructor(hudIntervalMs = 100) {
    if (!Number.isFinite(hudIntervalMs) || hudIntervalMs <= 0) {
      throw new RangeError("HUD interval must be a positive finite number.");
    }

    this.hudIntervalMs = hudIntervalMs;
  }

  subscribeToEvents(listener: EventListener): () => void {
    this.eventListeners.add(listener);
    return () => this.eventListeners.delete(listener);
  }

  subscribeToAudioCues(listener: AudioCueListener): () => void {
    this.audioCueListeners.add(listener);
    return () => this.audioCueListeners.delete(listener);
  }

  publishAudioCue(cue: ArenaAudioCue): void {
    for (const listener of this.audioCueListeners) {
      listener(cue);
    }
  }

  subscribeToHud(listener: HudListener): () => void {
    this.hudListeners.add(listener);
    return () => this.hudListeners.delete(listener);
  }

  publishEvent(event: GameSemanticEvent): void {
    for (const listener of this.eventListeners) {
      listener(event);
    }
  }

  resetHudThrottle(): void {
    this.lastHudTimestampMs = null;
  }

  publishHud(
    snapshot: HudSnapshot,
    timestampMs: number,
    force = false,
  ): boolean {
    if (!Number.isFinite(timestampMs)) {
      throw new RangeError("HUD timestamp must be finite.");
    }

    if (this.lastHudTimestampMs !== null) {
      if (timestampMs < this.lastHudTimestampMs) {
        throw new RangeError("HUD timestamps must be monotonic.");
      }

      if (
        !force &&
        timestampMs - this.lastHudTimestampMs < this.hudIntervalMs
      ) {
        return false;
      }
    }

    this.lastHudTimestampMs = timestampMs;
    const immutableSnapshot = Object.freeze({ ...snapshot });
    for (const listener of this.hudListeners) {
      listener(immutableSnapshot);
    }

    return true;
  }
}
