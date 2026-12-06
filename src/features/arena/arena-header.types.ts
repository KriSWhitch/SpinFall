import type { RunResultSnapshot } from "@/game/engine/game-ui-bridge.types";
import type { RunPhase } from "@/game/engine/run-state.types";

export interface ArenaHeaderProps {
  readonly phase: RunPhase;
  readonly outcome: RunResultSnapshot["outcome"] | null;
  readonly elapsedTime: string;
  readonly coreHealth: number;
  readonly maxCoreHealth: number;
  readonly isTestArena: boolean;
  readonly settingsOpen: boolean;
  readonly hasPendingReward: boolean;
  readonly hasOpenForge: boolean;
  readonly hasPendingQuickFusion: boolean;
  readonly onTogglePause: () => void;
  readonly onOpenSettings: () => void;
  readonly onContinueFromSettings: () => void;
  readonly onExitTestArena?: () => void;
  readonly onReturnToMainMenu?: () => void;
}
