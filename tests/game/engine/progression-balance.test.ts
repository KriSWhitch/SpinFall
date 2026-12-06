import { describe, expect, it } from "vitest";

import { RUN_PROGRESSION_CONFIG } from "../../../src/game/config/progression-config";
import { REWARD_AFFIX_TIERS, REWARD_RARITIES } from "../../../src/game/config/progression-config.constants";
import type { RewardRarity } from "../../../src/game/config/progression-config.types";
import { createInitialLoadout } from "../../../src/game/loadout/loadout-state";
import { EnemySpawner } from "../../../src/game/engine/enemy-spawner";
import { generateRewardOffer } from "../../../src/game/engine/reward-generation";
import { RewardPickupSystem } from "../../../src/game/engine/reward-pickups";
import { RunProgressionState } from "../../../src/game/engine/run-progression-state";
import type { RandomSource } from "../../../src/game/engine/random-source.types";

describe("seeded progression balance scenarios", () => {
  it("matches the calibrated level cadence in a seeded spawn-reward scenario", () => {
    const scenario = simulateSpawnRewardCadence(42);

    expect(scenario.early).toMatchObject({ level: 4, defeated: 24 });
    expect(scenario.mid).toMatchObject({ level: 15, defeated: 192 });
    expect(scenario.late).toMatchObject({
      level: 22,
      defeated: 617,
      totalXp: 4_913,
    });
    expect(scenario.late.level).toBeLessThan(
      RUN_PROGRESSION_CONFIG.level.maxLevel,
    );
    expect(scenario.chestDrops).toBe(19);
    expect(scenario).toEqual(simulateSpawnRewardCadence(42));
  });

  it("matches the configured rarity, affix, and chest-drop distributions with seeded rolls", () => {
    const random = createSeededRandom(7_103);
    const rarityCounts = Object.fromEntries(
      REWARD_RARITIES.map((rarity) => [rarity, 0]),
    ) as Record<(typeof REWARD_RARITIES)[number], number>;
    const affixSamples = new Map<
      RewardRarity,
      { optionCount: number; tierCounts: number[] }
    >(
      REWARD_RARITIES.map((rarity) => [
        rarity,
        { optionCount: 0, tierCounts: [0, 0, 0, 0] },
      ]),
    );
    const loadout = createInitialLoadout("normal");
    const context = {
      loadout,
      globalPerkStacks: { damage: 0, "attack-speed": 0, range: 0 },
    };
    const offerCount = 20_000;
    for (let index = 0; index < offerCount; index += 1) {
      const offer = generateRewardOffer(random, context);
      for (const option of offer.options) {
        rarityCounts[option.rarity] += 1;
        const sample = affixSamples.get(option.rarity);
        if (!sample) {
          throw new Error(`Missing affix sample for ${option.rarity}.`);
        }
        sample.optionCount += 1;
        for (const affix of option.affixes) {
          sample.tierCounts[affix.tier - 1] += 1;
        }
      }
    }

    const totalRarityRolls = offerCount * 3;
    const totalWeight = Object.values(
      RUN_PROGRESSION_CONFIG.rarityWeights,
    ).reduce((sum, weight) => sum + weight, 0);
    for (const rarity of REWARD_RARITIES) {
      const observed = rarityCounts[rarity]! / totalRarityRolls;
      const expected =
        RUN_PROGRESSION_CONFIG.rarityWeights[rarity] / totalWeight;
      expect(observed).toBeCloseTo(expected, 2);

      const sample = affixSamples.get(rarity);
      if (!sample) {
        throw new Error(`Missing affix sample for ${rarity}.`);
      }
      const profile =
        RUN_PROGRESSION_CONFIG.affixes.rarityProfiles.weapon[rarity];
      const observedAffixCount =
        sample.tierCounts.reduce((sum, count) => sum + count, 0) /
        sample.optionCount;
      expect(observedAffixCount).toBeCloseTo(
        (profile.minAffixes + profile.maxAffixes) / 2,
        1,
      );

      const eligibleTiers = REWARD_AFFIX_TIERS.filter(
        (tier) => tier >= profile.minTier && tier <= profile.maxTier,
      );
      if (profile.maxAffixes > 0 && eligibleTiers.length > 0) {
        const eligibleAffixCount = eligibleTiers.reduce(
          (sum, tier) => sum + sample.tierCounts[tier - 1]!,
          0,
        );
        for (const tier of eligibleTiers) {
          expect(
            sample.tierCounts[tier - 1]! / eligibleAffixCount,
          ).toBeCloseTo(1 / eligibleTiers.length, 1);
        }
      }
    }

    for (const enemyType of [
      "swarmer",
      "tank",
      "splitter",
      "conductor",
      "phaser",
      "bastion",
    ] as const) {
      expect(getSeededChestDropRate(enemyType)).toBeCloseTo(
        RUN_PROGRESSION_CONFIG.enemyRewards[enemyType].chestDropChance,
        2,
      );
    }
  });
});

