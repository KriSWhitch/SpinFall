import type { AttackLaunchPoint } from "./weapon-attack-launch.types";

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
