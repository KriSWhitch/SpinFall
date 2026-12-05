import type { WeaponType } from "../config/game-config";

export type AttackingWeaponType = Exclude<WeaponType, "amplifier">;

export interface AttackLaunchPoint {
  readonly x: number;
  readonly y: number;
}

export function getUnitAttackDirection(
  origin: AttackLaunchPoint,
  target: AttackLaunchPoint,
  fallbackAngleDeg: number,
): AttackLaunchPoint {
  if (
    !Number.isFinite(origin.x) ||
    !Number.isFinite(origin.y) ||
    !Number.isFinite(target.x) ||
    !Number.isFinite(target.y) ||
    !Number.isFinite(fallbackAngleDeg)
  ) {
    throw new RangeError("Attack direction inputs must be finite.");
  }

  const deltaX = target.x - origin.x;
  const deltaY = target.y - origin.y;
  const length = Math.hypot(deltaX, deltaY);
  if (length === 0) {
    const angleRad = (fallbackAngleDeg * Math.PI) / 180;
    return { x: Math.cos(angleRad), y: Math.sin(angleRad) };
  }
  return { x: deltaX / length, y: deltaY / length };
}

interface AttackLaunchBase {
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
