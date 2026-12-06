import type { WeaponType } from "@/game/config/game-config.types";
import type {
  ReforgeOffer,
  WeaponInstance,
  WeaponLocation,
} from "@/game/loadout/loadout.types";

export interface ForgeWeaponSource {
  readonly id: string;
  readonly location: WeaponLocation;
  readonly weapon: WeaponInstance;
  readonly label: string;
}

export interface PendingQuickFusion {
  readonly stashIndex: number;
  readonly slotIndex: number;
  readonly retainedWeapon: WeaponInstance;
  readonly consumedWeapon: WeaponInstance;
}

export interface QuickFusionDialogProps {
  readonly pending: PendingQuickFusion;
  readonly error: string;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export interface WeaponForgeDialogProps {
  readonly offer: ReforgeOffer | null;
  readonly forgeableSources: readonly ForgeWeaponSource[];
  readonly compatibleSources: readonly ForgeWeaponSource[];
  readonly firstWeaponId: string;
  readonly secondWeaponId: string;
  readonly hasFirstWeapon: boolean;
  readonly hasSecondWeapon: boolean;
  readonly error: string;
  readonly onFirstWeaponChange: (id: string) => void;
  readonly onSecondWeaponChange: (id: string) => void;
  readonly onFuse: () => void;
  readonly onPrepareReforge: () => void;
  readonly onCommitReforge: (type: WeaponType) => void;
  readonly onClose: () => void;
}
