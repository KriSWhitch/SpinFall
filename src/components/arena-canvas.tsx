"use client";

import {
  useEffect,
  useRef,
  type DragEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";

import {
  renderArena,
  type ArenaWeaponSectorPreview,
  type ArenaRenderState,
  type WeaponSlotRenderState,
  type WeaponSector,
} from "@/game/engine/canvas-renderer";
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
import { getSlotWorldAngleDeg } from "@/game/engine/turret-angles";
import {
  CORE_CONFIG,
  STARTER_GATLING_CONFIG,
} from "@/game/config/game-config";

const PREVIEW_SECTORS: readonly WeaponSector[] = [
  {
    slotIndex: 0,
    range: STARTER_GATLING_CONFIG.range,
    angleDeg: STARTER_GATLING_CONFIG.sectorAngleDeg,
  },
];

const PREVIEW_WEAPON_SLOTS: readonly WeaponSlotRenderState[] = [
  {
    weaponType: "gatling",
    slotIndex: 0,
    rarity: "common",
    level: 1,
    activeMilestones: [],
    activeAffixes: [],
    damage: STARTER_GATLING_CONFIG.damage,
    maxTargets: STARTER_GATLING_CONFIG.maxTargets,
    cooldownMs: STARTER_GATLING_CONFIG.attackIntervalMs,
    range: STARTER_GATLING_CONFIG.range,
    sectorAngleDeg: STARTER_GATLING_CONFIG.sectorAngleDeg,
  },
];

const PREVIEW_FRAME: ArenaRenderState = {
  turretAngleDeg: 0,
  sectors: PREVIEW_SECTORS,
  weaponSlots: PREVIEW_WEAPON_SLOTS,
  weaponAttackEffects: [],
  enemies: [],
  rewardPickups: [],
};

interface CanvasViewport {
  width: number;
  height: number;
}

export interface ArenaCanvasController {
  draw(frame: ArenaRenderState): void;
  getViewport(): CanvasViewport | null;
}

export type ArenaLoadoutDragSource =
  | { readonly type: "stash"; readonly index: number }
  | { readonly type: "slot"; readonly index: number };

interface ArenaCanvasProps {
  isInteractionDisabled?: boolean;
  onCoreHoverChange?: (hovered: boolean) => void;
  onReady?: (controller: ArenaCanvasController | null) => void;
  onSlotClick?: (slotIndex: number) => void;
  onSlotDrop?: (
    slotIndex: number,
    source: ArenaLoadoutDragSource,
  ) => void;
  onSlotPreviewChange?: (
    slotIndex: number | null,
    source: ArenaLoadoutDragSource | null,
  ) => void;
  preview?: ArenaWeaponSectorPreview | null;
}

export function ArenaCanvas({
  isInteractionDisabled = false,
  onCoreHoverChange,
  onReady,
  onSlotClick,
  onSlotDrop,
  onSlotPreviewChange,
  preview = null,
}: ArenaCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoveredSlotIndexRef = useRef<number | null>(null);
  const hoveredCoreRef = useRef(false);
  const onCoreHoverChangeRef = useRef(onCoreHoverChange);
  const previewKeyRef = useRef<string | null>(null);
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
    previewRef.current = preview;
    drawRef.current();
  }, [preview]);

  const reportPreviewChange = (
    slotIndex: number | null,
    source: ArenaLoadoutDragSource | null,
  ): void => {
    const previewKey =
      slotIndex === null || source === null
        ? null
        : `${source.type}:${source.index}:${slotIndex}`;
    if (previewKeyRef.current === previewKey) {
      return;
    }
    previewKeyRef.current = previewKey;
    onSlotPreviewChange?.(slotIndex, source);
  };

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

  const getSlotIndexFromPointer = (
    event: MouseEvent<HTMLCanvasElement> | DragEvent<HTMLCanvasElement>,
  ): number | null => {
    const frame = frameRef.current;
    const rect = event.currentTarget.getBoundingClientRect();
    const viewport = getCanvasWorldViewport(rect.width, rect.height);
    const point = canvasPointToWorldPoint(
      clientToCanvasPoint(event.clientX, event.clientY, rect),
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
  };

  const handleClick = (event: MouseEvent<HTMLCanvasElement>): void => {
    const slotIndex = getSlotIndexFromPointer(event);
    if (slotIndex !== null) {
      onSlotClick?.(slotIndex);
    }
  };

  const handleDragStart = (event: DragEvent<HTMLCanvasElement>): void => {
    const slotIndex = getSlotIndexFromPointer(event);
    const hasWeapon = frameRef.current.weaponSlots.some(
      (weapon) => weapon.slotIndex === slotIndex,
    );
    if (slotIndex === null || !hasWeapon) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.setData("text/plain", `slot:${slotIndex}`);
    event.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (event: DragEvent<HTMLCanvasElement>): void => {
    const slotIndex = getSlotIndexFromPointer(event);
    if (slotIndex !== null) {
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      reportPreviewChange(
        slotIndex,
        parseArenaLoadoutDragSource(
          event.dataTransfer.getData("text/plain"),
        ),
      );
    } else {
      reportPreviewChange(null, null);
    }
  };

  const handleDrop = (event: DragEvent<HTMLCanvasElement>): void => {
    const slotIndex = getSlotIndexFromPointer(event);
    const source = parseArenaLoadoutDragSource(
      event.dataTransfer.getData("text/plain"),
    );
    if (slotIndex === null || !source) {
      reportPreviewChange(null, null);
      return;
    }
    event.preventDefault();
    onSlotDrop?.(slotIndex, source);
    reportPreviewChange(null, null);
  };

  const handleDragEnd = (): void => {
    reportPreviewChange(null, null);
  };

  return (
    <canvas
      ref={canvasRef}
      width={960}
      height={640}
      className="arena-canvas"
      role="img"
      aria-label="Arena with a stationary core, six turret slots, and one active weapon sector"
      draggable
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragLeave={handleDragEnd}
      onDragEnd={handleDragEnd}
      onDrop={handleDrop}
    />
  );
}

export function parseArenaLoadoutDragSource(
  transferValue: string,
): ArenaLoadoutDragSource | null {
  const match = /^(stash|slot):(\d+)$/.exec(transferValue);
  if (!match) {
    return null;
  }

  const index = Number(match[2]);
  const maxIndex = match[1] === "stash" ? 9 : 5;
  if (!Number.isInteger(index) || index < 0 || index > maxIndex) {
    return null;
  }
  return match[1] === "stash"
    ? { type: "stash", index }
    : { type: "slot", index };
}

function getCanvasLabel(
  sectors: readonly WeaponSector[],
  weaponSlots: readonly WeaponSlotRenderState[],
  slotIndex: number | null,
  turretAngleDeg: number,
): string {
  const weapon = weaponSlots.find((item) => item.slotIndex === slotIndex);
  if (weapon?.weaponType === "amplifier") {
    const milestones = weapon.activeMilestones
      .map((milestone) => `${milestone.kind.replaceAll("-", " ")} ${milestone.amount}`)
      .join(", ");
    return `Arena with six turret slots. Slot ${weapon.slotIndex + 1}, Amplifier, ${weapon.rarity} rarity, level ${weapon.level}, +${Math.round(weapon.damageBonus * 100)}% damage and +${Math.round(weapon.attackSpeedBonus * 100)}% attack speed${milestones ? `, milestones ${milestones}` : ""}, no direct attack or cooldown.`;
  }

  const sector = sectors.find((item) => item.slotIndex === slotIndex);
  if (!sector || !weapon) {
    const sectorDescription =
      sectors.length === 1
        ? "one active weapon sector"
        : `${sectors.length} active weapon sectors`;
    return `Arena with a stationary core, six turret slots, and ${sectorDescription}.`;
  }

  const angleDeg = getSlotWorldAngleDeg(turretAngleDeg, sector.slotIndex);
  const weaponDetails =
    weapon.weaponType === "scatter"
      ? `${weapon.damage} damage per pellet, ${weapon.pelletCount} pellets`
      : weapon.weaponType === "railgun"
        ? `${weapon.damage} damage per hit, up to ${weapon.maxHits} hits`
        : weapon.weaponType === "tesla"
          ? `${weapon.damage} damage per hit, up to ${weapon.maxJumps} jumps`
          : `${weapon.damage} damage per shot, up to ${weapon.maxTargets} targets`;
  const milestones = weapon.activeMilestones
    .map((milestone) => `${milestone.kind.replaceAll("-", " ")} ${milestone.amount}`)
    .join(", ");
  return `Arena with six turret slots. Slot ${sector.slotIndex + 1}, ${weapon.weaponType}, ${weapon.rarity} rarity, level ${weapon.level}, ${weaponDetails}${milestones ? `, milestones ${milestones}` : ""}, ${Math.round(weapon.cooldownMs)} millisecond cooldown, bearing ${angleDeg.toFixed(1)} degrees, range ${sector.range}, sector ${sector.angleDeg} degrees.`;
}
