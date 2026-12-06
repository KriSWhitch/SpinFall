import type { AttackPoint, MovingAttackState } from "./attack-motion.types";

interface ActiveAttackBase {
  readonly id: string;
  readonly slotIndex: number;
  readonly source: AttackPoint;
  readonly endpoint: AttackPoint;
  readonly initialRange: number;
  readonly motion: MovingAttackState;
}

export type ActiveProjectile = ActiveAttackBase & {
  readonly kind: "projectile";
  readonly weaponType: "gatling" | "scatter";
  readonly damage: number;
};

export type ActiveRailgunBeam = ActiveAttackBase & {
  readonly kind: "railgun";
  readonly weaponType: "railgun";
  readonly damage: number;
  readonly maxHits: number;
  readonly damageRetention: number;
  readonly hitTargetIds: readonly string[];
  readonly hitsApplied: number;
};

export type ActiveTeslaLink = ActiveAttackBase & {
  readonly kind: "tesla";
  readonly weaponType: "tesla";
  readonly targetId: string;
  readonly damage: number;
  readonly damageRetention: number;
  readonly jumpDistance: number;
  readonly jumpsRemaining: number;
  readonly hitTargetIds: readonly string[];
};

export type ActiveWeaponAttack =
  | ActiveProjectile
  | ActiveRailgunBeam
  | ActiveTeslaLink;
