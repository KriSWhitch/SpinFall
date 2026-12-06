import type {
  ArenaSessionMode,
  ArenaTestScenario,
} from "@/game/arena/arena-session.types";
import type { LoadoutState } from "@/game/loadout/loadout.types";

export interface GameScreenProps {
  readonly mode?: ArenaSessionMode;
  readonly initialLoadout?: LoadoutState;
  readonly testScenario?: ArenaTestScenario;
  readonly onExitTestArena?: () => void;
  readonly onReturnToMainMenu?: () => void;
}

export interface NormalGameFlowProps {
  readonly initialLoadout: LoadoutState;
  readonly sfxVolume: number;
  readonly onSfxVolumeChange: (volume: number) => void;
}

export interface ArenaSessionScreenProps {
  readonly mode: ArenaSessionMode;
  readonly initialLoadout: LoadoutState;
  readonly testScenario?: ArenaTestScenario;
  readonly onExitTestArena?: () => void;
  readonly onPreparedLoadoutChange?: (loadout: LoadoutState) => void;
  readonly onReturnToMainMenu?: () => void;
  readonly onReplay: () => void;
  readonly sfxVolume: number;
  readonly onSfxVolumeChange: (volume: number) => void;
}
