import { LOADOUT_STASH_CAPACITY } from "@/game/loadout/loadout.constants";
import { TURRET_SLOT_COUNT } from "@/game/engine/turret-angles";
import type { ArenaLoadoutDragSource } from "@/features/loadout/drag-source.types";

export const POINTER_GESTURE_THRESHOLD_PX = 8;
export const HORIZONTAL_GESTURE_DOMINANCE = 1.25;
export const FULL_ARENA_ROTATION_DEGREES = 360;
const TOUCH_ROTATION_THRESHOLD_PX = 5;

export type PointerType = "mouse" | "pen" | "touch";
export type ArenaTouchEventType = "touchstart" | "touchmove" | "touchend" | "touchcancel";

export interface PointerGestureSample {
  readonly pointerId: number;
  readonly clientX: number;
  readonly clientY: number;
}

export function attachArenaTouchInput(
  surface: HTMLElement,
  onInput: (
    type: ArenaTouchEventType,
    sample: PointerGestureSample,
    target: EventTarget,
  ) => boolean,
): () => void {
  const types = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;
  const handleTouch = (event: TouchEvent): void => {
    for (const touch of Array.from(event.changedTouches)) {
      if (
        onInput(event.type as ArenaTouchEventType, {
          pointerId: 2 ** 32 + (touch.identifier >>> 0),
          clientX: touch.clientX,
          clientY: touch.clientY,
        }, touch.target) && event.cancelable
      ) {
        event.preventDefault();
      }
    }
  };

  for (const type of types) {
    surface.addEventListener(type, handleTouch, { passive: false });
  }
  return () => {
    for (const type of types) {
      surface.removeEventListener(type, handleTouch);
    }
  };
}

export type PointerGestureSource =
  | ArenaLoadoutDragSource
  | { readonly type: "arena"; readonly tapSlotIndex?: number };
export type PointerGestureTarget = ArenaLoadoutDragSource;
export type PointerGestureMode =
  | "pending"
  | "awaiting-horizontal"
  | "dragging"
  | "rotating"
  | "cancelled";

export interface PointerClientPoint {
  readonly x: number;
  readonly y: number;
}

export interface ActivePointerGesture {
  readonly pointerId: number;
  readonly pointerType: PointerType;
  readonly source: PointerGestureSource;
  readonly start: PointerClientPoint;
  readonly current: PointerClientPoint;
  readonly mode: PointerGestureMode;
  readonly target: PointerGestureTarget | null;
}

export interface PointerGestureCapabilities {
  readonly canDrag: boolean;
  readonly canRotate: boolean;
}

export interface PointerGestureMove {
  readonly gesture: ActivePointerGesture;
  readonly rotationDeltaX: number;
}

export type PointerGestureCancellation =
  | { readonly reason: "pointercancel"; readonly pointerId: number }
  | { readonly reason: "focus-loss" }
  | { readonly reason: "unmount" };

export type PointerGestureCompletion =
  | { readonly type: "tap"; readonly source: PointerGestureSource }
  | {
      readonly type: "drag";
      readonly source: ArenaLoadoutDragSource;
      readonly target: PointerGestureTarget;
    }
  | {
      readonly type: "rotate";
    }
  | { readonly type: "cancelled"; readonly source: PointerGestureSource };

export function beginPointerGesture(
  pointerId: number,
  pointerType: string,
  source: PointerGestureSource,
  point: PointerClientPoint,
): ActivePointerGesture | null {
  if (
    !Number.isInteger(pointerId) ||
    pointerId < 0 ||
    !isPointerType(pointerType) ||
    !isPointerGestureSource(source) ||
    !isValidPoint(point)
  ) {
    return null;
  }

  const start = { x: point.x, y: point.y };
  return {
    pointerId,
    pointerType,
    source,
    start,
    current: start,
    mode: "pending",
    target: null,
  };
}

export function movePointerGesture(
  gesture: ActivePointerGesture,
  pointerId: number,
  point: PointerClientPoint,
  capabilities: PointerGestureCapabilities,
): PointerGestureMove {
  if (pointerId !== gesture.pointerId) {
    return { gesture, rotationDeltaX: 0 };
  }
  if (!isValidPoint(point)) {
    return { gesture, rotationDeltaX: 0 };
  }

  const deltaX = point.x - gesture.current.x;
  let mode = gesture.mode;
  let rotationDeltaX = 0;

  if (mode === "pending" || mode === "awaiting-horizontal") {
    const totalX = point.x - gesture.start.x;
    const totalY = point.y - gesture.start.y;
    const distance = Math.hypot(totalX, totalY);

    if (
      gesture.source.type === "arena" &&
      capabilities.canRotate &&
      gesture.pointerType === "touch"
    ) {
      if (Math.abs(totalX) >= TOUCH_ROTATION_THRESHOLD_PX) {
        mode = "rotating";
        rotationDeltaX = totalX;
      } else if (distance >= POINTER_GESTURE_THRESHOLD_PX) {
        mode = "awaiting-horizontal";
      }
    } else if (gesture.source.type === "arena") {
      if (distance >= POINTER_GESTURE_THRESHOLD_PX) {
        const horizontalDominates =
          Math.abs(totalX) >= POINTER_GESTURE_THRESHOLD_PX &&
          Math.abs(totalX) >= Math.abs(totalY) * HORIZONTAL_GESTURE_DOMINANCE;
        mode = capabilities.canRotate && horizontalDominates
          ? "rotating"
          : "cancelled";
        if (mode === "rotating") {
          rotationDeltaX = totalX;
        }
      }
    } else if (distance >= POINTER_GESTURE_THRESHOLD_PX) {
      mode = capabilities.canDrag ? "dragging" : "cancelled";
    }
  } else if (mode === "rotating") {
    rotationDeltaX = deltaX;
  }

  return {
    gesture: {
      ...gesture,
      current: { x: point.x, y: point.y },
      mode,
      target: mode === "dragging" ? gesture.target : null,
    },
    rotationDeltaX,
  };
}

