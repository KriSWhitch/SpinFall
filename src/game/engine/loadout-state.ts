import {
  TEST_ARENA_WEAPON_SLOTS,
  WEAPON_CHIP_CONFIGS,
  WEAPON_CONFIGS,
  type WeaponChipType,
  type WeaponType,
  type WeaponConfig,
  type WeaponDefinition,
} from "../config/game-config";
import { sampleRandomValue, type RandomSource } from "./random-source";
import {
  cloneRewardAffixInstances,
  getActiveWeaponMilestones,
  REWARD_RARITIES,
  RUN_PROGRESSION_CONFIG,
  type RewardAffixInstance,
  type RewardRarity,
  type WeaponMilestoneEffect,
} from "../config/progression-config";
import { TURRET_SLOT_COUNT } from "./turret-angles";
import { rollRewardAffixes } from "./reward-affix-selection";

export const LOADOUT_STASH_CAPACITY = 10;
export const TEST_ARENA_CHIP_STACK_SIZE = 2;

export interface AttachedChipStack {
  readonly type: WeaponChipType;
  readonly count: number;
  readonly affixes: readonly RewardAffixInstance[];
}

export interface WeaponInstance {
  readonly id: string;
  readonly type: WeaponType;
  readonly rarity: RewardRarity;
  readonly level: number;
  readonly affixes: readonly RewardAffixInstance[];
  readonly chips: readonly AttachedChipStack[];
}

export interface WeaponInstanceProgression {
  readonly rarity?: RewardRarity;
  readonly level?: number;
  readonly affixes?: readonly RewardAffixInstance[];
}

export type StashCell =
  | { readonly kind: "weapon"; readonly weapon: WeaponInstance }
  | {
      readonly kind: "chip";
      readonly type: WeaponChipType;
      readonly count: number;
      readonly affixes: readonly RewardAffixInstance[];
    }
  | null;

export interface LoadoutState {
  readonly stash: readonly StashCell[];
  readonly weaponSlots: readonly (WeaponInstance | null)[];
}

export type WeaponLocation =
  | { readonly kind: "stash"; readonly index: number }
  | { readonly kind: "slot"; readonly index: number };

export type LoadoutMode = "normal" | "test";

export type LoadoutOperationFailure =
  | "run-not-stopped"
  | "cancelled"
  | "empty-source"
  | "source-not-weapon"
  | "source-not-chip"
  | "source-not-attacking-weapon"
  | "destination-cannot-store-weapon"
  | "same-source"
  | "incompatible-weapons"
  | "invalid-reward"
  | "invalid-reward-target"
  | "invalid-reforge-type"
  | "stale-operation"
  | "duplicate-weapon-id";

export type LoadoutOperationResult =
  | { readonly ok: true; readonly state: LoadoutState }
  | {
      readonly ok: false;
      readonly state: LoadoutState;
      readonly reason: LoadoutOperationFailure;
    };

export interface ReforgeOffer {
  readonly firstLocation: WeaponLocation;
  readonly secondLocation: WeaponLocation;
  readonly firstWeapon: WeaponInstance;
  readonly secondWeapon: WeaponInstance;
  readonly options: readonly WeaponType[];
  readonly optionAffixes: readonly {
    readonly type: WeaponType;
    readonly affixes: readonly RewardAffixInstance[];
  }[];
}

export type ReforgeOfferResult =
  | { readonly ok: true; readonly offer: ReforgeOffer }
  | {
      readonly ok: false;
      readonly state: LoadoutState;
      readonly reason: LoadoutOperationFailure;
    };

const REFORGE_WEAPON_TYPES = [
  "gatling",
  "scatter",
  "railgun",
  "tesla",
  "amplifier",
] satisfies readonly WeaponType[];

export function createWeaponInstance(
  type: WeaponType,
  id: string,
  progression: WeaponInstanceProgression = {},
): WeaponInstance {
  if (id.trim().length === 0) {
    throw new RangeError("Weapon instance id must not be empty.");
  }
  const rarity = progression.rarity ?? "common";
  const level = progression.level ?? 1;
  if (!REWARD_RARITIES.includes(rarity)) {
    throw new RangeError("Weapon rarity is invalid.");
  }
  if (
    !Number.isSafeInteger(level) ||
    level < 1 ||
    level > RUN_PROGRESSION_CONFIG.caps.maxWeaponLevel
  ) {
    throw new RangeError("Weapon level is outside its configured limits.");
  }
  return {
    id,
    type,
    rarity,
    level,
    affixes: cloneRewardAffixInstances(progression.affixes ?? [], {
      category: "weapon",
      type,
      rarity,
    }),
    chips: [],
  };
}

