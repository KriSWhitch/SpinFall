"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import { GameScreen } from "@/components/game-screen";
import type { ArenaTestScenario } from "@/game/engine/arena-session";
import {
  createFullStashRewardTestLoadout,
  createEclipseEventTestLoadout,
  createFinalAssaultTestLoadout,
} from "@/game/engine/loadout-state";

type TestArenaSelection = "loadout-sandbox" | ArenaTestScenario;

const SCENARIOS: readonly {
  readonly id: TestArenaSelection;
  readonly title: string;
  readonly description: string;
}[] = [
  {
    id: "eclipse-boss",
    title: "Eclipse Boss · 5:00",
    description:
      "Level 12 with double chip stacks and extra damage and attack-speed perks.",
  },
  {
    id: "final-assault",
    title: "Final Assault · 10:00",
    description:
      "Start at level 21 with stronger weapons, more chips, and core perks.",
  },
  {
    id: "loadout-sandbox",
    title: "Loadout Sandbox",
    description:
      "Use the reward-testing stash to try weapons, chips, and loadout changes.",
  },
];

export default function TestArenaClient() {
  const [selection, setSelection] = useState<TestArenaSelection | null>(null);
  const initialLoadout = useMemo(() => {
    if (selection === "loadout-sandbox" || selection === null) {
      return createFullStashRewardTestLoadout();
    }
    return selection === "eclipse-boss"
      ? createEclipseEventTestLoadout()
      : createFinalAssaultTestLoadout();
  }, [selection]);

  if (selection !== null) {
    const testScenario =
      selection === "loadout-sandbox" ? undefined : selection;
    return (
      <GameScreen
        mode="test"
        initialLoadout={initialLoadout}
        testScenario={testScenario}
        onExitTestArena={() => setSelection(null)}
      />
    );
  }

  return (
    <main className="test-scenario-shell">
      <section className="test-scenario-panel" aria-labelledby="test-arena-title">
        <p className="eyebrow">TEST ARENA</p>
        <h1 id="test-arena-title">Choose a test scenario</h1>
        <p className="test-scenario-intro">
          Start directly at either timed event, or open the loadout sandbox.
        </p>
        <div className="test-scenario-grid">
          {SCENARIOS.map((scenario) => (
            <button
              className="test-scenario-card"
              key={scenario.id}
              type="button"
              onClick={() => setSelection(scenario.id)}
            >
              <strong>{scenario.title}</strong>
              <span>{scenario.description}</span>
            </button>
          ))}
        </div>
        <Link className="test-scenario-back" href="/">
          <span aria-hidden="true">←</span>
          Back to Main Menu
        </Link>
      </section>
    </main>
  );
}
