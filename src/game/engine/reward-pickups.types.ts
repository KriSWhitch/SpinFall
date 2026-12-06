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

export type NewRewardPickup =
  | Omit<Extract<RewardPickup, { kind: "xp" }>, "id">
  | Omit<Extract<RewardPickup, { kind: "booster-chest" }>, "id">;