export function createInitialLoadout(mode: LoadoutMode): LoadoutState {
  const stash = Array.from(
    { length: LOADOUT_STASH_CAPACITY },
    (): StashCell => null,
  );
  const weaponSlots = Array.from(
    { length: TURRET_SLOT_COUNT },
    (): WeaponInstance | null => null,
  );

  if (mode === "normal") {
    weaponSlots[0] = createWeaponInstance("gatling", "starter-gatling");
    return { stash, weaponSlots };
  }

  if (mode !== "test") {
    throw new RangeError(`Unsupported loadout mode: ${mode}`);
  }

  for (const [slotIndex, definition] of TEST_ARENA_WEAPON_SLOTS.entries()) {
    if (definition) {
      weaponSlots[slotIndex] = createWeaponInstance(
        definition.type,
        `test-${slotIndex}-${definition.type}`,
      );
    }
  }

  stash[0] = {
    kind: "chip",
    type: "damage",
    count: TEST_ARENA_CHIP_STACK_SIZE,
    affixes: [],
  };
  stash[1] = {
    kind: "chip",
    type: "attack-speed",
    count: TEST_ARENA_CHIP_STACK_SIZE,
    affixes: [],
  };

  return { stash, weaponSlots };
}

export function createFullStashRewardTestLoadout(): LoadoutState {
  const initialLoadout = createInitialLoadout("test");
  const stash = [...initialLoadout.stash];
  const weaponSlots = initialLoadout.weaponSlots.map((weapon) =>
    weapon?.type === "tesla" ? null : weapon,
  );
  const additionalItems: readonly StashCell[] = [
    {
      kind: "weapon",
      weapon: createWeaponInstance("gatling", "reward-test-gatling"),
    },
    {
      kind: "weapon",
      weapon: createWeaponInstance("scatter", "reward-test-scatter"),
    },
    {
      kind: "weapon",
      weapon: createWeaponInstance("railgun", "reward-test-railgun"),
    },
    {
      kind: "weapon",
      weapon: createWeaponInstance("tesla", "reward-test-tesla"),
    },
    {
      kind: "weapon",
      weapon: createWeaponInstance("amplifier", "reward-test-amplifier"),
    },
    { kind: "chip", type: "damage", count: 1, affixes: [] },
    { kind: "chip", type: "attack-speed", count: 1, affixes: [] },
    {
      kind: "weapon",
      weapon: createWeaponInstance("gatling", "reward-test-spare-gatling"),
    },
  ];

  for (const [index, item] of additionalItems.entries()) {
    stash[index + 2] = item;
  }

  return { stash, weaponSlots };
}

export function createUpgradedEventTestLoadout(): LoadoutState {
  const initialLoadout = createInitialLoadout("test");
  return {
    ...initialLoadout,
    weaponSlots: initialLoadout.weaponSlots.map((weapon, slotIndex) =>
      weapon
        ? createWeaponInstance(
            weapon.type,
            `event-test-${slotIndex}-${weapon.type}`,
            { rarity: "epic", level: 4 },
          )
        : null,
    ),
  };
}

export function createEclipseEventTestLoadout(): LoadoutState {
  return createTimedEventTestLoadout({
    attackingRarity: "rare",
    attackingLevel: 3,
    amplifierRarity: "rare",
    amplifierLevel: 2,
    chipStackCount: 2,
    gatlingRarity: "epic",
    gatlingLevel: 4,
  });
}

export function createFinalAssaultTestLoadout(): LoadoutState {
  return createTimedEventTestLoadout({
    attackingRarity: "epic",
    attackingLevel: 5,
    amplifierRarity: "epic",
    amplifierLevel: 4,
    chipStackCount: 2,
    gatlingRarity: "epic",
    gatlingLevel: 5,
  });
}

function createTimedEventTestLoadout(profile: {
  readonly attackingRarity: RewardRarity;
  readonly attackingLevel: number;
  readonly amplifierRarity: RewardRarity;
  readonly amplifierLevel: number;
  readonly chipStackCount: number;
  readonly gatlingRarity: RewardRarity;
  readonly gatlingLevel: number;
}): LoadoutState {
  const initialLoadout = createInitialLoadout("test");
  return {
    ...initialLoadout,
    stash: initialLoadout.stash.map(() => null),
    weaponSlots: initialLoadout.weaponSlots.map((weapon) => {
      if (!weapon) {
        return null;
      }

      const isAmplifier = weapon.type === "amplifier";
      const isGatling = weapon.type === "gatling";
      const upgradedWeapon = createWeaponInstance(
        weapon.type,
        `timed-test-${weapon.type}`,
        {
          rarity: isGatling
            ? profile.gatlingRarity
            : isAmplifier
              ? profile.amplifierRarity
              : profile.attackingRarity,
          level: isGatling
            ? profile.gatlingLevel
            : isAmplifier
              ? profile.amplifierLevel
              : profile.attackingLevel,
        },
      );
      if (isAmplifier) {
        return upgradedWeapon;
      }

      const chipType: WeaponChipType =
        weapon.type === "gatling" || weapon.type === "tesla"
          ? "attack-speed"
          : "damage";
      return {
        ...upgradedWeapon,
        chips: [{
          type: chipType,
          count: profile.chipStackCount,
          affixes: [],
        }],
      };
    }),
  };
}

