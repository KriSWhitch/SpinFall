"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type DragEvent,
} from "react";
import Link from "next/link";

import { CORE_CONFIG } from "@/game/config/game-config";
import { ProceduralSfxPlayer } from "@/audio/procedural-sfx";
import {
  getServerSfxVolumePreferenceSnapshot,
  getSfxVolumePreferenceSnapshot,
  subscribeToSfxVolumePreference,
  updateSfxVolumePreference,
} from "@/audio/sfx-volume-preference";
import {
  REWARD_RARITIES,
  RUN_PROGRESSION_CONFIG,
  type GlobalPerkType,
  type RewardAffixEffect,
  type RewardAffixSlot,
} from "@/game/config/progression-config";
import {
  ArenaSession,
  type ArenaSessionMode,
  type ArenaTestScenario,
} from "@/game/engine/arena-session";
import { GameLoop } from "@/game/engine/game-loop";
import type {
  GameSemanticEvent,
  HudSnapshot,
  RunResultSnapshot,
} from "@/game/engine/game-ui-bridge";
import type { ArenaWeaponSectorPreview } from "@/game/engine/canvas-renderer";
import {
  getRewardOptionDelivery,
  type RewardOption,
  type RewardOptionDelivery,
} from "@/game/engine/reward-generation";
import type { RewardChoiceAction } from "@/game/engine/reward-resolution";
import {
  attachQuickbarKeyboardInput,
  attachTurretKeyboardInput,
} from "@/game/engine/keyboard-input";
import {
  createInitialLoadout,
  type LoadoutOperationFailure,
  type LoadoutOperationResult,
  type LoadoutState,
  type ReforgeOffer,
  type StashCell,
  type WeaponInstance,
  type WeaponLocation,
} from "@/game/engine/loadout-state";
import { attachVisibilityPause } from "@/game/engine/visibility-input";
import type { GlobalPerkStacks } from "@/game/engine/run-progression-state";
import type { RunPhase } from "@/game/engine/run-state";
import {
  ArenaCanvas,
  parseArenaLoadoutDragSource,
  type ArenaLoadoutDragSource,
  type ArenaCanvasController,
} from "./arena-canvas";

const INITIAL_HUD: HudSnapshot = {
  elapsedMs: 0,
  coreHealth: CORE_CONFIG.maxHealth,
  maxCoreHealth: CORE_CONFIG.maxHealth,
  level: 1,
  xpIntoCurrentLevel: 0,
  xpForNextLevel: RUN_PROGRESSION_CONFIG.level.firstThresholdXp,
  globalPerks: [],
};

type PendingRewardChoice = Extract<
  GameSemanticEvent,
  { readonly type: "booster-chest-collected" | "level-up-queued" }
>;

interface ForgeWeaponSource {
  readonly id: string;
  readonly location: WeaponLocation;
  readonly weapon: WeaponInstance;
  readonly label: string;
}

interface PendingQuickFusion {
  readonly stashIndex: number;
  readonly slotIndex: number;
  readonly retainedWeapon: WeaponInstance;
  readonly consumedWeapon: WeaponInstance;
}

interface GameScreenProps {
  readonly mode?: ArenaSessionMode;
  readonly initialLoadout?: LoadoutState;
  readonly testScenario?: ArenaTestScenario;
  readonly onExitTestArena?: () => void;
}

export function GameScreen({
  mode = "normal",
  initialLoadout,
  testScenario,
  onExitTestArena,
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
      <GameScreenContent
        key={`${mode}:${initialLoadout ? "custom" : "default"}:${testScenario ?? "none"}:${testReplayKey}`}
        mode={mode}
        initialLoadout={resolvedInitialLoadout}
        testScenario={testScenario}
        onExitTestArena={onExitTestArena}
        onReturnToMainMenu={onExitTestArena}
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

function NormalGameFlow({
  initialLoadout,
  sfxVolume,
  onSfxVolumeChange,
}: {
  readonly initialLoadout: LoadoutState;
  readonly sfxVolume: number;
  readonly onSfxVolumeChange: (volume: number) => void;
}) {
  const [preparedLoadout, setPreparedLoadout] = useState(initialLoadout);
  const [isArenaVisible, setIsArenaVisible] = useState(false);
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
      setMenuOptionsOpen((open) => !open);
    };
    window.addEventListener("keydown", handleMenuEscape);

    return () => window.removeEventListener("keydown", handleMenuEscape);
  }, [isArenaVisible]);

  if (!isArenaVisible) {
    return (
      <>
        <MainMenu
          onNewRun={() => {
            setMenuOptionsOpen(false);
            setIsArenaVisible(true);
          }}
          onOpenOptions={() => setMenuOptionsOpen(true)}
        />
        {menuOptionsOpen && (
          <div className="game-overlay main-menu-options-overlay">
            <section
              className="overlay-card main-menu-options"
              role="dialog"
              aria-modal="true"
              aria-labelledby="main-menu-options-title"
            >
              <p className="eyebrow">Core defense protocol</p>
              <h2 id="main-menu-options-title">Options</h2>
              <SfxVolumeControl
                volume={sfxVolume}
                onChange={onSfxVolumeChange}
              />
              <button
                className="pause-button"
                type="button"
                onClick={() => setMenuOptionsOpen(false)}
              >
                Close
              </button>
            </section>
          </div>
        )}
      </>
    );
  }

  return (
    <GameScreenContent
      key={`normal:${replayKey}`}
      mode="normal"
      initialLoadout={preparedLoadout}
      onPreparedLoadoutChange={setPreparedLoadout}
      onReturnToMainMenu={() => setIsArenaVisible(false)}
      onReplay={() => setReplayKey((key) => key + 1)}
      sfxVolume={sfxVolume}
      onSfxVolumeChange={onSfxVolumeChange}
    />
  );
}

function MainMenu({
  onNewRun,
  onOpenOptions,
}: {
  readonly onNewRun: () => void;
  readonly onOpenOptions: () => void;
}) {
  return (
    <main className="game-shell main-menu-shell">
      <section className="main-menu-panel" aria-labelledby="main-menu-title">
        <p className="eyebrow">Core defense protocol</p>
        <h1 id="main-menu-title">SpinFall</h1>
        <p className="main-menu-intro">
          Rotate the core. Hold the arena. Survive the final assault.
        </p>
        <div className="main-menu-actions">
          <button
            className="pause-button main-menu-primary"
            type="button"
            onClick={onNewRun}
          >
            New Run
          </button>
          <button
            className="pause-button"
            type="button"
            onClick={onOpenOptions}
          >
            Options
          </button>
          <Link className="pause-button" href="/test-arena">
            Test Arena
          </Link>
        </div>
      </section>
    </main>
  );
}

function SfxVolumeControl({
    volume,
    onChange,
}: {
    readonly volume: number;
    readonly onChange: (volume: number) => void;
}) {
    return (
      <label className="settings-volume">
        <span className="settings-volume-label">
          <span>SFX volume</span>
          <output>{volume}%</output>
        </span>
        <input
          aria-label="SFX volume"
          autoFocus
          type="range"
          min={0}
          max={100}
          step={1}
          value={volume}
          onChange={(event) => onChange(Number(event.currentTarget.value))}
        />
      </label>
    );
}

