"use client";

import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { ProceduralSfxPlayer } from "@/audio/procedural-sfx";
import { ArenaSession } from "@/game/arena/arena-session";
import { GameLoop } from "@/game/arena/game-loop";
import type { ArenaWeaponSectorPreview } from "@/game/arena/arena-render-state.types";
import type { RunResultSnapshot } from "@/game/engine/game-ui-bridge.types";
import { getRewardOptionDelivery } from "@/game/engine/reward-generation";
import type { RewardOption } from "@/game/engine/reward-generation.types";
import type { RewardChoiceAction } from "@/game/engine/reward-resolution.types";
import type { RunPhase } from "@/game/engine/run-state.types";
import type { LoadoutOperationResult, LoadoutState, ReforgeOffer } from "@/game/loadout/loadout.types";
import { attachQuickbarKeyboardInput, attachTurretKeyboardInput } from "./keyboard-input";
import {
  attachArenaTouchInput,
  attachPointerGestureCancellation,
  beginPointerGesture,
  cancelPointerGesture,
  completePointerGesture,
  getArenaSwipeRotationDegrees,
  movePointerGesture,
  setPointerGestureTarget,
} from "./pointer-gesture";
import type {
  ActivePointerGesture,
  ArenaTouchEventType,
  PointerGestureCancellation,
  PointerGestureSample,
  PointerGestureTarget,
  PointerType,
} from "./pointer-gesture";
import { ArenaHeader } from "./arena-header";
import { attachVisibilityPause } from "./visibility-input";
import { browserFrameScheduler } from "./browser-frame-scheduler";
import { ArenaCanvas } from "./arena-canvas";
import type { ArenaCanvasController } from "./arena-canvas.types";
import type { ArenaLoadoutDragSource } from "@/features/loadout/drag-source.types";
import { LoadoutQuickbar } from "@/features/loadout/loadout-quickbar";
import {
  getQuickbarInstruction,
  getStashCellContent,
} from "@/features/loadout/stash-presentation";
import { QuickFusionDialog, WeaponForgeDialog } from "@/features/loadout/forge-dialog";
import type { PendingQuickFusion } from "@/features/loadout/forge-dialog.types";
import { RunSettingsPanel } from "@/features/settings/run-settings-panel";
import { RunResultDialog } from "@/features/results/run-result-dialog";
import { RewardChoiceDialog } from "@/features/rewards/reward-choice-dialog";
import type { PendingRewardChoice } from "@/features/rewards/reward-choice-dialog.types";
import { capitalize, formatElapsedTime, formatRewardAffixEffect } from "@/features/shared/presentation-formatters";
import { INITIAL_HUD } from "./game-screen.constants";
import { getForgeWeaponSources, getGlobalPerkEffect, getGlobalPerkName, getGlobalPerkStacks, getLoadoutFailureMessage } from "./game-screen.helpers";
import type { ArenaSessionScreenProps } from "./game-screen.types";
import styles from "./arena.module.css";

interface DraggedItemPreviewState {
  readonly source: ArenaLoadoutDragSource;
  readonly pointerType: PointerType;
}

