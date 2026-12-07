import { createPortal } from "react-dom";
import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type {
  LoadoutQuickbarProps,
  QuickbarTooltipPosition,
} from "./loadout-quickbar.types";
import {
  getStashCellContent,
  getStashCellDetails,
  getStashCellLabel,
} from "./stash-presentation";
import controls from "@/features/shared/controls.module.css";
import styles from "./loadout.module.css";

export function LoadoutQuickbar({
  stash,
  draggedSource,
  level,
  xpIntoCurrentLevel,
  xpForNextLevel,
  xpProgressPercent,
  selectedCellIndex,
  message,
  forgeableWeaponCount,
  isForgeDisabled,
  onSelectCell,
  onOpenForge,
}: LoadoutQuickbarProps) {
  const [inspection, setInspection] = useState<{
    readonly hoveredCellIndex: number | null;
    readonly focusedCellIndex: number | null;
    readonly trigger: "hover" | "focus" | null;
  }>({
    hoveredCellIndex: null,
    focusedCellIndex: null,
    trigger: null,
  });
  const [tooltipPosition, setTooltipPosition] =
    useState<QuickbarTooltipPosition | null>(null);
  const stashCellRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const inspectedCellIndex =
    draggedSource !== null
      ? null
      : (inspection.trigger === "hover"
          ? inspection.hoveredCellIndex
          : inspection.trigger === "focus"
            ? inspection.focusedCellIndex
            : null) ?? selectedCellIndex;
  const inspectedDetails = useMemo(
    () =>
      inspectedCellIndex === null
        ? null
        : getStashCellDetails(stash[inspectedCellIndex] ?? null),
    [inspectedCellIndex, stash],
  );

  useLayoutEffect(() => {
    if (inspectedCellIndex === null || !inspectedDetails) {
      return;
    }

    const cell = stashCellRefs.current[inspectedCellIndex];
    const tooltip = tooltipRef.current;
    if (!cell || !tooltip) {
      return;
    }

    const updatePosition = (): void => {
      const bounds = cell.getBoundingClientRect();
      const tooltipHeight = tooltip.getBoundingClientRect().height;
      const width = Math.min(320, Math.max(1, window.innerWidth - 24));
      const minLeft = 12 + width / 2;
      const maxLeft = window.innerWidth - 12 - width / 2;
      const left = Math.min(
        Math.max(bounds.left + bounds.width / 2, minLeft),
        maxLeft,
      );
      const aboveTop = bounds.top - 8;
      const belowTop = bounds.bottom + 8;
      const fitsAbove = aboveTop - tooltipHeight >= 12;
      const fitsBelow =
        belowTop + tooltipHeight <= window.innerHeight - 12;
      const placement = fitsAbove || !fitsBelow ? "above" : "below";

      setTooltipPosition({
        left,
        top:
          placement === "above"
            ? Math.max(tooltipHeight + 12, aboveTop)
            : belowTop,
        width,
        placement,
      });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [inspectedCellIndex, inspectedDetails]);

  return (
    <section
      className={`grid gap-[clamp(8px,0.7vw,14px)] border-t px-[clamp(12px,1.5vw,30px)] py-[clamp(9px,1vw,20px)] max-[640px]:p-1.5 ${styles.quickbar}`}
      aria-label="Weapon and chip stash"
    >
      <div className="mx-auto grid mb-0.5 w-[min(100%,1120px)] gap-[5px] font-mono text-[clamp(10px,0.72vw,13px)] tracking-[0.06em] max-[640px]:mb-px max-[640px]:gap-[3px] max-[640px]:text-[9px]">
        <div className="flex justify-between gap-3 text-[#b8cbd7]">
          <span>LEVEL {level}</span>
          <span>
            {xpForNextLevel === null
              ? "MAX LEVEL"
              : `${xpIntoCurrentLevel} / ${xpForNextLevel} XP`}
          </span>
        </div>
        <div
          className={`h-2 overflow-hidden rounded-full max-[640px]:h-1.5 ${styles.xpTrack}`}
          role="progressbar"
          aria-label="Experience progress"
          aria-valuemin={0}
          aria-valuemax={xpForNextLevel ?? 1}
          aria-valuenow={xpForNextLevel === null ? 1 : xpIntoCurrentLevel}
          aria-valuetext={
            xpForNextLevel === null
              ? `Level ${level}, maximum level`
              : `Level ${level}, ${xpIntoCurrentLevel} of ${xpForNextLevel} XP`
          }
        >
          <div
            className={`h-full rounded-full ${styles.xpFill}`}
            style={{ width: `${xpProgressPercent}%` }}
          />
        </div>
      </div>
      <div className="grid grid-cols-[repeat(10,minmax(0,1fr))] gap-[clamp(6px,0.55vw,11px)] max-[640px]:grid-cols-[repeat(5,minmax(0,1fr))] max-[640px]:grid-rows-[repeat(2,50px)] max-[640px]:gap-1">
        {stash.map((cell, index) => (
          <button
            key={index}
            ref={(element) => {
              stashCellRefs.current[index] = element;
            }}
            className={`relative grid min-h-[clamp(60px,8vh,92px)] min-w-0 cursor-pointer touch-none select-none content-center justify-items-center gap-[clamp(4px,0.45vw,8px)] rounded-[9px] px-[clamp(4px,0.35vw,7px)] pt-[clamp(14px,1.3vh,22px)] pb-1.5 text-center font-mono text-[clamp(13px,1vw,18px)] font-semibold max-[640px]:h-[50px] max-[640px]:min-h-[50px] max-[640px]:gap-0 max-[640px]:px-[3px] max-[640px]:pt-[9px] max-[640px]:pb-[5px] max-[640px]:text-[10px] max-[640px]:leading-[1.05] ${styles.quickbarCell}`}
            type="button"
            data-stash-index={index}
            data-dragging={
              draggedSource?.type === "stash" &&
              draggedSource.index === index
                ? "true"
                : undefined
            }
            aria-label={getStashCellLabel(cell, index)}
            aria-describedby={
              inspectedCellIndex === index && inspectedDetails
                ? `quickbar-item-details-${index}`
                : undefined
            }
            aria-pressed={selectedCellIndex === index}
            aria-keyshortcuts={index === 9 ? "0" : String(index + 1)}
            draggable={false}
            onPointerEnter={(event) => {
              if (event.pointerType === "touch") {
                return;
              }
              setInspection((current) => ({
                ...current,
                hoveredCellIndex: cell ? index : null,
                trigger: "hover",
              }));
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === "touch") {
                return;
              }
              setInspection((current) => ({
                ...current,
                hoveredCellIndex: null,
                trigger:
                  current.trigger === "hover"
                    ? current.focusedCellIndex === null
                      ? null
                      : "focus"
                    : current.trigger,
              }));
            }}
            onFocus={(event) => {
              if (!event.currentTarget.matches(":focus-visible")) {
                return;
              }
              setInspection((current) => ({
                ...current,
                focusedCellIndex: cell ? index : null,
                trigger: "focus",
              }));
            }}
            onBlur={() => {
              setInspection((current) => {
                const hasFocus = current.focusedCellIndex === index;
                return {
                  ...current,
                  focusedCellIndex: hasFocus
                    ? null
                    : current.focusedCellIndex,
                  trigger:
                    current.trigger === "focus" && hasFocus
                      ? current.hoveredCellIndex === null
                        ? null
                        : "hover"
                      : current.trigger,
                };
              });
            }}
            onClick={(event) => {
              if (event.detail === 0) {
                onSelectCell(index);
              }
            }}
          >
            <span className="absolute top-[clamp(4px,0.4vw,8px)] left-[clamp(6px,0.55vw,11px)] text-[clamp(10px,0.68vw,13px)] text-[#b2c2cf] max-[640px]:top-0.5 max-[640px]:left-1 max-[640px]:text-[9px]">
              {index === 9 ? "0" : index + 1}
            </span>
            <span className="max-w-full overflow-hidden text-ellipsis">
              {getStashCellContent(cell)}
            </span>
            {cell?.kind === "chip" && (
              <span className="text-[clamp(11px,0.72vw,14px)] text-[#fbbf24] max-[640px]:absolute max-[640px]:right-[3px] max-[640px]:bottom-0.5 max-[640px]:text-[9px]">
                x{cell.count}
              </span>
            )}
          </button>
        ))}
      </div>
      {inspectedCellIndex !== null &&
        inspectedDetails &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={tooltipRef}
            id={`quickbar-item-details-${inspectedCellIndex}`}
            className={styles.quickbarTooltip}
            role="tooltip"
            style={{
              left: tooltipPosition?.left ?? 0,
              top: tooltipPosition?.top ?? 0,
              width:
                tooltipPosition?.width ??
                "min(320px, calc(100vw - 24px))",
              maxHeight: "calc(100dvh - 24px)",
              transform:
                tooltipPosition?.placement === "below"
                  ? "translate(-50%, 0)"
                  : "translate(-50%, -100%)",
              visibility: tooltipPosition ? "visible" : "hidden",
            }}
          >
            <strong>{inspectedDetails.title}</strong>
            <span>{inspectedDetails.subtitle}</span>
            <ul>
              {inspectedDetails.lines.map((line, lineIndex) => (
                <li key={lineIndex}>{line}</li>
              ))}
            </ul>
          </div>,
          document.body,
        )}
      <p className="m-0 h-8 overflow-auto [overflow-wrap:anywhere] font-mono text-xs leading-4 text-[#c1d0da]" aria-live="polite">
        {message}
      </p>
      <div className="flex items-center justify-between gap-3 max-[640px]:items-stretch max-[640px]:flex-col max-[640px]:gap-1.5">
        <p className="m-0 h-8 overflow-auto [overflow-wrap:anywhere] text-xs leading-4 text-[#b7c8d4]">
          {forgeableWeaponCount > 0
            ? "Duplicate weapons can be fused or reforged while ready or paused."
            : "Find two copies of the same weapon type to unlock fusion and reforge."}
        </p>
        <button
          className={`${controls.pauseButton} flex-[0_0_auto] whitespace-nowrap px-3 py-2 max-[640px]:w-full`}
          type="button"
          aria-haspopup="dialog"
          disabled={isForgeDisabled}
          onClick={onOpenForge}
        >
          Forge duplicate weapons
        </button>
      </div>
    </section>
  );
}
