import type { WeaponSlotRenderState } from "../arena-render-state.types";
import { getTurretSlotCenter } from "../../engine/canvas-viewport";
import { getSlotWorldAngleDeg, TURRET_SLOT_COUNT } from "../../engine/turret-angles";
import {
  IDLE_WEAPON_HARDWARE_ALPHA,
  SCATTER_PELLET_DISTANCE,
  SCATTER_SPREAD_DEG,
  UPRIGHT_GLYPH_ANGLE,
  WEAPON_READOUT_FONT_SIZE,
  WEAPON_READOUT_LINE_HEIGHT,
  WEAPON_READOUT_MARGIN,
  WEAPON_READOUT_PADDING,
  WEAPON_READOUT_WIDTH,
  WEAPON_SLOT_PALETTES,
} from "./canvas-renderer.constants";
import type {
  ArenaCanvasContext,
  WeaponGlyphPoint,
  WeaponSlotLayerOptions,
  WeaponSlotDrawingOptions,
  WeaponSlotPalette,
} from "./canvas-renderer.types";
import {
  drawWeaponGlyphCircle,
  drawWeaponGlyphPath,
  drawWeaponGlyphPolygon,
} from "./weapon-glyph.helpers";
import { getWeaponSlotReadoutLines } from "./weapon-readout.helpers";

export function drawWeaponSlotLayer(
  context: ArenaCanvasContext,
  options: WeaponSlotLayerOptions,
  layer: "background" | "foreground",
): void {
  const {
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
  } = options;

  for (let slotIndex = 0; slotIndex < TURRET_SLOT_COUNT; slotIndex += 1) {
    const isHighlighted = slotIndex === highlightedSlotIndex;
    if (isHighlighted !== (layer === "foreground")) {
      continue;
    }

    const angleDeg = getSlotWorldAngleDeg(turretAngleDeg, slotIndex);
    const angleRad = (angleDeg * Math.PI) / 180;
    const slotCenter = getTurretSlotCenter(
      width,
      height,
      turretAngleDeg,
      slotIndex,
      slotOrbitRadius,
    );
    drawWeaponSlot(context, {
      centerX,
      centerY,
      slotX: slotCenter.x,
      slotY: slotCenter.y,
      angleRad,
      coreRadius,
      slotRadius,
      weapon: weaponSlots.find((weapon) => weapon.slotIndex === slotIndex),
      isHighlighted,
      isDragged: slotIndex === draggedSlotIndex,
    });
  }
}

