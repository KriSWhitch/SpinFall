"use client";

import {
  useEffect,
  useRef,
  type MouseEvent,
  type PointerEvent,
} from "react";

import { renderArena } from "@/game/arena/rendering/canvas-renderer";
import {
  type ArenaWeaponSectorPreview,
  type ArenaRenderState,
} from "@/game/arena/arena-render-state.types";
import {
  canvasPointToWorldPoint,
  clientToCanvasPoint,
  getCanvasBackingSize,
  getCanvasWorldViewport,
  getOccupiedWeaponSlotAtPoint,
  getSectorAtPoint,
  getSlotAtPoint,
  getVisibleHoveredSlotIndex,
} from "@/game/engine/canvas-viewport";
import { CORE_CONFIG } from "@/game/config/game-config";
import type { ArenaCanvasController, ArenaCanvasProps } from "./arena-canvas.types";
import { getCanvasLabel } from "./arena-canvas.helpers";
import { PREVIEW_FRAME } from "./arena-canvas.constants";

function getSlotIndexAt(
  canvas: HTMLCanvasElement | null,
  frame: ArenaRenderState,
  clientX: number,
  clientY: number,
): number | null {
  if (!canvas) {
    return null;
  }
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return null;
  }
  const viewport = getCanvasWorldViewport(rect.width, rect.height);
  const point = canvasPointToWorldPoint(
    clientToCanvasPoint(clientX, clientY, rect),
    viewport.scale,
  );
  return getSlotAtPoint(
    point,
    viewport.width,
    viewport.height,
    frame.turretAngleDeg,
    Math.min(viewport.width, viewport.height) * 0.27,
    Math.min(viewport.width, viewport.height) * 0.055,
  );
}

function getOccupiedSlotIndexAt(
  canvas: HTMLCanvasElement | null,
  frame: ArenaRenderState,
  clientX: number,
  clientY: number,
): number | null {
  const slotIndex = getSlotIndexAt(canvas, frame, clientX, clientY);
  return slotIndex !== null &&
    frame.weaponSlots.some((weapon) => weapon.slotIndex === slotIndex)
    ? slotIndex
    : null;
}