export function moveStashItem(
  state: LoadoutState,
  sourceIndex: number,
  destinationIndex: number,
): LoadoutOperationResult {
  assertStashIndex(sourceIndex);
  assertStashIndex(destinationIndex);
  if (sourceIndex === destinationIndex) {
    return { ok: true, state };
  }

  const source = state.stash[sourceIndex];
  if (!source) {
    return { ok: false, state, reason: "empty-source" };
  }

  const destination = state.stash[destinationIndex];
  const nextStash = [...state.stash];
  if (
    source.kind === "chip" &&
    destination?.kind === "chip" &&
    source.type === destination.type &&
    areAffixSetsEqual(source.affixes, destination.affixes)
  ) {
    nextStash[sourceIndex] = null;
    nextStash[destinationIndex] = {
      ...destination,
      count: destination.count + source.count,
    };
  } else {
    nextStash[sourceIndex] = destination;
    nextStash[destinationIndex] = source;
  }

  return { ok: true, state: { ...state, stash: nextStash } };
}

export function moveStashWeaponToSlot(
  state: LoadoutState,
  stashIndex: number,
  slotIndex: number,
): LoadoutOperationResult {
  assertStashIndex(stashIndex);
  assertSlotIndex(slotIndex);
  const cell = state.stash[stashIndex];
  if (!cell) {
    return { ok: false, state, reason: "empty-source" };
  }
  if (cell.kind !== "weapon") {
    return { ok: false, state, reason: "source-not-weapon" };
  }

  const nextStash = [...state.stash];
  const nextSlots = [...state.weaponSlots];
  const replacedWeapon = nextSlots[slotIndex];
  nextStash[stashIndex] = replacedWeapon
    ? { kind: "weapon", weapon: replacedWeapon }
    : null;
  nextSlots[slotIndex] = cell.weapon;
  return {
    ok: true,
    state: { ...state, stash: nextStash, weaponSlots: nextSlots },
  };
}

export function moveSlotWeaponToStash(
  state: LoadoutState,
  slotIndex: number,
  stashIndex: number,
): LoadoutOperationResult {
  assertSlotIndex(slotIndex);
  assertStashIndex(stashIndex);
  const weapon = state.weaponSlots[slotIndex];
  if (!weapon) {
    return { ok: false, state, reason: "empty-source" };
  }

  const destination = state.stash[stashIndex];
  if (destination && destination.kind !== "weapon") {
    return {
      ok: false,
      state,
      reason: "destination-cannot-store-weapon",
    };
  }

  const nextStash = [...state.stash];
  const nextSlots = [...state.weaponSlots];
  nextStash[stashIndex] = { kind: "weapon", weapon };
  nextSlots[slotIndex] =
    destination?.kind === "weapon" ? destination.weapon : null;
  return {
    ok: true,
    state: { ...state, stash: nextStash, weaponSlots: nextSlots },
  };
}

export function swapWeaponSlots(
  state: LoadoutState,
  sourceIndex: number,
  destinationIndex: number,
): LoadoutOperationResult {
  assertSlotIndex(sourceIndex);
  assertSlotIndex(destinationIndex);
  const source = state.weaponSlots[sourceIndex];
  if (!source) {
    return { ok: false, state, reason: "empty-source" };
  }
  if (sourceIndex === destinationIndex) {
    return { ok: true, state };
  }

  const nextSlots = [...state.weaponSlots];
  nextSlots[sourceIndex] = nextSlots[destinationIndex];
  nextSlots[destinationIndex] = source;
  return { ok: true, state: { ...state, weaponSlots: nextSlots } };
}

export function applyChipToWeapon(
  state: LoadoutState,
  stashIndex: number,
  slotIndex: number,
): LoadoutOperationResult {
  assertStashIndex(stashIndex);
  assertSlotIndex(slotIndex);
  const cell = state.stash[stashIndex];
  if (!cell) {
    return { ok: false, state, reason: "empty-source" };
  }
  if (cell.kind !== "chip") {
    return { ok: false, state, reason: "source-not-chip" };
  }

  const weapon = state.weaponSlots[slotIndex];
  if (!weapon || weapon.type === "amplifier") {
    return {
      ok: false,
      state,
      reason: "source-not-attacking-weapon",
    };
  }

  const nextStash = [...state.stash];
  const nextSlots = [...state.weaponSlots];
  nextStash[stashIndex] =
    cell.count === 1 ? null : { ...cell, count: cell.count - 1 };
  nextSlots[slotIndex] = {
    ...weapon,
    chips: addChipStack(weapon.chips, cell.type, cell.affixes),
  };
  return {
    ok: true,
    state: { ...state, stash: nextStash, weaponSlots: nextSlots },
  };
}

