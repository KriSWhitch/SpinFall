import type { WeaponSlotRenderState } from "../arena-render-state.types";

export type ArenaCanvasContext = Pick<
  CanvasRenderingContext2D,
  | "arc"
  | "beginPath"
  | "clearRect"
  | "closePath"
  | "fill"
  | "fillRect"
  | "fillStyle"
  | "fillText"
  | "font"
  | "globalAlpha"
  | "lineTo"
  | "lineWidth"
  | "moveTo"
  | "rect"
  | "restore"
  | "save"
  | "setLineDash"
  | "shadowBlur"
  | "shadowColor"
  | "stroke"
  | "strokeRect"
  | "strokeStyle"
  | "textBaseline"
>;

export type WeaponGlyphPoint = readonly [forward: number, lateral: number];

export interface WeaponSlotPalette {
  readonly idleFill: string;
  readonly idleStroke: string;
  readonly highlightedFill: string;
  readonly highlightedStroke: string;
  readonly glow: string;
}

export interface WeaponSlotDrawingOptions {
  readonly centerX: number;
  readonly centerY: number;
  readonly slotX: number;
  readonly slotY: number;
  readonly angleRad: number;
  readonly coreRadius: number;
  readonly slotRadius: number;
  readonly weapon: WeaponSlotRenderState | undefined;
  readonly isHighlighted: boolean;
  readonly isDragged?: boolean;
}

export interface WeaponSlotLayerOptions {
  readonly width: number;
  readonly height: number;
  readonly centerX: number;
  readonly centerY: number;
  readonly turretAngleDeg: number;
  readonly coreRadius: number;
  readonly slotOrbitRadius: number;
  readonly slotRadius: number;
  readonly weaponSlots: readonly WeaponSlotRenderState[];
  readonly highlightedSlotIndex: number | null;
  readonly draggedSlotIndex?: number | null;
}

export interface EnemyVisual {
  fill: string;
  stroke: string;
  shadow: string;
  sides: number;
  rotation: number;
}
