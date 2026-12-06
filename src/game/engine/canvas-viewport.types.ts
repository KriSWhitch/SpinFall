export interface CanvasPoint {
  x: number;
  y: number;
}

export interface CanvasClientRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface CanvasBackingSize {
  width: number;
  height: number;
}

export interface CanvasWorldViewport {
  width: number;
  height: number;
  scale: number;
}

export interface SectorHitRegion {
  slotIndex: number;
  range: number;
  angleDeg: number;
}
