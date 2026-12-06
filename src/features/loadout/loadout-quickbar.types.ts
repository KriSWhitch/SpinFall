import type { StashCell } from "@/game/loadout/loadout.types";
import type { ArenaLoadoutDragSource } from "./drag-source.types";

export interface LoadoutQuickbarProps {
  readonly stash: readonly StashCell[];
  readonly draggedSource: ArenaLoadoutDragSource | null;
  readonly level: number;
  readonly xpIntoCurrentLevel: number;
  readonly xpForNextLevel: number | null;
  readonly xpProgressPercent: number;
  readonly selectedCellIndex: number | null;
  readonly message: string | null;
  readonly forgeableWeaponCount: number;
  readonly isForgeDisabled: boolean;
  readonly onSelectCell: (index: number) => void;
  readonly onOpenForge: () => void;
}

export interface QuickbarTooltipPosition {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly placement: "above" | "below";
}
