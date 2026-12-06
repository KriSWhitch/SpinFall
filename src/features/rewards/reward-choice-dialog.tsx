import {
  capitalize,
  formatRewardAffixEffect,
  formatRewardAffixName,
} from "@/features/shared/presentation-formatters";
import { getStashCellContent } from "@/features/loadout/stash-presentation";
import controls from "@/features/shared/controls.module.css";
import overlays from "@/features/shared/overlays.module.css";
import type {
  RewardChoiceDialogProps,
} from "./reward-choice-dialog.types";
import {
  getRewardDeliveryLabel,
  getRewardOptionName,
} from "./reward-choice-dialog.helpers";
import styles from "./rewards.module.css";

export function RewardChoiceDialog({
  choice,
  options,
  selectedOptionIndex,
  selectedOption,
  loadout,
  error,
  onSelectOption,
  onAction,
  onSkip,
}: RewardChoiceDialogProps) {
  return (
    <div
      className={`absolute inset-0 z-[4] grid min-h-0 place-items-center overflow-y-auto overscroll-contain p-[clamp(8px,2vw,20px)] max-[640px]:p-3 ${overlays.backdrop}`}
    >
      <section
        className={`grid max-h-full w-[min(940px,100%)] gap-[14px] overflow-auto rounded-2xl p-[clamp(14px,2vw,24px)] max-[640px]:gap-2.5 max-[640px]:p-3 ${styles.dialog}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reward-choice-title"
      >
        <header className="grid gap-1.5">
          <p className="m-0 font-mono text-[11px] tracking-[0.12em] text-[var(--muted)] uppercase">
            {choice.type === "level-up-queued"
              ? "Level-up reward"
              : "Booster chest"}
          </p>
          <h2
            className="m-0 text-[clamp(20px,2.2vw,28px)] text-[#e0fbff]"
            id="reward-choice-title"
          >
            {choice.type === "level-up-queued"
              ? `Level ${choice.level}`
              : "Choose a reward"}
          </h2>
          <p className="m-0 text-[13px] text-[var(--muted)]">
            Choose one reward. The remaining queued choices will follow.
          </p>
        </header>
        <div className="grid grid-cols-3 gap-2.5 max-[640px]:grid-cols-1 max-[640px]:gap-[7px]">
          {options.map(({ option, delivery }, index) => (
            <article
              className={`grid min-w-0 content-start gap-2 rounded-[10px] p-3 max-[640px]:gap-[5px] max-[640px]:p-[9px] ${styles.option}`}
              data-selected={selectedOptionIndex === index}
              key={`${getRewardOptionName(option)}-${option.rarity}-${index}`}
            >
              <button
                className="flex w-full cursor-pointer items-start justify-between gap-2 border-0 bg-transparent p-0 text-left text-inherit"
                type="button"
                aria-pressed={selectedOptionIndex === index}
                onClick={() => onSelectOption(index)}
              >
                <span className="text-[14px] font-bold text-[#e0fbff]">
                  {getRewardOptionName(option)}
                </span>
                <span
                  className={`shrink-0 font-mono text-[10px] tracking-[0.06em] uppercase ${styles.rarity}`}
                  data-rarity={option.rarity}
                >
                  {capitalize(option.rarity)}
                </span>
              </button>
              <p className="m-0 text-[11px] leading-[1.4] text-[var(--muted)]">
                {delivery
                  ? getRewardDeliveryLabel(delivery.kind)
                  : "No longer available"}
              </p>
              {option.affixes.length === 0 ? (
                <p className="m-0 text-[11px] leading-[1.4] text-[var(--muted)]">
                  No affixes
                </p>
              ) : (
                <ul className="m-0 grid list-none gap-[7px] p-0">
                  {option.affixes.map((affix, affixIndex) => (
                    <li
                      className="grid gap-0.5 text-[11px] leading-[1.4] text-[#b7c8d4]"
                      key={`${affix.id}-${affix.tier}-${affixIndex}`}
                    >
                      <strong className="text-[12px] text-[#d7f9fc]">
                        {formatRewardAffixName(affix.group, affix.slot)}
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
          ))}
        </div>
        {selectedOption && (
          <div className={`flex flex-wrap gap-2 pt-3 ${styles.deliveryPanel}`}>
            <h3 className="mb-0.5 basis-full text-[13px] text-[#d7f9fc]">
              Claim {getRewardOptionName(selectedOption.option)}
            </h3>
            {selectedOption.delivery?.kind === "stash" &&
              selectedOption.delivery.stashIndices.map((stashIndex) => {
                const cell = loadout.stash[stashIndex] ?? null;
                return (
                  <button
                    className={`${controls.pauseButton} px-3 py-2 max-[640px]:flex-[1_1_130px]`}
                    key={stashIndex}
                    type="button"
                    onClick={() =>
                      onAction(selectedOption.option, {
                        kind: "store",
                        stashIndex,
                      })
                    }
                  >
                    {cell === null
                      ? `Store in Cell ${stashIndex + 1}`
                      : `Add to Cell ${stashIndex + 1}`}
                  </button>
                );
              })}
            {selectedOption.delivery?.kind === "direct-apply" &&
              selectedOption.delivery.targetSlotIndices.map((slotIndex) => {
                const weapon = loadout.weaponSlots[slotIndex];
                return (
                  <button
                    className={`${controls.pauseButton} px-3 py-2 max-[640px]:flex-[1_1_130px]`}
                    key={slotIndex}
                    type="button"
                    onClick={() =>
                      onAction(selectedOption.option, {
                        kind: "direct-apply",
                        targetSlotIndex: slotIndex,
                      })
                    }
                  >
                    Apply to Slot {slotIndex + 1}
                    {weapon ? ` · ${capitalize(weapon.type)}` : ""}
                  </button>
                );
              })}
            {selectedOption.delivery?.kind === "replace-stash" &&
              selectedOption.delivery.stashIndices.map((stashIndex) => (
                <button
                  className={`${controls.pauseButton} px-3 py-2 max-[640px]:flex-[1_1_130px]`}
                  key={stashIndex}
                  type="button"
                  onClick={() =>
                    onAction(selectedOption.option, {
                      kind: "replace-stash",
                      stashIndex,
                    })
                  }
                >
                  Replace Cell {stashIndex + 1} ·{" "}
                  {getStashCellContent(loadout.stash[stashIndex] ?? null)}
                </button>
              ))}
            {selectedOption.delivery?.kind === "global-perk" && (
              <button
                className={`${controls.pauseButton} px-3 py-2 max-[640px]:flex-[1_1_130px]`}
                type="button"
                onClick={() =>
                  onAction(selectedOption.option, { kind: "claim-perk" })
                }
              >
                Claim perk
              </button>
            )}
            {!selectedOption.delivery && (
              <p className="m-0 text-[11px] leading-[1.4] text-[var(--muted)]">
                This option can no longer be claimed. Choose another or skip
                this reward.
              </p>
            )}
          </div>
        )}
        {error && (
          <p className="m-0 text-[12px] text-[#fca5a5]" role="alert">
            {error}
          </p>
        )}
        <div className={`flex justify-end pt-2.5 ${styles.footer}`}>
          <button
            className={`${controls.pauseButton} px-3 py-2`}
            type="button"
            onClick={onSkip}
          >
            Skip reward
          </button>
        </div>
      </section>
    </div>
  );
}
