import type { RewardBaseChoice } from "./reward-generation.types";

export const REWARD_BASE_CHOICES = [
  { kind: "weapon", type: "gatling" },
  { kind: "weapon", type: "scatter" },
  { kind: "weapon", type: "railgun" },
  { kind: "weapon", type: "tesla" },
  { kind: "weapon", type: "amplifier" },
  { kind: "chip", type: "damage" },
  { kind: "chip", type: "attack-speed" },
  { kind: "global-perk", type: "damage" },
  { kind: "global-perk", type: "attack-speed" },
  { kind: "global-perk", type: "range" },
] as const satisfies readonly RewardBaseChoice[];

export const REWARD_OPTION_COUNT = 3;
