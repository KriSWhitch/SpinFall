import type {
  SpawnableEnemyType,
  WeaponChipType,
  WeaponType,
} from "./game-config.types";

export type RewardRarity =
  (typeof import("./progression-config.constants").REWARD_RARITIES)[number];
export type WeaponMilestoneRarity = Exclude<
  RewardRarity,
  "common" | "uncommon"
>;
export type GlobalPerkType = "damage" | "attack-speed" | "range";
export type RewardAffixCategory = "weapon" | "chip" | "global-perk";
export type RewardAffixSlot = "prefix" | "suffix";
export type RewardAffixTier =
  (typeof import("./progression-config.constants").REWARD_AFFIX_TIERS)[number];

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
