import type {
  SpawnableEnemyType,
  WeaponChipType,
  WeaponType,
} from "./game-config";

export const REWARD_RARITIES = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
] as const;

export type RewardRarity = (typeof REWARD_RARITIES)[number];
export type WeaponMilestoneRarity = Exclude<
  RewardRarity,
  "common" | "uncommon"
>;
export type GlobalPerkType = "damage" | "attack-speed" | "range";
export type RewardAffixCategory = "weapon" | "chip" | "global-perk";
export type RewardAffixSlot = "prefix" | "suffix";
export type RewardAffixTier = 1 | 2 | 3 | 4;
export const REWARD_AFFIX_TIERS = [1, 2, 3, 4] as const;

export interface EnemyRewardConfig {
  readonly xp: number;
  readonly chestDropChance: number;
}

export interface RarityProfile {
  readonly damageMultiplier: number;
  readonly attackSpeedMultiplier: number;
  readonly rangeMultiplier: number;
  readonly amplifierMultiplier: number;
}

export type WeaponMilestoneEffect =
  | { readonly kind: "additional-targets"; readonly amount: number }
  | { readonly kind: "additional-pellets"; readonly amount: number }
  | { readonly kind: "additional-pierces"; readonly amount: number }
  | { readonly kind: "additional-jumps"; readonly amount: number }
  | { readonly kind: "range-bonus"; readonly amount: number }
  | { readonly kind: "amplifier-damage-bonus"; readonly amount: number }
  | { readonly kind: "amplifier-attack-speed-bonus"; readonly amount: number };

export type RewardAffixEffect =
  | { readonly kind: "damage-bonus"; readonly amount: number }
  | { readonly kind: "attack-speed-bonus"; readonly amount: number }
  | WeaponMilestoneEffect;

export interface RewardAffixDefinition {
  readonly id: string;
  readonly group: string;
  readonly slot: RewardAffixSlot;
  readonly category: RewardAffixCategory;
  readonly weaponTypes?: readonly WeaponType[];
  readonly chipTypes?: readonly WeaponChipType[];
  readonly perkTypes?: readonly GlobalPerkType[];
  readonly tierEffects: readonly RewardAffixEffect[];
}

export interface RewardAffixInstance {
  readonly id: string;
  readonly group: string;
  readonly slot: RewardAffixSlot;
  readonly category: RewardAffixCategory;
  readonly tier: RewardAffixTier;
  readonly effect: RewardAffixEffect;
}

export type RewardAffixTarget =
  | {
      readonly category: "weapon";
      readonly type: WeaponType;
      readonly rarity?: RewardRarity;
    }
  | { readonly category: "chip"; readonly type: WeaponChipType }
  | { readonly category: "global-perk"; readonly type: GlobalPerkType };

export interface RewardAffixRarityProfile {
  readonly minAffixes: number;
  readonly maxAffixes: number;
  readonly minTier: RewardAffixTier;
  readonly maxTier: RewardAffixTier;
}

export interface RewardAffixConfig {
  readonly rarityProfiles: Record<
    RewardAffixCategory,
    Record<RewardRarity, RewardAffixRarityProfile>
  >;
  readonly catalog: readonly RewardAffixDefinition[];
}

export interface WeaponMilestoneConfig {
  readonly rarity: WeaponMilestoneRarity;
  readonly effect: WeaponMilestoneEffect;
}

export interface WeaponProgressionConfig {
  readonly damageBonusPerLevel: number;
  readonly attackSpeedBonusPerLevel: number;
  readonly rangeBonusPerLevel: number;
  readonly milestones: readonly WeaponMilestoneConfig[];
}

export interface GlobalPerkConfig {
  readonly bonusPerStack: number;
  readonly maxStacks: number;
}