export function drawWeaponSlot(
  context: ArenaCanvasContext,
  {
    centerX,
    centerY,
    slotX,
    slotY,
    angleRad,
    coreRadius,
    slotRadius,
    weapon,
    isHighlighted,
    isDragged = false,
  }: WeaponSlotDrawingOptions,
): void {
  const hasWeapon = weapon !== undefined;
  const palette = weapon ? WEAPON_SLOT_PALETTES[weapon.weaponType] : null;
  const connectorColor = palette
    ? isHighlighted
      ? palette.highlightedStroke
      : palette.idleStroke
    : "rgba(100, 116, 139, 0.42)";

  context.save();
  if (hasWeapon) {
    context.globalAlpha = isDragged
      ? 0.34
      : isHighlighted
        ? 1
        : IDLE_WEAPON_HARDWARE_ALPHA;
  }
  if (isHighlighted && palette) {
    context.shadowColor = palette.glow;
    context.shadowBlur = 12;
  }

  context.beginPath();
  context.moveTo(
    centerX + Math.cos(angleRad) * (coreRadius + 10),
    centerY + Math.sin(angleRad) * (coreRadius + 10),
  );
  context.lineTo(
    slotX - Math.cos(angleRad) * slotRadius,
    slotY - Math.sin(angleRad) * slotRadius,
  );
  context.strokeStyle = connectorColor;
  context.lineWidth = isHighlighted ? 3 : hasWeapon ? 2.5 : 2;
  context.stroke();

  context.beginPath();
  for (let vertex = 0; vertex < 6; vertex += 1) {
    const vertexAngle = angleRad + (vertex * Math.PI) / 3;
    const x = slotX + Math.cos(vertexAngle) * slotRadius;
    const y = slotY + Math.sin(vertexAngle) * slotRadius;
    if (vertex === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  }
  context.closePath();
  context.fillStyle = palette
    ? isHighlighted
      ? palette.highlightedFill
      : palette.idleFill
    : isHighlighted
      ? "#1b5360"
      : "#101c29";
  context.strokeStyle = palette
    ? isHighlighted
      ? palette.highlightedStroke
      : palette.idleStroke
    : isHighlighted
      ? "#cffafe"
      : "#526579";
  context.lineWidth = isHighlighted ? 3 : hasWeapon ? 2 : 1.5;
  context.fill();
  context.stroke();

  if (weapon && palette) {
    drawWeaponSilhouette(
      context,
      weapon.weaponType,
      slotX,
      slotY,
      slotRadius,
      palette,
    );
  }

  context.restore();
}

function drawWeaponSilhouette(
  context: ArenaCanvasContext,
  weaponType: WeaponSlotRenderState["weaponType"],
  centerX: number,
  centerY: number,
  slotRadius: number,
  palette: WeaponSlotPalette,
): void {
  if (weaponType === "amplifier") {
    drawAmplifierGlyph(context, centerX, centerY, slotRadius);
    return;
  }

  const symbol = palette.highlightedStroke;
  context.save();
  context.strokeStyle = symbol;
  context.lineWidth = Math.max(1.6, slotRadius * 0.09);
  context.shadowColor = palette.glow;
  context.shadowBlur = 10;

  switch (weaponType) {
    case "gatling":
      drawGatlingGlyph(context, centerX, centerY, slotRadius, symbol);
      break;
    case "scatter":
      drawScatterGlyph(context, centerX, centerY, slotRadius, symbol);
      break;
    case "railgun":
      drawRailgunGlyph(context, centerX, centerY, slotRadius, symbol);
      break;
    case "tesla":
      drawTeslaGlyph(context, centerX, centerY, slotRadius, symbol);
      break;
  }

  context.restore();
}

// Three separated bullets: rapid, sustained fire.
function drawGatlingGlyph(
  context: ArenaCanvasContext,
  centerX: number,
  centerY: number,
  slotRadius: number,
  symbol: string,
): void {
  for (const x of [-0.21, 0, 0.21]) {
    drawWeaponGlyphPolygon(
      context,
      centerX,
      centerY,
      UPRIGHT_GLYPH_ANGLE,
      slotRadius,
      [
        [x - 0.05, 0.32],
        [x - 0.05, -0.1],
        [x, -0.3],
        [x + 0.05, -0.1],
        [x + 0.05, 0.32],
      ],
      symbol,
    );
  }
}

// A shotgun blast: thin pellet trails fanning out from one muzzle point.
function drawScatterGlyph(
  context: ArenaCanvasContext,
  centerX: number,
  centerY: number,
  slotRadius: number,
  symbol: string,
): void {
  const muzzle: WeaponGlyphPoint = [0, 0.3];
  const pellets = SCATTER_SPREAD_DEG.map((spreadDeg): WeaponGlyphPoint => {
    const spreadRad = (spreadDeg * Math.PI) / 180;
    return [
      muzzle[0] + Math.sin(spreadRad) * SCATTER_PELLET_DISTANCE,
      muzzle[1] - Math.cos(spreadRad) * SCATTER_PELLET_DISTANCE,
    ];
  });

  context.save();
  context.globalAlpha *= 0.55;
  context.lineWidth *= 0.7;
  for (const pellet of pellets) {
    drawWeaponGlyphPath(context, centerX, centerY, UPRIGHT_GLYPH_ANGLE, slotRadius, [
      muzzle,
      pellet,
    ]);
  }
  context.restore();

  drawWeaponGlyphCircle(
    context,
    centerX,
    centerY,
    UPRIGHT_GLYPH_ANGLE,
    slotRadius,
    muzzle,
    0.07,
    symbol,
  );
  for (const pellet of pellets) {
    drawWeaponGlyphCircle(
      context,
      centerX,
      centerY,
      UPRIGHT_GLYPH_ANGLE,
      slotRadius,
      pellet,
      0.07,
      symbol,
    );
  }
}

// A sharp slug riding between two magnetic rails.
function drawRailgunGlyph(
  context: ArenaCanvasContext,
  centerX: number,
  centerY: number,
  slotRadius: number,
  symbol: string,
): void {
  for (const y of [-0.19, 0.19]) {
    drawWeaponGlyphPath(context, centerX, centerY, UPRIGHT_GLYPH_ANGLE, slotRadius, [
      [-0.36, y],
      [0.2, y],
    ]);
  }
  drawWeaponGlyphPolygon(
    context,
    centerX,
    centerY,
    UPRIGHT_GLYPH_ANGLE,
    slotRadius,
    [
      [-0.3, 0],
      [0.14, -0.07],
      [0.42, 0],
      [0.14, 0.07],
    ],
    symbol,
  );
}

// A Tesla coil: base, wound stem, charged orb, and side sparks.
function drawTeslaGlyph(
  context: ArenaCanvasContext,
  centerX: number,
  centerY: number,
  slotRadius: number,
  symbol: string,
): void {
  drawWeaponGlyphPolygon(
    context,
    centerX,
    centerY,
    UPRIGHT_GLYPH_ANGLE,
    slotRadius,
    [
      [-0.18, 0.36],
      [-0.08, 0.26],
      [0.08, 0.26],
      [0.18, 0.36],
    ],
    symbol,
  );
  drawWeaponGlyphPath(context, centerX, centerY, UPRIGHT_GLYPH_ANGLE, slotRadius, [
    [0, 0.26],
    [0, -0.04],
  ]);
  for (const y of [0.16, 0.06]) {
    drawWeaponGlyphPath(context, centerX, centerY, UPRIGHT_GLYPH_ANGLE, slotRadius, [
      [-0.08, y],
      [0.08, y],
    ]);
  }
  drawWeaponGlyphCircle(
    context,
    centerX,
    centerY,
    UPRIGHT_GLYPH_ANGLE,
    slotRadius,
    [0, -0.16],
    0.12,
    symbol,
  );
  for (const side of [-1, 1]) {
    drawWeaponGlyphPath(context, centerX, centerY, UPRIGHT_GLYPH_ANGLE, slotRadius, [
      [side * 0.15, -0.2],
      [side * 0.24, -0.3],
      [side * 0.27, -0.16],
      [side * 0.38, -0.26],
    ]);
  }
}

function drawAmplifierGlyph(
  context: ArenaCanvasContext,
  centerX: number,
  centerY: number,
  slotRadius: number,
): void {
  context.save();
  context.beginPath();
  context.arc(centerX, centerY, slotRadius * 0.58, 0, Math.PI * 2);
  context.strokeStyle = "#e9d5ff";
  context.lineWidth = 1.5;
  context.shadowColor = "#c084fc";
  context.shadowBlur = 12;
  context.stroke();

  context.beginPath();
  context.moveTo(centerX + slotRadius * 0.14, centerY - slotRadius * 0.36);
  context.lineTo(centerX - slotRadius * 0.16, centerY + slotRadius * 0.02);
  context.lineTo(centerX - slotRadius * 0.02, centerY + slotRadius * 0.02);
  context.lineTo(centerX - slotRadius * 0.12, centerY + slotRadius * 0.36);
  context.lineTo(centerX + slotRadius * 0.17, centerY - slotRadius * 0.04);
  context.lineTo(centerX + slotRadius * 0.03, centerY - slotRadius * 0.04);
  context.closePath();
  context.fillStyle = "#f5d0fe";
  context.fill();
  context.restore();
}

export function drawWeaponSlotReadout(
  context: ArenaCanvasContext,
  weapon: WeaponSlotRenderState,
  worldAngleDeg: number,
  viewportWidth: number,
): void {
  const lines = getWeaponSlotReadoutLines(weapon, worldAngleDeg);
  const scale = Math.min(
    1,
    Math.max(
      0,
      (viewportWidth - WEAPON_READOUT_MARGIN * 2) / WEAPON_READOUT_WIDTH,
    ),
  );
  if (scale === 0) {
    return;
  }

  const cardWidth = WEAPON_READOUT_WIDTH * scale;
  const padding = WEAPON_READOUT_PADDING * scale;
  const lineHeight = WEAPON_READOUT_LINE_HEIGHT * scale;
  const cardHeight = padding * 2 + lines.length * lineHeight;
  const fontSize = (WEAPON_READOUT_FONT_SIZE * scale).toFixed(1);

  context.save();
  context.fillStyle = "rgba(4, 14, 23, 0.9)";
  context.strokeStyle = "rgba(103, 232, 249, 0.55)";
  context.lineWidth = 1;
  context.fillRect(
    WEAPON_READOUT_MARGIN,
    WEAPON_READOUT_MARGIN,
    cardWidth,
    cardHeight,
  );
  context.strokeRect(
    WEAPON_READOUT_MARGIN,
    WEAPON_READOUT_MARGIN,
    cardWidth,
    cardHeight,
  );
  context.font = `600 ${fontSize}px Consolas, monospace`;
  context.textBaseline = "top";
  lines.forEach((line, index) => {
    context.fillStyle = index === 0 ? "#a5f3fc" : "#d6e8f1";
    context.fillText(
      line,
      WEAPON_READOUT_MARGIN + padding,
      WEAPON_READOUT_MARGIN + padding + index * lineHeight,
    );
  });
  context.restore();
}
