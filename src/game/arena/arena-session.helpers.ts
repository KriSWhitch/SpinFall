import { RUN_PROGRESSION_CONFIG } from "../config/progression-config";
import { cloneRewardAffixInstances } from "../config/progression-config.helpers";
import { REWARD_RARITIES } from "../config/progression-config.constants";
import { Bastion } from "../entities/bastion";
import { Conductor } from "../entities/conductor";
import type { EnemyState } from "../entities/enemy-state.types";
import { Phaser } from "../entities/phaser";
import type { EnemyBehaviorRenderState } from "./arena-render-state.types";
import type { LoadoutState, WeaponInstance } from "../loadout/loadout.types";

export function isEliteEnemy(enemy: EnemyState): boolean {
  return (
    enemy.type === "conductor" ||
    enemy.type === "phaser" ||
    enemy.type === "bastion"
  );
}

export function getEnemyBehaviorRenderState(
  enemy: EnemyState,
): EnemyBehaviorRenderState {
  if (enemy instanceof Conductor) {
    return {
      kind: "conductor-aura",
      radius: enemy.auraConfig.auraRadius,
    };
  }
  if (enemy instanceof Phaser) {
    return enemy.getRenderBehaviorState();
  }
  if (enemy instanceof Bastion) {
    return enemy.getRenderBehaviorState();
  }
  return { kind: "none" };
}

export function cloneLoadoutState(state: LoadoutState): LoadoutState {
  const cloneWeapon = (weapon: WeaponInstance): WeaponInstance => ({
    ...weapon,
    affixes: cloneRewardAffixInstances(weapon.affixes, {
      category: "weapon",
      type: weapon.type,
      rarity: weapon.rarity,
    }),
    chips: weapon.chips.map((chip) => ({
      ...chip,
      affixes: cloneRewardAffixInstances(chip.affixes, {
        category: "chip",
        type: chip.type,
      }),
    })),
  });
  return {
    stash: state.stash.map((cell) => {
      if (!cell) {
        return null;
      }
      if (cell.kind === "weapon") {
        return { kind: "weapon", weapon: cloneWeapon(cell.weapon) };
      }
      return {
        ...cell,
        affixes: cloneRewardAffixInstances(cell.affixes, {
          category: "chip",
          type: cell.type,
        }),
      };
    }),
    weaponSlots: state.weaponSlots.map((weapon) =>
      weapon ? cloneWeapon(weapon) : null,
    ),
  };
}

export function validateLoadoutShape(state: LoadoutState): void {
  if (state.stash.length !== 10 || state.weaponSlots.length !== 6) {
    throw new RangeError(
      "Loadout state must contain ten stash cells and six weapon slots.",
    );
  }
  for (const weapon of [
    ...state.weaponSlots,
    ...state.stash.flatMap((cell) =>
      cell?.kind === "weapon" ? [cell.weapon] : [],
    ),
  ]) {
    if (
      weapon &&
      (!Number.isSafeInteger(weapon.level) ||
        weapon.level < 1 ||
        weapon.level > RUN_PROGRESSION_CONFIG.caps.maxWeaponLevel ||
        !REWARD_RARITIES.includes(weapon.rarity))
    ) {
      throw new RangeError("Loadout contains invalid weapon progression data.");
    }
  }
}
