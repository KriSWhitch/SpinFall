import type { ScatterConfig } from "../config/game-config.types";
import { normalizeAngleDegrees } from "./turret-angles";

export function getPelletDirection(
  bearingDeg: number,
  config: ScatterConfig,
  pelletIndex: number,
): { directionX: number; directionY: number } {
  const angleStep =
    config.pelletCount === 1
      ? 0
      : config.sectorAngleDeg / (config.pelletCount - 1);
  const offsetDeg =
    config.pelletCount === 1
      ? 0
      : -config.sectorAngleDeg / 2 + angleStep * pelletIndex;
  const angleRad =
    (normalizeAngleDegrees(bearingDeg + offsetDeg) * Math.PI) / 180;
  return {
    directionX: Math.cos(angleRad),
    directionY: Math.sin(angleRad),
  };
}
