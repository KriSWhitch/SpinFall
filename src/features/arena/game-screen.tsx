"use client";

import { useMemo, useState, useSyncExternalStore } from "react";

import {
  getServerSfxVolumePreferenceSnapshot,
  getSfxVolumePreferenceSnapshot,
  subscribeToSfxVolumePreference,
  updateSfxVolumePreference,
} from "@/audio/sfx-volume-preference";
import { createInitialLoadout } from "@/game/loadout/loadout-state";
import { ArenaSessionScreen } from "./arena-session-screen";
import { NormalGameFlow } from "./normal-game-flow";
import type { GameScreenProps } from "./game-screen.types";

export function GameScreen({
  mode = "normal",
  initialLoadout,
  testScenario,
  onExitTestArena,
  onReturnToMainMenu,
}: GameScreenProps) {
  const sfxVolume = useSyncExternalStore(
    subscribeToSfxVolumePreference,
    getSfxVolumePreferenceSnapshot,
    getServerSfxVolumePreferenceSnapshot,
  );
  const [testReplayKey, setTestReplayKey] = useState(0);
  const resolvedInitialLoadout = useMemo(
    () => initialLoadout ?? createInitialLoadout(mode),
    [initialLoadout, mode],
  );

  const handleSfxVolumeChange = (volume: number): void => {
    updateSfxVolumePreference(volume);
  };

  if (mode === "test") {
    return (
      <ArenaSessionScreen
        key={`${mode}:${initialLoadout ? "custom" : "default"}:${testScenario ?? "none"}:${testReplayKey}`}
        mode={mode}
        initialLoadout={resolvedInitialLoadout}
        testScenario={testScenario}
        onExitTestArena={onExitTestArena}
        onReturnToMainMenu={onReturnToMainMenu ?? onExitTestArena}
        onReplay={() => setTestReplayKey((key) => key + 1)}
        sfxVolume={sfxVolume}
        onSfxVolumeChange={handleSfxVolumeChange}
      />
    );
  }

  return (
    <NormalGameFlow
      initialLoadout={resolvedInitialLoadout}
      sfxVolume={sfxVolume}
      onSfxVolumeChange={handleSfxVolumeChange}
    />
  );
}