export function setPointerGestureTarget(
  gesture: ActivePointerGesture,
  pointerId: number,
  target: PointerGestureTarget | null,
): ActivePointerGesture {
  if (pointerId !== gesture.pointerId || gesture.mode !== "dragging") {
    return gesture;
  }

  return {
    ...gesture,
    target:
      target !== null && isValidPointerGestureTarget(gesture.source, target)
        ? target
        : null,
  };
}

export function completePointerGesture(
  gesture: ActivePointerGesture,
  pointerId: number,
  target: PointerGestureTarget | null = gesture.target,
): PointerGestureCompletion | null {
  if (pointerId !== gesture.pointerId) {
    return null;
  }

  if (gesture.mode === "pending") {
    return { type: "tap", source: gesture.source };
  }
  if (gesture.mode === "rotating") {
    return { type: "rotate" };
  }
  if (
    gesture.mode === "dragging" &&
    gesture.source.type !== "arena" &&
    target !== null &&
    isValidPointerGestureTarget(gesture.source, target)
  ) {
    return { type: "drag", source: gesture.source, target };
  }

  return { type: "cancelled", source: gesture.source };
}

export function getArenaSwipeRotationDegrees(
  horizontalDeltaX: number,
  arenaWidth: number,
): number {
  if (!Number.isFinite(horizontalDeltaX)) {
    throw new RangeError("Swipe distance must be finite.");
  }
  if (!Number.isFinite(arenaWidth) || arenaWidth <= 0) {
    throw new RangeError("Arena width must be a positive finite number.");
  }

  return (horizontalDeltaX / arenaWidth) * FULL_ARENA_ROTATION_DEGREES;
}

export function cancelPointerGesture(
  gesture: ActivePointerGesture | null,
  pointerId?: number,
): ActivePointerGesture | null {
  if (
    gesture === null ||
    (pointerId !== undefined && pointerId !== gesture.pointerId)
  ) {
    return gesture;
  }
  return null;
}

export function attachPointerGestureCancellation(
  target: EventTarget,
  onCancel: (cancellation: PointerGestureCancellation) => void,
): () => void {
  let attached = true;
  const handlePointerCancel = (event: Event): void => {
    if (!("pointerId" in event) || typeof event.pointerId !== "number") {
      return;
    }
    onCancel({ reason: "pointercancel", pointerId: event.pointerId });
  };
  const handleFocusLoss = (): void => {
    onCancel({ reason: "focus-loss" });
  };

  target.addEventListener("pointercancel", handlePointerCancel);
  target.addEventListener("blur", handleFocusLoss);

  return () => {
    if (!attached) {
      return;
    }
    attached = false;
    target.removeEventListener("pointercancel", handlePointerCancel);
    target.removeEventListener("blur", handleFocusLoss);
    onCancel({ reason: "unmount" });
  };
}

export function isValidPointerGestureTarget(
  source: PointerGestureSource,
  target: PointerGestureTarget,
): boolean {
  if (!isLoadoutSource(source) || !isLoadoutSource(target)) {
    return false;
  }
  if (!isValidLoadoutIndex(source) || !isValidLoadoutIndex(target)) {
    return false;
  }
  return source.type !== target.type || source.index !== target.index;
}

function isPointerType(value: string): value is PointerType {
  return value === "mouse" || value === "pen" || value === "touch";
}

function isPointerGestureSource(
  source: PointerGestureSource,
): boolean {
  if (source.type === "arena") {
    return true;
  }
  return isLoadoutSource(source) && isValidLoadoutIndex(source);
}

function isLoadoutSource(
  source: PointerGestureSource,
): source is ArenaLoadoutDragSource {
  return source.type === "stash" || source.type === "slot";
}

function isValidLoadoutIndex(
  source: ArenaLoadoutDragSource,
): boolean {
  const capacity =
    source.type === "stash" ? LOADOUT_STASH_CAPACITY : TURRET_SLOT_COUNT;
  return Number.isInteger(source.index) && source.index >= 0 && source.index < capacity;
}

function isValidPoint(point: PointerClientPoint): boolean {
  return Number.isFinite(point.x) && Number.isFinite(point.y);
}
