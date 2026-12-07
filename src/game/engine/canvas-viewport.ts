import {
  getShortestAngleDifferenceDeg,
  getSlotWorldAngleDeg,
  TURRET_SLOT_COUNT,
} from "./turret-angles";
import {
  REFERENCE_ARENA_SIZE,
  TURRET_SLOT_ORBIT_RATIO,
  TURRET_SLOT_RADIUS_RATIO,
} from "./canvas-viewport.constants";
import type {
  CanvasBackingSize,
  CanvasClientRect,
  CanvasPoint,
  CanvasWorldViewport,
  SectorHitRegion,
} from "./canvas-viewport.types";

export function getCanvasWorldViewport(
  canvasWidth: number,
  canvasHeight: number,
): CanvasWorldViewport {
  if (
    !Number.isFinite(canvasWidth) ||
    !Number.isFinite(canvasHeight) ||
    canvasWidth <= 0 ||
    canvasHeight <= 0
  ) {
    throw new RangeError("Canvas dimensions must be positive finite numbers.");
  }

  const scale = Math.min(canvasWidth, canvasHeight) / REFERENCE_ARENA_SIZE;
  return {
    width: canvasWidth / scale,
    height: canvasHeight / scale,
    scale,
  };
}

export function getVisibleHoveredSlotIndex(
  hoveredSlotIndex: number | null,
  isInteractionDisabled: boolean,
): number | null {
  return isInteractionDisabled ? null : hoveredSlotIndex;
}

export function getCanvasBackingSize(
  cssWidth: number,
  cssHeight: number,
  pixelRatio: number,
): CanvasBackingSize {
  if (
    !Number.isFinite(cssWidth) ||
    !Number.isFinite(cssHeight) ||
    !Number.isFinite(pixelRatio) ||
    cssWidth <= 0 ||
    cssHeight <= 0 ||
    pixelRatio <= 0
  ) {
    throw new RangeError("Canvas dimensions and pixel ratio must be positive finite numbers.");
  }

  return {
    width: Math.max(1, Math.round(cssWidth * pixelRatio)),
    height: Math.max(1, Math.round(cssHeight * pixelRatio)),
  };
}

export function clientToCanvasPoint(
  clientX: number,
  clientY: number,
  rect: CanvasClientRect,
): CanvasPoint {
  if (
    !Number.isFinite(clientX) ||
    !Number.isFinite(clientY) ||
    !Number.isFinite(rect.left) ||
    !Number.isFinite(rect.top) ||
    !Number.isFinite(rect.width) ||
    !Number.isFinite(rect.height) ||
    rect.width <= 0 ||
    rect.height <= 0
  ) {
    throw new RangeError("Pointer coordinates and Canvas bounds must be finite and non-empty.");
  }

  return {
    x: clientX - rect.left,
    y: clientY - rect.top,
  };
}

export function canvasPointToWorldPoint(
  point: CanvasPoint,
  scale: number,
): CanvasPoint {
  if (
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y) ||
    !Number.isFinite(scale) ||
    scale <= 0
  ) {
    throw new RangeError("Canvas points and scale must be finite and valid.");
  }

  return { x: point.x / scale, y: point.y / scale };
}

export function getTurretSlotCenter(
  width: number,
  height: number,
  turretAngleDeg: number,
  slotIndex: number,
  orbitRadius: number,
): CanvasPoint {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    !Number.isFinite(orbitRadius) ||
    width <= 0 ||
    height <= 0 ||
    orbitRadius <= 0
  ) {
    throw new RangeError("Arena dimensions and slot orbit radius must be positive finite numbers.");
  }

  const angleRad =
    (getSlotWorldAngleDeg(turretAngleDeg, slotIndex) * Math.PI) / 180;
  return {
    x: width / 2 + Math.cos(angleRad) * orbitRadius,
    y: height / 2 + Math.sin(angleRad) * orbitRadius,
  };
}

export function getSlotAtPoint(
  point: CanvasPoint,
  width: number,
  height: number,
  turretAngleDeg: number,
  orbitRadius: number,
  hitRadius: number,
): number | null {
  if (
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y) ||
    !Number.isFinite(hitRadius) ||
    hitRadius <= 0
  ) {
    throw new RangeError(
      "Pointer coordinates must be finite and slot hit radius must be positive.",
    );
  }

  let selectedSlot: number | null = null;
  let closestDistanceSquared = hitRadius * hitRadius;

  for (let slotIndex = 0; slotIndex < TURRET_SLOT_COUNT; slotIndex += 1) {
    const center = getTurretSlotCenter(
      width,
      height,
      turretAngleDeg,
      slotIndex,
      orbitRadius,
    );
    const deltaX = point.x - center.x;
    const deltaY = point.y - center.y;
    const distanceSquared = deltaX * deltaX + deltaY * deltaY;

    if (distanceSquared <= closestDistanceSquared) {
      selectedSlot = slotIndex;
      closestDistanceSquared = distanceSquared;
    }
  }

  return selectedSlot;
}

