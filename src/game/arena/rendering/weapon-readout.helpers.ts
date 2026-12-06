import type { RewardAffixEffect, WeaponMilestoneEffect } from "../../config/progression-config.types";
import type { ActiveAffixReadout, WeaponSlotRenderState } from "../arena-render-state.types";

export function getWeaponSlotReadoutLines(
  weapon: WeaponSlotRenderState,
  worldAngleDeg: number,
): string[] {
  const weaponName = weapon.weaponType.toUpperCase();
  const lines = [
    `SLOT ${weapon.slotIndex + 1} / ${weaponName} / ${worldAngleDeg.toFixed(1)}°`,
    `RARITY ${weapon.rarity.toUpperCase()} / LEVEL ${weapon.level}`,
  ];
  lines.push(...weapon.activeMilestones.map(formatMilestone));
  lines.push(...weapon.activeAffixes.map(formatAffix));

  if (weapon.weaponType === "amplifier") {
    lines.push(
      `DAMAGE +${formatPercent(weapon.damageBonus)}% / ATTACK SPEED +${formatPercent(weapon.attackSpeedBonus)}%`,
      "PASSIVE / NO ATTACK OR COOLDOWN",
    );
    return lines;
  }

  switch (weapon.weaponType) {
    case "gatling":
      lines.push(
        `DAMAGE ${formatDamage(weapon.damage)} / SHOT`,
        `TARGETS x${weapon.maxTargets}`,
      );
      break;
    case "scatter":
      lines.push(
        `DAMAGE ${formatDamage(weapon.damage)} / PELLET x${weapon.pelletCount}`,
      );
      break;
    case "railgun":
      lines.push(
        `DAMAGE ${formatDamage(weapon.damage)} / HIT / MAX ${weapon.maxHits} HITS`,
      );
      break;
    case "tesla":
      lines.push(
        `DAMAGE ${formatDamage(weapon.damage)} / HIT / MAX ${weapon.maxJumps} JUMPS`,
      );
      break;
  }

  lines.push(
    `COOLDOWN ${Math.round(weapon.cooldownMs)} MS`,
    `RANGE ${weapon.range} / CONE ${weapon.sectorAngleDeg}°`,
  );
  return lines;
}

function formatMilestone(milestone: WeaponMilestoneEffect): string {
  switch (milestone.kind) {
    case "additional-targets":
      return `MILESTONE +${milestone.amount} TARGETS`;
    case "additional-pellets":
      return `MILESTONE +${milestone.amount} PELLETS`;
    case "additional-pierces":
      return `MILESTONE +${milestone.amount} PIERCES`;
    case "additional-jumps":
      return `MILESTONE +${milestone.amount} JUMPS`;
    case "range-bonus":
      return `MILESTONE +${formatPercent(milestone.amount)}% RANGE`;
    case "amplifier-damage-bonus":
      return `MILESTONE +${formatPercent(milestone.amount)}% AMPLIFIER DAMAGE`;
    case "amplifier-attack-speed-bonus":
      return `MILESTONE +${formatPercent(milestone.amount)}% AMPLIFIER SPEED`;
  }
}

function formatAffix({ affix, source, count }: ActiveAffixReadout): string {
  const sourceLabel = source === "weapon" ? "WEAPON" : `CHIP x${count}`;
  return `AFFIX ${sourceLabel} ${affix.group.toUpperCase()} T${affix.tier} / ${formatAffixEffect(affix.effect, count)}`;
}

function formatAffixEffect(
  effect: RewardAffixEffect,
  count: number,
): string {
  switch (effect.kind) {
    case "damage-bonus":
      return `DAMAGE +${formatPercent(effect.amount * count)}%`;
    case "attack-speed-bonus":
      return `SPEED +${formatPercent(effect.amount * count)}%`;
    case "range-bonus":
      return `RANGE +${formatPercent(effect.amount * count)}%`;
    case "additional-targets":
      return `+${effect.amount * count} TARGETS`;
    case "additional-pellets":
      return `+${effect.amount * count} PELLETS`;
    case "additional-pierces":
      return `+${effect.amount * count} PIERCES`;
    case "additional-jumps":
      return `+${effect.amount * count} JUMPS`;
    case "amplifier-damage-bonus":
      return `AMP DAMAGE +${formatPercent(effect.amount * count)}%`;
    case "amplifier-attack-speed-bonus":
      return `AMP SPEED +${formatPercent(effect.amount * count)}%`;
  }
}

function formatDamage(damage: number): string {
  return Number.isInteger(damage) ? `${damage}` : `${Number(damage.toFixed(1))}`;
}

function formatPercent(value: number): number {
  return Math.round(value * 100);
}
