import type {
  ArenaWeaponSectorPreview,
  ArenaRenderState,
} from "@/game/arena/arena-render-state.types";

export interface CanvasViewport {
  width: number;
  height: number;
}

export interface ArenaCanvasController {
  draw(frame: ArenaRenderState): void;
  getViewport(): CanvasViewport | null;
  getSlotIndexAt(clientX: number, clientY: number): number | null;
  getOccupiedSlotIndexAt(clientX: number, clientY: number): number | null;
}

export interface ArenaCanvasProps {
  isInteractionDisabled?: boolean;
  selectedSlotIndex?: number | null;
  draggedSlotIndex?: number | null;
  onCoreHoverChange?: (hovered: boolean) => void;
  onReady?: (controller: ArenaCanvasController | null) => void;
  onSlotClick?: (slotIndex: number) => void;
  preview?: ArenaWeaponSectorPreview | null;
}