function simulateSpawnRewardCadence(seed: number) {
  const random = createSeededRandom(seed);
  const spawner = new EnemySpawner(undefined, random);
  const pickups = new RewardPickupSystem(random);
  const progression = new RunProgressionState();
  const snapshots = {} as Record<
    "early" | "mid" | "late",
    {
      readonly level: number;
      readonly defeated: number;
      readonly totalXp: number;
    }
  >;
  const milestones = [
    { name: "early", timeMs: 60_000 },
    { name: "mid", timeMs: 300_000 },
    { name: "late", timeMs: 540_000 },
  ] as const;
  let defeated = 0;
  let chestDrops = 0;
  let elapsedMs = 0;

  while (elapsedMs < milestones[milestones.length - 1].timeMs) {
    const spawned = spawner.update(
      100,
      "running",
      800,
      600,
      { activeEliteCount: 0, totalEnemyCount: 0 },
    );
    for (const enemy of spawned) {
      const reward = enemy.type === "splitter-fragment"
        ? null
        : pickups.createForRewardEligibility(
            enemy.type === "splitter"
              ? {
                  type: "reward-eligibility",
                  enemyType: "splitter",
                  familyId: enemy.id,
                }
              : {
                  type: "reward-eligibility",
                  enemyType: enemy.type,
                  enemyId: enemy.id,
                },
            { x: enemy.x, y: enemy.y },
          );
      if (!reward) {
        continue;
      }

      defeated += 1;
      const xpPickup = reward.find((pickup) => pickup.kind === "xp");
      if (xpPickup?.kind === "xp") {
        progression.addExperience(xpPickup.amount);
      }
      if (reward.some((pickup) => pickup.kind === "booster-chest")) {
        chestDrops += 1;
      }
    }

    elapsedMs += 100;
    for (const milestone of milestones) {
      if (elapsedMs === milestone.timeMs) {
        snapshots[milestone.name] = {
          level: progression.getSnapshot().level,
          defeated,
          totalXp: progression.getSnapshot().totalXp,
        };
      }
    }
  }

  return { ...snapshots, chestDrops };
}

function getSeededChestDropRate(
  enemyType:
    | "swarmer"
    | "tank"
    | "splitter"
    | "conductor"
    | "phaser"
    | "bastion",
): number {
  const random = createSeededRandom(enemyType.length * 971);
  const pickups = new RewardPickupSystem(random);
  const rolls = 100_000;
  let drops = 0;
  for (let index = 0; index < rolls; index += 1) {
    const event =
      enemyType === "splitter"
        ? {
            type: "reward-eligibility" as const,
            enemyType,
            familyId: `${enemyType}-family-${index}`,
          }
        : {
            type: "reward-eligibility" as const,
            enemyType,
            enemyId: `${enemyType}-${index}`,
          };
    const created = pickups.createForRewardEligibility(event, { x: 0, y: 0 });
    if (created.some((pickup) => pickup.kind === "booster-chest")) {
      drops += 1;
    }
  }
  return drops / rolls;
}

function createSeededRandom(seed: number): RandomSource {
  let state = seed;
  return () => {
    state = (state * 16_807) % 2_147_483_647;
    return (state - 1) / 2_147_483_646;
  };
}