export function applyChipRewardToWeapon(
  state: LoadoutState,
  chipType: WeaponChipType,
  slotIndex: number,
  affixes: readonly RewardAffixInstance[] = [],
): LoadoutOperationResult {
  assertSlotIndex(slotIndex);
  if (!Object.hasOwn(WEAPON_CHIP_CONFIGS, chipType)) {
    return { ok: false, state, reason: "invalid-reward" };
  }

  const weapon = state.weaponSlots[slotIndex];
  if (!weapon || weapon.type === "amplifier") {
    return {
      ok: false,
      state,
      reason: "source-not-attacking-weapon",
    };
  }

  return {
    ok: true,
    state: replaceWeaponAt(state, { kind: "slot", index: slotIndex }, {
      ...weapon,
      chips: addChipStack(weapon.chips, chipType, affixes),
    }),
  };
}

export function applyWeaponRewardToSlot(
  state: LoadoutState,
  reward: Pick<WeaponInstance, "type" | "rarity" | "level"> &
    Partial<Pick<WeaponInstance, "affixes">>,
  slotIndex: number,
): LoadoutOperationResult {
  assertSlotIndex(slotIndex);
  const rewardAffixes = getValidWeaponAffixes(reward);
  if (!rewardAffixes) {
    return { ok: false, state, reason: "invalid-reward" };
  }

  const target = state.weaponSlots[slotIndex];
  if (!target || target.type !== reward.type) {
    return { ok: false, state, reason: "invalid-reward-target" };
  }

  return {
    ok: true,
    state: replaceWeaponAt(
      state,
      { kind: "slot", index: slotIndex },
      mergeWeaponProgression(target, { ...reward, affixes: rewardAffixes }),
    ),
  };
}

export function fuseDuplicateWeapons(
  state: LoadoutState,
  retainedLocation: WeaponLocation,
  consumedLocation: WeaponLocation,
): LoadoutOperationResult {
  if (sameWeaponLocation(retainedLocation, consumedLocation)) {
    return { ok: false, state, reason: "same-source" };
  }

  const retained = getWeaponAt(state, retainedLocation);
  if (!retained.ok) {
    return { ok: false, state, reason: retained.reason };
  }
  const consumed = getWeaponAt(state, consumedLocation);
  if (!consumed.ok) {
    return { ok: false, state, reason: consumed.reason };
  }
  if (retained.weapon.type !== consumed.weapon.type) {
    return { ok: false, state, reason: "incompatible-weapons" };
  }

  const fusedWeapon = mergeWeaponProgression(retained.weapon, consumed.weapon);
  const withRetainedWeapon = replaceWeaponAt(
    state,
    retainedLocation,
    fusedWeapon,
  );
  return {
    ok: true,
    state: replaceWeaponAt(withRetainedWeapon, consumedLocation, null),
  };
}

export function createReforgeOffer(
  state: LoadoutState,
  firstLocation: WeaponLocation,
  secondLocation: WeaponLocation,
  random: RandomSource,
): ReforgeOfferResult {
  if (sameWeaponLocation(firstLocation, secondLocation)) {
    return { ok: false, state, reason: "same-source" };
  }

  const first = getWeaponAt(state, firstLocation);
  if (!first.ok) {
    return { ok: false, state, reason: first.reason };
  }
  const second = getWeaponAt(state, secondLocation);
  if (!second.ok) {
    return { ok: false, state, reason: second.reason };
  }
  if (first.weapon.type !== second.weapon.type) {
    return { ok: false, state, reason: "incompatible-weapons" };
  }

  const options = createReforgeWeaponOptions(first.weapon.type, random);
  const rarity = higherRarity(first.weapon.rarity, second.weapon.rarity);
  return {
    ok: true,
    offer: {
      firstLocation,
      secondLocation,
      firstWeapon: first.weapon,
      secondWeapon: second.weapon,
      options,
      optionAffixes: options.map((type) => ({
        type,
        affixes: rollRewardAffixes(
          { category: "weapon", type, rarity },
          rarity,
          random,
        ),
      })),
    },
  };
}