export function ArenaSessionScreen({
    mode,
  initialLoadout,
  testScenario,
  onExitTestArena,
  onPreparedLoadoutChange,
  onReturnToMainMenu,
  onReplay,
  sfxVolume,
  onSfxVolumeChange,
}: ArenaSessionScreenProps) {
  const gestureSurfaceRef = useRef<HTMLElement | null>(null);
  const canvasControllerRef = useRef<ArenaCanvasController | null>(null);
  const pointerGestureRef = useRef<ActivePointerGesture | null>(null);
  const pointerCaptureTargetRef = useRef<HTMLElement | null>(null);
  const draggedItemPreviewElementRef = useRef<HTMLDivElement | null>(null);
  const draggedItemPreviewSourceRef =
    useRef<ArenaLoadoutDragSource | null>(null);
  const draggedItemPreviewPointRef = useRef<{
    readonly x: number;
    readonly y: number;
  } | null>(null);
  const sessionRef = useRef<ArenaSession | null>(null);
  const sfxPlayerRef = useRef<ProceduralSfxPlayer | null>(null);
  const sfxVolumeRef = useRef(sfxVolume);
  const gameLoopRef = useRef<GameLoop | null>(null);
  const restartRunRef = useRef<() => boolean>(() => false);
  const forgeDialogOpenRef = useRef(false);
  const quickFusionConfirmationOpenRef = useRef(false);
  const [phase, setPhase] = useState<RunPhase>("ready");
  const [runResult, setRunResult] = useState<RunResultSnapshot | null>(null);
  const [hud, setHud] = useState(INITIAL_HUD);
  const [loadout, setLoadout] = useState<LoadoutState>(() => initialLoadout);
  const [draggedItemPreview, setDraggedItemPreview] =
    useState<DraggedItemPreviewState | null>(null);
  const [selectedLoadoutSource, setSelectedLoadoutSource] =
    useState<ArenaLoadoutDragSource | null>(null);
  const [inspectedCombatSlotIndex, setInspectedCombatSlotIndex] = useState<number | null>(null);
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
  const clearDraggedItemPreview = (): void => {
    if (draggedItemPreviewSourceRef.current === null) {
      return;
    }
    draggedItemPreviewSourceRef.current = null;
    draggedItemPreviewPointRef.current = null;
    setDraggedItemPreview(null);
  };
  const updateDraggedItemPreview = (
    source: ArenaLoadoutDragSource,
    pointerType: PointerType,
    clientX: number,
    clientY: number,
  ): void => {
    draggedItemPreviewPointRef.current = { x: clientX, y: clientY };
    if (draggedItemPreviewSourceRef.current === null) {
      draggedItemPreviewSourceRef.current = source;
      setDraggedItemPreview({ source, pointerType });
      return;
    }

    const element = draggedItemPreviewElementRef.current;
    if (element) {
      element.style.left = `${clientX}px`;
      element.style.top = `${clientY}px`;
    }
  };
  const activateAudio = useCallback(() => {
    sfxPlayerRef.current?.activate();
  }, []);

  useLayoutEffect(() => {
    if (!draggedItemPreview) {
      return;
    }
    const point = draggedItemPreviewPointRef.current;
    const element = draggedItemPreviewElementRef.current;
    if (point && element) {
      element.style.left = `${point.x}px`;
      element.style.top = `${point.y}px`;
    }
  }, [draggedItemPreview]);

  useEffect(() => {
    sfxVolumeRef.current = sfxVolume;
  }, [sfxVolume]);

  useEffect(() => {
    const detachPointerCancellation = attachPointerGestureCancellation(
      window,
      (cancellation: PointerGestureCancellation) => {
        const gesture = pointerGestureRef.current;
        if (!gesture) {
          return;
        }

        pointerGestureRef.current =
          cancellation.reason === "pointercancel"
            ? cancelPointerGesture(gesture, cancellation.pointerId)
            : cancelPointerGesture(gesture);
        if (pointerGestureRef.current === null) {
          pointerCaptureTargetRef.current = null;
          if (cancellation.reason !== "unmount") {
            clearDraggedItemPreview();
            previewKeyRef.current = null;
            setWeaponPreview(null);
          } else {
            draggedItemPreviewSourceRef.current = null;
            draggedItemPreviewPointRef.current = null;
          }
        }
      },
    );
    return detachPointerCancellation;
  }, []);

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
    sfxPlayerRef.current = sfxPlayer;
    const unsubscribeAudio = session.uiBridge.subscribeToAudioCues((cue) => {
      sfxPlayer.play(cue, sfxVolumeRef.current);
    });
    const unsubscribeEvents = session.uiBridge.subscribeToEvents((event) => {
      switch (event.type) {
        case "run-started":
          setPhase("running");
          setSelectedLoadoutSource(null);
          setLoadoutNotice("");
          setRunResult(null);
          break;
        case "run-restarted":
          setPhase("running");
          setInspectedCombatSlotIndex(null);
          setSelectedLoadoutSource(null);
          setLoadoutNotice("");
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
          setInspectedCombatSlotIndex(null);
          break;
        case "run-resumed":
          setPhase("running");
          setSelectedLoadoutSource(null);
          setLoadoutNotice("");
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
        (index) => {
          setSelectedLoadoutSource({ type: "stash", index });
          setLoadoutNotice("");
        },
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
              activateAudio();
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
          activateAudio();
          session.resume();
          settingsOpenRef.current = false;
          setSettingsOpen(false);
          setRestartConfirmationOpen(false);
        } else if (session.runState.phase === "ready") {
          activateAudio();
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
        scheduler: browserFrameScheduler,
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
      sfxPlayerRef.current = null;
      sfxPlayer.dispose();
      sessionRef.current = null;
    };
  }, [activateAudio, initialLoadout, mode, testScenario]);

  const togglePause = (): void => {
    const session = sessionRef.current;
    if (!session) {
      return;
    }

    if (session.runState.phase === "running") {
      session.pause();
    } else if (session.runState.phase === "paused") {
      activateAudio();
      session.resume();
      settingsOpenRef.current = false;
      setSettingsOpen(false);
      setRestartConfirmationOpen(false);
    } else if (session.runState.phase === "ready") {
      activateAudio();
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
      activateAudio();
      sessionRef.current.resume();
    }
    handleCloseSettings();
  };

  const handleOpenTestScenarios = (): void => {
    if (!onExitTestArena) {
      return;
    }
    if (sessionRef.current?.runState.phase === "running") {
      sessionRef.current.pause();
    }
    handleCloseSettings();
    onExitTestArena();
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

  const handleRequestRestart = (): void => {
    setSettingsNotice("");
    setRestartConfirmationOpen(true);
  };

  const updateLoadoutFromResult = (
    result: LoadoutOperationResult,
  ): void => {
    setLoadout(result.state);
    if (result.ok) {
      if (phase === "ready") {
        onPreparedLoadoutChange?.(result.state);
      }
      setSelectedLoadoutSource(null);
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

  const isLoadoutInteractionBlocked =
    phase === "ended" ||
    settingsOpen ||
    rewardChoices.length > 0 ||
    forgeDialogOpen ||
    pendingQuickFusion !== null;
  const isLoadoutEditable =
    !isLoadoutInteractionBlocked && (phase === "ready" || phase === "paused");

  const handleCanvasSlotClick = (slotIndex: number): void => {
    if (isLoadoutInteractionBlocked) {
      return;
    }
    if (phase === "running") {
      setInspectedCombatSlotIndex((current) =>
        loadout.weaponSlots[slotIndex] && current !== slotIndex ? slotIndex : null,
      );
      return;
    }
    if (selectedLoadoutSource?.type === "stash") {
      if (requestQuickFusion(selectedLoadoutSource.index, slotIndex)) {
        return;
      }
      applyStashCellToSlot(selectedLoadoutSource.index, slotIndex);
      return;
    }

    if (selectedLoadoutSource?.type === "slot") {
      if (selectedLoadoutSource.index === slotIndex) {
        setSelectedLoadoutSource(null);
        setLoadoutNotice("");
        return;
      }
      if (loadout.weaponSlots[slotIndex]) {
        setSelectedLoadoutSource({ type: "slot", index: slotIndex });
        setLoadoutNotice(
          `Selected weapon in slot ${slotIndex + 1}. Tap a stash cell to return or swap.`,
        );
      }
      return;
    }

    if (
      (phase === "ready" || phase === "paused") &&
      loadout.weaponSlots[slotIndex]
    ) {
      setSelectedLoadoutSource({ type: "slot", index: slotIndex });
      setLoadoutNotice(
        `Selected weapon in slot ${slotIndex + 1}. Tap a stash cell to return or swap.`,
      );
    }
  };

  const handleQuickbarPointerTap = (stashIndex: number): void => {
    if (isLoadoutInteractionBlocked) {
      return;
    }
    if (isLoadoutEditable && selectedLoadoutSource?.type === "slot") {
      handleStashDrop(stashIndex, selectedLoadoutSource);
      return;
    }
    if (
      selectedLoadoutSource?.type === "stash" &&
      selectedLoadoutSource.index === stashIndex
    ) {
      setSelectedLoadoutSource(null);
      setLoadoutNotice("");
      return;
    }
    setSelectedLoadoutSource({ type: "stash", index: stashIndex });
    setLoadoutNotice("");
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

  const getPointerGestureStart = (
    target: EventTarget | null,
    point: PointerGestureSample,
    pointerType: string,
  ): {
    readonly source: ActivePointerGesture["source"];
    readonly captureTarget: HTMLElement;
  } | null => {
    if (isLoadoutInteractionBlocked || !(target instanceof Element)) {
      return null;
    }

    const surface = gestureSurfaceRef.current;
    const stashCell = target.closest<HTMLElement>("[data-stash-index]");
    if (stashCell && surface?.contains(stashCell)) {
      const index = Number(stashCell.dataset.stashIndex);
      if (Number.isInteger(index) && index >= 0 && index < loadout.stash.length) {
        return {
          source: { type: "stash", index },
          captureTarget: stashCell,
        };
      }
    }

    const canvas = target.closest<HTMLCanvasElement>(
      "[data-arena-surface='true']",
    );
    if (!canvas || !surface?.contains(canvas)) {
      return null;
    }
    const slotIndex = canvasControllerRef.current?.getSlotIndexAt(
      point.clientX,
      point.clientY,
      pointerType === "touch",
    ) ?? null;
    return {
      source:
        slotIndex === null
          ? { type: "arena" }
          : phase !== "running" && loadout.weaponSlots[slotIndex]
            ? { type: "slot", index: slotIndex }
            : { type: "arena", tapSlotIndex: slotIndex },
      captureTarget: canvas,
    };
  };

  const getPointerTargetAt = (
    clientX: number,
    clientY: number,
    pointerType: PointerType,
  ): PointerGestureTarget | null => {
    const surface = gestureSurfaceRef.current;
    const element = document.elementFromPoint(clientX, clientY);
    if (!surface || !element || !surface.contains(element)) {
      return null;
    }

    const stashCell = element.closest<HTMLElement>("[data-stash-index]");
    if (stashCell && surface.contains(stashCell)) {
      const index = Number(stashCell.dataset.stashIndex);
      if (Number.isInteger(index) && index >= 0 && index < loadout.stash.length) {
        return { type: "stash", index };
      }
    }

    const canvas = element.closest<HTMLCanvasElement>(
      "[data-arena-surface='true']",
    );
    const slotIndex = canvas && surface.contains(canvas)
      ? canvasControllerRef.current?.getSlotIndexAt(clientX, clientY, pointerType === "touch") ?? null
      : null;
    return slotIndex === null ? null : { type: "slot", index: slotIndex };
  };

  const clearPointerPreview = (): void => {
    handleCanvasSlotPreviewChange(null, null);
  };

  const applyArenaRotationDelta = (deltaX: number): void => {
    if (
      deltaX === 0 ||
      phase !== "running" ||
      settingsOpen ||
      rewardChoices.length > 0
    ) {
      return;
    }

    const arenaWidth =
      pointerCaptureTargetRef.current?.getBoundingClientRect().width ?? 0;
    if (arenaWidth <= 0) {
      return;
    }

    sessionRef.current?.rotation.rotateBy(
      getArenaSwipeRotationDegrees(deltaX, arenaWidth),
    );
  };

  const handlePointerDownCapture = (
    event: ReactPointerEvent<HTMLElement>,
  ): void => {
    if (
      pointerGestureRef.current !== null ||
      event.pointerType === "touch" ||
      (event.pointerType === "mouse" && event.button !== 0)
    ) {
      return;
    }
    const start = getPointerGestureStart(event.target, event, event.pointerType);
    if (!start) {
      return;
    }
    const gesture = beginPointerGesture(
      event.pointerId,
      event.pointerType,
      start.source,
      { x: event.clientX, y: event.clientY },
    );
    if (!gesture) {
      return;
    }

    try {
      start.captureTarget.setPointerCapture(event.pointerId);
    } catch (error) {
      if (error instanceof DOMException && error.name === "NotFoundError") {
        return;
      }
      throw error;
    }
    pointerGestureRef.current = gesture;
    pointerCaptureTargetRef.current = start.captureTarget;
  };

  const handlePointerMove = (
    event: PointerGestureSample,
  ): void => {
    const gesture = pointerGestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) {
      return;
    }
    const sourceHasItem =
      gesture.source.type === "stash"
        ? loadout.stash[gesture.source.index] !== null
        : gesture.source.type === "slot"
          ? loadout.weaponSlots[gesture.source.index] !== null
          : false;
    const moved = movePointerGesture(
      gesture,
      event.pointerId,
      { x: event.clientX, y: event.clientY },
      {
        canDrag: isLoadoutEditable && sourceHasItem,
        canRotate:
          phase === "running" &&
          !settingsOpen &&
          rewardChoices.length === 0,
      },
    );
    pointerGestureRef.current = moved.gesture;
    applyArenaRotationDelta(moved.rotationDeltaX);

    if (moved.gesture.mode === "dragging") {
      if (moved.gesture.source.type !== "arena") {
        updateDraggedItemPreview(
          moved.gesture.source,
          moved.gesture.pointerType,
          event.clientX,
          event.clientY,
        );
      }
      const target = getPointerTargetAt(event.clientX, event.clientY, gesture.pointerType);
      const updated = setPointerGestureTarget(
        moved.gesture,
        event.pointerId,
        target,
      );
      pointerGestureRef.current = updated;
      if (
        updated.target?.type === "slot" &&
        updated.source.type !== "arena"
      ) {
        handleCanvasSlotPreviewChange(updated.target.index, updated.source);
      } else {
        clearPointerPreview();
      }
    } else if (gesture.mode === "dragging") {
      clearPointerPreview();
    }
  };

  const handlePointerUp = (
    event: PointerGestureSample,
  ): void => {
    const gesture = pointerGestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) {
      return;
    }

    const sourceHasItem =
      gesture.source.type === "stash"
        ? loadout.stash[gesture.source.index] !== null
        : gesture.source.type === "slot"
          ? loadout.weaponSlots[gesture.source.index] !== null
          : false;
    const moved = movePointerGesture(
      gesture,
      event.pointerId,
      { x: event.clientX, y: event.clientY },
      {
        canDrag: isLoadoutEditable && sourceHasItem,
        canRotate:
          phase === "running" &&
          !settingsOpen &&
          rewardChoices.length === 0,
      },
    );
    applyArenaRotationDelta(moved.rotationDeltaX);
    const target =
      moved.gesture.mode === "dragging" && isLoadoutEditable
        ? getPointerTargetAt(event.clientX, event.clientY, gesture.pointerType)
        : null;
    const completedGesture = setPointerGestureTarget(
      moved.gesture,
      event.pointerId,
      target,
    );
    const completion = completePointerGesture(
      completedGesture,
      event.pointerId,
      target,
    );

    pointerGestureRef.current = null;
    pointerCaptureTargetRef.current = null;
    clearDraggedItemPreview();
    clearPointerPreview();
    if (!completion) {
      return;
    }

    switch (completion.type) {
      case "tap":
        if (completion.source.type === "stash") {
          handleQuickbarPointerTap(completion.source.index);
        } else {
          const slotIndex = completion.source.type === "slot"
            ? completion.source.index
            : completion.source.tapSlotIndex;
          if (
            slotIndex !== undefined &&
            canvasControllerRef.current?.getSlotIndexAt(
              event.clientX,
              event.clientY,
              gesture.pointerType === "touch",
            ) === slotIndex
          ) {
            handleCanvasSlotClick(slotIndex);
          } else {
            if (phase === "running") {
              setInspectedCombatSlotIndex(null);
            }
            if (selectedLoadoutSource !== null) {
              setSelectedLoadoutSource(null);
              setLoadoutNotice("");
            }
          }
        }
        break;
      case "drag":
        if (completion.target.type === "stash") {
          handleStashDrop(completion.target.index, completion.source);
        } else {
          handleCanvasSlotDrop(completion.target.index, completion.source);
        }
        break;
      case "rotate":
        break;
      case "cancelled":
        break;
    }
  };

  const handleLostPointerCapture = (event: { readonly pointerId: number }): void => {
    const gesture = pointerGestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) {
      return;
    }
    pointerGestureRef.current = cancelPointerGesture(gesture, event.pointerId);
    pointerCaptureTargetRef.current = null;
    clearDraggedItemPreview();
    clearPointerPreview();
  };

  const handleArenaTouchInput = useEffectEvent((
    type: ArenaTouchEventType,
    sample: PointerGestureSample,
    target: EventTarget,
  ): boolean => {
    if (type !== "touchstart" && pointerGestureRef.current?.pointerId !== sample.pointerId) {
      return false;
    }
    switch (type) {
      case "touchstart": {
        if (pointerGestureRef.current !== null) {
          return false;
        }
        const start = getPointerGestureStart(target, sample, "touch");
        if (!start) {
          return false;
        }
        const gesture = beginPointerGesture(sample.pointerId, "touch", start.source, {
          x: sample.clientX,
          y: sample.clientY,
        });
        if (!gesture) {
          return false;
        }
        pointerGestureRef.current = gesture;
        pointerCaptureTargetRef.current = start.captureTarget;
        break;
      }
      case "touchmove":
        handlePointerMove(sample);
        break;
      case "touchend":
        handlePointerUp(sample);
        break;
      case "touchcancel":
        handleLostPointerCapture(sample);
        break;
    }
    return true;
  });

  useEffect(() => {
    const surface = gestureSurfaceRef.current;
    if (surface) {
      return attachArenaTouchInput(surface, (type, sample, target) => handleArenaTouchInput(type, sample, target));
    }
  }, []);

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
  const selectedStashIndex =
    selectedLoadoutSource?.type === "stash"
      ? selectedLoadoutSource.index
      : null;
  const selectedSlotIndex =
    phase === "running"
      ? inspectedCombatSlotIndex
      : !isEnded && selectedLoadoutSource?.type === "slot"
        ? selectedLoadoutSource.index
        : null;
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
  const draggedItemPresentation = (() => {
    if (!draggedItemPreview) {
      return null;
    }

    if (draggedItemPreview.source.type === "stash") {
      const item = loadout.stash[draggedItemPreview.source.index];
      if (!item) {
        return null;
      }
      return {
        title: getStashCellContent(item),
        subtitle:
          item.kind === "chip"
            ? `Stack of ${item.count}`
            : `${capitalize(item.weapon.rarity)} · Level ${item.weapon.level}`,
      };
    }

    const weapon = loadout.weaponSlots[draggedItemPreview.source.index];
    return weapon
      ? {
          title: capitalize(weapon.type),
          subtitle: `${capitalize(weapon.rarity)} · Level ${weapon.level}`,
        }
      : null;
  })();

  return (
    <main className="h-dvh w-full">
      <section
        ref={gestureSurfaceRef}
        className="relative grid h-full w-full min-h-0 grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden"
        aria-label="Game arena"
        onPointerDownCapture={handlePointerDownCapture}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onLostPointerCapture={handleLostPointerCapture}
      >
        <ArenaHeader
          phase={phase}
          outcome={runResult?.outcome ?? null}
          elapsedTime={formatElapsedTime(hud.elapsedMs)}
          coreHealth={hud.coreHealth}
          maxCoreHealth={hud.maxCoreHealth}
          isTestArena={isTestArena}
          settingsOpen={settingsOpen}
          hasPendingReward={rewardChoices.length > 0}
          hasOpenForge={forgeDialogOpen}
          hasPendingQuickFusion={pendingQuickFusion !== null}
          onTogglePause={togglePause}
          onOpenSettings={handleOpenSettings}
          onContinueFromSettings={handleContinueFromSettings}
          onExitTestArena={handleOpenTestScenarios}
          onReturnToMainMenu={onReturnToMainMenu}
        />

        <div className="relative min-h-0">
          <ArenaCanvas
            isInteractionDisabled={isEnded}
            selectedSlotIndex={selectedSlotIndex}
            draggedSlotIndex={
              draggedItemPreview?.source.type === "slot"
                ? draggedItemPreview.source.index
                : null
            }
            onCoreHoverChange={handleCoreHoverChange}
            onReady={handleCanvasReady}
            onSlotClick={handleCanvasSlotClick}
            preview={weaponPreview}
          />
          {isCoreHovered && (
            <aside
              className={`pointer-events-none absolute top-3 left-3 z-[2] grid max-h-[calc(100%-24px)] w-[min(320px,calc(100%-24px))] gap-[7px] overflow-auto rounded-[10px] p-3 text-[12px] leading-[1.45] max-[640px]:top-1.5 max-[640px]:left-1.5 max-[640px]:max-h-[calc(100%-12px)] max-[640px]:w-[min(280px,calc(100%-12px))] max-[640px]:gap-[5px] max-[640px]:p-2 max-[640px]:text-[10px] ${styles.corePerkTooltip}`}
              aria-label="Active global perks"
              role="status"
            >
              <strong className="font-mono text-[11px] tracking-[0.08em] uppercase max-[640px]:text-[10px]">
                Core / Global Perks
              </strong>
              {activeGlobalPerkTypes.length === 0 ? (
                <p className="m-0">No global perks active.</p>
              ) : (
                <ul className="m-0 grid gap-1.5 pl-4">
                  {activeGlobalPerkTypes.map((type) => {
                    const instances = hud.globalPerks.filter(
                      (perk) => perk.type === type,
                    );
                    return (
                      <li className="grid gap-0.5" key={type}>
                        <strong className="text-[#e0fbff]">
                          {getGlobalPerkName(type)} x{instances.length}
                        </strong>
                        <span className="text-[#b7c8d4]">
                          {getGlobalPerkEffect(type, instances.length)}
                        </span>
                        {instances.some((perk) => perk.affixes.length > 0) && (
                          <ul className="m-0 grid gap-1.5 pl-4">
                            {instances.flatMap((perk, instanceIndex) =>
                              perk.affixes.map((affix, affixIndex) => (
                                <li
                                  className="text-[#b7c8d4]"
                                  key={`${instanceIndex}-${affixIndex}`}
                                >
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
            <RewardChoiceDialog
              choice={activeRewardChoice}
              options={activeRewardOptions}
              selectedOptionIndex={selectedRewardOptionIndex}
              selectedOption={selectedRewardOption}
              loadout={loadout}
              error={rewardChoiceError}
              onSelectOption={(index) => {
                setSelectedRewardOptionIndex(index);
                setRewardChoiceError("");
              }}
              onAction={handleRewardChoiceAction}
              onSkip={() => {
                const option = activeRewardChoice.offer.options[0];
                if (option) {
                  handleRewardChoiceAction(option, { kind: "skip" });
                }
              }}
            />
          )}
          {pendingQuickFusion && (
            <QuickFusionDialog
              pending={pendingQuickFusion}
              error={quickFusionError}
              onCancel={closeQuickFusionConfirmation}
              onConfirm={handleConfirmQuickFusion}
            />
          )}
          {forgeDialogOpen && (
            <WeaponForgeDialog
              offer={forgeOffer}
              forgeableSources={forgeableWeaponSources}
              compatibleSources={compatibleForgeSources}
              firstWeaponId={forgeFirstWeaponId}
              secondWeaponId={forgeSecondWeaponId}
              hasFirstWeapon={firstForgeWeapon !== null}
              hasSecondWeapon={secondForgeWeapon !== null}
              error={forgeError}
              onFirstWeaponChange={(id) => {
                setForgeFirstWeaponId(id);
                setForgeSecondWeaponId("");
                setForgeError("");
              }}
              onSecondWeaponChange={(id) => {
                setForgeSecondWeaponId(id);
                setForgeError("");
              }}
              onFuse={handleFuseDuplicates}
              onPrepareReforge={handlePrepareReforge}
              onCommitReforge={handleCommitReforge}
              onClose={closeForgeDialog}
            />
          )}
          {isEnded && runResult && (
            <RunResultDialog
              result={runResult}
              formattedElapsedTime={formatElapsedTime(runResult.elapsedMs)}
              onReplay={onReplay}
              onReturnToMainMenu={onReturnToMainMenu}
            />
          )}
        </div>

        {settingsOpen && (
          <RunSettingsPanel
            phase={phase}
            formattedElapsedTime={formatElapsedTime(hud.elapsedMs)}
            restartConfirmationOpen={restartConfirmationOpen}
            notice={settingsNotice}
            volume={sfxVolume}
            onContinue={handleContinueFromSettings}
            onCancelRestart={() => setRestartConfirmationOpen(false)}
            onRequestRestart={handleRequestRestart}
            onConfirmRestart={handleConfirmRestart}
            onVolumeChange={onSfxVolumeChange}
            onReturnToMainMenu={onReturnToMainMenu}
          />
        )}

        {draggedItemPreview && draggedItemPresentation && (
          <div
            ref={draggedItemPreviewElementRef}
            className="pointer-events-none fixed top-0 left-0 z-[30] grid min-w-[124px] max-w-[min(220px,calc(100vw-24px))] gap-[5px] rounded-[10px] border border-[rgba(103,232,249,0.82)] bg-[rgba(4,14,23,0.96)] px-3 py-2.5 font-mono text-[12px] leading-[1.3] text-[#e0fbff] shadow-[0_0_18px_rgba(103,232,249,0.28),0_12px_30px_rgba(0,0,0,0.52)] whitespace-normal [overflow-wrap:anywhere]"
            data-pointer-type={draggedItemPreview.pointerType}
            aria-hidden="true"
            style={{
              transform:
                draggedItemPreview.pointerType === "touch"
                  ? "translate(-50%, calc(-100% - 12px)) scale(1.04)"
                  : "translate(-50%, -50%) scale(1.04)",
            }}
          >
            <strong className="text-[#e0fbff]">
              {draggedItemPresentation.title}
            </strong>
            <span className="text-[10px] text-[#a9c1d0]">
              {draggedItemPresentation.subtitle}
            </span>
          </div>
        )}

        <LoadoutQuickbar
          stash={loadout.stash}
          draggedSource={draggedItemPreview?.source ?? null}
          level={hud.level}
          xpIntoCurrentLevel={hud.xpIntoCurrentLevel}
          xpForNextLevel={hud.xpForNextLevel}
          xpProgressPercent={xpProgressPercent}
          selectedCellIndex={selectedStashIndex}
          message={quickbarMessage}
          forgeableWeaponCount={forgeableWeaponSources.length}
          isForgeDisabled={
            !isPaused ||
            forgeableWeaponSources.length === 0 ||
            rewardChoices.length > 0 ||
            settingsOpen
          }
          onSelectCell={handleQuickbarPointerTap}
          onOpenForge={handleOpenForgeDialog}
        />
      </section>
    </main>
  );
}