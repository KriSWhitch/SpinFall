import type { WeaponConfig, WeaponType } from "../config/game-config.types";
import { RUN_PROGRESSION_CONFIG } from "../config/progression-config";
import type { RewardAffixInstance, WeaponMilestoneEffect } from "../config/progression-config.types";
import type { WeaponChipBonuses } from "./weapon-progression.types";

export function applyWeaponProgression<T extends WeaponConfig>(
  baseConfig: T,
  rarity: (typeof RUN_PROGRESSION_CONFIG.rarityProfiles)[keyof typeof RUN_PROGRESSION_CONFIG.rarityProfiles],
  progression: (typeof RUN_PROGRESSION_CONFIG.weaponProgression)[WeaponType],
  levelOffset: number,
): T {
  const caps = RUN_PROGRESSION_CONFIG.caps;
  const damageMultiplier = Math.min(
    rarity.damageMultiplier *
      (1 + levelOffset * progression.damageBonusPerLevel),
    caps.maxDamageMultiplier,
  );
  const attackSpeedMultiplier = Math.min(
    rarity.attackSpeedMultiplier *
      (1 + levelOffset * progression.attackSpeedBonusPerLevel),
    caps.maxAttackSpeedMultiplier,
  );
  const rangeMultiplier = Math.min(
    rarity.rangeMultiplier *
      (1 + levelOffset * progression.rangeBonusPerLevel),
    caps.maxRangeMultiplier,
  );
  return {
    ...baseConfig,
    damage: Math.min(
      baseConfig.damage * damageMultiplier,
      baseConfig.damage * caps.maxDamageMultiplier,
    ),
    attackIntervalMs: Math.max(
      baseConfig.attackIntervalMs / attackSpeedMultiplier,
      baseConfig.attackIntervalMs / caps.maxAttackSpeedMultiplier,
    ),
    range: Math.min(
      baseConfig.range * rangeMultiplier,
      baseConfig.range * caps.maxRangeMultiplier,
    ),
  };
}

export function applyWeaponAffixBonuses<T extends WeaponConfig>(
  config: T,
  baseConfig: T,
  bonuses: WeaponChipBonuses,
): T {
  const caps = RUN_PROGRESSION_CONFIG.caps;
  return {
    ...config,
    damage: Math.min(
      config.damage * (1 + bonuses.damageBonus),
      baseConfig.damage * caps.maxDamageMultiplier,
    ),
    attackIntervalMs: Math.max(
      config.attackIntervalMs / (1 + bonuses.attackSpeedBonus),
      baseConfig.attackIntervalMs / caps.maxAttackSpeedMultiplier,
    ),
    range: Math.min(
      config.range * (1 + bonuses.rangeBonus),
      baseConfig.range * caps.maxRangeMultiplier,
    ),
  };
}

export function applyChipBonuses<T extends WeaponConfig>(
  config: T,
  baseConfig: T,
  bonuses: WeaponChipBonuses,
): T {
  const caps = RUN_PROGRESSION_CONFIG.caps;
  return {
    ...config,
    damage: Math.min(
      config.damage * (1 + bonuses.damageBonus),
      baseConfig.damage * caps.maxDamageMultiplier,
    ),
    attackIntervalMs: Math.max(
      config.attackIntervalMs / (1 + bonuses.attackSpeedBonus),
      baseConfig.attackIntervalMs / caps.maxAttackSpeedMultiplier,
    ),
    range: Math.min(
      config.range * (1 + bonuses.rangeBonus),
      baseConfig.range * caps.maxRangeMultiplier,
    ),
  };
}

export function getNumericAffixBonuses(
  affixes: readonly RewardAffixInstance[],
): WeaponChipBonuses {
  let damageBonus = 0;
  let attackSpeedBonus = 0;
  let rangeBonus = 0;
  for (const affix of affixes) {
    switch (affix.effect.kind) {
      case "damage-bonus":
        damageBonus += affix.effect.amount;
        break;
      case "attack-speed-bonus":
        attackSpeedBonus += affix.effect.amount;
        break;
      case "range-bonus":
        rangeBonus += affix.effect.amount;
        break;
    }
  }
  return { damageBonus, attackSpeedBonus, rangeBonus };
}

export function sumAffixAmounts(
  affixes: readonly RewardAffixInstance[],
  kind: WeaponMilestoneEffect["kind"],
): number {
  return affixes.reduce(
    (total, affix) =>
      affix.effect.kind === kind ? total + affix.effect.amount : total,
    0,
  );
}

export function sumMilestoneAmounts(
  milestones: readonly WeaponMilestoneEffect[],
  kind: WeaponMilestoneEffect["kind"],
): number {
  return milestones.reduce(
    (total, milestone) =>
      milestone.kind === kind ? total + milestone.amount : total,
    0,
  );
}
