import { describe, expect, it } from "vitest";

import { TurretRotation } from "../../../src/game/engine/turret-rotation";

describe("TurretRotation", () => {
  it("rotates counterclockwise and clockwise while movement keys are held", () => {
    const rotation = new TurretRotation({ rotationSpeedDegPerSecond: 60 });

    rotation.handleKeyDown("a", true);
    rotation.update(1000, true);
    expect(rotation.angleDeg).toBe(300);
    rotation.handleKeyUp("a");

    rotation.handleKeyDown("ArrowRight", true);
    rotation.update(1000, true);
    expect(rotation.angleDeg).toBe(0);
    rotation.handleKeyUp("ArrowRight");
    rotation.update(1000, true);
    expect(rotation.angleDeg).toBe(0);
  });

  it("applies direct rotation deltas and normalizes the angle", () => {
    const rotation = new TurretRotation();

    rotation.rotateBy(180);
    expect(rotation.angleDeg).toBe(180);
    rotation.rotateBy(180);
    expect(rotation.angleDeg).toBe(0);
    rotation.rotateBy(-90);
    expect(rotation.angleDeg).toBe(270);
  });

  it("rejects non-finite direct rotation deltas", () => {
    const rotation = new TurretRotation();

    expect(() => rotation.rotateBy(Number.NaN)).toThrow(RangeError);
  });

  it("uses physical key codes when the active keyboard layout changes key values", () => {
    const rotation = new TurretRotation({ rotationSpeedDegPerSecond: 60 });

    rotation.handleKeyDown("ф", true, false, "KeyA");
    rotation.update(1000, true);
    expect(rotation.angleDeg).toBe(300);
    rotation.handleKeyUp("ф", "KeyA");

    rotation.handleKeyDown("в", true, false, "KeyD");
    rotation.update(1000, true);
    expect(rotation.angleDeg).toBe(0);
    rotation.handleKeyUp("в", "KeyD");

    rotation.handleKeyDown("й", true, false, "KeyQ");
    rotation.update(135, true);
    expect(rotation.angleDeg).toBe(180);
    rotation.handleKeyUp("й", "KeyQ");

    rotation.handleKeyDown("у", true, false, "KeyE");
    rotation.update(135, true);
    expect(rotation.angleDeg).toBe(0);
  });

  it("animates Q and E 180-degree turns within the configured duration", () => {
    const rotation = new TurretRotation({ quickTurnDurationMs: 135 });

    expect(rotation.handleKeyDown("q", true)).toBe(true);
    expect(rotation.handleKeyDown("q", true, true)).toBe(false);
    rotation.update(67.5, true);
    expect(rotation.angleDeg).toBe(270);
    rotation.update(67.5, true);
    expect(rotation.angleDeg).toBe(180);

    rotation.handleKeyDown("e", true);
    rotation.update(135, true);
    expect(rotation.angleDeg).toBe(0);
  });

  it("resets the angle and clears held input and an active quick turn", () => {
    const rotation = new TurretRotation();
    rotation.handleKeyDown("d", true);
    rotation.handleKeyDown("e", true);
    rotation.update(40, true);

    rotation.reset();
    rotation.update(1_000, true);

    expect(rotation.angleDeg).toBe(0);
  });

  it("does not rotate while paused or accept turns initiated while paused", () => {
    const rotation = new TurretRotation();

    expect(rotation.handleKeyDown("d", false)).toBe(false);
    expect(rotation.handleKeyDown("q", false)).toBe(false);
    rotation.update(1000, false);

    expect(rotation.angleDeg).toBe(0);
    rotation.update(1000, true);
    expect(rotation.angleDeg).toBe(0);
  });

  it("clears held keys after focus is lost", () => {
    const rotation = new TurretRotation();
    rotation.handleKeyDown("d", true);
    rotation.clearHeldInputs();
    rotation.update(1000, true);

    expect(rotation.angleDeg).toBe(0);
  });

  it("rejects quick-turn durations outside the supported range", () => {
    expect(() => new TurretRotation({ quickTurnDurationMs: 119 })).toThrow(
      RangeError,
    );
    expect(() => new TurretRotation({ quickTurnDurationMs: 151 })).toThrow(
      RangeError,
    );
  });
});
