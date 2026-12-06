"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { GameScreen } from "@/features/arena/game-screen";
import type { ArenaTestScenario } from "@/game/arena/arena-session.types";
import {
  createFullStashRewardTestLoadout,
  createEclipseEventTestLoadout,
  createFinalAssaultTestLoadout,
} from "@/game/loadout/loadout-test-presets";
import styles from "./test-arena.module.css";

type TestArenaSelection = "loadout-sandbox" | ArenaTestScenario;

const SCENARIOS: readonly {
  readonly id: TestArenaSelection;
  readonly title: string;
  readonly description: string;
}[] = [
  {
    id: "eclipse-boss",
    title: "Eclipse Boss · 5:00",
    description: "Level 12 · Double chips · Damage and attack-speed perks.",
  },
  {
    id: "final-assault",
    title: "Final Assault · 10:00",
    description: "Level 21 · Strong weapons · Extra chips and core perks.",
  },
  {
    id: "loadout-sandbox",
    title: "Loadout Sandbox",
    description: "Test weapons, chips, and loadout changes with the reward stash.",
  },
];

export default function TestArenaClient() {
  const router = useRouter();
  const [selection, setSelection] = useState<TestArenaSelection | null>(null);
  const [scenarioPickerOpen, setScenarioPickerOpen] = useState(true);
  const [scenarioPickerFromRun, setScenarioPickerFromRun] = useState(false);
  const initialLoadout = useMemo(() => {
    if (selection === "loadout-sandbox" || selection === null) {
      return createFullStashRewardTestLoadout();
    }
    return selection === "eclipse-boss"
      ? createEclipseEventTestLoadout()
      : createFinalAssaultTestLoadout();
  }, [selection]);

  return (
    <>
      {selection !== null && (
        <div hidden={scenarioPickerOpen}>
          <GameScreen
            mode="test"
            initialLoadout={initialLoadout}
            testScenario={
              selection === "loadout-sandbox" ? undefined : selection
            }
            onReturnToMainMenu={() => router.push("/")}
            onExitTestArena={() => {
              setScenarioPickerFromRun(true);
              setScenarioPickerOpen(true);
            }}
          />
        </div>
      )}
      {scenarioPickerOpen && (
        <main
          className={`grid min-h-[100dvh] place-items-center overflow-auto p-[clamp(20px,5vw,64px)] max-[640px]:p-3 ${styles.shell} ${styles.compact}`}
        >
          <section
            className={`w-[min(100%,1040px)] rounded-[20px] p-[clamp(22px,4vw,48px)] max-[640px]:rounded-2xl max-[640px]:p-4 ${styles.panel} ${styles.compact}`}
            aria-labelledby="test-arena-title"
          >
            <p className="m-0 font-mono text-[11px] tracking-[0.12em] text-[var(--muted)] uppercase">
              TEST ARENA
            </p>
            <h1
              className={`m-0 text-[clamp(28px,5vw,48px)] text-[#e2faff] max-[360px]:text-[22px] ${styles.title}`}
              id="test-arena-title"
            >
              Choose a test scenario
            </h1>
            <p
              className={`mt-3 mb-7 leading-[1.6] text-[var(--muted)] max-[640px]:mt-2 max-[640px]:mb-3 max-[640px]:text-[13px] max-[640px]:leading-[1.4] ${styles.subtitle}`}
            >
              Start directly at either timed event, or open the loadout sandbox.
            </p>
            <div className={`grid grid-cols-3 gap-3.5 max-[640px]:grid-cols-1 max-[640px]:gap-2 ${styles.scenarios}`}>
              {SCENARIOS.map((scenario) => (
                <button
                  className={`flex min-h-[170px] cursor-pointer flex-col gap-3.5 rounded-[14px] p-5 text-left max-[640px]:min-h-[78px] max-[640px]:flex-row max-[640px]:items-center max-[640px]:gap-3 max-[640px]:p-3 ${styles.card}`}
                  key={scenario.id}
                  type="button"
                  onClick={() => {
                    setSelection(scenario.id);
                    setScenarioPickerFromRun(false);
                    setScenarioPickerOpen(false);
                  }}
                >
                  <strong
                    className={`font-mono text-[17px] font-semibold max-[640px]:w-[100px] max-[640px]:shrink-0 max-[640px]:text-[13px] max-[640px]:leading-[1.3] ${styles.cardTitle}`}
                  >
                    {scenario.title}
                  </strong>
                  <span
                    className={`leading-[1.5] max-[640px]:text-[13px] max-[640px]:leading-[1.35] ${styles.cardDescription}`}
                  >
                    {scenario.description}
                  </span>
                </button>
              ))}
            </div>
            {scenarioPickerFromRun ? (
              <button
                className={`mt-6 inline-flex min-h-11 cursor-pointer items-center gap-2 border-0 bg-transparent p-0 font-mono text-[14px] font-semibold max-[640px]:mt-3 ${styles.back}`}
                type="button"
                onClick={() => setScenarioPickerOpen(false)}
              >
                <span
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center text-[18px] leading-none"
                  aria-hidden="true"
                >
                  ←
                </span>
                <span className="leading-5">Back</span>
              </button>
            ) : (
              <Link
                className={`mt-6 inline-flex min-h-11 items-center gap-2 font-mono text-[14px] font-semibold no-underline max-[640px]:mt-3 ${styles.back}`}
                href="/"
              >
                <span
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center text-[18px] leading-none"
                  aria-hidden="true"
                >
                  ←
                </span>
                <span className="leading-5">Back to Main Menu</span>
              </Link>
            )}
          </section>
        </main>
      )}
    </>
  );
}
