import { STARTER_GATLING_CONFIG } from "@/game/config/game-config";
import type {
  ArenaRenderState,
  WeaponSector,
  WeaponSlotRenderState,
} from "@/game/arena/arena-render-state.types";

export const PREVIEW_SECTORS: readonly WeaponSector[] = [
  {
    slotIndex: 0,
    range: STARTER_GATLING_CONFIG.range,
    angleDeg: STARTER_GATLING_CONFIG.sectorAngleDeg,
  },
];

export const PREVIEW_WEAPON_SLOTS: readonly WeaponSlotRenderState[] = [
  {
    weaponType: "gatling",
    slotIndex: 0,
    rarity: "common",
    level: 1,
    activeMilestones: [],
    activeAffixes: [],
    damage: STARTER_GATLING_CONFIG.damage,
    maxTargets: STARTER_GATLING_CONFIG.maxTargets,
    cooldownMs: STARTER_GATLING_CONFIG.attackIntervalMs,
    range: STARTER_GATLING_CONFIG.range,
    sectorAngleDeg: STARTER_GATLING_CONFIG.sectorAngleDeg,
  },
];

export const PREVIEW_FRAME: ArenaRenderState = {
  turretAngleDeg: 0,
  sectors: PREVIEW_SECTORS,
  weaponSlots: PREVIEW_WEAPON_SLOTS,
  weaponAttackEffects: [],
  enemies: [],
  rewardPickups: [],
};
