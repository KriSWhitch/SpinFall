import type { EnemyType, WeaponType } from "../config/game-config.types";
import type { RewardAffixInstance, RewardRarity, WeaponMilestoneEffect } from "../config/progression-config.types";

export interface WeaponSector {
  slotIndex: number;
  range: number;
  angleDeg: number;
}

export interface WeaponSlotProgressionReadout {
  readonly rarity: RewardRarity;
  readonly level: number;
  readonly activeMilestones: readonly WeaponMilestoneEffect[];
  readonly activeAffixes: readonly ActiveAffixReadout[];
}

export interface ActiveAffixReadout {
  readonly affix: RewardAffixInstance;
  readonly source: "weapon" | "chip";
  readonly count: number;
}

export interface ArenaWeaponSectorPreview {
  readonly sector: WeaponSector;
  readonly weaponSlot: WeaponSlotRenderState;
}

export interface WeaponAttackPoint {
  readonly x: number;
  readonly y: number;
}

export interface WeaponAttackRenderState {
  readonly weaponType: Exclude<WeaponType, "amplifier">;
  readonly slotIndex: number;
  readonly source: WeaponAttackPoint;
  readonly pathPoints: readonly WeaponAttackPoint[];
  readonly elapsedMs: number;
  readonly durationMs: number;
}

export type WeaponSlotRenderState =
  | (WeaponSlotProgressionReadout & {
      weaponType: "gatling";
      slotIndex: number;
      damage: number;
      maxTargets: number;
      cooldownMs: number;
      range: number;
      sectorAngleDeg: number;
    })
  | (WeaponSlotProgressionReadout & {
      weaponType: "scatter";
      slotIndex: number;
      damage: number;
      pelletCount: number;
      cooldownMs: number;
      range: number;
      sectorAngleDeg: number;
    })
  | (WeaponSlotProgressionReadout & {
      weaponType: "railgun";
      slotIndex: number;
      damage: number;
      maxHits: number;
      cooldownMs: number;
      range: number;
      sectorAngleDeg: number;
    })
  | (WeaponSlotProgressionReadout & {
      weaponType: "tesla";
      slotIndex: number;
      damage: number;
      maxJumps: number;
      cooldownMs: number;
      range: number;
      sectorAngleDeg: number;
    })
  | (WeaponSlotProgressionReadout & {
      weaponType: "amplifier";
      slotIndex: number;
      damageBonus: number;
      attackSpeedBonus: number;
    });

export type EnemyBehaviorRenderState =
  | { kind: "none" }
  | { kind: "conductor-aura"; radius: number }
  | {
      kind: "phaser-warning";
      directionDeg: number;
      sectorAngleDeg: number;
      maxDisplacementPx: number;
    }
  | { kind: "bastion-shield"; active: boolean; radius: number };

export interface ArenaEnemyRenderState {
  type: EnemyType;
  x: number;
  y: number;
  radius: number;
  health: number;
  maxHealth: number;
  behavior: EnemyBehaviorRenderState;
}

export type ArenaRewardPickupRenderState =
  | {
      readonly id: string;
      readonly kind: "xp";
      readonly amount: number;
      readonly x: number;
      readonly y: number;
    }
  | {
      readonly id: string;
      readonly kind: "booster-chest";
      readonly x: number;
      readonly y: number;
    };

export interface ArenaRenderState {
  turretAngleDeg: number;
  sectors: readonly WeaponSector[];
  weaponSlots: readonly WeaponSlotRenderState[];
  weaponAttackEffects: readonly WeaponAttackRenderState[];
  enemies: readonly ArenaEnemyRenderState[];
  rewardPickups: readonly ArenaRewardPickupRenderState[];
  eclipse?: ArenaEclipseRenderState | null;
}

export interface ArenaEclipseRenderState {
  readonly visibilityRadius: number;
  readonly boss: {
    readonly x: number;
    readonly y: number;
    readonly radius: number;
    readonly breachProgress: number;
    readonly breachRemainingMs: number;
  };
  readonly obelisks: readonly {
    readonly id: string;
    readonly x: number;
    readonly y: number;
    readonly radius: number;
    readonly health: number;
    readonly maxHealth: number;
  }[];
}

export interface ArenaRenderOptions {
  width: number;
  height: number;
  turretAngleDeg: number;
  sectors: readonly WeaponSector[];
  weaponSlots: readonly WeaponSlotRenderState[];
  weaponAttackEffects?: readonly WeaponAttackRenderState[];
  enemies?: readonly ArenaEnemyRenderState[];
  rewardPickups?: readonly ArenaRewardPickupRenderState[];
  eclipse?: ArenaEclipseRenderState | null;
  highlightedSlotIndex?: number | null;
  draggedSlotIndex?: number | null;
}