export function commitReforge(
  state: LoadoutState,
  offer: ReforgeOffer,
  selectedType: WeaponType | null,
  weaponId: string,
): LoadoutOperationResult {
  if (selectedType === null) {
    return { ok: false, state, reason: "cancelled" };
  }
  if (!offer.options.includes(selectedType)) {
    return { ok: false, state, reason: "invalid-reforge-type" };
  }

  const first = getWeaponAt(state, offer.firstLocation);
  const second = getWeaponAt(state, offer.secondLocation);
  if (
    !first.ok ||
    !second.ok ||
    !isSameWeaponSnapshot(first.weapon, offer.firstWeapon) ||
    !isSameWeaponSnapshot(second.weapon, offer.secondWeapon)
  ) {
    return { ok: false, state, reason: "stale-operation" };
  }

  if (hasWeaponId(state, weaponId)) {
    return { ok: false, state, reason: "duplicate-weapon-id" };
  }

  const affixSet = offer.optionAffixes.find(
    (option) => option.type === selectedType,
  );
  if (!affixSet) {
    return { ok: false, state, reason: "invalid-reforge-type" };
  }
  const rarity = higherRarity(first.weapon.rarity, second.weapon.rarity);
  let affixes: readonly RewardAffixInstance[];
  try {
    affixes = cloneRewardAffixInstances(affixSet.affixes, {
      category: "weapon",
      type: selectedType,
      rarity,
    });
  } catch (error) {
    if (error instanceof RangeError) {
      return { ok: false, state, reason: "invalid-reforge-type" };
    }
    throw error;
  }

  const result = createWeaponInstance(selectedType, weaponId, {
    rarity,
    level: Math.min(
      first.weapon.level + second.weapon.level,
      RUN_PROGRESSION_CONFIG.caps.maxWeaponLevel,
    ),
    affixes,
  });
  const withResult = replaceWeaponAt(state, offer.firstLocation, result);
  return {
    ok: true,
    state: replaceWeaponAt(withResult, offer.secondLocation, null),
  };
}

export interface WeaponChipBonuses {
  readonly damageBonus: number;
  readonly attackSpeedBonus: number;
  readonly rangeBonus: number;
}

export function getWeaponChipBonuses(
  chips: readonly AttachedChipStack[],
): WeaponChipBonuses {
  let damageBonus = 0;
  let attackSpeedBonus = 0;
  let rangeBonus = 0;
  for (const chip of chips) {
    if (!Number.isInteger(chip.count) || chip.count <= 0) {
      throw new RangeError("Attached chip counts must be positive integers.");
    }

    const affixBonuses = getNumericAffixBonuses(
      cloneRewardAffixInstances(chip.affixes, {
        category: "chip",
        type: chip.type,
      }),
    );
    switch (chip.type) {
      case "damage":
        damageBonus +=
          (WEAPON_CHIP_CONFIGS.damage.damageBonus +
            affixBonuses.damageBonus) *
          chip.count;
        break;
      case "attack-speed":
        attackSpeedBonus +=
          (WEAPON_CHIP_CONFIGS["attack-speed"].attackSpeedBonus +
            affixBonuses.attackSpeedBonus) *
          chip.count;
        break;
    }
    rangeBonus += affixBonuses.rangeBonus * chip.count;
  }
  return { damageBonus, attackSpeedBonus, rangeBonus };
}

