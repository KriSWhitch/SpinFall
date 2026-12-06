import type { EnemyType } from "../../config/game-config.types";
import type { WeaponSlotRenderState } from "../arena-render-state.types";
import type { EnemyVisual, WeaponSlotPalette } from "./canvas-renderer.types";

export const IDLE_WEAPON_HARDWARE_ALPHA = 0.62;
export const WEAPON_GLYPH_SCALE = 1.25;
export const UPRIGHT_GLYPH_ANGLE = 0;
export const SCATTER_SPREAD_DEG = [-52, -26, 0, 26, 52] as const;
export const SCATTER_PELLET_DISTANCE = 0.52;
export const WEAPON_READOUT_MARGIN = 16;
export const WEAPON_READOUT_WIDTH = 700;
export const WEAPON_READOUT_FONT_SIZE = 22;
export const WEAPON_READOUT_LINE_HEIGHT = 30;
export const WEAPON_READOUT_PADDING = 20;

export const WEAPON_SLOT_PALETTES: Record<
  WeaponSlotRenderState["weaponType"],
  WeaponSlotPalette
> = {
  gatling: {
    idleFill: "#123342",
    idleStroke: "#67e8f9",
    highlightedFill: "#1b5360",
    highlightedStroke: "#cffafe",
    glow: "rgba(34, 211, 238, 0.9)",
  },
  scatter: {
    idleFill: "#3b2b18",
    idleStroke: "#fbbf24",
    highlightedFill: "#713f12",
    highlightedStroke: "#fef3c7",
    glow: "rgba(251, 191, 36, 0.9)",
  },
  railgun: {
    idleFill: "#1e2d49",
    idleStroke: "#93c5fd",
    highlightedFill: "#1e40af",
    highlightedStroke: "#dbeafe",
    glow: "rgba(96, 165, 250, 0.9)",
  },
  tesla: {
    idleFill: "#322044",
    idleStroke: "#c4b5fd",
    highlightedFill: "#5b21b6",
    highlightedStroke: "#ede9fe",
    glow: "rgba(167, 139, 250, 0.9)",
  },
  amplifier: {
    idleFill: "#2a1d3d",
    idleStroke: "#c084fc",
    highlightedFill: "#49335f",
    highlightedStroke: "#f3e8ff",
    glow: "rgba(192, 132, 252, 0.9)",
  },
};

export const ENEMY_VISUALS: Record<EnemyType, EnemyVisual> = {
  swarmer: {
    fill: "#9f284a",
    stroke: "#fda4af",
    shadow: "rgba(251, 113, 133, 0.7)",
    sides: 6,
    rotation: 0,
  },
  tank: {
    fill: "#78350f",
    stroke: "#fbbf24",
    shadow: "rgba(245, 158, 11, 0.7)",
    sides: 4,
    rotation: Math.PI / 4,
  },
  splitter: {
    fill: "#9a3412",
    stroke: "#fdba74",
    shadow: "rgba(251, 146, 60, 0.7)",
    sides: 3,
    rotation: -Math.PI / 2,
  },
  "splitter-fragment": {
    fill: "#c2410c",
    stroke: "#fed7aa",
    shadow: "rgba(251, 146, 60, 0.55)",
    sides: 3,
    rotation: -Math.PI / 2,
  },
  conductor: {
    fill: "#155e75",
    stroke: "#67e8f9",
    shadow: "rgba(34, 211, 238, 0.75)",
    sides: 4,
    rotation: 0,
  },
  phaser: {
    fill: "#581c87",
    stroke: "#d8b4fe",
    shadow: "rgba(192, 132, 252, 0.75)",
    sides: 5,
    rotation: -Math.PI / 2,
  },
  bastion: {
    fill: "#713f12",
    stroke: "#fde68a",
    shadow: "rgba(251, 191, 36, 0.75)",
    sides: 6,
    rotation: Math.PI / 6,
  },
};
