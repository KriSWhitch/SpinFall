import type { RunPhase } from "@/game/engine/run-state.types";

export interface RunSettingsPanelProps {
  readonly phase: RunPhase;
  readonly formattedElapsedTime: string;
  readonly restartConfirmationOpen: boolean;
  readonly notice: string;
  readonly volume: number;
  readonly onContinue: () => void;
  readonly onCancelRestart: () => void;
  readonly onRequestRestart: () => void;
  readonly onConfirmRestart: () => void;
  readonly onVolumeChange: (volume: number) => void;
  readonly onReturnToMainMenu?: () => void;
}