export interface RunProgressionConfig {
  readonly level: {
    readonly firstThresholdXp: number;
    readonly thresholdGrowth: number;
    readonly maxLevel: number;
  };
  readonly pickups: {
    readonly attractionSpeedPxPerSecond: number;
    readonly mergeDistancePx: number;
  };
  readonly enemyRewards: Record<SpawnableEnemyType, EnemyRewardConfig>;
  readonly rarityWeights: Record<RewardRarity, number>;
  readonly rarityProfiles: Record<RewardRarity, RarityProfile>;
  readonly affixes: RewardAffixConfig;
  readonly weaponProgression: Record<WeaponType, WeaponProgressionConfig>;
  readonly globalPerks: Record<GlobalPerkType, GlobalPerkConfig>;
  readonly caps: {
    readonly maxWeaponLevel: number;
    readonly maxDamageMultiplier: number;
    readonly maxAttackSpeedMultiplier: number;
    readonly maxRangeMultiplier: number;
    readonly maxGatlingTargets: number;
    readonly maxScatterPellets: number;
    readonly maxRailgunHits: number;
    readonly maxTeslaJumps: number;
    readonly maxAmplifierBonus: number;
  };
}

const AFFIX_RARITY_PROFILES = {
  common: { minAffixes: 0, maxAffixes: 0, minTier: 1, maxTier: 1 },
  uncommon: { minAffixes: 1, maxAffixes: 1, minTier: 1, maxTier: 1 },
  rare: { minAffixes: 1, maxAffixes: 2, minTier: 1, maxTier: 2 },
  epic: { minAffixes: 2, maxAffixes: 2, minTier: 1, maxTier: 3 },
  legendary: { minAffixes: 2, maxAffixes: 2, minTier: 1, maxTier: 4 },
} as const satisfies Record<RewardRarity, RewardAffixRarityProfile>;

