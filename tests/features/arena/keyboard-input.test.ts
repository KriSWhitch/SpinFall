import { describe, expect, it } from "vitest";

import {
  attachQuickbarKeyboardInput,
  attachTurretKeyboardInput,
} from "../../../src/features/arena/keyboard-input";
import { TurretRotation } from "../../../src/game/engine/turret-rotation";

function createKeyEvent(
  type: string,
  key: string,
  repeat = false,
  eventTarget?: EventTarget,
  code = "",
): Event {
  const event = new Event(type, { cancelable: true });
  const properties: PropertyDescriptorMap = {
    key: { value: key },
    code: { value: code },
    repeat: { value: repeat },
  };
  if (eventTarget) {
    properties.target = { value: eventTarget };
  }
  Object.defineProperties(event, properties);
  return event;
}

describe("attachTurretKeyboardInput", () => {
  it("prevents default for handled input and clears held keys on blur", () => {
    const target = new EventTarget();
    const rotation = new TurretRotation({
      rotationSpeedDegPerSecond: 60,
    });
    const detach = attachTurretKeyboardInput(target, rotation, () => true);
    const keyDown = createKeyEvent("keydown", "d", false, undefined, "KeyD");

    target.dispatchEvent(keyDown);
    rotation.update(1000, true);
    expect(keyDown.defaultPrevented).toBe(true);
    expect(rotation.angleDeg).toBe(60);

    target.dispatchEvent(new Event("blur"));
    rotation.update(1000, true);
    expect(rotation.angleDeg).toBe(60);

    detach();
    target.dispatchEvent(createKeyEvent("keydown", "d"));
    rotation.update(1000, true);
    expect(rotation.angleDeg).toBe(60);
  });

  it("handles physical movement keys when key values come from another layout", () => {
    const target = new EventTarget();
    const rotation = new TurretRotation({
      rotationSpeedDegPerSecond: 60,
    });
    attachTurretKeyboardInput(target, rotation, () => true);
    const keyDown = createKeyEvent(
      "keydown",
      "ф",
      false,
      undefined,
      "KeyA",
    );

    target.dispatchEvent(keyDown);
    rotation.update(1000, true);

    expect(keyDown.defaultPrevented).toBe(true);
    expect(rotation.angleDeg).toBe(300);
  });
});

describe("attachQuickbarKeyboardInput", () => {
  it("maps number keys to quickbar cells and ignores repeats", () => {
    const target = new EventTarget();
    const selectedCells: number[] = [];
    const detach = attachQuickbarKeyboardInput(target, (cellIndex) =>
      selectedCells.push(cellIndex),
    );
    const one = createKeyEvent("keydown", "1");
    const zero = createKeyEvent("keydown", "0");

    target.dispatchEvent(one);
    target.dispatchEvent(zero);
    target.dispatchEvent(createKeyEvent("keydown", "4", true));

    expect(selectedCells).toEqual([0, 9]);
    expect(one.defaultPrevented).toBe(true);
    expect(zero.defaultPrevented).toBe(true);

    detach();
    target.dispatchEvent(createKeyEvent("keydown", "2"));
    expect(selectedCells).toEqual([0, 9]);
  });

  it("does not capture number keys while an editable control is focused", () => {
    const target = new EventTarget();
    const input = new EventTarget();
    Object.defineProperty(input, "tagName", { value: "INPUT" });
    const selectedCells: number[] = [];
    attachQuickbarKeyboardInput(target, (cellIndex) =>
      selectedCells.push(cellIndex),
    );
    const keyDown = createKeyEvent("keydown", "3", false, input);

    target.dispatchEvent(keyDown);

    expect(selectedCells).toEqual([]);
    expect(keyDown.defaultPrevented).toBe(false);
  });
});
