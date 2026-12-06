import { SfxVolumeControl } from "./sfx-volume-control";
import controls from "@/features/shared/controls.module.css";
import overlays from "@/features/shared/overlays.module.css";
import type { MenuOptionsDialogProps } from "./menu-options-dialog.types";

export function MenuOptionsDialog({
  volume,
  onVolumeChange,
  onClose,
}: MenuOptionsDialogProps) {
  return (
    <div
      className={`fixed inset-0 z-20 grid place-items-center overflow-y-auto overscroll-contain p-5 max-[640px]:p-3 ${overlays.backdrop}`}
    >
      <section
        className={`grid max-h-full w-[min(360px,100%)] justify-items-stretch gap-4 overflow-y-auto rounded-2xl p-[26px] text-center max-[640px]:p-5 ${overlays.card}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="main-menu-options-title"
      >
        <p className="m-0 mb-[7px] font-mono text-[11px] tracking-[0.12em] text-[var(--muted)] uppercase">
          Core defense protocol
        </p>
        <h2
          className="m-0 text-[28px] tracking-[-0.04em] text-[#e0fbff]"
          id="main-menu-options-title"
        >
          Options
        </h2>
        <SfxVolumeControl volume={volume} onChange={onVolumeChange} />
        <button
          className={`${controls.pauseButton} min-h-11 px-3 py-2`}
          type="button"
          onClick={onClose}
        >
          Close
        </button>
      </section>
    </div>
  );
}
