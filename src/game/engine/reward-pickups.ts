import {
  CORE_CONFIG,
} from "../config/game-config";
import { RUN_PROGRESSION_CONFIG } from "../config/progression-config";
import type { RunPhase } from "./run-state";
import {
  sampleRandomValue,
  type RandomSource,
} from "./random-source";
import type { RewardEligibilityEvent } from "./reward-eligibility";

export interface RewardPickupPosition {
  readonly x: number;
  readonly y: number;
}

export type RewardPickup =
  | (RewardPickupPosition & {
      readonly id: string;
      readonly kind: "xp";
      readonly amount: number;
    })
  | (RewardPickupPosition & {
      readonly id: string;
      readonly kind: "booster-chest";
    });

type NewRewardPickup =
  | Omit<Extract<RewardPickup, { kind: "xp" }>, "id">
  | Omit<Extract<RewardPickup, { kind: "booster-chest" }>, "id">;

export class RewardPickupSystem {
  private pickups: RewardPickup[] = [];
  private readonly rewardedSources = new Set<string>();
  private nextPickupId = 0;

  constructor(private readonly random: RandomSource = Math.random) {}

  reset(): void {
    this.pickups = [];
    this.rewardedSources.clear();
    this.nextPickupId = 0;
  }

  getSnapshot(): readonly RewardPickup[] {
    return this.pickups.map((pickup) => ({ ...pickup }));
  }

  createForRewardEligibility(
    event: RewardEligibilityEvent,
    position: RewardPickupPosition,
  ): readonly RewardPickup[] {
    if (!Number.isFinite(position.x) || !Number.isFinite(position.y)) {
      throw new RangeError("Reward pickup positions must be finite.");
    }

    const sourceKey = getRewardSourceKey(event);
    if (this.rewardedSources.has(sourceKey)) {
      return [];
    }

    const rewardConfig = RUN_PROGRESSION_CONFIG.enemyRewards[event.enemyType];
    const dropsChest =
      sampleRandomValue(this.random) < rewardConfig.chestDropChance;
    this.rewardedSources.add(sourceKey);

    const created: RewardPickup[] = [
      this.createPickup({
        kind: "xp",
        amount: rewardConfig.xp,
        x: position.x,
        y: position.y,
      }),
    ];
    if (dropsChest) {
      created.push(
        this.createPickup({
          kind: "booster-chest",
          x: position.x,
          y: position.y,
        }),
      );
    }
    this.pickups.push(...created);
    return created.map((pickup) => ({ ...pickup }));
  }

  createEclipseCompletionRewards(
    position: RewardPickupPosition,
    xpAmount: number,
  ): readonly RewardPickup[] {
    if (
      !Number.isFinite(position.x) ||
      !Number.isFinite(position.y) ||
      !Number.isSafeInteger(xpAmount) ||
      xpAmount <= 0
    ) {
      throw new RangeError("Eclipse completion rewards must be finite and positive.");
    }

    const sourceKey = "encounter:eclipse-completion";
    if (this.rewardedSources.has(sourceKey)) {
      return [];
    }

    this.rewardedSources.add(sourceKey);
    const created: RewardPickup[] = [
      this.createPickup({
        kind: "xp",
        amount: xpAmount,
        x: position.x,
        y: position.y,
      }),
      this.createPickup({
        kind: "booster-chest",
        x: position.x,
        y: position.y,
      }),
    ];
    this.pickups.push(...created);
    return created.map((pickup) => ({ ...pickup }));
  }

  update(
    deltaMs: number,
    phase: RunPhase,
    width: number,
    height: number,
  ): readonly RewardPickup[] {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new RangeError("Pickup delta must be finite and non-negative.");
    }
    if (
      !Number.isFinite(width) ||
      width <= 0 ||
      !Number.isFinite(height) ||
      height <= 0
    ) {
      throw new RangeError("Pickup arena dimensions must be positive and finite.");
    }
    if (phase !== "running" || deltaMs === 0 || this.pickups.length === 0) {
      return [];
    }

    const coreX = width / 2;
    const coreY = height / 2;
    const collectionRadius = Math.min(width, height) * CORE_CONFIG.radiusRatio;
    const travelDistance =
      (RUN_PROGRESSION_CONFIG.pickups.attractionSpeedPxPerSecond * deltaMs) /
      1_000;
    const remaining: RewardPickup[] = [];
    const collected: RewardPickup[] = [];

    for (const pickup of this.pickups) {
      const deltaX = coreX - pickup.x;
      const deltaY = coreY - pickup.y;
      const distance = Math.hypot(deltaX, deltaY);
      if (distance <= collectionRadius || distance - collectionRadius <= travelDistance) {
        collected.push({ ...pickup, x: coreX, y: coreY });
        continue;
      }

      const movementRatio = travelDistance / distance;
      remaining.push({
        ...pickup,
        x: pickup.x + deltaX * movementRatio,
        y: pickup.y + deltaY * movementRatio,
      });
    }

    this.pickups = remaining;
    return collected;
  }

  private createPickup(pickup: NewRewardPickup): RewardPickup {
    return {
      ...pickup,
      id: `reward-pickup-${this.nextPickupId++}`,
    };
  }
}

function getRewardSourceKey(event: RewardEligibilityEvent): string {
  return event.enemyType === "splitter"
    ? `splitter-family:${event.familyId}`
    : `enemy:${event.enemyId}`;
}
