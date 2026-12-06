import type { WeaponDefinition } from "../config/game-config.types";
import { cloneRewardAffixInstances, getActiveWeaponMilestones } from "../config/progression-config.helpers";
import {
  applyAmplifierBonuses,
  applyGlobalPerkBonuses,
  capWeaponDefinition,
  getAmplifierBonuses,
} from "../engine/amplifier-bonuses";
import type { AmplifierBonuses } from "../engine/amplifier-bonuses.types";
import { GatlingCombatSystem } from "../engine/gatling-combat";
import { RailgunCombatSystem } from "../engine/railgun-combat";
import { ScatterCombatSystem } from "../engine/scatter-combat";
import { TeslaCombatSystem } from "../engine/tesla-combat";
import {
  getBaseWeaponDefinition as getWeaponTypeDefinition,
  getEffectiveWeaponDefinition,
} from "../loadout/weapon-progression";
import type {
  LoadoutState,
  WeaponInstance,
} from "../loadout/loadout.types";
import type { RunProgressionSnapshot } from "../engine/run-progression-state.types";
import type {
  WeaponSlotRenderState,
} from "./arena-render-state.types";
import type {
  ArenaWeaponSetup,
  ArenaWeaponSystem,
} from "./weapon-setup.types";

export function createEffectiveWeaponSlots(
  weaponInstances: readonly (WeaponInstance | null)[],
  progression: RunProgressionSnapshot,
  definitionOverrides: ReadonlyMap<string, WeaponDefinition>,
): (WeaponDefinition | null)[] {
  const baseSlots = weaponInstances.map((weapon) =>
    weapon
      ? (definitionOverrides.get(weapon.id) ??
        getWeaponTypeDefinition(weapon.type))
      : null,
  );
  const configuredSlots = weaponInstances.map((weapon, slotIndex) => {
    if (!weapon) {
      return null;
    }

    const baseWeapon = baseSlots[slotIndex];
    if (!baseWeapon) {
      throw new RangeError("A weapon is missing its base progression profile.");
    }
    return getEffectiveWeaponDefinition(weapon, baseWeapon);
  });

  return applyAmplifierBonusesToSlots(
    configuredSlots,
    baseSlots,
    progression.globalPerkStacks,
    progression.globalPerkInstances,
  );
}

export function createArenaWeaponSetup(
  loadout: LoadoutState,
  progression: RunProgressionSnapshot,
  definitionOverrides: ReadonlyMap<string, WeaponDefinition>,
): ArenaWeaponSetup {
  const weaponSlots = createEffectiveWeaponSlots(
    loadout.weaponSlots,
    progression,
    definitionOverrides,
  );

  return {
    weaponSlots,
    weaponSystems: createWeaponSystems(weaponSlots),
    weaponSlotReadouts: createWeaponSlotReadouts(
      weaponSlots,
      loadout.weaponSlots,
    ),
    sectors: weaponSlots.flatMap((weapon, slotIndex) =>
      weapon && weapon.type !== "amplifier"
        ? [{
            slotIndex,
            range: weapon.config.range,
            angleDeg: weapon.config.sectorAngleDeg,
          }]
        : [],
    ),
  };
}

export function createWeaponSlotReadouts(
  slots: readonly (WeaponDefinition | null)[],
  weaponInstances: readonly (WeaponInstance | null)[],
): WeaponSlotRenderState[] {
  if (slots.length !== weaponInstances.length) {
    throw new RangeError("Weapon profiles and instances must have equal lengths.");
  }

  return slots.flatMap<WeaponSlotRenderState>(
    (weapon, slotIndex): WeaponSlotRenderState[] => {
      if (!weapon) {
        return [];
      }

      const instance = weaponInstances[slotIndex];
      if (!instance) {
        throw new RangeError(
          "A weapon profile is missing its loadout instance.",
        );
      }
      const progression = {
        rarity: instance.rarity,
        level: instance.level,
        activeMilestones: getActiveWeaponMilestones(
          instance.type,
          instance.rarity,
        ),
        activeAffixes: [
          ...cloneRewardAffixInstances(instance.affixes, {
            category: "weapon",
            type: instance.type,
            rarity: instance.rarity,
          }).map((affix) => ({
            affix,
            source: "weapon" as const,
            count: 1,
          })),
          ...instance.chips.flatMap((chip) =>
            cloneRewardAffixInstances(chip.affixes, {
              category: "chip",
              type: chip.type,
            }).map((affix) => ({
              affix,
              source: "chip" as const,
              count: chip.count,
            })),
          ),
        ],
      };

      if (weapon.type === "amplifier") {
        return [{
          weaponType: weapon.type,
          slotIndex,
          ...progression,
          damageBonus: weapon.config.damageBonus,
          attackSpeedBonus: weapon.config.attackSpeedBonus,
        }];
      }

      const common = {
        slotIndex,
        damage: weapon.config.damage,
        cooldownMs: weapon.config.attackIntervalMs,
        range: weapon.config.range,
        sectorAngleDeg: weapon.config.sectorAngleDeg,
      };

      switch (weapon.type) {
        case "gatling":
          return [{
            weaponType: weapon.type,
            ...common,
            ...progression,
            maxTargets: weapon.config.maxTargets,
          }];
        case "scatter":
          return [{
            weaponType: weapon.type,
            ...common,
            ...progression,
            pelletCount: weapon.config.pelletCount,
          }];
        case "railgun":
          return [{
            weaponType: weapon.type,
            ...common,
            ...progression,
            maxHits: weapon.config.maxHits,
          }];
        case "tesla":
          return [{
            weaponType: weapon.type,
            ...common,
            ...progression,
            maxJumps: weapon.config.maxJumps,
          }];
      }
    },
  );
}

