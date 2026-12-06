import type { ArenaCanvasContext, WeaponGlyphPoint } from "./canvas-renderer.types";
import { WEAPON_GLYPH_SCALE } from "./canvas-renderer.constants";

export function drawWeaponGlyphPath(
  context: ArenaCanvasContext,
  centerX: number,
  centerY: number,
  angleRad: number,
  slotRadius: number,
  points: readonly WeaponGlyphPoint[],
): void {
  context.beginPath();
  points.forEach((point, index) => {
    const { x, y } = getWeaponGlyphPoint(
      centerX,
      centerY,
      angleRad,
      slotRadius,
      point,
    );
    if (index === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  });
  context.stroke();
}

export function drawWeaponGlyphPolygon(
  context: ArenaCanvasContext,
  centerX: number,
  centerY: number,
  angleRad: number,
  slotRadius: number,
  points: readonly WeaponGlyphPoint[],
  fillStyle: string,
): void {
  context.beginPath();
  points.forEach((point, index) => {
    const { x, y } = getWeaponGlyphPoint(
      centerX,
      centerY,
      angleRad,
      slotRadius,
      point,
    );
    if (index === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  });
  context.closePath();
  context.fillStyle = fillStyle;
  context.fill();
  context.stroke();
}

export function drawWeaponGlyphCircle(
  context: ArenaCanvasContext,
  centerX: number,
  centerY: number,
  angleRad: number,
  slotRadius: number,
  point: WeaponGlyphPoint,
  radius: number,
  fillStyle?: string,
): void {
  const { x, y } = getWeaponGlyphPoint(
    centerX,
    centerY,
    angleRad,
    slotRadius,
    point,
  );
  context.beginPath();
  context.arc(x, y, slotRadius * WEAPON_GLYPH_SCALE * radius, 0, Math.PI * 2);
  if (fillStyle === undefined) {
    context.stroke();
    return;
  }
  context.fillStyle = fillStyle;
  context.fill();
}

function getWeaponGlyphPoint(
  centerX: number,
  centerY: number,
  angleRad: number,
  slotRadius: number,
  [forward, lateral]: WeaponGlyphPoint,
): { readonly x: number; readonly y: number } {
  const directionX = Math.cos(angleRad);
  const directionY = Math.sin(angleRad);
  const scaledRadius = slotRadius * WEAPON_GLYPH_SCALE;
  return {
    x: centerX + scaledRadius * (directionX * forward - directionY * lateral),
    y: centerY + scaledRadius * (directionY * forward + directionX * lateral),
  };
}