export function getEffectiveWeaponDefinition(
  weapon: WeaponInstance,
  baseDefinition: WeaponDefinition = getBaseWeaponDefinition(weapon.type),
): WeaponDefinition {
  if (baseDefinition.type !== weapon.type) {
    throw new RangeError("Weapon instance and base definition types differ.");
  }
  const rarity = RUN_PROGRESSION_CONFIG.rarityProfiles[weapon.rarity];
  const progression = RUN_PROGRESSION_CONFIG.weaponProgression[weapon.type];
  const levelOffset = weapon.level - 1;
  const weaponAffixes = cloneRewardAffixInstances(weapon.affixes, {
    category: "weapon",
    type: weapon.type,
    rarity: weapon.rarity,
  });
  const weaponAffixBonuses = getNumericAffixBonuses(weaponAffixes);

  if (baseDefinition.type === "amplifier") {
    if (weapon.chips.length > 0) {
      throw new RangeError("Amplifiers cannot equip direct attack chips.");
    }
    const levelDamageMultiplier =
      1 + levelOffset * progression.damageBonusPerLevel;
    const levelAttackSpeedMultiplier =
      1 + levelOffset * progression.attackSpeedBonusPerLevel;
    const milestones = getActiveWeaponMilestones(weapon.type, weapon.rarity);
    const damageMilestoneBonus = sumMilestoneAmounts(
      milestones,
      "amplifier-damage-bonus",
    );
    const attackSpeedMilestoneBonus = sumMilestoneAmounts(
      milestones,
      "amplifier-attack-speed-bonus",
    );
    return {
      type: "amplifier",
      config: {
        damageBonus: Math.min(
          baseDefinition.config.damageBonus *
            rarity.amplifierMultiplier *
            levelDamageMultiplier +
            damageMilestoneBonus +
            sumAffixAmounts(weaponAffixes, "amplifier-damage-bonus"),
          RUN_PROGRESSION_CONFIG.caps.maxAmplifierBonus,
        ),
        attackSpeedBonus: Math.min(
          baseDefinition.config.attackSpeedBonus *
            rarity.amplifierMultiplier *
            levelAttackSpeedMultiplier +
            attackSpeedMilestoneBonus +
            sumAffixAmounts(
              weaponAffixes,
              "amplifier-attack-speed-bonus",
            ),
          RUN_PROGRESSION_CONFIG.caps.maxAmplifierBonus,
        ),
      },
    };
  }

  const bonuses = getWeaponChipBonuses(weapon.chips);
  switch (baseDefinition.type) {
    case "gatling": {
      const config = applyChipBonuses(
        applyWeaponAffixBonuses(
          applyWeaponProgression(
            baseDefinition.config,
            rarity,
            progression,
            levelOffset,
          ),
          baseDefinition.config,
          weaponAffixBonuses,
        ),
        baseDefinition.config,
        bonuses,
      );
      const maxTargets = Math.min(
        baseDefinition.config.maxTargets +
          sumMilestoneAmounts(
            getActiveWeaponMilestones(weapon.type, weapon.rarity),
            "additional-targets",
          ) + sumAffixAmounts(weaponAffixes, "additional-targets"),
        RUN_PROGRESSION_CONFIG.caps.maxGatlingTargets,
      );
      return {
        type: "gatling",
        config: { ...config, maxTargets },
      };
    }
    case "scatter": {
      const config = applyChipBonuses(
        applyWeaponAffixBonuses(
          applyWeaponProgression(
            baseDefinition.config,
            rarity,
            progression,
            levelOffset,
          ),
          baseDefinition.config,
          weaponAffixBonuses,
        ),
        baseDefinition.config,
        bonuses,
      );
      const pelletCount = Math.min(
        baseDefinition.config.pelletCount +
          sumMilestoneAmounts(
            getActiveWeaponMilestones(weapon.type, weapon.rarity),
            "additional-pellets",
          ) + sumAffixAmounts(weaponAffixes, "additional-pellets"),
        RUN_PROGRESSION_CONFIG.caps.maxScatterPellets,
      );
      return {
        type: "scatter",
        config: { ...config, pelletCount },
      };
    }
    case "railgun": {
      const config = applyChipBonuses(
        applyWeaponAffixBonuses(
          applyWeaponProgression(
            baseDefinition.config,
            rarity,
            progression,
            levelOffset,
          ),
          baseDefinition.config,
          weaponAffixBonuses,
        ),
        baseDefinition.config,
        bonuses,
      );
      const maxHits = Math.min(
        baseDefinition.config.maxHits +
          sumMilestoneAmounts(
            getActiveWeaponMilestones(weapon.type, weapon.rarity),
            "additional-pierces",
          ) + sumAffixAmounts(weaponAffixes, "additional-pierces"),
        RUN_PROGRESSION_CONFIG.caps.maxRailgunHits,
      );
      return {
        type: "railgun",
        config: { ...config, maxHits },
      };
    }
    case "tesla": {
      const config = applyChipBonuses(
        applyWeaponAffixBonuses(
          applyWeaponProgression(
            baseDefinition.config,
            rarity,
            progression,
            levelOffset,
          ),
          baseDefinition.config,
          weaponAffixBonuses,
        ),
        baseDefinition.config,
        bonuses,
      );
      const milestones = getActiveWeaponMilestones(weapon.type, weapon.rarity);
      const maxJumps = Math.min(
        baseDefinition.config.maxJumps +
          sumMilestoneAmounts(milestones, "additional-jumps") +
          sumAffixAmounts(weaponAffixes, "additional-jumps"),
        RUN_PROGRESSION_CONFIG.caps.maxTeslaJumps,
      );
      const rangeMultiplier =
        1 +
        sumMilestoneAmounts(milestones, "range-bonus") +
        sumAffixAmounts(weaponAffixes, "range-bonus");
      return {
        type: "tesla",
        config: {
          ...config,
          maxJumps,
          range: Math.min(
            config.range * rangeMultiplier,
            baseDefinition.config.range *
              RUN_PROGRESSION_CONFIG.caps.maxRangeMultiplier,
          ),
        },
      };
    }
  }
}

