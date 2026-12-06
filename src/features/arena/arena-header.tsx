import Link from "next/link";

import controls from "@/features/shared/controls.module.css";
import type { ArenaHeaderProps } from "./arena-header.types";
import styles from "./arena.module.css";

export function ArenaHeader({
  phase,
  outcome,
  elapsedTime,
  coreHealth,
  maxCoreHealth,
  isTestArena,
  settingsOpen,
  hasPendingReward,
  hasOpenForge,
  hasPendingQuickFusion,
  onTogglePause,
  onOpenSettings,
  onContinueFromSettings,
  onExitTestArena,
  onReturnToMainMenu,
}: ArenaHeaderProps) {
  const isReady = phase === "ready";
  const isPaused = phase === "paused" || isReady;
  const isEnded = phase === "ended";

  return (
    <div className={`flex min-h-[clamp(60px,7vh,88px)] items-center justify-between gap-3 border-b border-[rgba(120,153,180,0.12)] px-[clamp(12px,1.5vw,30px)] py-[clamp(8px,1vh,16px)] max-[640px]:grid max-[640px]:grid-cols-[auto_1fr] max-[640px]:gap-x-2.5 max-[640px]:gap-y-1.5 max-[640px]:p-[7px] ${styles.landscapeHeader}`}>
      <div
        className={`inline-flex items-center gap-[clamp(8px,0.6vw,12px)] rounded-full px-[clamp(10px,0.9vw,17px)] py-[clamp(7px,0.7vw,13px)] font-mono text-[clamp(12px,0.85vw,16px)] tracking-[0.06em] uppercase max-[640px]:px-2.5 max-[640px]:py-[7px] ${styles.statusPill} ${styles.landscapePill}`}
        data-phase={phase}
        aria-live="polite"
      >
        <span
          className={`h-[clamp(7px,0.5vw,10px)] w-[clamp(7px,0.5vw,10px)] ${styles.statusDot}`}
        />
        {phase === "running"
          ? "Active"
          : phase === "paused"
            ? "Paused"
            : phase === "ready"
              ? "Ready"
              : outcome === "victory"
                ? "Victory"
                : "Defeat"}
      </div>
      <div
        className={`flex items-center gap-[clamp(14px,1.8vw,34px)] font-mono max-[640px]:justify-end max-[640px]:gap-3 ${styles.landscapeMetrics}`}
        aria-live="polite"
      >
        <div className="flex items-baseline gap-[clamp(5px,0.45vw,9px)] max-[640px]:gap-1">
          <span className="text-[clamp(11px,0.72vw,14px)] tracking-[0.1em] text-[#b4c5d2]">
            TIME
          </span>
          <strong className={`text-[clamp(16px,1.15vw,24px)] font-semibold tracking-[0.04em] text-[#d7f9fc] ${styles.landscapeValue}`}>
            {elapsedTime}
          </strong>
        </div>
        <div className="flex items-baseline gap-[clamp(5px,0.45vw,9px)] max-[640px]:gap-1">
          <span className="text-[clamp(11px,0.72vw,14px)] tracking-[0.1em] text-[#b4c5d2]">
            CORE
          </span>
          <strong className={`text-[clamp(16px,1.15vw,24px)] font-semibold tracking-[0.04em] text-[#d7f9fc] ${styles.landscapeValue}`}>
            {Math.ceil(coreHealth)} / {maxCoreHealth}
          </strong>
        </div>
      </div>
      <div className={`flex flex-wrap items-center gap-[clamp(7px,0.75vw,14px)] max-[640px]:col-span-full max-[640px]:justify-between max-[640px]:gap-[5px] ${styles.landscapeActions}`}>
        <button
          className={`${controls.pauseButton} min-h-11 px-[clamp(12px,1vw,20px)] py-[clamp(9px,0.8vw,16px)] max-[640px]:flex-1 max-[640px]:px-[5px] max-[640px]:py-[7px] max-[640px]:whitespace-nowrap ${styles.landscapeControl}`}
          type="button"
          onClick={onTogglePause}
          aria-label={isReady ? "Start" : isPaused ? "Resume" : "Pause"}
          disabled={
            isEnded ||
            settingsOpen ||
            (hasPendingReward && isPaused)
          }
        >
          {isReady ? "Start" : isPaused ? "Resume" : "Pause"}
        </button>
        {isTestArena && onExitTestArena ? (
          <button
            className={`${controls.pauseButton} min-h-11 px-[clamp(12px,1vw,20px)] py-[clamp(9px,0.8vw,16px)] max-[640px]:flex-1 max-[640px]:px-[5px] max-[640px]:py-[7px] max-[640px]:whitespace-nowrap ${styles.landscapeControl}`}
            type="button"
            onClick={onExitTestArena}
          >
            Scenarios
          </button>
        ) : (
          <Link
            className={`${controls.pauseButton} inline-flex min-h-11 items-center justify-center px-[clamp(12px,1vw,20px)] py-[clamp(9px,0.8vw,16px)] no-underline max-[640px]:flex-1 max-[640px]:px-[5px] max-[640px]:py-[7px] max-[640px]:whitespace-nowrap ${styles.landscapeControl}`}
            href={isTestArena ? "/" : "/test-arena"}
          >
            {isTestArena ? "Standard" : "Test Arena"}
          </Link>
        )}
        {!isTestArena && isReady && onReturnToMainMenu && (
          <button
            className={`${controls.pauseButton} min-h-11 px-[clamp(12px,1vw,20px)] py-[clamp(9px,0.8vw,16px)] max-[640px]:flex-1 max-[640px]:px-[5px] max-[640px]:py-[7px] max-[640px]:whitespace-nowrap ${styles.landscapeControl}`}
            type="button"
            onClick={onReturnToMainMenu}
          >
            Main Menu
          </button>
        )}
        <button
          className={`${controls.pauseButton} min-h-11 px-[clamp(12px,1vw,20px)] py-[clamp(9px,0.8vw,16px)] max-[640px]:flex-1 max-[640px]:px-[5px] max-[640px]:py-[7px] max-[640px]:whitespace-nowrap`}
          type="button"
          aria-expanded={settingsOpen}
          disabled={
            !settingsOpen &&
            (isEnded || hasPendingReward || hasOpenForge || hasPendingQuickFusion)
          }
          onClick={settingsOpen ? onContinueFromSettings : onOpenSettings}
        >
          {settingsOpen ? "Close Options" : "Options"}
        </button>
      </div>
    </div>
  );
}
