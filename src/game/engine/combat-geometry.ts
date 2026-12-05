export function getRayCircleIntersectionDistance(
  originX: number,
  originY: number,
  directionX: number,
  directionY: number,
  maxDistance: number,
  centerX: number,
  centerY: number,
  radius: number,
): number | null {
  if (
    !Number.isFinite(originX) ||
    !Number.isFinite(originY) ||
    !Number.isFinite(directionX) ||
    !Number.isFinite(directionY) ||
    !Number.isFinite(maxDistance) ||
    maxDistance < 0 ||
    !Number.isFinite(centerX) ||
    !Number.isFinite(centerY) ||
    !Number.isFinite(radius) ||
    radius <= 0
  ) {
    throw new RangeError("Ray and circle values must be finite and valid.");
  }

  const deltaX = centerX - originX;
  const deltaY = centerY - originY;
  const alongRay = deltaX * directionX + deltaY * directionY;
  if (alongRay < 0 || alongRay > maxDistance) {
    return null;
  }

  const distanceSquared = deltaX * deltaX + deltaY * deltaY;
  const perpendicularDistanceSquared = Math.max(
    0,
    distanceSquared - alongRay * alongRay,
  );
  const radiusSquared = radius * radius;
  if (perpendicularDistanceSquared > radiusSquared) {
    return null;
  }

  return Math.max(
    0,
    alongRay - Math.sqrt(radiusSquared - perpendicularDistanceSquared),
  );
}