function createWeaponSystems(
  slots: readonly (WeaponDefinition | null)[],
): ArenaWeaponSystem[] {
  const systems: ArenaWeaponSystem[] = [];

  for (const [slotIndex, weapon] of slots.entries()) {
    if (!weapon || weapon.type === "amplifier") {
      continue;
    }

    switch (weapon.type) {
      case "gatling":
        systems.push({
          slotIndex,
          type: weapon.type,
          system: new GatlingCombatSystem(weapon.config),
        });
        break;
      case "scatter":
        systems.push({
          slotIndex,
          type: weapon.type,
          system: new ScatterCombatSystem(weapon.config),
        });
        break;
      case "railgun":
        systems.push({
          slotIndex,
          type: weapon.type,
          system: new RailgunCombatSystem(weapon.config),
        });
        break;
      case "tesla":
        systems.push({
          slotIndex,
          type: weapon.type,
          system: new TeslaCombatSystem(weapon.config),
        });
        break;
    }
  }

  return systems;
}

function applyAmplifierBonusesToSlots(
  slots: readonly (WeaponDefinition | null)[],
  baseSlots: readonly (WeaponDefinition | null)[],
  globalPerkStacks: RunProgressionSnapshot["globalPerkStacks"],
  globalPerkInstances: RunProgressionSnapshot["globalPerkInstances"],
): (WeaponDefinition | null)[] {
  if (baseSlots.length !== slots.length) {
    throw new RangeError(
      "Base and effective weapon slots must have equal length.",
    );
  }

  return slots.map((weapon, slotIndex): WeaponDefinition | null => {
    if (!weapon || weapon.type === "amplifier") {
      if (!weapon) {
        return null;
      }
      const baseWeapon = baseSlots[slotIndex];
      if (!baseWeapon) {
        throw new RangeError(
          "A weapon is missing its base progression profile.",
        );
      }
      return capWeaponDefinition(
        applyGlobalPerkBonuses(
          weapon,
          globalPerkStacks,
          globalPerkInstances,
        ),
        baseWeapon,
      );
    }

    const bonuses: AmplifierBonuses = getAmplifierBonuses(slots, slotIndex);
    const baseWeapon = baseSlots[slotIndex];
    if (!baseWeapon) {
      throw new RangeError(
        "A weapon is missing its base progression profile.",
      );
    }
    switch (weapon.type) {
      case "gatling":
        return capWeaponDefinition(applyGlobalPerkBonuses({
          type: weapon.type,
          config: applyAmplifierBonuses(weapon.config, bonuses),
        }, globalPerkStacks, globalPerkInstances), baseWeapon);
      case "scatter":
        return capWeaponDefinition(applyGlobalPerkBonuses({
          type: weapon.type,
          config: applyAmplifierBonuses(weapon.config, bonuses),
        }, globalPerkStacks, globalPerkInstances), baseWeapon);
      case "railgun":
        return capWeaponDefinition(applyGlobalPerkBonuses({
          type: weapon.type,
          config: applyAmplifierBonuses(weapon.config, bonuses),
        }, globalPerkStacks, globalPerkInstances), baseWeapon);
      case "tesla":
        return capWeaponDefinition(applyGlobalPerkBonuses({
          type: weapon.type,
          config: applyAmplifierBonuses(weapon.config, bonuses),
        }, globalPerkStacks, globalPerkInstances), baseWeapon);
    }
  });
}
