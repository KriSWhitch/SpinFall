import controls from "@/features/shared/controls.module.css";
import styles from "./settings.module.css";
import { SfxVolumeControl } from "./sfx-volume-control";
import type { RunSettingsPanelProps } from "./run-settings-panel.types";

export function RunSettingsPanel({
  phase,
  formattedElapsedTime,
  restartConfirmationOpen,
  notice,
  volume,
  onContinue,
  onCancelRestart,
  onRequestRestart,
  onConfirmRestart,
  onVolumeChange,
  onReturnToMainMenu,
}: RunSettingsPanelProps) {
  return (
    <section
      className={`absolute top-[62px] right-2 z-[3] grid max-h-[calc(100%-70px)] w-[min(440px,calc(100%-16px))] gap-3 overflow-auto rounded-xl p-3.5 max-[640px]:top-24 max-[640px]:right-1.5 max-[640px]:w-[calc(100%-12px)] ${styles.panel} ${styles.compact}`}
      role="dialog"
      aria-modal="false"
      aria-labelledby="settings-panel-title"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="m-0 mb-[7px] font-mono text-[11px] tracking-[0.12em] text-[var(--muted)] uppercase">
            Run controls
          </p>
          <h3
            className="m-0 text-[15px] text-[#d7f9fc]"
            id="settings-panel-title"
          >
            Options
          </h3>
        </div>
      </div>
      <button
        className={`${controls.pauseButton} min-h-11 w-full px-3 py-2`}
        type="button"
        autoFocus
        onClick={onContinue}
      >
        Continue
      </button>
      {restartConfirmationOpen ? (
        <div className="grid gap-2.5">
          <p className="m-0 text-[12px] leading-[1.6] text-[var(--muted)]">
            Restart this run? The timer, core health, enemies, cooldowns,
            in-flight attacks, and run-earned rewards will reset. The loadout
            captured when the run first started will be restored.
          </p>
          <div className="grid gap-2">
            <button
              className={`${controls.pauseButton} min-h-11 w-full px-3 py-2`}
              type="button"
              onClick={onCancelRestart}
            >
              Cancel
            </button>
            <button
              className={`${controls.pauseButton} min-h-11 w-full px-3 py-2`}
              type="button"
              onClick={onConfirmRestart}
            >
              Confirm Restart
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-2.5">
          <p className="m-0 text-[12px] leading-[1.6] text-[var(--muted)]">
            {phase === "ready"
              ? "Start a run before restarting."
              : "Restart the run, restore its first-start loadout, and discard this run's rewards."}
          </p>
          <button
            className={`${controls.pauseButton} min-h-11 w-full px-3 py-2`}
            type="button"
            disabled={phase === "ready"}
            onClick={onRequestRestart}
          >
            Restart Run
          </button>
        </div>
      )}
      {onReturnToMainMenu && (
        <div className="grid gap-2.5">
          <p className="m-0 text-[12px] leading-[1.6] text-[var(--muted)]">
            Leave this run and discard its current state.
          </p>
          <button
            className={`${controls.pauseButton} min-h-11 w-full px-3 py-2`}
            type="button"
            onClick={onReturnToMainMenu}
          >
            Return to Main Menu
          </button>
        </div>
      )}
      <div
        className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-[12px] ${styles.runTime}`}
        aria-label="Frozen run time"
      >
        <span>Run time</span>
        <strong className="font-mono text-[14px] font-semibold text-[#d7f9fc]">
          {formattedElapsedTime}
        </strong>
      </div>
      <SfxVolumeControl volume={volume} onChange={onVolumeChange} />
      {notice && (
        <p className="m-0 text-[12px] leading-[1.6] text-[#fca5a5]" role="alert">
          {notice}
        </p>
      )}
    </section>
  );
}
