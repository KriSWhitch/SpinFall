import type { GameSemanticEvent } from "@/game/engine/game-ui-bridge.types";
import type { RewardOption, RewardOptionDelivery } from "@/game/engine/reward-generation.types";
import type { RewardChoiceAction } from "@/game/engine/reward-resolution.types";
import type { LoadoutState } from "@/game/loadout/loadout.types";

export type PendingRewardChoice = Extract<
  GameSemanticEvent,
  { readonly type: "booster-chest-collected" | "level-up-queued" }
>;

export interface RewardOptionPresentation {
  readonly option: RewardOption;
  readonly delivery: RewardOptionDelivery | null;
}

export interface RewardChoiceDialogProps {
  readonly choice: PendingRewardChoice;
  readonly options: readonly RewardOptionPresentation[];
  readonly selectedOptionIndex: number | null;
  readonly selectedOption: RewardOptionPresentation | null;
  readonly loadout: LoadoutState;
  readonly error: string;
  readonly onSelectOption: (index: number) => void;
  readonly onAction: (
    option: RewardOption,
    action: RewardChoiceAction,
  ) => void;
  readonly onSkip: () => void;
}
