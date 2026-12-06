import controls from "@/features/shared/controls.module.css";
import overlays from "@/features/shared/overlays.module.css";
import type { RunResultDialogProps } from "./run-result-dialog.types";
import styles from "./results.module.css";

export function RunResultDialog({
  result,
  formattedElapsedTime,
  onReplay,
  onReturnToMainMenu,
}: RunResultDialogProps) {
  return (
    <div
      className={`absolute inset-0 z-[3] grid place-items-center overflow-y-auto overscroll-contain p-5 max-[640px]:p-3 ${overlays.backdrop}`}
    >
      <section
        className={`grid max-h-full w-[min(440px,100%)] gap-[14px] overflow-y-auto rounded-2xl p-[26px] text-left max-[640px]:p-5 ${overlays.card}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="run-result-title"
      >
        <p className="m-0 font-mono text-[11px] tracking-[0.12em] text-[var(--muted)] uppercase">
          {result.outcome === "victory" ? "Run complete" : "Run ended"}
        </p>
        <h2
          className="m-0 text-[28px] tracking-[-0.04em] text-[#e0fbff]"
          id="run-result-title"
        >
          {result.outcome === "victory" ? "Victory" : "Defeat"}
        </h2>
        <p className="m-0 text-[14px] leading-[1.6] text-[#9eb0c1]">
          {result.outcome === "victory"
            ? "The final assault is clear."
            : "The core has been breached."}
        </p>
        <dl className="m-0 grid gap-2">
          <div
            className={`flex items-center justify-between gap-4 rounded-lg px-3 py-2.5 ${styles.statRow}`}
          >
            <dt className="text-[12px] text-[#a9bac8]">Time survived</dt>
            <dd className="m-0 font-mono text-[14px] font-semibold text-[#d7f9fc]">
              {formattedElapsedTime}
            </dd>
          </div>
          <div
            className={`flex items-center justify-between gap-4 rounded-lg px-3 py-2.5 ${styles.statRow}`}
          >
            <dt className="text-[12px] text-[#a9bac8]">Level reached</dt>
            <dd className="m-0 font-mono text-[14px] font-semibold text-[#d7f9fc]">
              {result.level}
            </dd>
          </div>
          <div
            className={`flex items-center justify-between gap-4 rounded-lg px-3 py-2.5 ${styles.statRow}`}
          >
            <dt className="text-[12px] text-[#a9bac8]">Enemies defeated</dt>
            <dd className="m-0 font-mono text-[14px] font-semibold text-[#d7f9fc]">
              {result.completedEnemyDefeats}
            </dd>
          </div>
        </dl>
        <div className="grid w-full grid-cols-1 gap-2">
          <button
            className={`${controls.pauseButton} w-full px-3 py-2`}
            type="button"
            autoFocus
            onClick={onReplay}
          >
            Restart
          </button>
          {onReturnToMainMenu && (
            <button
              className={`${controls.pauseButton} w-full px-3 py-2`}
              type="button"
              onClick={onReturnToMainMenu}
            >
              Return to Menu
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
