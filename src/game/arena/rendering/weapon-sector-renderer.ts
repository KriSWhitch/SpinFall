import type { WeaponSector } from "../arena-render-state.types";
import { getSlotWorldAngleDeg } from "../../engine/turret-angles";
import type { ArenaCanvasContext } from "./canvas-renderer.types";

export function drawWeaponSector(
  context: ArenaCanvasContext,
  sector: WeaponSector,
  centerX: number,
  centerY: number,
  arenaRadius: number,
  turretAngleDeg: number,
  isHighlighted: boolean,
): void {
  if (!Number.isFinite(sector.range) || sector.range <= 0) {
    throw new RangeError("Weapon range must be a positive finite number.");
  }

  if (
    !Number.isFinite(sector.angleDeg) ||
    sector.angleDeg <= 0 ||
    sector.angleDeg > 360
  ) {
    throw new RangeError("Weapon sector angle must be in the range (0, 360].");
  }

  const worldAngleDeg = getSlotWorldAngleDeg(turretAngleDeg, sector.slotIndex);
  const centerAngle = (worldAngleDeg * Math.PI) / 180;
  const halfAngle = (sector.angleDeg * Math.PI) / 360;
  const range = Math.min(sector.range, arenaRadius);

  context.save();
  context.beginPath();
  context.moveTo(centerX, centerY);
  context.arc(
    centerX,
    centerY,
    range,
    centerAngle - halfAngle,
    centerAngle + halfAngle,
  );
  context.closePath();
  context.fillStyle = isHighlighted
    ? "rgba(34, 211, 238, 0.34)"
    : "rgba(34, 211, 238, 0.08)";
  context.strokeStyle = isHighlighted
    ? "rgba(165, 243, 252, 0.9)"
    : "rgba(103, 232, 249, 0.24)";
  context.lineWidth = 1;
  context.shadowColor = isHighlighted
    ? "rgba(34, 211, 238, 0.8)"
    : "rgba(34, 211, 238, 0.14)";
  context.shadowBlur = isHighlighted ? 24 : 8;
  context.fill();
  context.stroke();
  context.restore();
}