export const RUN_PROGRESSION_CONFIG = {
  level: {
    firstThresholdXp: 24,
    thresholdGrowth: 1.18,
    maxLevel: 30,
  },
  pickups: {
    attractionSpeedPxPerSecond: 260,
    mergeDistancePx: 20,
  },
  enemyRewards: {
    swarmer: { xp: 3, chestDropChance: 0.015 },
    tank: { xp: 12, chestDropChance: 0.04 },
    splitter: { xp: 14, chestDropChance: 0.035 },
    conductor: { xp: 18, chestDropChance: 0.09 },
    phaser: { xp: 9, chestDropChance: 0.075 },
    bastion: { xp: 24, chestDropChance: 0.12 },
  },
  rarityWeights: {
    common: 55,
    uncommon: 25,
    rare: 13,
    epic: 6,
    legendary: 1,
  },
  rarityProfiles: {
    common: {
      damageMultiplier: 1,
      attackSpeedMultiplier: 1,
      rangeMultiplier: 1,
      amplifierMultiplier: 1,
    },
    uncommon: {
      damageMultiplier: 1.08,
      attackSpeedMultiplier: 1.04,
      rangeMultiplier: 1.02,
      amplifierMultiplier: 1.05,
    },
    rare: {
      damageMultiplier: 1.17,
      attackSpeedMultiplier: 1.1,
      rangeMultiplier: 1.04,
      amplifierMultiplier: 1.1,
    },
    epic: {
      damageMultiplier: 1.29,
      attackSpeedMultiplier: 1.18,
      rangeMultiplier: 1.08,
      amplifierMultiplier: 1.17,
    },
    legendary: {
      damageMultiplier: 1.43,
      attackSpeedMultiplier: 1.28,
      rangeMultiplier: 1.12,
      amplifierMultiplier: 1.25,
    },
  },
  affixes: {
    rarityProfiles: {
      weapon: AFFIX_RARITY_PROFILES,
      chip: AFFIX_RARITY_PROFILES,
      "global-perk": AFFIX_RARITY_PROFILES,
    },
    catalog: [
      {
        id: "weapon-force",
        group: "force",
        slot: "prefix",
        category: "weapon",
        weaponTypes: ["gatling", "scatter", "railgun", "tesla"],
        tierEffects: [
          { kind: "damage-bonus", amount: 0.03 },
          { kind: "damage-bonus", amount: 0.05 },
          { kind: "damage-bonus", amount: 0.08 },
          { kind: "damage-bonus", amount: 0.12 },
        ],
      },
      {
        id: "weapon-tempo",
        group: "tempo",
        slot: "suffix",
        category: "weapon",
        weaponTypes: ["gatling", "scatter", "railgun", "tesla"],
        tierEffects: [
          { kind: "attack-speed-bonus", amount: 0.02 },
          { kind: "attack-speed-bonus", amount: 0.04 },
          { kind: "attack-speed-bonus", amount: 0.07 },
          { kind: "attack-speed-bonus", amount: 0.1 },
        ],
      },
      {
        id: "weapon-reach",
        group: "reach",
        slot: "prefix",
        category: "weapon",
        weaponTypes: ["gatling", "scatter", "railgun", "tesla"],
        tierEffects: [
          { kind: "range-bonus", amount: 0.02 },
          { kind: "range-bonus", amount: 0.04 },
          { kind: "range-bonus", amount: 0.06 },
          { kind: "range-bonus", amount: 0.09 },
        ],
      },
      {
        id: "gatling-targeting",
        group: "targeting",
        slot: "suffix",
        category: "weapon",
        weaponTypes: ["gatling"],
        tierEffects: [
          { kind: "additional-targets", amount: 1 },
          { kind: "additional-targets", amount: 1 },
          { kind: "additional-targets", amount: 2 },
          { kind: "additional-targets", amount: 2 },
        ],
      },
      {
        id: "scatter-payload",
        group: "payload",
        slot: "prefix",
        category: "weapon",
        weaponTypes: ["scatter"],
        tierEffects: [
          { kind: "additional-pellets", amount: 1 },
          { kind: "additional-pellets", amount: 2 },
          { kind: "additional-pellets", amount: 3 },
          { kind: "additional-pellets", amount: 4 },
        ],
      },
      {
        id: "railgun-piercing",
        group: "piercing",
        slot: "suffix",
        category: "weapon",
        weaponTypes: ["railgun"],
        tierEffects: [
          { kind: "additional-pierces", amount: 1 },
          { kind: "additional-pierces", amount: 1 },
          { kind: "additional-pierces", amount: 2 },
          { kind: "additional-pierces", amount: 2 },
        ],
      },
      {
        id: "tesla-conduction",
        group: "conduction",
        slot: "suffix",
        category: "weapon",
        weaponTypes: ["tesla"],
        tierEffects: [
          { kind: "additional-jumps", amount: 1 },
          { kind: "additional-jumps", amount: 1 },
          { kind: "additional-jumps", amount: 2 },
          { kind: "additional-jumps", amount: 2 },
        ],
      },
      {
        id: "amplifier-force",
        group: "force",
        slot: "prefix",
        category: "weapon",
        weaponTypes: ["amplifier"],
        tierEffects: [
          { kind: "amplifier-damage-bonus", amount: 0.02 },
          { kind: "amplifier-damage-bonus", amount: 0.04 },
          { kind: "amplifier-damage-bonus", amount: 0.06 },
          { kind: "amplifier-damage-bonus", amount: 0.09 },
        ],
      },
      {
        id: "amplifier-tempo",
        group: "tempo",
        slot: "suffix",
        category: "weapon",
        weaponTypes: ["amplifier"],
        tierEffects: [
          { kind: "amplifier-attack-speed-bonus", amount: 0.02 },
          { kind: "amplifier-attack-speed-bonus", amount: 0.04 },
          { kind: "amplifier-attack-speed-bonus", amount: 0.06 },
          { kind: "amplifier-attack-speed-bonus", amount: 0.09 },
        ],
      },
      {
        id: "chip-force",
        group: "force",
        slot: "prefix",
        category: "chip",
        chipTypes: ["damage"],
        tierEffects: [
          { kind: "damage-bonus", amount: 0.02 },
          { kind: "damage-bonus", amount: 0.04 },
          { kind: "damage-bonus", amount: 0.06 },
          { kind: "damage-bonus", amount: 0.09 },
        ],
      },
      {
        id: "chip-tempo",
        group: "tempo",
        slot: "suffix",
        category: "chip",
        chipTypes: ["attack-speed"],
        tierEffects: [
          { kind: "attack-speed-bonus", amount: 0.02 },
          { kind: "attack-speed-bonus", amount: 0.04 },
          { kind: "attack-speed-bonus", amount: 0.06 },
          { kind: "attack-speed-bonus", amount: 0.09 },
        ],
      },
      {
        id: "chip-reach",
        group: "reach",
        slot: "prefix",
        category: "chip",
        chipTypes: ["damage", "attack-speed"],
        tierEffects: [
          { kind: "range-bonus", amount: 0.02 },
          { kind: "range-bonus", amount: 0.035 },
          { kind: "range-bonus", amount: 0.05 },
          { kind: "range-bonus", amount: 0.07 },
        ],
      },
      {
        id: "perk-force",
        group: "force",
        slot: "prefix",
        category: "global-perk",
        perkTypes: ["damage", "attack-speed", "range"],
        tierEffects: [
          { kind: "damage-bonus", amount: 0.01 },
          { kind: "damage-bonus", amount: 0.02 },
          { kind: "damage-bonus", amount: 0.03 },
          { kind: "damage-bonus", amount: 0.045 },
        ],
      },
      {
        id: "perk-tempo",
        group: "tempo",
        slot: "suffix",
        category: "global-perk",
        perkTypes: ["damage", "attack-speed", "range"],
        tierEffects: [
          { kind: "attack-speed-bonus", amount: 0.01 },
          { kind: "attack-speed-bonus", amount: 0.02 },
          { kind: "attack-speed-bonus", amount: 0.03 },
          { kind: "attack-speed-bonus", amount: 0.045 },
        ],
      },
      {
        id: "perk-reach",
        group: "reach",
        slot: "prefix",
        category: "global-perk",
        perkTypes: ["damage", "attack-speed", "range"],
        tierEffects: [
          { kind: "range-bonus", amount: 0.01 },
          { kind: "range-bonus", amount: 0.02 },
          { kind: "range-bonus", amount: 0.03 },
          { kind: "range-bonus", amount: 0.045 },
        ],
      },
    ],
  },
  weaponProgression: {
    gatling: {
      damageBonusPerLevel: 0.07,
      attackSpeedBonusPerLevel: 0.025,
      rangeBonusPerLevel: 0,
      milestones: [
        { rarity: "rare", effect: { kind: "additional-targets", amount: 1 } },
        { rarity: "epic", effect: { kind: "additional-targets", amount: 1 } },
      ],
    },
    scatter: {
      damageBonusPerLevel: 0.06,
      attackSpeedBonusPerLevel: 0.02,
      rangeBonusPerLevel: 0,
      milestones: [
        { rarity: "rare", effect: { kind: "additional-pellets", amount: 2 } },
        { rarity: "epic", effect: { kind: "additional-pellets", amount: 2 } },
      ],
    },
    railgun: {
      damageBonusPerLevel: 0.08,
      attackSpeedBonusPerLevel: 0.02,
      rangeBonusPerLevel: 0.015,
      milestones: [
        { rarity: "rare", effect: { kind: "additional-pierces", amount: 1 } },
        { rarity: "epic", effect: { kind: "additional-pierces", amount: 1 } },
      ],
    },
    tesla: {
      damageBonusPerLevel: 0.06,
      attackSpeedBonusPerLevel: 0.025,
      rangeBonusPerLevel: 0.015,
      milestones: [
        { rarity: "rare", effect: { kind: "additional-jumps", amount: 1 } },
        { rarity: "epic", effect: { kind: "additional-jumps", amount: 1 } },
        { rarity: "legendary", effect: { kind: "range-bonus", amount: 0.08 } },
      ],
    },
    amplifier: {
      damageBonusPerLevel: 0,
      attackSpeedBonusPerLevel: 0,
      rangeBonusPerLevel: 0,
      milestones: [
        {
          rarity: "rare",
          effect: { kind: "amplifier-damage-bonus", amount: 0.05 },
        },
        {
          rarity: "epic",
          effect: { kind: "amplifier-attack-speed-bonus", amount: 0.05 },
        },
      ],
    },
  },
  globalPerks: {
    damage: { bonusPerStack: 0.04, maxStacks: 5 },
    "attack-speed": { bonusPerStack: 0.03, maxStacks: 5 },
    range: { bonusPerStack: 0.025, maxStacks: 4 },
  },
  caps: {
    maxWeaponLevel: 6,
    maxDamageMultiplier: 2.5,
    maxAttackSpeedMultiplier: 2,
    maxRangeMultiplier: 1.5,
    maxGatlingTargets: 4,
    maxScatterPellets: 20,
    maxRailgunHits: 6,
    maxTeslaJumps: 5,
    maxAmplifierBonus: 0.75,
  },
} as const satisfies RunProgressionConfig;

