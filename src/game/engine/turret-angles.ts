export const TURRET_SLOT_COUNT = 6;
export const TURRET_SLOT_SPACING_DEG = 360 / TURRET_SLOT_COUNT;

export function normalizeAngleDegrees(angleDeg: number): number {
  if (!Number.isFinite(angleDeg)) {
    throw new RangeError("Angle must be finite.");
  }

  return ((angleDeg % 360) + 360) % 360;
}

export function getShortestAngleDifferenceDeg(
  angleDeg: number,
  referenceAngleDeg: number,
): number {
  return normalizeAngleDegrees(
    normalizeAngleDegrees(angleDeg) -
      normalizeAngleDegrees(referenceAngleDeg) +
      180,
  ) - 180;
}

export function getSlotWorldAngleDeg(
  turretAngleDeg: number,
  slotIndex: number,
): number {
  if (
    !Number.isInteger(slotIndex) ||
    slotIndex < 0 ||
    slotIndex >= TURRET_SLOT_COUNT
  ) {
    throw new RangeError(
      `Slot index must be an integer from 0 to ${TURRET_SLOT_COUNT - 1}.`,
    );
  }

  return normalizeAngleDegrees(
    turretAngleDeg + slotIndex * TURRET_SLOT_SPACING_DEG,
  );
}
