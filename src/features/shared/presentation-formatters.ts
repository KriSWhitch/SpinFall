import type { RewardAffixEffect } from "@/game/config/progression-config.types";

export function capitalize(value: string): string {
  return `${value[0]?.toUpperCase() ?? ""}${value.slice(1)}`;
}

export function formatCatalogName(value: string): string {
  return value.split("-").map(capitalize).join(" ");
}

export function formatElapsedTime(elapsedMs: number): string {
  const totalSeconds = Math.floor(elapsedMs / 1_000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function formatPercent(value: number): string {
  return `${Number((value * 100).toFixed(1))}%`;
}

export function formatRewardAffixName(
  group: string,
  slot: "prefix" | "suffix",
): string {
  return `${formatCatalogName(group)} ${capitalize(slot)}`;
}

export function formatRewardAffixEffect(effect: RewardAffixEffect): string {
  switch (effect.kind) {
    case "damage-bonus":
      return `+${formatPercent(effect.amount)} damage`;
    case "attack-speed-bonus":
      return `+${formatPercent(effect.amount)} attack speed`;
    case "range-bonus":
      return `+${formatPercent(effect.amount)} range`;
    case "additional-targets":
      return `+${effect.amount} targets`;
    case "additional-pellets":
      return `+${effect.amount} pellets`;
    case "additional-pierces":
      return `+${effect.amount} pierces`;
    case "additional-jumps":
      return `+${effect.amount} jumps`;
    case "amplifier-damage-bonus":
      return `+${formatPercent(effect.amount)} Amplifier damage`;
    case "amplifier-attack-speed-bonus":
      return `+${formatPercent(effect.amount)} Amplifier speed`;
  }
}
