import {
  type AmplifierConfig,
  type WeaponConfig,
  type WeaponDefinition,
} from "../config/game-config";
import {
  cloneRewardAffixInstances,
  RUN_PROGRESSION_CONFIG,
} from "../config/progression-config";
import type {
  GlobalPerkInstance,
  GlobalPerkStacks,
} from "./run-progression-state";
import { TURRET_SLOT_COUNT } from "./turret-angles";

export interface AmplifierBonuses {
  readonly damageBonus: number;
  readonly attackSpeedBonus: number;
}

const NO_AMPLIFIER_BONUS: AmplifierBonuses = {
  damageBonus: 0,
  attackSpeedBonus: 0,
};

function isAmplifier(
  weapon: WeaponDefinition | null,
): weapon is Extract<WeaponDefinition, { type: "amplifier" }> {
  return weapon?.type === "amplifier";
}

export function getAmplifierBonuses(
  slots: readonly (WeaponDefinition | null)[],
  weaponSlotIndex: number,
): AmplifierBonuses {
  if (
    slots.length !== TURRET_SLOT_COUNT ||
    !Number.isInteger(weaponSlotIndex) ||
    weaponSlotIndex < 0 ||
    weaponSlotIndex >= TURRET_SLOT_COUNT
  ) {
    throw new RangeError("Amplifier slots must describe the six-slot ring.");
  }
  if (!slots[weaponSlotIndex] || isAmplifier(slots[weaponSlotIndex])) {
    return NO_AMPLIFIER_BONUS;
  }

  const neighborIndices = [
    (weaponSlotIndex + TURRET_SLOT_COUNT - 1) % TURRET_SLOT_COUNT,
    (weaponSlotIndex + 1) % TURRET_SLOT_COUNT,
  ];
  const sources = neighborIndices
    .map((index) => slots[index])
    .filter(isAmplifier);
  if (sources.length === 0) {
    return NO_AMPLIFIER_BONUS;
  }

  let damageBonus = 0;
  let attackSpeedBonus = 0;
  for (const source of sources) {
    const config: AmplifierConfig = source.config;
    if (
      !Number.isFinite(config.damageBonus) ||
      config.damageBonus < 0 ||
      !Number.isFinite(config.attackSpeedBonus) ||
      config.attackSpeedBonus < 0
    ) {
      throw new RangeError("Amplifier bonuses must be finite and non-negative.");
    }
    damageBonus += config.damageBonus;
    attackSpeedBonus += config.attackSpeedBonus;
  }

  const diminishingFactor = 1 - 0.1 * (sources.length - 1);
  return {
    damageBonus: damageBonus * diminishingFactor,
    attackSpeedBonus: attackSpeedBonus * diminishingFactor,
  };
}

export function applyAmplifierBonuses<T extends WeaponConfig>(
  config: T,
  bonuses: AmplifierBonuses,
): T {
  if (
    !Number.isFinite(bonuses.damageBonus) ||
    bonuses.damageBonus < 0 ||
    !Number.isFinite(bonuses.attackSpeedBonus) ||
    bonuses.attackSpeedBonus < 0
  ) {
    throw new RangeError("Amplifier bonuses must be finite and non-negative.");
  }

  return {
    ...config,
    damage: config.damage * (1 + bonuses.damageBonus),
    attackIntervalMs: config.attackIntervalMs / (1 + bonuses.attackSpeedBonus),
  };
}

export function applyGlobalPerkBonuses(
  weapon: WeaponDefinition,
  perkStacks: Readonly<GlobalPerkStacks>,
  perkInstances: readonly GlobalPerkInstance[] = [],
): WeaponDefinition {
  const perkTypes: readonly (keyof GlobalPerkStacks)[] = [
    "damage",
    "attack-speed",
    "range",
  ];
  for (const type of perkTypes) {
    const stacks = perkStacks[type];
    const config = RUN_PROGRESSION_CONFIG.globalPerks[type];
    if (!Number.isSafeInteger(stacks) || stacks < 0 || stacks > config.maxStacks) {
      throw new RangeError("Global perk stacks are outside their configured limits.");
    }
  }

  if (weapon.type === "amplifier") {
    return weapon;
  }

  const affixBonuses = getGlobalPerkAffixBonuses(perkInstances);
  const damageMultiplier =
    1 +
    RUN_PROGRESSION_CONFIG.globalPerks.damage.bonusPerStack *
      perkStacks.damage +
    affixBonuses.damageBonus;
  const attackSpeedMultiplier =
    1 +
    RUN_PROGRESSION_CONFIG.globalPerks["attack-speed"].bonusPerStack *
      perkStacks["attack-speed"] +
    affixBonuses.attackSpeedBonus;
  const rangeMultiplier =
    1 +
    RUN_PROGRESSION_CONFIG.globalPerks.range.bonusPerStack *
      perkStacks.range +
    affixBonuses.rangeBonus;

  switch (weapon.type) {
    case "gatling":
      return {
        type: weapon.type,
        config: applyGlobalAttackPerks(
          weapon.config,
          damageMultiplier,
          attackSpeedMultiplier,
          rangeMultiplier,
        ),
      };
    case "scatter":
      return {
        type: weapon.type,
        config: applyGlobalAttackPerks(
          weapon.config,
          damageMultiplier,
          attackSpeedMultiplier,
          rangeMultiplier,
        ),
      };
    case "railgun":
      return {
        type: weapon.type,
        config: applyGlobalAttackPerks(
          weapon.config,
          damageMultiplier,
          attackSpeedMultiplier,
          rangeMultiplier,
        ),
      };
    case "tesla":
      return {
        type: weapon.type,
        config: applyGlobalAttackPerks(
          weapon.config,
          damageMultiplier,
          attackSpeedMultiplier,
          rangeMultiplier,
        ),
      };
  }
}

