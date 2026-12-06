import type { RunResultSnapshot } from "@/game/engine/game-ui-bridge.types";

export interface RunResultDialogProps {
  readonly result: RunResultSnapshot;
  readonly formattedElapsedTime: string;
  readonly onReplay: () => void;
  readonly onReturnToMainMenu?: () => void;
}