export function getBaseWeaponDefinition(type: WeaponType): WeaponDefinition {
  switch (type) {
    case "gatling":
      return { type, config: { ...WEAPON_CONFIGS.gatling } };
    case "scatter":
      return { type, config: { ...WEAPON_CONFIGS.scatter } };
    case "railgun":
      return { type, config: { ...WEAPON_CONFIGS.railgun } };
    case "tesla":
      return { type, config: { ...WEAPON_CONFIGS.tesla } };
    case "amplifier":
      return { type, config: { ...WEAPON_CONFIGS.amplifier } };
  }
}

function applyWeaponProgression<T extends WeaponConfig>(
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

function applyWeaponAffixBonuses<T extends WeaponConfig>(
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

function applyChipBonuses<T extends WeaponConfig>(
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

function getNumericAffixBonuses(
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

function sumAffixAmounts(
  affixes: readonly RewardAffixInstance[],
  kind: WeaponMilestoneEffect["kind"],
): number {
  return affixes.reduce(
    (total, affix) =>
      affix.effect.kind === kind ? total + affix.effect.amount : total,
    0,
  );
}

function sumMilestoneAmounts(
  milestones: readonly WeaponMilestoneEffect[],
  kind: WeaponMilestoneEffect["kind"],
): number {
  return milestones.reduce(
    (total, milestone) =>
      milestone.kind === kind ? total + milestone.amount : total,
    0,
  );
}

function addChipStack(
  chips: readonly AttachedChipStack[],
  type: WeaponChipType,
  affixes: readonly RewardAffixInstance[] = [],
): readonly AttachedChipStack[] {
  const copiedAffixes = cloneRewardAffixInstances(affixes, {
    category: "chip",
    type,
  });
  const existingIndex = chips.findIndex(
    (chip) =>
      chip.type === type && areAffixSetsEqual(chip.affixes, copiedAffixes),
  );
  if (existingIndex < 0) {
    return [...chips, { type, count: 1, affixes: copiedAffixes }];
  }
  return chips.map((chip, index) =>
    index === existingIndex ? { ...chip, count: chip.count + 1 } : chip,
  );
}

function areAffixSetsEqual(
  first: readonly RewardAffixInstance[],
  second: readonly RewardAffixInstance[],
): boolean {
  return (
    first.length === second.length &&
    first.every((affix) =>
      second.some(
        (candidate) =>
          candidate.id === affix.id &&
          candidate.group === affix.group &&
          candidate.slot === affix.slot &&
          candidate.category === affix.category &&
          candidate.tier === affix.tier &&
          candidate.effect.kind === affix.effect.kind &&
          candidate.effect.amount === affix.effect.amount,
      ),
    )
  );
}

function isValidWeaponProgression(
  progression: Pick<WeaponInstance, "rarity" | "level">,
): boolean {
  return (
    REWARD_RARITIES.includes(progression.rarity) &&
    Number.isSafeInteger(progression.level) &&
    progression.level >= 1 &&
    progression.level <= RUN_PROGRESSION_CONFIG.caps.maxWeaponLevel
  );
}

function getValidWeaponAffixes(
  reward: Pick<WeaponInstance, "type" | "rarity" | "level"> &
    Partial<Pick<WeaponInstance, "affixes">>,
): readonly RewardAffixInstance[] | null {
  if (!isValidWeaponProgression(reward)) {
    return null;
  }
  try {
    return cloneRewardAffixInstances(reward.affixes ?? [], {
      category: "weapon",
      type: reward.type,
      rarity: reward.rarity,
    });
  } catch (error) {
    if (error instanceof RangeError) {
      return null;
    }
    throw error;
  }
}

function mergeWeaponProgression(
  retained: WeaponInstance,
  consumed: Pick<WeaponInstance, "rarity" | "level"> &
    Partial<Pick<WeaponInstance, "affixes">>,
): WeaponInstance {
  const rarity = higherRarity(retained.rarity, consumed.rarity);
  return {
    ...retained,
    rarity,
    level: Math.min(
      retained.level + consumed.level,
      RUN_PROGRESSION_CONFIG.caps.maxWeaponLevel,
    ),
    affixes: mergeWeaponAffixes(retained, consumed.affixes ?? [], rarity),
  };
}

function mergeWeaponAffixes(
  retained: WeaponInstance,
  consumedAffixes: readonly RewardAffixInstance[],
  rarity: RewardRarity,
): readonly RewardAffixInstance[] {
  const retainedAffixes = cloneRewardAffixInstances(retained.affixes, {
    category: "weapon",
    type: retained.type,
    rarity: retained.rarity,
  });
  const copiedConsumedAffixes = cloneRewardAffixInstances(consumedAffixes, {
    category: "weapon",
    type: retained.type,
  });
  const bestByGroup = new Map<
    string,
    { readonly affix: RewardAffixInstance; readonly retained: boolean }
  >();

  for (const candidate of [
    ...retainedAffixes.map((affix) => ({ affix, retained: true })),
    ...copiedConsumedAffixes.map((affix) => ({ affix, retained: false })),
  ]) {
    const current = bestByGroup.get(candidate.affix.group);
    if (!current || compareAffixCandidates(candidate, current) < 0) {
      bestByGroup.set(candidate.affix.group, candidate);
    }
  }

  const capacity =
    RUN_PROGRESSION_CONFIG.affixes.rarityProfiles.weapon[rarity].maxAffixes;
  const affixes = [...bestByGroup.values()]
    .sort(compareAffixCandidates)
    .slice(0, capacity)
    .map(({ affix }) => affix);
  return cloneRewardAffixInstances(affixes, {
    category: "weapon",
    type: retained.type,
    rarity,
  });
}

function compareAffixCandidates(
  first: { readonly affix: RewardAffixInstance; readonly retained: boolean },
  second: { readonly affix: RewardAffixInstance; readonly retained: boolean },
): number {
  return (
    second.affix.tier - first.affix.tier ||
    Number(second.retained) - Number(first.retained) ||
    first.affix.id.localeCompare(second.affix.id)
  );
}

function higherRarity(
  first: RewardRarity,
  second: RewardRarity,
): RewardRarity {
  return REWARD_RARITIES.indexOf(first) >= REWARD_RARITIES.indexOf(second)
    ? first
    : second;
}

function createReforgeWeaponOptions(
  sourceType: WeaponType,
  random: RandomSource,
): readonly WeaponType[] {
  const options = REFORGE_WEAPON_TYPES.filter((type) => type !== sourceType);
  for (let index = options.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(
      sampleRandomValue(random) * (index + 1),
    );
    [options[index], options[swapIndex]] = [options[swapIndex]!, options[index]!];
  }
  return options.slice(0, 3);
}

function getWeaponAt(
  state: LoadoutState,
  location: WeaponLocation,
):
  | { readonly ok: true; readonly weapon: WeaponInstance }
  | {
      readonly ok: false;
      readonly reason: "empty-source" | "source-not-weapon";
    } {
  if (location.kind === "stash") {
    assertStashIndex(location.index);
    const cell = state.stash[location.index];
    if (!cell) {
      return { ok: false, reason: "empty-source" };
    }
    return cell.kind === "weapon"
      ? { ok: true, weapon: cell.weapon }
      : { ok: false, reason: "source-not-weapon" };
  }

  assertSlotIndex(location.index);
  const weapon = state.weaponSlots[location.index];
  return weapon
    ? { ok: true, weapon }
    : { ok: false, reason: "empty-source" };
}

function replaceWeaponAt(
  state: LoadoutState,
  location: WeaponLocation,
  weapon: WeaponInstance | null,
): LoadoutState {
  if (location.kind === "stash") {
    const stash = [...state.stash];
    stash[location.index] = weapon ? { kind: "weapon", weapon } : null;
    return { ...state, stash };
  }

  const weaponSlots = [...state.weaponSlots];
  weaponSlots[location.index] = weapon;
  return { ...state, weaponSlots };
}

function sameWeaponLocation(
  first: WeaponLocation,
  second: WeaponLocation,
): boolean {
  return first.kind === second.kind && first.index === second.index;
}

function isSameWeaponSnapshot(
  current: WeaponInstance,
  snapshot: WeaponInstance,
): boolean {
  return (
    current.id === snapshot.id &&
    current.type === snapshot.type &&
    current.rarity === snapshot.rarity &&
    current.level === snapshot.level &&
    areAffixSetsEqual(current.affixes, snapshot.affixes) &&
    current.chips.length === snapshot.chips.length &&
    current.chips.every(
      (chip, index) =>
        chip.type === snapshot.chips[index]?.type &&
        chip.count === snapshot.chips[index]?.count &&
        areAffixSetsEqual(
          chip.affixes,
          snapshot.chips[index]?.affixes ?? [],
        ),
    )
  );
}

function hasWeaponId(state: LoadoutState, id: string): boolean {
  return (
    state.weaponSlots.some((weapon) => weapon?.id === id) ||
    state.stash.some(
      (cell) => cell?.kind === "weapon" && cell.weapon.id === id,
    )
  );
}

function assertStashIndex(index: number): void {
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= LOADOUT_STASH_CAPACITY
  ) {
    throw new RangeError("Stash index is outside the ten-cell quickbar.");
  }
}

function assertSlotIndex(index: number): void {
  if (!Number.isInteger(index) || index < 0 || index >= TURRET_SLOT_COUNT) {
    throw new RangeError("Weapon slot index is outside the six-slot drum.");
  }
}