function getGlobalPerkAffixBonuses(
  perks: readonly GlobalPerkInstance[],
): {
  readonly damageBonus: number;
  readonly attackSpeedBonus: number;
  readonly rangeBonus: number;
} {
  let damageBonus = 0;
  let attackSpeedBonus = 0;
  let rangeBonus = 0;
  for (const perk of perks) {
    const affixes = cloneRewardAffixInstances(perk.affixes, {
      category: "global-perk",
      type: perk.type,
    });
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
  }
  return { damageBonus, attackSpeedBonus, rangeBonus };
}

export function capWeaponDefinition(
  weapon: WeaponDefinition,
  baseWeapon: WeaponDefinition,
): WeaponDefinition {
  if (weapon.type !== baseWeapon.type) {
    throw new RangeError("Weapon and base profile types differ.");
  }
  const caps = RUN_PROGRESSION_CONFIG.caps;

  if (weapon.type === "amplifier" && baseWeapon.type === "amplifier") {
    return {
      type: "amplifier",
      config: {
        damageBonus: Math.min(
          weapon.config.damageBonus,
          caps.maxAmplifierBonus,
        ),
        attackSpeedBonus: Math.min(
          weapon.config.attackSpeedBonus,
          caps.maxAmplifierBonus,
        ),
      },
    };
  }

  switch (weapon.type) {
    case "gatling":
      if (baseWeapon.type !== "gatling") {
        throw new RangeError("Weapon and base profile types differ.");
      }
      return {
        type: "gatling",
        config: capAttackWeapon(weapon.config, baseWeapon.config),
      };
    case "scatter":
      if (baseWeapon.type !== "scatter") {
        throw new RangeError("Weapon and base profile types differ.");
      }
      return {
        type: "scatter",
        config: capAttackWeapon(weapon.config, baseWeapon.config),
      };
    case "railgun":
      if (baseWeapon.type !== "railgun") {
        throw new RangeError("Weapon and base profile types differ.");
      }
      return {
        type: "railgun",
        config: capAttackWeapon(weapon.config, baseWeapon.config),
      };
    case "tesla":
      if (baseWeapon.type !== "tesla") {
        throw new RangeError("Weapon and base profile types differ.");
      }
      return {
        type: "tesla",
        config: capAttackWeapon(weapon.config, baseWeapon.config),
      };
    case "amplifier":
      throw new RangeError("Amplifier and attack weapon profiles cannot mix.");
  }
}

function applyGlobalAttackPerks<T extends WeaponConfig>(
  config: T,
  damageMultiplier: number,
  attackSpeedMultiplier: number,
  rangeMultiplier: number,
): T {
  return {
    ...config,
    damage: config.damage * damageMultiplier,
    attackIntervalMs: config.attackIntervalMs / attackSpeedMultiplier,
    range: config.range * rangeMultiplier,
  };
}

function capAttackWeapon<T extends WeaponConfig>(
  weaponConfig: T,
  baseConfig: T,
): T {
  const caps = RUN_PROGRESSION_CONFIG.caps;
  return {
    ...weaponConfig,
    damage: Math.min(
      weaponConfig.damage,
      baseConfig.damage * caps.maxDamageMultiplier,
    ),
    attackIntervalMs: Math.max(
      weaponConfig.attackIntervalMs,
      baseConfig.attackIntervalMs / caps.maxAttackSpeedMultiplier,
    ),
    range: Math.min(
      weaponConfig.range,
      baseConfig.range * caps.maxRangeMultiplier,
    ),
  };
}
