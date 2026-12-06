import type { WeaponType } from "../config/game-config.types";

export type AttackingWeaponType = Exclude<WeaponType, "amplifier">;

export interface AttackLaunchPoint {
  readonly x: number;
  readonly y: number;
}

export interface AttackLaunchBase {
  readonly origin: AttackLaunchPoint;
  readonly damage: number;
  readonly range: number;
  readonly speedPxPerSecond: number;
}

export type WeaponAttackLaunch =
  | (AttackLaunchBase & {
      readonly weaponType: "gatling";
      readonly targetId: string;
      readonly direction: AttackLaunchPoint;
      readonly additionalTargets?: readonly {
        readonly targetId: string;
        readonly direction: AttackLaunchPoint;
      }[];
    })
  | (AttackLaunchBase & {
      readonly weaponType: "scatter";
      readonly pellets: readonly AttackLaunchPoint[];
    })
  | (AttackLaunchBase & {
      readonly weaponType: "railgun";
      readonly targetId: string;
      readonly direction: AttackLaunchPoint;
      readonly maxHits: number;
      readonly damageRetention: number;
    })
  | (AttackLaunchBase & {
      readonly weaponType: "tesla";
      readonly targetId: string;
      readonly targetPosition: AttackLaunchPoint;
      readonly direction: AttackLaunchPoint;
      readonly maxJumps: number;
      readonly jumpDistance: number;
      readonly damageRetention: number;
    });
