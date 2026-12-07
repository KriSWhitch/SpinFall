import { describe, expect, it } from "vitest";

import {
  canvasPointToWorldPoint,
  clientToCanvasPoint,
  getCanvasBackingSize,
  getCanvasWorldViewport,
  getOccupiedWeaponSlotAtPoint,
  getSectorAtPoint,
  getSlotAtPoint,
  getTurretBodySlotAtPoint,
  getTurretSlotCenter,
  getVisibleHoveredSlotIndex,
} from "../../../src/game/engine/canvas-viewport";
import { getSlotWorldAngleDeg } from "../../../src/game/engine/turret-angles";
import { WEAPON_CONFIGS } from "../../../src/game/config/game-config";

describe("Canvas viewport", () => {
  it("hits the rotated turret body but not the surrounding area", () => {
    const width = 840;
    const height = 1000;
    const turretAngle = 25;
    const slotIndex = 1;
    const center = getTurretSlotCenter(width, height, turretAngle, slotIndex, width * 0.27);
    const normal = (getSlotWorldAngleDeg(turretAngle, slotIndex) + 30) * Math.PI / 180;
    const pointAt = (distance: number) => ({
      x: center.x + Math.cos(normal) * distance,
      y: center.y + Math.sin(normal) * distance,
    });

    expect(getTurretBodySlotAtPoint(pointAt(32), width, height, turretAngle)).toBe(slotIndex);
    expect(getTurretBodySlotAtPoint(pointAt(35), width, height, turretAngle)).toBeNull();
    expect(getTurretBodySlotAtPoint(pointAt(44), width, height, turretAngle)).toBeNull();
  });

  it("scales the backing store by device pixel ratio", () => {
    expect(getCanvasBackingSize(900, 600, 2)).toEqual({
      width: 1800,
      height: 1200,
    });
  });

  it("keeps mobile gameplay at reference world scale and hit-tests scaled slots", () => {
    const canvasWidth = 390;
    const canvasHeight = 632;
    const viewport = getCanvasWorldViewport(canvasWidth, canvasHeight);
    const orbitRadius = Math.min(viewport.width, viewport.height) * 0.27;
    const slotCenter = getTurretSlotCenter(
      viewport.width,
      viewport.height,
      0,
      1,
      orbitRadius,
    );
    const canvasPoint = {
      x: slotCenter.x * viewport.scale,
      y: slotCenter.y * viewport.scale,
    };
    const worldPoint = canvasPointToWorldPoint(canvasPoint, viewport.scale);

    expect(viewport.scale).toBeCloseTo(390 / 840);
    expect(viewport.width).toBeCloseTo(840);
    expect(
      Math.min(viewport.width, viewport.height) * 0.46,
    ).toBeGreaterThan(WEAPON_CONFIGS.railgun.range);
    expect(
      getSlotAtPoint(
        worldPoint,
        viewport.width,
        viewport.height,
        0,
        orbitRadius,
        Math.min(viewport.width, viewport.height) * 0.055,
      ),
    ).toBe(1);
  });

  it("preserves canonical ranges and slot hit-testing across viewport shapes", () => {
    const sizes = [
      { width: 390, height: 844 },
      { width: 1_600, height: 900 },
      { width: 900, height: 1_600 },
    ];

    for (const size of sizes) {
      const viewport = getCanvasWorldViewport(size.width, size.height);
      expect(Math.min(viewport.width, viewport.height)).toBeCloseTo(840);
      expect(
        Math.min(viewport.width, viewport.height) * 0.46,
      ).toBeGreaterThan(WEAPON_CONFIGS.railgun.range);

      const slotIndex = 1;
      const orbitRadius = Math.min(viewport.width, viewport.height) * 0.27;
      const slotCenter = getTurretSlotCenter(
        viewport.width,
        viewport.height,
        0,
        slotIndex,
        orbitRadius,
      );
      const pointer = canvasPointToWorldPoint(
        {
          x: slotCenter.x * viewport.scale,
          y: slotCenter.y * viewport.scale,
        },
        viewport.scale,
      );

      expect(
        getSlotAtPoint(
          pointer,
          viewport.width,
          viewport.height,
          0,
          orbitRadius,
          Math.min(viewport.width, viewport.height) * 0.055,
        ),
      ).toBe(slotIndex);

      const angleRad =
        (getSlotWorldAngleDeg(0, slotIndex) * Math.PI) / 180;
      const rangePointRadius = WEAPON_CONFIGS.railgun.range - 1;
      const rangePoint = canvasPointToWorldPoint(
        {
          x:
            (viewport.width / 2 +
              Math.cos(angleRad) * rangePointRadius) *
            viewport.scale,
          y:
            (viewport.height / 2 +
              Math.sin(angleRad) * rangePointRadius) *
            viewport.scale,
        },
        viewport.scale,
      );

      expect(
        getSectorAtPoint(
          rangePoint,
          viewport.width,
          viewport.height,
          0,
          [
            {
              slotIndex,
              range: WEAPON_CONFIGS.railgun.range,
              angleDeg: WEAPON_CONFIGS.railgun.sectorAngleDeg,
            },
          ],
        ),
      ).toBe(slotIndex);
    }
  });

  it("maps pointer coordinates and hit-tests slots after a resize", () => {
    const resizedRect = {
      left: 40,
      top: 24,
      width: 900,
      height: 600,
    };
    const orbitRadius = 162;
    const slotIndex = 1;
    const slotCenter = getTurretSlotCenter(
      resizedRect.width,
      resizedRect.height,
      330,
      slotIndex,
      orbitRadius,
    );
    const pointer = clientToCanvasPoint(
      resizedRect.left + slotCenter.x,
      resizedRect.top + slotCenter.y,
      resizedRect,
    );

    expect(
      getSlotAtPoint(
        pointer,
        resizedRect.width,
        resizedRect.height,
        330,
        orbitRadius,
        24,
      ),
    ).toBe(slotIndex);
  });

  it("allows hovering occupied slots without attack sectors", () => {
    const point = getTurretSlotCenter(600, 600, 0, 1, 162);

    expect(
      getOccupiedWeaponSlotAtPoint(point, 600, 600, 0, 162, 24, [0, 1]),
    ).toBe(1);
    expect(
      getOccupiedWeaponSlotAtPoint(point, 600, 600, 0, 162, 24, [0]),
    ).toBeNull();
  });

  it("maps a resized pointer to a weapon sector in arena coordinates", () => {
    const resizedRect = {
      left: 40,
      top: 24,
      width: 900,
      height: 600,
    };
    const radius = 150;
    const angleRad = (30 * Math.PI) / 180;
    const pointer = clientToCanvasPoint(
      resizedRect.left + resizedRect.width / 2 + Math.cos(angleRad) * radius,
      resizedRect.top + resizedRect.height / 2 + Math.sin(angleRad) * radius,
      resizedRect,
    );

    expect(
      getSectorAtPoint(
        pointer,
        resizedRect.width,
        resizedRect.height,
        330,
        [{ slotIndex: 1, range: 200, angleDeg: 60 }],
        20,
      ),
    ).toBe(1);
  });

  it("selects the closest overlapping sector centerline and breaks ties by slot", () => {
    const sectors = [
      { slotIndex: 1, range: 250, angleDeg: 90 },
      { slotIndex: 0, range: 250, angleDeg: 90 },
    ];
    const pointAt = (angleDeg: number) => {
      const angleRad = (angleDeg * Math.PI) / 180;
      return {
        x: 300 + Math.cos(angleRad) * 100,
        y: 300 + Math.sin(angleRad) * 100,
      };
    };

    expect(getSectorAtPoint(pointAt(42), 600, 600, 0, sectors, 20)).toBe(1);
    expect(getSectorAtPoint(pointAt(30), 600, 600, 0, sectors, 20)).toBe(0);
    expect(getSectorAtPoint(pointAt(0), 600, 600, 0, sectors, 20)).toBe(0);
    expect(
      getSectorAtPoint(pointAt(0), 600, 600, 0, sectors, 100),
    ).toBeNull();
  });

  it("rejects empty viewports and invalid pixel ratios", () => {
    expect(() => getCanvasWorldViewport(0, 600)).toThrow(RangeError);
    expect(() => getCanvasBackingSize(900, 600, 0)).toThrow(RangeError);
    expect(() =>
      clientToCanvasPoint(10, 10, { left: 0, top: 0, width: 0, height: 20 }),
    ).toThrow(RangeError);
  });

  it("keeps hovered slot readouts available while paused", () => {
    expect(getVisibleHoveredSlotIndex(2, false)).toBe(2);
    expect(getVisibleHoveredSlotIndex(2, true)).toBeNull();
  });
});