function GameScreenContent({
    mode,
  initialLoadout,
  testScenario,
  onExitTestArena,
  onPreparedLoadoutChange,
  onReturnToMainMenu,
  onReplay,
  sfxVolume,
  onSfxVolumeChange,
}: {
  readonly mode: ArenaSessionMode;
  readonly initialLoadout: LoadoutState;
  readonly testScenario?: ArenaTestScenario;
  readonly onExitTestArena?: () => void;
  readonly onPreparedLoadoutChange?: (loadout: LoadoutState) => void;
  readonly onReturnToMainMenu?: () => void;
  readonly onReplay: () => void;
  readonly sfxVolume: number;
  readonly onSfxVolumeChange: (volume: number) => void;
}) {
  const canvasControllerRef = useRef<ArenaCanvasController | null>(null);
  const sessionRef = useRef<ArenaSession | null>(null);
  const sfxVolumeRef = useRef(sfxVolume);
  const gameLoopRef = useRef<GameLoop | null>(null);
  const restartRunRef = useRef<() => boolean>(() => false);
  const forgeDialogOpenRef = useRef(false);
  const quickFusionConfirmationOpenRef = useRef(false);
  const [phase, setPhase] = useState<RunPhase>("ready");
  const [runResult, setRunResult] = useState<RunResultSnapshot | null>(null);
  const [hud, setHud] = useState(INITIAL_HUD);
  const [loadout, setLoadout] = useState<LoadoutState>(() => initialLoadout);
  const [selectedStashIndex, setSelectedStashIndex] = useState<number | null>(
    null,
  );
  const [loadoutNotice, setLoadoutNotice] = useState("");
  const [weaponPreview, setWeaponPreview] =
    useState<ArenaWeaponSectorPreview | null>(null);
  const previewKeyRef = useRef<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsOpenRef = useRef(false);
  const [restartConfirmationOpen, setRestartConfirmationOpen] =
    useState(false);
  const [settingsNotice, setSettingsNotice] = useState("");
  const [isCoreHovered, setIsCoreHovered] = useState(false);
  const [forgeDialogOpen, setForgeDialogOpen] = useState(false);
  const [forgeFirstWeaponId, setForgeFirstWeaponId] = useState("");
  const [forgeSecondWeaponId, setForgeSecondWeaponId] = useState("");
  const [forgeOffer, setForgeOffer] = useState<ReforgeOffer | null>(null);
  const [forgeError, setForgeError] = useState("");
  const [pendingQuickFusion, setPendingQuickFusion] =
    useState<PendingQuickFusion | null>(null);
  const [quickFusionError, setQuickFusionError] = useState("");
  const [rewardChoices, setRewardChoices] = useState<PendingRewardChoice[]>([]);
  const rewardChoicesOpenRef = useRef(false);
  useEffect(() => {
    rewardChoicesOpenRef.current = rewardChoices.length > 0;
  }, [rewardChoices]);
  const [selectedRewardOptionIndex, setSelectedRewardOptionIndex] = useState<
    number | null
  >(null);
  const [rewardChoiceError, setRewardChoiceError] = useState("");
  const rewardChoiceResolvingRef = useRef(false);
  const activeRewardChoice = rewardChoices[0] ?? null;

  useEffect(() => {
    sfxVolumeRef.current = sfxVolume;
  }, [sfxVolume]);

  useEffect(() => {
    rewardChoiceResolvingRef.current = false;
  }, [activeRewardChoice]);

  const handleCanvasReady = useCallback(
    (controller: ArenaCanvasController | null) => {
      canvasControllerRef.current = controller;
    },
    [],
  );

  const handleCoreHoverChange = useCallback((hovered: boolean) => {
    setIsCoreHovered(hovered);
  }, []);

  useEffect(() => {
    const session = new ArenaSession({
      mode,
      loadout: initialLoadout,
      testScenario,
    });
    sessionRef.current = session;
    const sfxPlayer = new ProceduralSfxPlayer();
    const unsubscribeAudio = session.uiBridge.subscribeToAudioCues((cue) => {
      sfxPlayer.play(cue, sfxVolumeRef.current);
    });
    const unsubscribeEvents = session.uiBridge.subscribeToEvents((event) => {
      switch (event.type) {
        case "run-started":
          setPhase("running");
          setRunResult(null);
          break;
        case "run-restarted":
          setPhase("running");
          setRunResult(null);
          setRewardChoices([]);
          setSelectedRewardOptionIndex(null);
          setRewardChoiceError("");
          forgeDialogOpenRef.current = false;
          quickFusionConfirmationOpenRef.current = false;
          setForgeDialogOpen(false);
          setForgeOffer(null);
          setForgeError("");
          setPendingQuickFusion(null);
          setQuickFusionError("");
          break;
        case "run-paused":
          setPhase("paused");
          break;
        case "run-resumed":
          setPhase("running");
          break;
        case "run-defeated":
          setPhase("ended");
          break;
        case "run-won":
          setPhase("ended");
          break;
        case "run-result":
          setPhase("ended");
          setRunResult(event.result);
          break;
        case "booster-chest-collected":
        case "level-up-queued":
          setRewardChoices((choices) => [...choices, event]);
          break;
      }
    });
    const unsubscribeHud = session.uiBridge.subscribeToHud(setHud);
    const attachRunControls = (): (() => void) => {
      const detachTurretInput = attachTurretKeyboardInput(
        window,
        session.rotation,
        () => session.runState.phase === "running",
      );
      const detachQuickbarInput = attachQuickbarKeyboardInput(
        window,
        setSelectedStashIndex,
      );
      const detachVisibilityPause = attachVisibilityPause(
        document,
        () => {
          if (session.runState.phase === "running") {
            session.pause();
          }
        },
      );
      const handlePauseKeyDown = (event: KeyboardEvent): void => {
        if (event.repeat || (event.key !== "Escape" && event.code !== "Space")) {
          return;
        }

        event.preventDefault();
        if (quickFusionConfirmationOpenRef.current) {
          if (event.key === "Escape") {
            quickFusionConfirmationOpenRef.current = false;
            setPendingQuickFusion(null);
            setQuickFusionError("");
          }
          return;
        }
        if (
          forgeDialogOpenRef.current ||
          rewardChoicesOpenRef.current
        ) {
          return;
        }

        if (event.key === "Escape") {
          if (settingsOpenRef.current) {
            settingsOpenRef.current = false;
            setSettingsOpen(false);
            setRestartConfirmationOpen(false);
            if (session.runState.phase === "paused") {
              session.resume();
            }
            return;
          }

          if (session.runState.phase === "ended") {
            return;
          }
          if (session.runState.phase === "running") {
            session.pause();
          }
          settingsOpenRef.current = true;
          setSettingsOpen(true);
          setRestartConfirmationOpen(false);
          return;
        }

        if (settingsOpenRef.current) {
          return;
        }
        if (session.runState.phase === "running") {
          session.pause();
        } else if (session.runState.phase === "paused") {
          session.resume();
          settingsOpenRef.current = false;
          setSettingsOpen(false);
          setRestartConfirmationOpen(false);
        } else if (session.runState.phase === "ready") {
          session.start();
          settingsOpenRef.current = false;
          setSettingsOpen(false);
          setRestartConfirmationOpen(false);
        }
      };
      window.addEventListener("keydown", handlePauseKeyDown);

      return () => {
        detachTurretInput();
        detachQuickbarInput();
        detachVisibilityPause();
        window.removeEventListener("keydown", handlePauseKeyDown);
      };
    };

    const createGameLoop = (): void => {
      const gameLoop = new GameLoop({
        runState: session.runState,
        update: (deltaMs) => {
          const viewport = canvasControllerRef.current?.getViewport();
          if (viewport) {
            session.update(deltaMs, viewport.width, viewport.height);
          }
        },
        render: () => {
          canvasControllerRef.current?.draw(session.getRenderState());
        },
      });
      gameLoop.addCleanup(attachRunControls());
      gameLoopRef.current = gameLoop;
      if (!gameLoop.start()) {
        throw new Error("The new arena frame loop could not be started.");
      }
    };

    restartRunRef.current = () => {
      const wasEnded = session.runState.phase === "ended";
      if (!session.restart()) {
        return false;
      }
      if (wasEnded) {
        gameLoopRef.current?.stop();
        createGameLoop();
      }
      return true;
    };

    createGameLoop();

    return () => {
      restartRunRef.current = () => false;
      gameLoopRef.current?.stop();
      gameLoopRef.current = null;
      unsubscribeEvents();
      unsubscribeAudio();
      unsubscribeHud();
      sfxPlayer.dispose();
      sessionRef.current = null;
    };
  }, [initialLoadout, mode, testScenario]);

  const togglePause = (): void => {
    const session = sessionRef.current;
    if (!session) {
      return;
    }

    if (session.runState.phase === "running") {
      session.pause();
    } else if (session.runState.phase === "paused") {
      session.resume();
      settingsOpenRef.current = false;
      setSettingsOpen(false);
      setRestartConfirmationOpen(false);
    } else if (session.runState.phase === "ready") {
      session.start();
      settingsOpenRef.current = false;
      setSettingsOpen(false);
      setRestartConfirmationOpen(false);
    }
  };

  const handleOpenSettings = (): void => {
    const session = sessionRef.current;
    if (
      phase === "ended" ||
      forgeDialogOpenRef.current ||
      quickFusionConfirmationOpenRef.current ||
      rewardChoicesOpenRef.current
    ) {
      return;
    }
    if (session?.runState.phase === "running") {
      session.pause();
    }
    forgeDialogOpenRef.current = false;
    quickFusionConfirmationOpenRef.current = false;
    setForgeDialogOpen(false);
    setForgeOffer(null);
    setForgeError("");
    setPendingQuickFusion(null);
    setQuickFusionError("");
    setSettingsNotice("");
    setRestartConfirmationOpen(false);
    settingsOpenRef.current = true;
    setSettingsOpen(true);
  };

  const handleCloseSettings = (): void => {
    settingsOpenRef.current = false;
    setSettingsOpen(false);
    setRestartConfirmationOpen(false);
    setSettingsNotice("");
  };

  const handleContinueFromSettings = (): void => {
    if (sessionRef.current?.runState.phase === "paused") {
      sessionRef.current.resume();
    }
    handleCloseSettings();
  };

  const handleConfirmRestart = (): void => {
    if (!restartRunRef.current()) {
      setSettingsNotice("Restart is not available in the current run state.");
      return;
    }
    settingsOpenRef.current = false;
    setSettingsOpen(false);
    setRestartConfirmationOpen(false);
    setSettingsNotice("");
  };

  const updateLoadoutFromResult = (
    result: LoadoutOperationResult,
  ): void => {
    setLoadout(result.state);
    if (result.ok) {
      if (phase === "ready") {
        onPreparedLoadoutChange?.(result.state);
      }
      setSelectedStashIndex(null);
      setLoadoutNotice("");
      return;
    }

    setLoadoutNotice(getLoadoutFailureMessage(result.reason));
  };

  const forgeWeaponSources = getForgeWeaponSources(loadout);
  const forgeableWeaponSources = forgeWeaponSources.filter((source) =>
    forgeWeaponSources.some(
      (other) =>
        other.id !== source.id && other.weapon.type === source.weapon.type,
    ),
  );
  const firstForgeWeapon =
    forgeableWeaponSources.find(
      (source) => source.id === forgeFirstWeaponId,
    ) ?? null;
  const secondForgeWeapon =
    forgeWeaponSources.find(
      (source) => source.id === forgeSecondWeaponId,
    ) ?? null;
  const compatibleForgeSources = forgeWeaponSources.filter(
    (source) =>
      firstForgeWeapon !== null &&
      source.id !== firstForgeWeapon.id &&
      source.weapon.type === firstForgeWeapon.weapon.type,
  );

  const closeForgeDialog = (): void => {
    forgeDialogOpenRef.current = false;
    setForgeDialogOpen(false);
    setForgeFirstWeaponId("");
    setForgeSecondWeaponId("");
    setForgeOffer(null);
    setForgeError("");
  };

  const handleOpenForgeDialog = (): void => {
    forgeDialogOpenRef.current = true;
    setForgeFirstWeaponId("");
    setForgeSecondWeaponId("");
    setForgeOffer(null);
    setForgeError("");
    setForgeDialogOpen(true);
  };

  const handleFuseDuplicates = (): void => {
    const session = sessionRef.current;
    if (!session || !firstForgeWeapon || !secondForgeWeapon) {
      setForgeError("Choose two copies of the same weapon type.");
      return;
    }

    const result = session.fuseDuplicateWeapons(
      firstForgeWeapon.location,
      secondForgeWeapon.location,
    );
    if (!result.ok) {
      setForgeError(getLoadoutFailureMessage(result.reason));
      return;
    }

    updateLoadoutFromResult(result);
    setLoadoutNotice(`${capitalize(firstForgeWeapon.weapon.type)} copies fused.`);
    closeForgeDialog();
  };

  const handlePrepareReforge = (): void => {
    const session = sessionRef.current;
    if (!session || !firstForgeWeapon || !secondForgeWeapon) {
      setForgeError("Choose two copies of the same weapon type.");
      return;
    }

    const result = session.createReforgeOffer(
      firstForgeWeapon.location,
      secondForgeWeapon.location,
    );
    if (!result.ok) {
      setForgeError(getLoadoutFailureMessage(result.reason));
      return;
    }

    setForgeOffer(result.offer);
    setForgeError("");
  };

  const handleCommitReforge = (
    selectedType: ReforgeOffer["options"][number],
  ): void => {
    const session = sessionRef.current;
    if (!session || !forgeOffer) {
      setForgeError("The reforge offer is no longer available.");
      return;
    }

    const result = session.commitReforge(forgeOffer, selectedType);
    if (!result.ok) {
      setForgeError(getLoadoutFailureMessage(result.reason));
      return;
    }

    updateLoadoutFromResult(result);
    setLoadoutNotice(`Reforged into ${capitalize(selectedType)}.`);
    closeForgeDialog();
  };

  const closeQuickFusionConfirmation = (): void => {
    quickFusionConfirmationOpenRef.current = false;
    setPendingQuickFusion(null);
    setQuickFusionError("");
  };

  const requestQuickFusion = (
    stashIndex: number,
    slotIndex: number,
  ): boolean => {
    const session = sessionRef.current;
    const source = loadout.stash[stashIndex];
    const retainedWeapon = loadout.weaponSlots[slotIndex];
    if (
      !session ||
      (session.runState.phase !== "ready" &&
        session.runState.phase !== "paused") ||
      source?.kind !== "weapon" ||
      !retainedWeapon ||
      source.weapon.type !== retainedWeapon.type
    ) {
      return false;
    }

    quickFusionConfirmationOpenRef.current = true;
    setPendingQuickFusion({
      stashIndex,
      slotIndex,
      retainedWeapon,
      consumedWeapon: source.weapon,
    });
    setQuickFusionError("");
    setLoadoutNotice("");
    return true;
  };

  const handleConfirmQuickFusion = (): void => {
    const pending = pendingQuickFusion;
    const session = sessionRef.current;
    if (!pending || !session) {
      setQuickFusionError("The selected weapons are no longer available.");
      return;
    }

    const currentSource = loadout.stash[pending.stashIndex];
    const currentTarget = loadout.weaponSlots[pending.slotIndex];
    if (
      currentSource?.kind !== "weapon" ||
      currentSource.weapon.id !== pending.consumedWeapon.id ||
      currentTarget?.id !== pending.retainedWeapon.id
    ) {
      setQuickFusionError(
        getLoadoutFailureMessage("stale-operation"),
      );
      return;
    }

    const result = session.fuseDuplicateWeapons(
      { kind: "slot", index: pending.slotIndex },
      { kind: "stash", index: pending.stashIndex },
    );
    if (!result.ok) {
      setQuickFusionError(getLoadoutFailureMessage(result.reason));
      return;
    }

    updateLoadoutFromResult(result);
    setLoadoutNotice(
      `${capitalize(pending.retainedWeapon.type)} fused into the equipped weapon.`,
    );
    closeQuickFusionConfirmation();
  };

  const applyStashCellToSlot = (
    stashIndex: number,
    slotIndex: number,
  ): void => {
    const session = sessionRef.current;
    const cell = loadout.stash[stashIndex];
    if (!session) {
      return;
    }
    if (!cell) {
      setLoadoutNotice("Select a non-empty quickbar cell first.");
      return;
    }

    updateLoadoutFromResult(
      cell.kind === "weapon"
        ? session.moveStashWeaponToSlot(stashIndex, slotIndex)
        : session.applyChipToWeapon(stashIndex, slotIndex),
    );
  };

  const handleCanvasSlotClick = (slotIndex: number): void => {
    if (selectedStashIndex === null) {
      return;
    }
    if (requestQuickFusion(selectedStashIndex, slotIndex)) {
      return;
    }
    applyStashCellToSlot(selectedStashIndex, slotIndex);
  };

  const handleCanvasSlotDrop = (
    slotIndex: number,
    source: ArenaLoadoutDragSource,
  ): void => {
    const session = sessionRef.current;
    if (!session) {
      return;
    }
    if (source.type === "slot") {
      updateLoadoutFromResult(
        session.swapWeaponSlots(source.index, slotIndex),
      );
      return;
    }
    if (requestQuickFusion(source.index, slotIndex)) {
      return;
    }
    applyStashCellToSlot(source.index, slotIndex);
  };

  const handleCanvasSlotPreviewChange = (
    slotIndex: number | null,
    source: ArenaLoadoutDragSource | null,
  ): void => {
    if (slotIndex === null || source === null) {
      previewKeyRef.current = null;
      setWeaponPreview(null);
      return;
    }

    const key = `${source.type}:${source.index}:${slotIndex}`;
    if (previewKeyRef.current === key) {
      return;
    }
    previewKeyRef.current = key;
    setWeaponPreview(
      sessionRef.current?.getWeaponSectorPreview(
        source.type,
        source.index,
        slotIndex,
      ) ?? null,
    );
  };

  const handleStashDrop = (
    stashIndex: number,
    source: ArenaLoadoutDragSource,
  ): void => {
    const session = sessionRef.current;
    if (!session) {
      return;
    }
    updateLoadoutFromResult(
      source.type === "stash"
        ? session.moveStashItem(source.index, stashIndex)
        : session.moveSlotWeaponToStash(source.index, stashIndex),
    );
  };

  const handleStashDragStart = (
    event: DragEvent<HTMLButtonElement>,
    stashIndex: number,
  ): void => {
    if (!loadout.stash[stashIndex]) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.setData("text/plain", `stash:${stashIndex}`);
    event.dataTransfer.effectAllowed = "move";
  };

  const handleRewardChoiceAction = (
    option: RewardOption,
    action: RewardChoiceAction,
  ): void => {
    if (rewardChoiceResolvingRef.current) {
      return;
    }

    const session = sessionRef.current;
    if (!session) {
      setRewardChoiceError("The arena is not ready to resolve this reward.");
      return;
    }

    rewardChoiceResolvingRef.current = true;
    const result = session.resolveRewardChoice(option, action);
    if (!result.ok) {
      rewardChoiceResolvingRef.current = false;
      setRewardChoiceError(getLoadoutFailureMessage(result.reason));
      return;
    }

    setLoadout(result.state);
    setRewardChoices((choices) => choices.slice(1));
    setSelectedRewardOptionIndex(null);
    setRewardChoiceError("");
  };

  const isReady = phase === "ready";
  const isPaused = phase === "paused" || isReady;
  const isEnded = phase === "ended";
  const isTestArena = mode === "test";
  const quickbarMessage =
    loadoutNotice ||
    (selectedStashIndex === null
      ? null
      : getQuickbarInstruction(loadout, selectedStashIndex));
  const xpProgressPercent =
    hud.xpForNextLevel === null
      ? 100
      : Math.min(
          100,
          (hud.xpIntoCurrentLevel / hud.xpForNextLevel) * 100,
        );
  const activeGlobalPerkTypes = [
    ...new Set(hud.globalPerks.map((perk) => perk.type)),
  ];
  const globalPerkStacks = getGlobalPerkStacks(hud.globalPerks);
  const activeRewardOptions =
    activeRewardChoice?.offer.options.map((option) => ({
      option,
      delivery: getRewardOptionDelivery(option, {
        loadout,
        globalPerkStacks,
      }),
    })) ?? [];
  const selectedRewardOption =
    selectedRewardOptionIndex === null
      ? null
      : (activeRewardOptions[selectedRewardOptionIndex] ?? null);

  return (
    <main className="game-shell">
      <section className="arena-panel" aria-label="Game arena">
        <div className="panel-heading">
          <div className={`status-pill status-${phase}`} aria-live="polite">
            <span />
            {phase === "running"
              ? "Active"
              : phase === "paused"
                ? "Paused"
                : phase === "ready"
                  ? "Ready"
                  : runResult?.outcome === "victory"
                    ? "Victory"
                    : "Defeat"}
          </div>
          <div className="hud-readout" aria-live="polite">
            <div>
              <span>TIME</span>
              <strong>{formatElapsedTime(hud.elapsedMs)}</strong>
            </div>
            <div>
              <span>CORE</span>
              <strong>
                {Math.ceil(hud.coreHealth)} / {hud.maxCoreHealth}
              </strong>
            </div>
          </div>
          <div className="arena-header-actions">
            <button
              className="pause-button"
              type="button"
              onClick={togglePause}
              aria-label={isReady ? "Start" : isPaused ? "Resume" : "Pause"}
              disabled={
                isEnded ||
                settingsOpen ||
                (rewardChoices.length > 0 && isPaused)
              }
            >
              {isReady
                ? "Start"
                : isPaused
                  ? "Resume"
                  : "Pause"}
            </button>
            {isTestArena && onExitTestArena ? (
              <button
                className="pause-button"
                type="button"
                onClick={onExitTestArena}
              >
                Scenarios
              </button>
            ) : (
              <Link
                className="pause-button"
                href={isTestArena ? "/" : "/test-arena"}
              >
                {isTestArena ? "Standard" : "Test Arena"}
              </Link>
            )}
            {!isTestArena && isReady && onReturnToMainMenu && (
              <button
                className="pause-button"
                type="button"
                onClick={onReturnToMainMenu}
              >
                Main Menu
              </button>
            )}
            <button
              className="pause-button"
              type="button"
              aria-expanded={settingsOpen}
              disabled={
                !settingsOpen &&
                (isEnded ||
                  rewardChoices.length > 0 ||
                  forgeDialogOpen ||
                  pendingQuickFusion !== null)
              }
              onClick={
                settingsOpen ? handleContinueFromSettings : handleOpenSettings
              }
            >
              {settingsOpen ? "Close Options" : "Options"}
            </button>
          </div>
        </div>

        <div className="arena-stage">
          <ArenaCanvas
            isInteractionDisabled={isEnded}
            onCoreHoverChange={handleCoreHoverChange}
            onReady={handleCanvasReady}
            onSlotClick={handleCanvasSlotClick}
            onSlotDrop={handleCanvasSlotDrop}
            onSlotPreviewChange={handleCanvasSlotPreviewChange}
            preview={weaponPreview}
          />
          {isCoreHovered && (
            <aside
              className="core-perk-tooltip"
              aria-label="Active global perks"
              role="status"
            >
              <strong>Core / Global Perks</strong>
              {activeGlobalPerkTypes.length === 0 ? (
                <p>No global perks active.</p>
              ) : (
                <ul>
                  {activeGlobalPerkTypes.map((type) => {
                    const instances = hud.globalPerks.filter(
                      (perk) => perk.type === type,
                    );
                    return (
                      <li key={type}>
                        <strong>
                          {getGlobalPerkName(type)} x{instances.length}
                        </strong>
                        <span>
                          {getGlobalPerkEffect(type, instances.length)}
                        </span>
                        {instances.some((perk) => perk.affixes.length > 0) && (
                          <ul>
                            {instances.flatMap((perk, instanceIndex) =>
                              perk.affixes.map((affix, affixIndex) => (
                                <li key={`${instanceIndex}-${affixIndex}`}>
                                  {capitalize(affix.group.replaceAll("-", " "))}{" "}
                                  T{affix.tier} —{" "}
                                  {formatRewardAffixEffect(affix.effect)}
                                </li>
                              )),
                            )}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </aside>
          )}
          {activeRewardChoice && (
            <div className="game-overlay reward-choice-overlay">
              <section
                className="reward-choice-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="reward-choice-title"
              >
                <header className="reward-choice-heading">
                  <p className="eyebrow">
                    {activeRewardChoice.type === "level-up-queued"
                      ? "Level-up reward"
                      : "Booster chest"}
                  </p>
                  <h2 id="reward-choice-title">
                    {activeRewardChoice.type === "level-up-queued"
                      ? `Level ${activeRewardChoice.level}`
                      : "Choose a reward"}
                  </h2>
                  <p>
                    Choose one reward. The remaining queued choices will follow.
                  </p>
                </header>
                <div className="reward-choice-options">
                  {activeRewardOptions.map(({ option, delivery }, index) => (
                    <article
                      className={`reward-option${selectedRewardOptionIndex === index ? " is-selected" : ""}`}
                      key={`${getRewardOptionName(option)}-${option.rarity}-${index}`}
                    >
                      <button
                        className="reward-option-select"
                        type="button"
                        aria-pressed={selectedRewardOptionIndex === index}
                        onClick={() => {
                          setSelectedRewardOptionIndex(index);
                          setRewardChoiceError("");
                        }}
                      >
                        <span className="reward-option-name">
                          {getRewardOptionName(option)}
                        </span>
                        <span
                          className={`reward-rarity rarity-${option.rarity}`}
                        >
                          {capitalize(option.rarity)}
                        </span>
                      </button>
                      <p className="reward-option-delivery">
                        {delivery
                          ? getRewardDeliveryLabel(delivery.kind)
                          : "No longer available"}
                      </p>
                      {option.affixes.length === 0 ? (
                        <p className="reward-option-no-affixes">
                          No affixes
                        </p>
                      ) : (
                        <ul className="reward-affix-list">
                          {option.affixes.map((affix, affixIndex) => (
                            <li key={`${affix.id}-${affix.tier}-${affixIndex}`}>
                              <strong>{getRewardAffixName(affix.group, affix.slot)}</strong>
                              <span>
                                Tier {affix.tier} ·{" "}
                                {formatRewardAffixEffect(affix.effect)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </article>
                  ))}
                </div>
                {selectedRewardOption && (
                  <div className="reward-delivery-panel">
                    <h3>
                      Claim {getRewardOptionName(selectedRewardOption.option)}
                    </h3>
                    {selectedRewardOption.delivery?.kind === "stash" &&
                      selectedRewardOption.delivery.stashIndices.map(
                        (stashIndex) => {
                          const cell = loadout.stash[stashIndex] ?? null;
                          return (
                            <button
                              className="pause-button"
                              key={stashIndex}
                              type="button"
                              onClick={() =>
                                handleRewardChoiceAction(
                                  selectedRewardOption.option,
                                  { kind: "store", stashIndex },
                                )
                              }
                            >
                              {cell === null
                                ? `Store in Cell ${stashIndex + 1}`
                                : `Add to Cell ${stashIndex + 1}`}
                            </button>
                          );
                        },
                      )}
                    {selectedRewardOption.delivery?.kind ===
                      "direct-apply" &&
                      selectedRewardOption.delivery.targetSlotIndices.map(
                        (slotIndex) => {
                          const weapon = loadout.weaponSlots[slotIndex];
                          return (
                            <button
                              className="pause-button"
                              key={slotIndex}
                              type="button"
                              onClick={() =>
                                handleRewardChoiceAction(
                                  selectedRewardOption.option,
                                  { kind: "direct-apply", targetSlotIndex: slotIndex },
                                )
                              }
                            >
                              Apply to Slot {slotIndex + 1}
                              {weapon ? ` · ${capitalize(weapon.type)}` : ""}
                            </button>
                          );
                        },
                      )}
                    {selectedRewardOption.delivery?.kind ===
                      "replace-stash" &&
                      selectedRewardOption.delivery.stashIndices.map(
                        (stashIndex) => (
                          <button
                            className="pause-button"
                            key={stashIndex}
                            type="button"
                            onClick={() =>
                              handleRewardChoiceAction(
                                selectedRewardOption.option,
                                { kind: "replace-stash", stashIndex },
                              )
                            }
                          >
                            Replace Cell {stashIndex + 1} ·{" "}
                            {getStashCellContent(loadout.stash[stashIndex] ?? null)}
                          </button>
                        ),
                      )}
                    {selectedRewardOption.delivery?.kind === "global-perk" && (
                      <button
                        className="pause-button"
                        type="button"
                        onClick={() =>
                          handleRewardChoiceAction(
                            selectedRewardOption.option,
                            { kind: "claim-perk" },
                          )
                        }
                      >
                        Claim perk
                      </button>
                    )}
                    {!selectedRewardOption.delivery && (
                      <p className="reward-option-no-affixes">
                        This option can no longer be claimed. Choose another or
                        skip this reward.
                      </p>
                    )}
                  </div>
                )}
                {rewardChoiceError && (
                  <p className="reward-choice-error" role="alert">
                    {rewardChoiceError}
                  </p>
                )}
                <div className="reward-choice-footer">
                  <button
                    className="pause-button"
                    type="button"
                    onClick={() => {
                      const option = activeRewardChoice.offer.options[0];
                      if (option) {
                        handleRewardChoiceAction(option, { kind: "skip" });
                      }
                    }}
                  >
                    Skip reward
                  </button>
                </div>
              </section>
            </div>
          )}
          {pendingQuickFusion && (
            <div className="game-overlay reward-choice-overlay">
              <section
                className="reward-choice-dialog forge-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="quick-fusion-title"
              >
                <header className="reward-choice-heading">
                  <p className="eyebrow">Quick fusion</p>
                  <h2 id="quick-fusion-title">Fuse duplicate weapons?</h2>
                  <p>
                    The equipped copy stays in its slot and receives the
                    combined progression. The selected inventory copy is
                    consumed only after confirmation.
                  </p>
                </header>
                <div className="forge-source-picker">
                  <p>
                    Keep:{" "}
                    {getForgeSourceLabel(
                      { kind: "slot", index: pendingQuickFusion.slotIndex },
                      pendingQuickFusion.retainedWeapon,
                    )}
                  </p>
                  <p>
                    Consume:{" "}
                    {getForgeSourceLabel(
                      { kind: "stash", index: pendingQuickFusion.stashIndex },
                      pendingQuickFusion.consumedWeapon,
                    )}
                  </p>
                </div>
                {quickFusionError && (
                  <p className="reward-choice-error" role="alert">
                    {quickFusionError}
                  </p>
                )}
                <div className="reward-choice-footer quick-fusion-actions">
                  <button
                    className="pause-button"
                    type="button"
                    onClick={closeQuickFusionConfirmation}
                  >
                    Cancel
                  </button>
                  <button
                    className="pause-button"
                    type="button"
                    onClick={handleConfirmQuickFusion}
                  >
                    Confirm Fuse
                  </button>
                </div>
              </section>
            </div>
          )}
          {forgeDialogOpen && (
            <div className="game-overlay reward-choice-overlay forge-overlay">
              <section
                className="reward-choice-dialog forge-dialog"
                role="dialog"
                aria-modal="true"
                aria-labelledby="forge-dialog-title"
              >
                <header className="reward-choice-heading">
                  <p className="eyebrow">Weapon progression</p>
                  <h2 id="forge-dialog-title">
                    {forgeOffer ? "Choose a reforged weapon" : "Weapon forge"}
                  </h2>
                  <p>
                    {forgeOffer
                      ? "Choose one of three different weapon types. Your copies are consumed only after you confirm an option."
                      : "Fuse duplicate copies to keep one stronger weapon, or reforge them into one of three different weapon types."}
                  </p>
                </header>
                {forgeOffer ? (
                  <>
                    <p className="forge-result-summary">
                      Two {capitalize(forgeOffer.firstWeapon.type)} copies
                      become one new weapon of{" "}
                      {capitalize(getReforgeRarity(forgeOffer))} rarity, level{" "}
                      {getReforgeLevel(forgeOffer)}.
                    </p>
                    <div className="reward-choice-options">
                      {forgeOffer.options.map((type) => {
                        const affixes =
                          forgeOffer.optionAffixes.find(
                            (option) => option.type === type,
                          )?.affixes ?? [];
                        return (
                          <article className="reward-option" key={type}>
                            <button
                              className="reward-option-select"
                              type="button"
                              aria-label={`Reforge into ${capitalize(type)}, ${getReforgeRarity(forgeOffer)} rarity, level ${getReforgeLevel(forgeOffer)}`}
                              onClick={() => handleCommitReforge(type)}
                            >
                              <span className="reward-option-name">
                                {capitalize(type)} Weapon
                              </span>
                              <span
                                className={`reward-rarity rarity-${getReforgeRarity(forgeOffer)}`}
                              >
                                {capitalize(getReforgeRarity(forgeOffer))}
                              </span>
                            </button>
                            <p className="reward-option-delivery">
                              Level {getReforgeLevel(forgeOffer)}
                            </p>
                            {affixes.length === 0 ? (
                              <p className="reward-option-no-affixes">
                                No affixes
                              </p>
                            ) : (
                              <ul className="reward-affix-list">
                                {affixes.map((affix, index) => (
                                  <li key={`${affix.id}-${index}`}>
                                    <strong>
                                      {getRewardAffixName(
                                        affix.group,
                                        affix.slot,
                                      )}
                                    </strong>
                                    <span>
                                      Tier {affix.tier} ·{" "}
                                      {formatRewardAffixEffect(affix.effect)}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="forge-source-picker">
                      <label>
                        <span>Weapon to keep</span>
                        <select
                          aria-label="Weapon to keep"
                          value={forgeFirstWeaponId}
                          onChange={(event) => {
                            setForgeFirstWeaponId(event.currentTarget.value);
                            setForgeSecondWeaponId("");
                            setForgeError("");
                          }}
                        >
                          <option value="">Select a weapon copy</option>
                          {forgeableWeaponSources.map((source) => (
                            <option key={source.id} value={source.id}>
                              {source.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <span>Matching copy to consume</span>
                        <select
                          aria-label="Matching weapon to consume"
                          value={forgeSecondWeaponId}
                          disabled={!firstForgeWeapon}
                          onChange={(event) => {
                            setForgeSecondWeaponId(event.currentTarget.value);
                            setForgeError("");
                          }}
                        >
                          <option value="">Select matching copy</option>
                          {compatibleForgeSources.map((source) => (
                            <option key={source.id} value={source.id}>
                              {source.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <div className="reward-delivery-panel">
                      <button
                        className="pause-button"
                        type="button"
                        disabled={!firstForgeWeapon || !secondForgeWeapon}
                        onClick={handleFuseDuplicates}
                      >
                        Fuse · Keep first weapon
                      </button>
                      <button
                        className="pause-button"
                        type="button"
                        disabled={!firstForgeWeapon || !secondForgeWeapon}
                        onClick={handlePrepareReforge}
                      >
                        Reforge into a new type
                      </button>
                    </div>
                  </>
                )}
                {forgeError && (
                  <p className="reward-choice-error" role="alert">
                    {forgeError}
                  </p>
                )}
                <div className="reward-choice-footer">
                  <button
                    className="pause-button"
                    type="button"
                    onClick={closeForgeDialog}
                  >
                    Cancel
                  </button>
                </div>
              </section>
            </div>
          )}
          {isEnded && runResult && (
            <div className="game-overlay run-result-overlay">
              <section
                className="overlay-card run-result-card"
                role="dialog"
                aria-modal="true"
                aria-labelledby="run-result-title"
              >
                <p className="eyebrow">
                  {runResult.outcome === "victory" ? "Run complete" : "Run ended"}
                </p>
                <h2 id="run-result-title">
                  {runResult.outcome === "victory" ? "Victory" : "Defeat"}
                </h2>
                <p className="run-result-message">
                  {runResult.outcome === "victory"
                    ? "The final assault is clear."
                    : "The core has been breached."}
                </p>
                <dl className="run-result-stats">
                  <div>
                    <dt>Time survived</dt>
                    <dd>{formatElapsedTime(runResult.elapsedMs)}</dd>
                  </div>
                  <div>
                    <dt>Level reached</dt>
                    <dd>{runResult.level}</dd>
                  </div>
                  <div>
                    <dt>Enemies defeated</dt>
                    <dd>{runResult.completedEnemyDefeats}</dd>
                  </div>
                </dl>
                <div className="overlay-actions">
                  <button
                    className="pause-button"
                    type="button"
                    autoFocus
                    onClick={onReplay}
                  >
                    Restart
                  </button>
                  {onReturnToMainMenu && (
                    <button
                      className="pause-button"
                      type="button"
                      onClick={onReturnToMainMenu}
                    >
                      Return to Menu
                    </button>
                  )}
                </div>
              </section>
            </div>
          )}
        </div>

        {settingsOpen && (
          <section
            className="settings-panel"
            role="dialog"
            aria-modal="false"
            aria-labelledby="settings-panel-title"
          >
            <div className="settings-heading">
              <div>
                <p className="eyebrow">Run controls</p>
                <h3 id="settings-panel-title">Options</h3>
              </div>
            </div>
            <button
              className="pause-button"
              type="button"
              autoFocus
              onClick={handleContinueFromSettings}
            >
              Continue
            </button>
            {restartConfirmationOpen ? (
              <div className="settings-content settings-confirmation">
                <p>
                  Restart this run? The timer, core health, enemies, cooldowns,
                  in-flight attacks, and run-earned rewards will reset. The
                  loadout captured when the run first started will be restored.
                </p>
                <div className="settings-actions">
                  <button
                    className="pause-button"
                    type="button"
                    onClick={() => setRestartConfirmationOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    className="pause-button"
                    type="button"
                    onClick={handleConfirmRestart}
                  >
                    Confirm Restart
                  </button>
                </div>
              </div>
            ) : (
              <div className="settings-content">
                <p>
                  {phase === "ready"
                    ? "Start a run before restarting."
                    : "Restart the run, restore its first-start loadout, and discard this run's rewards."}
                </p>
                <button
                  className="pause-button"
                  type="button"
                  disabled={phase === "ready"}
                  onClick={() => {
                    setSettingsNotice("");
                    setRestartConfirmationOpen(true);
                  }}
                >
                  Restart Run
                </button>
              </div>
            )}
            <div className="settings-run-time" aria-label="Frozen run time">
              <span>Run time</span>
              <strong>{formatElapsedTime(hud.elapsedMs)}</strong>
            </div>
            <SfxVolumeControl
              volume={sfxVolume}
              onChange={onSfxVolumeChange}
            />
            {settingsNotice && (
              <p className="settings-notice" role="alert">
                {settingsNotice}
              </p>
            )}
          </section>
        )}

        <section className="quickbar" aria-label="Weapon and chip stash">
          <div className="xp-progress">
            <div className="xp-progress-labels">
              <span>LEVEL {hud.level}</span>
              <span>
                {hud.xpForNextLevel === null
                  ? "MAX LEVEL"
                  : `${hud.xpIntoCurrentLevel} / ${hud.xpForNextLevel} XP`}
              </span>
            </div>
            <div
              className="xp-progress-track"
              role="progressbar"
              aria-label="Experience progress"
              aria-valuemin={0}
              aria-valuemax={hud.xpForNextLevel ?? 1}
              aria-valuenow={
                hud.xpForNextLevel === null ? 1 : hud.xpIntoCurrentLevel
              }
              aria-valuetext={
                hud.xpForNextLevel === null
                  ? `Level ${hud.level}, maximum level`
                  : `Level ${hud.level}, ${hud.xpIntoCurrentLevel} of ${hud.xpForNextLevel} XP`
              }
            >
              <div
                className="xp-progress-fill"
                style={{ width: `${xpProgressPercent}%` }}
              />
            </div>
          </div>
          <div className="quickbar-grid">
            {loadout.stash.map((cell, index) => (
              <button
                key={index}
                className={`quickbar-cell${selectedStashIndex === index ? " is-selected" : ""}`}
                type="button"
                aria-label={getStashCellLabel(cell, index)}
                aria-pressed={selectedStashIndex === index}
                aria-keyshortcuts={index === 9 ? "0" : String(index + 1)}
                draggable={cell !== null}
                onClick={() => {
                  setSelectedStashIndex(index);
                  setLoadoutNotice("");
                }}
                onDragStart={(event) => handleStashDragStart(event, index)}
                onDragEnd={() => handleCanvasSlotPreviewChange(null, null)}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const source = parseArenaLoadoutDragSource(
                    event.dataTransfer.getData("text/plain"),
                  );
                  if (source) {
                    handleStashDrop(index, source);
                  }
                }}
              >
                <span className="quickbar-key">{index === 9 ? "0" : index + 1}</span>
                <span className="quickbar-item">{getStashCellContent(cell)}</span>
                {cell?.kind === "chip" && (
                  <span className="quickbar-count">x{cell.count}</span>
                )}
              </button>
            ))}
          </div>
          {quickbarMessage && (
            <p className="quickbar-notice" aria-live="polite">
              {quickbarMessage}
            </p>
          )}
          <div className="quickbar-forge">
            <p>
              {forgeableWeaponSources.length > 0
                ? "Duplicate weapons can be fused or reforged while ready or paused."
                : "Find two copies of the same weapon type to unlock fusion and reforge."}
            </p>
            <button
              className="pause-button"
              type="button"
              aria-haspopup="dialog"
              disabled={
                !isPaused ||
                forgeableWeaponSources.length === 0 ||
                rewardChoices.length > 0 ||
                settingsOpen
              }
              onClick={handleOpenForgeDialog}
            >
              Forge duplicate weapons
            </button>
          </div>
        </section>
      </section>
    </main>
  );
}

function getForgeWeaponSources(loadout: LoadoutState): ForgeWeaponSource[] {
  const stashSources = loadout.stash.flatMap((cell, index) => {
    if (cell?.kind !== "weapon") {
      return [];
    }

    const location = { kind: "stash", index } as const;
    return [{
      id: cell.weapon.id,
      location,
      weapon: cell.weapon,
      label: getForgeSourceLabel(location, cell.weapon),
    }];
  });
  const equippedSources = loadout.weaponSlots.flatMap((weapon, index) => {
    if (!weapon) {
      return [];
    }

    const location = { kind: "slot", index } as const;
    return [{
      id: weapon.id,
      location,
      weapon,
      label: getForgeSourceLabel(location, weapon),
    }];
  });
  return [...stashSources, ...equippedSources];
}

function getForgeSourceLabel(
  location: WeaponLocation,
  weapon: WeaponInstance,
): string {
  const sourceLabel =
    location.kind === "stash"
      ? `Quickbar ${location.index === 9 ? 0 : location.index + 1}`
      : `Drum slot ${location.index + 1}`;
  return `${sourceLabel} · ${capitalize(weapon.type)} (${capitalize(weapon.rarity)}, Lv. ${weapon.level})`;
}

function getReforgeRarity(offer: ReforgeOffer): ReforgeOffer["firstWeapon"]["rarity"] {
  const firstRank = REWARD_RARITIES.indexOf(offer.firstWeapon.rarity);
  const secondRank = REWARD_RARITIES.indexOf(offer.secondWeapon.rarity);
  return REWARD_RARITIES[Math.max(firstRank, secondRank)] ?? offer.firstWeapon.rarity;
}

function getReforgeLevel(offer: ReforgeOffer): number {
  return Math.min(
    offer.firstWeapon.level + offer.secondWeapon.level,
    RUN_PROGRESSION_CONFIG.caps.maxWeaponLevel,
  );
}

function getGlobalPerkStacks(
  perks: HudSnapshot["globalPerks"],
): GlobalPerkStacks {
  return {
    damage: perks.filter((perk) => perk.type === "damage").length,
    "attack-speed": perks.filter((perk) => perk.type === "attack-speed").length,
    range: perks.filter((perk) => perk.type === "range").length,
  };
}

function getRewardOptionName(option: RewardOption): string {
  switch (option.kind) {
    case "weapon":
      return `${capitalize(option.weaponType)} Weapon`;
    case "chip":
      return `${formatCatalogName(option.chipType)} Chip`;
    case "global-perk":
      return `${getGlobalPerkName(option.perkType)} Global Perk`;
  }
}

function getRewardAffixName(group: string, slot: RewardAffixSlot): string {
  return `${formatCatalogName(group)} ${capitalize(slot)}`;
}

function getRewardDeliveryLabel(
  kind: RewardOptionDelivery["kind"],
): string {
  switch (kind) {
    case "stash":
      return "Stores in the quickbar";
    case "direct-apply":
      return "Applies to an equipped weapon";
    case "replace-stash":
      return "Replaces a selected quickbar item";
    case "global-perk":
      return "Applied immediately";
  }
}

function formatCatalogName(value: string): string {
  return value.split("-").map(capitalize).join(" ");
}

function formatElapsedTime(elapsedMs: number): string {
  const totalSeconds = Math.floor(elapsedMs / 1_000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function getGlobalPerkName(type: GlobalPerkType): string {
  switch (type) {
    case "damage":
      return "Damage";
    case "attack-speed":
      return "Attack Speed";
    case "range":
      return "Range";
  }
}

function getGlobalPerkEffect(type: GlobalPerkType, stacks: number): string {
  const amount =
    RUN_PROGRESSION_CONFIG.globalPerks[type].bonusPerStack * stacks;
  return `+${formatPercent(amount)} ${getGlobalPerkName(type).toLowerCase()}`;
}

function formatRewardAffixEffect(effect: RewardAffixEffect): string {
  switch (effect.kind) {
    case "damage-bonus":
      return `+${formatPercent(effect.amount)} damage`;
    case "attack-speed-bonus":
      return `+${formatPercent(effect.amount)} attack speed`;
    case "range-bonus":
      return `+${formatPercent(effect.amount)} range`;
    case "additional-targets":
      return `+${effect.amount} targets`;
    case "additional-pellets":
      return `+${effect.amount} pellets`;
    case "additional-pierces":
      return `+${effect.amount} pierces`;
    case "additional-jumps":
      return `+${effect.amount} jumps`;
    case "amplifier-damage-bonus":
      return `+${formatPercent(effect.amount)} Amplifier damage`;
    case "amplifier-attack-speed-bonus":
      return `+${formatPercent(effect.amount)} Amplifier speed`;
  }
}

function formatPercent(value: number): string {
  return `${Number((value * 100).toFixed(1))}%`;
}

function getStashCellContent(cell: StashCell): string {
  if (!cell) {
    return "Empty";
  }
  if (cell.kind === "weapon") {
    return capitalize(cell.weapon.type);
  }
  return `${cell.type === "damage" ? "Damage" : "Attack Speed"} Chip`;
}

function getStashCellLabel(cell: StashCell, index: number): string {
  const key = index === 9 ? 0 : index + 1;
  const content = getStashCellContent(cell);
  return cell?.kind === "chip"
    ? `Quickbar cell ${key}, ${content}, stack of ${cell.count}`
    : `Quickbar cell ${key}, ${content}`;
}

function getQuickbarInstruction(
  loadout: LoadoutState,
  selectedStashIndex: number,
): string {
  const cell = loadout.stash[selectedStashIndex] ?? null;
  const content = getStashCellContent(cell);
  return cell?.kind === "chip"
    ? `Selected ${content}. Choose an attacking weapon slot; Amplifiers cannot hold chips.`
    : `Selected ${content}. Choose a drum slot.`;
}

function getLoadoutFailureMessage(
  reason: LoadoutOperationFailure,
): string {
  switch (reason) {
    case "run-not-stopped":
      return "Pause the run before changing equipment.";
    case "cancelled":
      return "The operation was cancelled; both weapons remain unchanged.";
    case "empty-source":
      return "That source cell or weapon slot is empty.";
    case "source-not-weapon":
      return "Only weapons can be moved into a drum slot.";
    case "source-not-chip":
      return "Select a chip stack to apply it to a weapon.";
    case "source-not-attacking-weapon":
      return "Choose Gatling, Scatter, Railgun, or Tesla; Amplifiers cannot hold chips.";
    case "destination-cannot-store-weapon":
      return "Choose an empty stash cell or another weapon slot.";
    case "same-source":
      return "Choose two different weapon copies.";
    case "incompatible-weapons":
      return "Only two weapons of the same type can be fused or reforged.";
    case "invalid-reward":
      return "That reward is invalid.";
    case "invalid-reward-target":
      return "Choose an equipped weapon matching the reward's type.";
    case "invalid-reforge-type":
      return "Choose one of the offered reforge types.";
    case "stale-operation":
      return "The selected weapons changed; reopen the operation and try again.";
    case "duplicate-weapon-id":
      return "That weapon instance already exists.";
  }
}

function capitalize(value: string): string {
  return `${value[0]?.toUpperCase() ?? ""}${value.slice(1)}`;
}