export function getTurretBodySlotAtPoint(
  point: CanvasPoint,
  width: number,
  height: number,
  turretAngleDeg: number,
): number | null {
  const arenaSize = Math.min(width, height);
  const orbitRadius = arenaSize * TURRET_SLOT_ORBIT_RATIO;
  const radius = arenaSize * TURRET_SLOT_RADIUS_RATIO;
  const slotIndex = getSlotAtPoint(point, width, height, turretAngleDeg, orbitRadius, radius);
  if (slotIndex === null) {
    return null;
  }

  const center = getTurretSlotCenter(width, height, turretAngleDeg, slotIndex, orbitRadius);
  const angleRad = (getSlotWorldAngleDeg(turretAngleDeg, slotIndex) * Math.PI) / 180;
  const apothem = radius * Math.cos(Math.PI / 6);
  for (let edge = 0; edge < 6; edge += 1) {
    const normal = angleRad + ((edge + 0.5) * Math.PI) / 3;
    const projection = (point.x - center.x) * Math.cos(normal) +
      (point.y - center.y) * Math.sin(normal);
    if (projection > apothem) {
      return null;
    }
  }
  return slotIndex;
}

export function getOccupiedWeaponSlotAtPoint(
  point: CanvasPoint,
  width: number,
  height: number,
  turretAngleDeg: number,
  orbitRadius: number,
  hitRadius: number,
  occupiedSlotIndices: readonly number[],
): number | null {
  const slotIndex = getSlotAtPoint(
    point,
    width,
    height,
    turretAngleDeg,
    orbitRadius,
    hitRadius,
  );
  return slotIndex !== null && occupiedSlotIndices.includes(slotIndex)
    ? slotIndex
    : null;
}

export function getSectorAtPoint(
  point: CanvasPoint,
  width: number,
  height: number,
  turretAngleDeg: number,
  sectors: readonly SectorHitRegion[],
  innerRadius = 0,
): number | null {
  if (
    !Number.isFinite(point.x) ||
    !Number.isFinite(point.y) ||
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0 ||
    !Number.isFinite(turretAngleDeg) ||
    !Number.isFinite(innerRadius) ||
    innerRadius < 0
  ) {
    throw new RangeError("Sector hit-test coordinates and dimensions must be finite and valid.");
  }

  const deltaX = point.x - width / 2;
  const deltaY = point.y - height / 2;
  const distance = Math.hypot(deltaX, deltaY);
  if (distance <= innerRadius) {
    return null;
  }

  const pointerAngleDeg = (Math.atan2(deltaY, deltaX) * 180) / Math.PI;
  const arenaRadius = Math.min(width, height) * 0.46;
  let selectedSlotIndex: number | null = null;
  let closestCenterlineDelta = Number.POSITIVE_INFINITY;

  for (const sector of sectors) {
    if (
      !Number.isFinite(sector.range) ||
      sector.range <= 0 ||
      !Number.isFinite(sector.angleDeg) ||
      sector.angleDeg <= 0 ||
      sector.angleDeg > 360
    ) {
      throw new RangeError("Sector range and angle must be positive and valid.");
    }

    const worldAngleDeg = getSlotWorldAngleDeg(
      turretAngleDeg,
      sector.slotIndex,
    );
    if (distance > Math.min(sector.range, arenaRadius)) {
      continue;
    }

    const centerlineDelta = Math.abs(
      getShortestAngleDifferenceDeg(pointerAngleDeg, worldAngleDeg),
    );
    if (centerlineDelta > sector.angleDeg / 2) {
      continue;
    }

    if (
      centerlineDelta < closestCenterlineDelta ||
      (centerlineDelta === closestCenterlineDelta &&
        (selectedSlotIndex === null || sector.slotIndex < selectedSlotIndex))
    ) {
      selectedSlotIndex = sector.slotIndex;
      closestCenterlineDelta = centerlineDelta;
    }
  }

  return selectedSlotIndex;
}
