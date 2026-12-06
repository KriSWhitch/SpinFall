"use client";

import { useEffect, useState } from "react";

import { MainMenu } from "@/features/menu/main-menu";
import { PlayerGuide } from "@/features/menu/player-guide";
import { MenuOptionsDialog } from "@/features/settings/menu-options-dialog";
import { ArenaSessionScreen } from "./arena-session-screen";
import type { NormalGameFlowProps } from "./game-screen.types";
export function NormalGameFlow({
  initialLoadout,
  sfxVolume,
  onSfxVolumeChange,
}: NormalGameFlowProps) {
  const [preparedLoadout, setPreparedLoadout] = useState(initialLoadout);
  const [isArenaVisible, setIsArenaVisible] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [menuOptionsOpen, setMenuOptionsOpen] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  useEffect(() => {
    if (isArenaVisible) {
      return;
    }

    const handleMenuEscape = (event: KeyboardEvent): void => {
      if (event.key !== "Escape" || event.repeat) {
        return;
      }

      event.preventDefault();
      if (isGuideOpen) {
        setIsGuideOpen(false);
        return;
      }

      setMenuOptionsOpen((open) => !open);
    };
    window.addEventListener("keydown", handleMenuEscape);

    return () => window.removeEventListener("keydown", handleMenuEscape);
  }, [isArenaVisible, isGuideOpen]);

  const returnToMainMenu = (): void => {
    setPreparedLoadout(initialLoadout);
    setIsGuideOpen(false);
    setMenuOptionsOpen(false);
    setIsArenaVisible(false);
  };

  if (!isArenaVisible) {
    return (
      <>
        {isGuideOpen ? (
          <PlayerGuide onClose={() => setIsGuideOpen(false)} />
        ) : (
          <MainMenu
            onNewRun={() => {
              setMenuOptionsOpen(false);
              setIsGuideOpen(false);
              setIsArenaVisible(true);
            }}
            onOpenGuide={() => {
              setMenuOptionsOpen(false);
              setIsGuideOpen(true);
            }}
            onOpenOptions={() => setMenuOptionsOpen(true)}
          />
        )}
        {menuOptionsOpen && (
          <MenuOptionsDialog
            volume={sfxVolume}
            onVolumeChange={onSfxVolumeChange}
            onClose={() => setMenuOptionsOpen(false)}
          />
        )}
      </>
    );
  }

  return (
    <ArenaSessionScreen
      key={`normal:${replayKey}`}
      mode="normal"
      initialLoadout={preparedLoadout}
      onPreparedLoadoutChange={setPreparedLoadout}
      onReturnToMainMenu={returnToMainMenu}
      onReplay={() => setReplayKey((key) => key + 1)}
      sfxVolume={sfxVolume}
      onSfxVolumeChange={onSfxVolumeChange}
    />
  );
}