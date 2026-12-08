import { describe, expect, it } from "vitest";

import {
  attachArenaTouchInput,
  beginPointerGesture,
  attachPointerGestureCancellation,
  cancelPointerGesture,
  completePointerGesture,
  getArenaSwipeRotationDegrees,
  movePointerGesture,
  POINTER_GESTURE_THRESHOLD_PX,
  setPointerGestureTarget,
} from "../../../src/features/arena/pointer-gesture";

describe("pointer gesture model", () => {
  it("delegates native touch to the original source and prevents defaults only for handled touches", () => {
    const surface = new EventTarget() as HTMLElement;
    const stashCell = new EventTarget();
    const control = new EventTarget();
    const samples: unknown[] = [];
    const detach = attachArenaTouchInput(surface, (type, sample, target) => {
      if (target !== stashCell) {
        return false;
      }
      samples.push({ type, ...sample });
      return true;
    });
    const dispatch = (type: string, clientX: number, target = stashCell): boolean => {
      const event = Object.assign(new Event(type, { cancelable: true }), {
        changedTouches: [{ identifier: 3, clientX, clientY: 24, target }],
      });
      return surface.dispatchEvent(event);
    };

    expect(dispatch("touchstart", 10, control)).toBe(true);
    expect(dispatch("touchstart", 10)).toBe(false);
    expect(dispatch("touchmove", 30)).toBe(false);
    expect(dispatch("touchcancel", 30)).toBe(false);
    detach();
    expect(dispatch("touchend", 30)).toBe(true);
    expect(samples).toEqual([
      { type: "touchstart", pointerId: 4294967299, clientX: 10, clientY: 24 },
      { type: "touchmove", pointerId: 4294967299, clientX: 30, clientY: 24 },
      { type: "touchcancel", pointerId: 4294967299, clientX: 30, clientY: 24 },
    ]);
  });

  it.each(["mouse", "pen", "touch"] as const)(
    "tracks a %s pointer and its source",
    (pointerType) => {
      const gesture = beginPointerGesture(
        3,
        pointerType,
        { type: "stash", index: 4 },
        { x: 10, y: 20 },
      );

      expect(gesture).toMatchObject({
        pointerId: 3,
        pointerType,
        source: { type: "stash", index: 4 },
        mode: "pending",
      });
    },
  );

  it("rejects unsupported pointers, invalid sources, and invalid coordinates", () => {
    expect(
      beginPointerGesture(1, "unknown", { type: "arena" }, { x: 0, y: 0 }),
    ).toBeNull();
    expect(
      beginPointerGesture(1, "touch", { type: "slot", index: 6 }, { x: 0, y: 0 }),
    ).toBeNull();
    expect(
      beginPointerGesture(1, "touch", { type: "arena" }, { x: Number.NaN, y: 0 }),
    ).toBeNull();
  });

  it("starts an item drag only after the movement threshold", () => {
    const start = beginPointerGesture(
      7,
      "touch",
      { type: "stash", index: 2 },
      { x: 20, y: 30 },
    );
    if (!start) {
      throw new Error("Expected a valid pointer gesture.");
    }

    const belowThreshold = movePointerGesture(
      start,
      7,
      { x: 20 + POINTER_GESTURE_THRESHOLD_PX - 1, y: 30 },
      { canDrag: true, canRotate: false },
    );
    const atThreshold = movePointerGesture(
      belowThreshold.gesture,
      7,
      { x: 20 + POINTER_GESTURE_THRESHOLD_PX, y: 30 },
      { canDrag: true, canRotate: false },
    );

    expect(belowThreshold.gesture.mode).toBe("pending");
    expect(atThreshold.gesture.mode).toBe("dragging");
  });

  it("ignores moves and completion from a different pointer", () => {
    const start = beginPointerGesture(
      4,
      "pen",
      { type: "slot", index: 1 },
      { x: 0, y: 0 },
    );
    if (!start) {
      throw new Error("Expected a valid pointer gesture.");
    }

    const moved = movePointerGesture(
      start,
      5,
      { x: 20, y: 0 },
      { canDrag: true, canRotate: true },
    );

    expect(moved.gesture).toBe(start);
    expect(moved.rotationDeltaX).toBe(0);
    expect(completePointerGesture(start, 5)).toBeNull();
  });

  it("recognizes a touch swipe after vertical movement without treating it as a tap", () => {
    const start = beginPointerGesture(
      8,
      "touch",
      { type: "arena" },
      { x: 10, y: 10 },
    );
    if (!start) {
      throw new Error("Expected a valid pointer gesture.");
    }

    const horizontal = movePointerGesture(
      start,
      8,
      { x: 30, y: 12 },
      { canDrag: false, canRotate: true },
    );
    const verticalStart = beginPointerGesture(
      9,
      "touch",
      { type: "arena" },
      { x: 10, y: 10 },
    );
    if (!verticalStart) {
      throw new Error("Expected a valid pointer gesture.");
    }
    const vertical = movePointerGesture(
      verticalStart,
      9,
      { x: 12, y: 30 },
      { canDrag: false, canRotate: true },
    );

    expect(horizontal.gesture.mode).toBe("rotating");
    expect(horizontal.rotationDeltaX).toBe(20);
    expect(vertical.gesture.mode).toBe("awaiting-horizontal");
    expect(vertical.rotationDeltaX).toBe(0);
    expect(completePointerGesture(vertical.gesture, 9)?.type).toBe("cancelled");
    const turned = movePointerGesture(
      vertical.gesture,
      9,
      { x: 5, y: 31 },
      { canDrag: false, canRotate: true },
    );
    expect(turned.gesture.mode).toBe("rotating");
    expect(turned.rotationDeltaX).toBe(-5);
  });

  it("reports incremental rotation deltas before release without a final accumulated delta", () => {
    const source = { type: "arena", tapSlotIndex: 2 } as const;
    const start = beginPointerGesture(
      12,
      "touch",
      source,
      { x: 10, y: 10 },
    );
    if (!start) {
      throw new Error("Expected a valid pointer gesture.");
    }
    expect(completePointerGesture(start, 12)).toEqual({ type: "tap", source });

    const firstMove = movePointerGesture(
      start,
      12,
      { x: 20, y: 10 },
      { canDrag: false, canRotate: true },
    );
    const secondMove = movePointerGesture(
      firstMove.gesture,
      12,
      { x: 28, y: 10 },
      { canDrag: false, canRotate: true },
    );
    const stationary = movePointerGesture(
      secondMove.gesture,
      12,
      { x: 28, y: 10 },
      { canDrag: false, canRotate: true },
    );
    const reverse = movePointerGesture(
      stationary.gesture,
      12,
      { x: 24, y: 10 },
      { canDrag: false, canRotate: true },
    );

    expect([
      firstMove.rotationDeltaX,
      secondMove.rotationDeltaX,
      stationary.rotationDeltaX,
      reverse.rotationDeltaX,
    ]).toEqual([10, 8, 0, -4]);
    expect(completePointerGesture(reverse.gesture, 12)).toEqual({
      type: "rotate",
    });
  });

  it("rejects rotation when it is not enabled", () => {
    const start = beginPointerGesture(
      1,
      "mouse",
      { type: "arena" },
      { x: 0, y: 0 },
    );
    if (!start) {
      throw new Error("Expected a valid pointer gesture.");
    }

    const moved = movePointerGesture(
      start,
      1,
      { x: 20, y: 0 },
      { canDrag: false, canRotate: false },
    );

    expect(moved.gesture.mode).toBe("cancelled");
    expect(completePointerGesture(moved.gesture, 1)).toEqual({
      type: "cancelled",
      source: { type: "arena" },
    });
  });

  it("maps swipe distance proportionally to the arena width", () => {
    expect(getArenaSwipeRotationDegrees(160, 320)).toBe(180);
    expect(getArenaSwipeRotationDegrees(80, 320)).toBe(90);
    expect(getArenaSwipeRotationDegrees(-160, 320)).toBe(-180);
    expect(getArenaSwipeRotationDegrees(250, 500)).toBe(180);
  });

  it("rejects invalid swipe rotation measurements", () => {
    expect(() => getArenaSwipeRotationDegrees(Number.NaN, 320)).toThrow(
      RangeError,
    );
    expect(() => getArenaSwipeRotationDegrees(10, 0)).toThrow(RangeError);
  });

  it("accepts only structurally valid targets different from the source", () => {
    const start = beginPointerGesture(
      2,
      "touch",
      { type: "slot", index: 2 },
      { x: 0, y: 0 },
    );
    if (!start) {
      throw new Error("Expected a valid pointer gesture.");
    }
    const dragging = movePointerGesture(
      start,
      2,
      { x: 10, y: 0 },
      { canDrag: true, canRotate: false },
    ).gesture;

    expect(setPointerGestureTarget(dragging, 2, { type: "stash", index: 0 }).target)
      .toEqual({ type: "stash", index: 0 });
    expect(setPointerGestureTarget(dragging, 2, { type: "slot", index: 2 }).target)
      .toBeNull();
    expect(setPointerGestureTarget(dragging, 2, { type: "stash", index: 10 }).target)
      .toBeNull();
    expect(setPointerGestureTarget(dragging, 3, { type: "stash", index: 0 }))
      .toBe(dragging);
  });

  it("completes a drag only when its release target is valid", () => {
    const start = beginPointerGesture(
      2,
      "touch",
      { type: "stash", index: 0 },
      { x: 0, y: 0 },
    );
    if (!start) {
      throw new Error("Expected a valid pointer gesture.");
    }
    const dragging = movePointerGesture(
      start,
      2,
      { x: 10, y: 0 },
      { canDrag: true, canRotate: false },
    ).gesture;

    expect(
      completePointerGesture(dragging, 2, { type: "slot", index: 3 }),
    ).toEqual({
      type: "drag",
      source: { type: "stash", index: 0 },
      target: { type: "slot", index: 3 },
    });
    expect(
      completePointerGesture(dragging, 2, { type: "stash", index: 0 }),
    ).toEqual({
      type: "cancelled",
      source: { type: "stash", index: 0 },
    });
  });

  it("clears a gesture on pointer cancellation, focus loss, or unmount", () => {
    const gesture = beginPointerGesture(
      6,
      "touch",
      { type: "slot", index: 5 },
      { x: 0, y: 0 },
    );
    if (!gesture) {
      throw new Error("Expected a valid pointer gesture.");
    }

    expect(cancelPointerGesture(gesture, 7)).toBe(gesture);
    expect(cancelPointerGesture(gesture, 6)).toBeNull();
    expect(cancelPointerGesture(gesture)).toBeNull();
  });

  it("reports pointer cancellation, focus loss, and unmount", () => {
    const target = new EventTarget();
    const cancellations: unknown[] = [];
    const detach = attachPointerGestureCancellation(target, (cancellation) =>
      cancellations.push(cancellation),
    );
    const pointerCancel = new Event("pointercancel");
    Object.defineProperty(pointerCancel, "pointerId", { value: 4 });

    target.dispatchEvent(pointerCancel);
    target.dispatchEvent(new Event("blur"));
    detach();
    detach();

    expect(cancellations).toEqual([
      { reason: "pointercancel", pointerId: 4 },
      { reason: "focus-loss" },
      { reason: "unmount" },
    ]);
  });
});