export function cloneRewardAffixInstances(
  affixes: readonly RewardAffixInstance[],
  target: RewardAffixTarget,
): readonly RewardAffixInstance[] {
  if (target.category === "weapon" && target.rarity) {
    if (!REWARD_RARITIES.includes(target.rarity)) {
      throw new RangeError("Weapon rarity is invalid.");
    }
    const profile =
      RUN_PROGRESSION_CONFIG.affixes.rarityProfiles.weapon[target.rarity];
    if (
      affixes.length > profile.maxAffixes ||
      affixes.some(
        (affix) =>
          affix.tier < profile.minTier || affix.tier > profile.maxTier,
      )
    ) {
      throw new RangeError("Weapon affixes exceed their rarity limits.");
    }
  }

  const catalog: readonly RewardAffixDefinition[] =
    RUN_PROGRESSION_CONFIG.affixes.catalog;
  const groups = new Set<string>();

  return affixes.map((affix) => {
    const definition = catalog.find((candidate) => candidate.id === affix.id);
    if (
      !definition ||
      definition.category !== target.category ||
      affix.category !== definition.category ||
      affix.group !== definition.group ||
      affix.slot !== definition.slot ||
      !REWARD_AFFIX_TIERS.includes(affix.tier)
    ) {
      throw new RangeError("Affix is not valid for this reward category.");
    }

    const expectedEffect = definition.tierEffects[affix.tier - 1];
    if (
      !expectedEffect ||
      expectedEffect.kind !== affix.effect.kind ||
      expectedEffect.amount !== affix.effect.amount
    ) {
      throw new RangeError("Affix effect does not match its configured tier.");
    }

    if (
      (target.category === "weapon" &&
        definition.weaponTypes &&
        !definition.weaponTypes.includes(target.type)) ||
      (target.category === "chip" &&
        definition.chipTypes &&
        !definition.chipTypes.includes(target.type)) ||
      (target.category === "global-perk" &&
        definition.perkTypes &&
        !definition.perkTypes.includes(target.type)) ||
      groups.has(affix.group)
    ) {
      throw new RangeError("Affix is not eligible for this reward type.");
    }

    groups.add(affix.group);
    return { ...affix, effect: { ...affix.effect } };
  });
}

export const ELITE_REWARD_ENEMY_TYPES = [
  "conductor",
  "phaser",
  "bastion",
] as const satisfies readonly SpawnableEnemyType[];

export const ORDINARY_REWARD_ENEMY_TYPES = [
  "swarmer",
  "tank",
  "splitter",
] as const satisfies readonly SpawnableEnemyType[];

export function getActiveWeaponMilestones(
  weaponType: WeaponType,
  rarity: RewardRarity,
): readonly WeaponMilestoneEffect[] {
  const rarityRank = REWARD_RARITIES.indexOf(rarity);
  return RUN_PROGRESSION_CONFIG.weaponProgression[weaponType].milestones
    .filter(
      (milestone) =>
        REWARD_RARITIES.indexOf(milestone.rarity) <= rarityRank,
    )
    .map((milestone) => milestone.effect);
}