export function ArenaCanvas({
  isInteractionDisabled = false,
  selectedSlotIndex = null,
  draggedSlotIndex = null,
  onCoreHoverChange,
  onReady,
  onSlotClick,
  preview = null,
}: ArenaCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoveredSlotIndexRef = useRef<number | null>(null);
  const selectedSlotIndexRef = useRef<number | null>(selectedSlotIndex);
  const draggedSlotIndexRef = useRef<number | null>(draggedSlotIndex);
  const hoveredCoreRef = useRef(false);
  const onCoreHoverChangeRef = useRef(onCoreHoverChange);
  const previewRef = useRef<ArenaWeaponSectorPreview | null>(preview);
  const isInteractionDisabledRef = useRef(isInteractionDisabled);
  const drawRef = useRef<() => void>(() => {});
  const frameRef = useRef<ArenaRenderState>(PREVIEW_FRAME);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      throw new Error("Arena canvas was not mounted.");
    }

    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas 2D context is unavailable.");
    }

    const render = (): void => {
      const { width, height } = canvas.getBoundingClientRect();
      if (width <= 0 || height <= 0) {
        return;
      }

      const viewport = getCanvasWorldViewport(width, height);
      const pixelRatio =
        Number.isFinite(window.devicePixelRatio) && window.devicePixelRatio > 0
          ? window.devicePixelRatio
          : 1;
      const backingSize = getCanvasBackingSize(width, height, pixelRatio);

      if (canvas.width !== backingSize.width) {
        canvas.width = backingSize.width;
      }
      if (canvas.height !== backingSize.height) {
        canvas.height = backingSize.height;
      }

      context.setTransform(
        (canvas.width / width) * viewport.scale,
        0,
        0,
        (canvas.height / height) * viewport.scale,
        0,
        0,
      );
      const frame = frameRef.current;
      const currentPreview = previewRef.current;
      const sectors = currentPreview
        ? [
            ...frame.sectors.filter(
              (sector) =>
                sector.slotIndex !== currentPreview.sector.slotIndex,
            ),
            currentPreview.sector,
          ]
        : frame.sectors;
      const weaponSlots = currentPreview
        ? [
            ...frame.weaponSlots.filter(
              (weapon) =>
                weapon.slotIndex !== currentPreview.weaponSlot.slotIndex,
            ),
            currentPreview.weaponSlot,
          ]
        : frame.weaponSlots;
      const highlightedSlotIndex =
        currentPreview?.sector.slotIndex ??
        selectedSlotIndexRef.current ??
        getVisibleHoveredSlotIndex(
          hoveredSlotIndexRef.current,
          isInteractionDisabledRef.current,
        );
      renderArena(context, {
        width: viewport.width,
        height: viewport.height,
        ...frame,
        sectors,
        weaponSlots,
        highlightedSlotIndex,
        draggedSlotIndex: draggedSlotIndexRef.current,
      });
      canvas.setAttribute(
        "aria-label",
        getCanvasLabel(
          sectors,
          weaponSlots,
          highlightedSlotIndex,
          frame.turretAngleDeg,
        ),
      );
    };

    const controller: ArenaCanvasController = {
      draw: (frame) => {
        frameRef.current = frame;
        render();
      },
      getViewport: () => {
        const { width, height } = canvas.getBoundingClientRect();
        if (width <= 0 || height <= 0) {
          return null;
        }
        const viewport = getCanvasWorldViewport(width, height);
        return { width: viewport.width, height: viewport.height };
      },
      getSlotIndexAt: (clientX, clientY) =>
        getSlotIndexAt(canvas, frameRef.current, clientX, clientY),
      getOccupiedSlotIndexAt: (clientX, clientY) =>
        getOccupiedSlotIndexAt(canvas, frameRef.current, clientX, clientY),
    };

    drawRef.current = render;
    const resizeObserver = new ResizeObserver(render);
    resizeObserver.observe(canvas);
    window.addEventListener("resize", render);
    render();
    onReady?.(controller);

    return () => {
      onReady?.(null);
      resizeObserver.disconnect();
      window.removeEventListener("resize", render);
      drawRef.current = () => {};
    };
  }, [onReady]);

  useEffect(() => {
    onCoreHoverChangeRef.current = onCoreHoverChange;
  }, [onCoreHoverChange]);

  useEffect(() => {
    isInteractionDisabledRef.current = isInteractionDisabled;
    if (isInteractionDisabled) {
      hoveredSlotIndexRef.current = null;
      if (hoveredCoreRef.current) {
        hoveredCoreRef.current = false;
        onCoreHoverChangeRef.current?.(false);
      }
    }
    drawRef.current();
  }, [isInteractionDisabled]);

  useEffect(() => {
    selectedSlotIndexRef.current = selectedSlotIndex;
    drawRef.current();
  }, [selectedSlotIndex]);

  useEffect(() => {
    draggedSlotIndexRef.current = draggedSlotIndex;
    drawRef.current();
  }, [draggedSlotIndex]);

  useEffect(() => {
    previewRef.current = preview;
    drawRef.current();
  }, [preview]);

  const handlePointerMove = (
    event: PointerEvent<HTMLCanvasElement>,
  ): void => {
    if (isInteractionDisabledRef.current) {
      return;
    }

    const frame = frameRef.current;
    const rect = event.currentTarget.getBoundingClientRect();
    const viewport = getCanvasWorldViewport(rect.width, rect.height);
    const point = canvasPointToWorldPoint(
      clientToCanvasPoint(event.clientX, event.clientY, rect),
      viewport.scale,
    );
    const centerX = viewport.width / 2;
    const centerY = viewport.height / 2;
    const coreRadius = Math.min(viewport.width, viewport.height) * CORE_CONFIG.radiusRatio;
    const isCoreHovered =
      Math.hypot(point.x - centerX, point.y - centerY) <= coreRadius;
    if (hoveredCoreRef.current !== isCoreHovered) {
      hoveredCoreRef.current = isCoreHovered;
      onCoreHoverChangeRef.current?.(isCoreHovered);
    }

    const orbitRadius = Math.min(viewport.width, viewport.height) * 0.27;
    const hitRadius = Math.min(viewport.width, viewport.height) * 0.055;
    const installedSlotIndex = isCoreHovered
      ? null
      : getOccupiedWeaponSlotAtPoint(
        point,
        viewport.width,
        viewport.height,
        frame.turretAngleDeg,
        orbitRadius,
        hitRadius,
        frame.weaponSlots.map((weapon) => weapon.slotIndex),
      );
    const slotIndex = isCoreHovered
      ? null
      : installedSlotIndex ??
        getSectorAtPoint(
          point,
          viewport.width,
          viewport.height,
          frame.turretAngleDeg,
          frame.sectors,
          coreRadius,
        );

    if (hoveredSlotIndexRef.current !== slotIndex) {
      hoveredSlotIndexRef.current = slotIndex;
      drawRef.current();
    }
  };

  const handlePointerLeave = (): void => {
    if (hoveredCoreRef.current) {
      hoveredCoreRef.current = false;
      onCoreHoverChangeRef.current?.(false);
    }
    if (hoveredSlotIndexRef.current !== null) {
      hoveredSlotIndexRef.current = null;
      drawRef.current();
    }
  };

  const handleClick = (event: MouseEvent<HTMLCanvasElement>): void => {
    if (event.detail !== 0) {
      return;
    }
    const canvas = canvasRef.current;
    const slotIndex = getSlotIndexAt(
      canvas,
      frameRef.current,
      event.clientX,
      event.clientY,
    );
    if (slotIndex !== null) {
      onSlotClick?.(slotIndex);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      width={960}
      height={640}
      className="block h-full w-full touch-none select-none bg-[#07111c]"
      data-arena-surface="true"
      role="img"
      aria-label="Arena with a stationary core, six turret slots, and one active weapon sector"
      draggable={false}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
    />
  );
}
