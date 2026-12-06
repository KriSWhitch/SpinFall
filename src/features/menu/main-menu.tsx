import Link from "next/link";

import controls from "@/features/shared/controls.module.css";
import type { MainMenuProps } from "./main-menu.types";
import styles from "./main-menu.module.css";

export function MainMenu({
  onNewRun,
  onOpenGuide,
  onOpenOptions,
}: MainMenuProps) {
  return (
    <main
      className={`grid h-dvh w-full min-h-0 place-items-center overflow-x-clip overflow-y-auto p-[clamp(16px,5vw,48px)] max-[640px]:p-[clamp(24px,7vw,32px)] ${styles.shell} ${styles.compact}`}
    >
      <section
        className={`grid w-[min(500px,100%)] min-w-0 justify-items-center gap-4 overflow-visible rounded-[20px] p-[clamp(28px,6vw,52px)] text-center max-[640px]:gap-3 max-[640px]:p-6 ${styles.panel} ${styles.compact}`}
        aria-labelledby="main-menu-title"
      >
        <p className="mb-0 font-mono text-[11px] tracking-[0.12em] text-[#67e8f9] uppercase">
          Core defense protocol
        </p>
        <h1
          className={`m-0 font-mono text-[clamp(36px,11vw,64px)] font-bold tracking-[0.12em] text-[#e0fbff] ${styles.title}`}
          id="main-menu-title"
        >
          SpinFall
        </h1>
        <p className="m-0 max-w-[32ch] text-[15px] leading-[1.6] text-[#9eb0c1]">
          Rotate the core. Hold the arena. Survive the final assault.
        </p>
        <div className={`mt-3 grid w-[min(280px,100%)] gap-2.5 ${styles.actions}`}>
          <button
            className={`${controls.pauseButton} flex min-h-12 items-center justify-center px-3 py-2 no-underline ${styles.primary}`}
            type="button"
            onClick={onNewRun}
          >
            New Run
          </button>
          <button
            className={`${controls.pauseButton} flex min-h-12 items-center justify-center px-3 py-2 no-underline`}
            type="button"
            onClick={onOpenGuide}
          >
            Guide
          </button>
          <button
            className={`${controls.pauseButton} flex min-h-12 items-center justify-center px-3 py-2 no-underline`}
            type="button"
            onClick={onOpenOptions}
          >
            Options
          </button>
          <Link
            className={`${controls.pauseButton} flex min-h-12 items-center justify-center px-3 py-2 no-underline`}
            href="/test-arena"
          >
            Test Arena
          </Link>
        </div>
      </section>
    </main>
  );
}
