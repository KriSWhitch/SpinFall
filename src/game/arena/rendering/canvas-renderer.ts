import { CORE_CONFIG } from "../../config/game-config";
import { TURRET_SLOT_ORBIT_RATIO, TURRET_SLOT_RADIUS_RATIO } from "../../engine/canvas-viewport.constants";
import { getSlotWorldAngleDeg } from "../../engine/turret-angles";
import type { ArenaRenderOptions } from "../arena-render-state.types";
import { drawEclipseAtmosphere, drawEclipseDarkness, drawEclipseObjectives, drawGrid } from "./arena-scene-renderer";
import { drawEnemies } from "./enemy-renderer";
import type { ArenaCanvasContext } from "./canvas-renderer.types";
import { drawRewardPickups } from "./reward-pickup-renderer";
import { drawWeaponSector } from "./weapon-sector-renderer";
import { drawWeaponAttackEffects } from "./weapon-attack-renderer";
import { drawWeaponSlotLayer, drawWeaponSlotReadout } from "./weapon-slot-renderer";

export function renderArena(
  context: ArenaCanvasContext,
  {
    width,
    height,
    turretAngleDeg,
    sectors,
    weaponSlots,
    weaponAttackEffects = [],
    enemies = [],
    rewardPickups = [],
    eclipse = null,
    highlightedSlotIndex = null,
    draggedSlotIndex = null,
  }: ArenaRenderOptions,
): void {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    throw new RangeError("Arena dimensions must be positive finite numbers.");
  }

  const centerX = width / 2;
  const centerY = height / 2;
  const arenaRadius = Math.min(width, height) * 0.46;
  const slotOrbitRadius = Math.min(width, height) * TURRET_SLOT_ORBIT_RATIO;
  const slotRadius = Math.min(width, height) * TURRET_SLOT_RADIUS_RATIO;
  const coreRadius = Math.min(width, height) * CORE_CONFIG.radiusRatio;

  context.clearRect(0, 0, width, height);
  context.fillStyle = "#07111c";
  context.fillRect(0, 0, width, height);
  drawGrid(context, width, height);

  for (const sector of sectors) {
    if (sector.slotIndex === highlightedSlotIndex) {
      continue;
    }
    drawWeaponSector(
      context,
      sector,
      centerX,
      centerY,
      arenaRadius,
      turretAngleDeg,
      false,
    );
  }

  const weaponSlotLayerOptions = {
    width,
    height,
    centerX,
    centerY,
    turretAngleDeg,
    coreRadius,
    slotOrbitRadius,
    slotRadius,
    weaponSlots,
    highlightedSlotIndex,
    draggedSlotIndex,
  };
  if (!eclipse) {
    drawWeaponSlotLayer(context, weaponSlotLayerOptions, "background");
  }

  drawEnemies(context, enemies, eclipse, centerX, centerY);
  drawWeaponAttackEffects(context, weaponAttackEffects);
  drawRewardPickups(context, rewardPickups);

  for (const sector of sectors) {
    if (sector.slotIndex !== highlightedSlotIndex) {
      continue;
    }
    drawWeaponSector(
      context,
      sector,
      centerX,
      centerY,
      arenaRadius,
      turretAngleDeg,
      true,
    );
  }

  context.beginPath();
  context.arc(centerX, centerY, arenaRadius, 0, Math.PI * 2);
  context.strokeStyle = "rgba(71, 110, 140, 0.35)";
  context.lineWidth = 1;
  context.stroke();

  context.beginPath();
  context.arc(centerX, centerY, slotOrbitRadius, 0, Math.PI * 2);
  context.strokeStyle = "rgba(71, 110, 140, 0.28)";
  context.setLineDash([3, 7]);
  context.stroke();
  context.setLineDash([]);

  if (eclipse) {
    drawEclipseDarkness(context, width, height, eclipse.visibilityRadius);
    drawEclipseAtmosphere(context, width, height, eclipse);
    drawWeaponSlotLayer(context, weaponSlotLayerOptions, "background");
    drawEclipseObjectives(context, eclipse);
  }

  context.beginPath();
  context.arc(centerX, centerY, coreRadius, 0, Math.PI * 2);
  context.fillStyle = "#0b1c29";
  context.strokeStyle = "#38bdf8";
  context.lineWidth = 2;
  context.shadowColor = "rgba(56, 189, 248, 0.7)";
  context.shadowBlur = 22;
  context.fill();
  context.stroke();
  context.shadowBlur = 0;

  context.beginPath();
  context.arc(centerX, centerY, coreRadius * 0.42, 0, Math.PI * 2);
  context.fillStyle = "#67e8f9";
  context.fill();

  drawWeaponSlotLayer(context, weaponSlotLayerOptions, "foreground");

  const highlightedWeapon = weaponSlots.find(
    (weapon) => weapon.slotIndex === highlightedSlotIndex,
  );
  if (highlightedWeapon) {
    drawWeaponSlotReadout(
      context,
      highlightedWeapon,
      getSlotWorldAngleDeg(turretAngleDeg, highlightedWeapon.slotIndex),
      width,
    );
  }
}
