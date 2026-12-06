import type {
  QuickFusionDialogProps,
  WeaponForgeDialogProps,
} from "./forge-dialog.types";
import {
  getForgeSourceLabel,
  getReforgeLevel,
  getReforgeRarity,
} from "./forge-dialog.helpers";
import {
  capitalize,
  formatRewardAffixEffect,
  formatRewardAffixName,
} from "@/features/shared/presentation-formatters";
import controls from "@/features/shared/controls.module.css";
import overlays from "@/features/shared/overlays.module.css";
import styles from "@/features/rewards/rewards.module.css";
import loadoutStyles from "./loadout.module.css";

export function QuickFusionDialog({
  pending,
  error,
  onCancel,
  onConfirm,
}: QuickFusionDialogProps) {
  return (
    <div
      className={`absolute inset-0 z-[4] grid min-h-0 place-items-center overflow-y-auto overscroll-contain p-[clamp(8px,2vw,20px)] max-[640px]:p-3 ${overlays.backdrop}`}
    >
      <section
        className={`grid max-h-full w-[min(940px,100%)] gap-[14px] overflow-auto rounded-2xl p-[clamp(14px,2vw,24px)] max-[640px]:gap-2.5 max-[640px]:p-3 ${styles.dialog}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-fusion-title"
      >
        <header className="grid gap-1.5">
          <p className="m-0 font-mono text-[11px] tracking-[0.12em] text-[var(--muted)] uppercase">
            Quick fusion
          </p>
          <h2
            className="m-0 text-[clamp(20px,2.2vw,28px)] text-[#e0fbff]"
            id="quick-fusion-title"
          >
            Fuse duplicate weapons?
          </h2>
          <p className="m-0 text-[13px] text-[var(--muted)]">
            The equipped copy stays in its slot and receives the combined
            progression. The selected inventory copy is consumed only after
            confirmation.
          </p>
        </header>
        <div className="grid grid-cols-2 gap-2.5 max-[640px]:grid-cols-1">
          <p className="m-0 text-[12px] text-[#d7f9fc]">
            Keep:{" "}
            {getForgeSourceLabel(
              { kind: "slot", index: pending.slotIndex },
              pending.retainedWeapon,
            )}
          </p>
          <p className="m-0 text-[12px] text-[#d7f9fc]">
            Consume:{" "}
            {getForgeSourceLabel(
              { kind: "stash", index: pending.stashIndex },
              pending.consumedWeapon,
            )}
          </p>
        </div>
        {error && (
          <p className="m-0 text-[12px] text-[#fca5a5]" role="alert">
            {error}
          </p>
        )}
        <div className={`flex justify-end gap-3 pt-2.5 ${styles.footer}`}>
          <button
            className={`${controls.pauseButton} px-3 py-2`}
            type="button"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            className={`${controls.pauseButton} px-3 py-2`}
            type="button"
            onClick={onConfirm}
          >
            Confirm Fuse
          </button>
        </div>
      </section>
    </div>
  );
}

export function WeaponForgeDialog({
  offer,
  forgeableSources,
  compatibleSources,
  firstWeaponId,
  secondWeaponId,
  hasFirstWeapon,
  hasSecondWeapon,
  error,
  onFirstWeaponChange,
  onSecondWeaponChange,
  onFuse,
  onPrepareReforge,
  onCommitReforge,
  onClose,
}: WeaponForgeDialogProps) {
  return (
    <div
      className={`absolute inset-0 z-[4] grid min-h-0 place-items-center overflow-y-auto overscroll-contain p-[clamp(8px,2vw,20px)] max-[640px]:p-3 ${overlays.backdrop}`}
    >
      <section
        className={`grid max-h-full w-[min(940px,100%)] gap-[14px] overflow-auto rounded-2xl p-[clamp(14px,2vw,24px)] max-[640px]:gap-2.5 max-[640px]:p-3 ${styles.dialog}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="forge-dialog-title"
      >
        <header className="grid gap-1.5">
          <p className="m-0 font-mono text-[11px] tracking-[0.12em] text-[var(--muted)] uppercase">
            Weapon progression
          </p>
          <h2
            className="m-0 text-[clamp(20px,2.2vw,28px)] text-[#e0fbff]"
            id="forge-dialog-title"
          >
            {offer ? "Choose a reforged weapon" : "Weapon forge"}
          </h2>
          <p className="m-0 text-[13px] text-[var(--muted)]">
            {offer
              ? "Choose one of three different weapon types. Your copies are consumed only after you confirm an option."
              : "Fuse duplicate copies to keep one stronger weapon, or reforge them into one of three different weapon types."}
          </p>
        </header>
        {offer ? (
          <>
            <p className="m-0 text-[12px] text-[#b7c8d4]">
              Two {capitalize(offer.firstWeapon.type)} copies become one new
              weapon of {capitalize(getReforgeRarity(offer))} rarity, level{" "}
              {getReforgeLevel(offer)}.
            </p>
            <div className="grid grid-cols-3 gap-2.5 max-[640px]:grid-cols-1 max-[640px]:gap-[7px]">
              {offer.options.map((type) => {
                const affixes =
                  offer.optionAffixes.find((option) => option.type === type)
                    ?.affixes ?? [];
                return (
                  <article
                    className={`grid min-w-0 content-start gap-2 rounded-[10px] p-3 max-[640px]:gap-[5px] max-[640px]:p-[9px] ${styles.option}`}
                    key={type}
                  >
                    <button
                      className="flex w-full cursor-pointer items-start justify-between gap-2 border-0 bg-transparent p-0 text-left text-inherit"
                      type="button"
                      aria-label={`Reforge into ${capitalize(type)}, ${getReforgeRarity(offer)} rarity, level ${getReforgeLevel(offer)}`}
                      onClick={() => onCommitReforge(type)}
                    >
                      <span className="text-[14px] font-bold text-[#e0fbff]">
                        {capitalize(type)} Weapon
                      </span>
                      <span
                        className={`shrink-0 font-mono text-[10px] tracking-[0.06em] uppercase ${styles.rarity}`}
                        data-rarity={getReforgeRarity(offer)}
                      >
                        {capitalize(getReforgeRarity(offer))}
                      </span>
                    </button>
                    <p className="m-0 text-[11px] leading-[1.4] text-[var(--muted)]">
                      Level {getReforgeLevel(offer)}
                    </p>
                    {affixes.length === 0 ? (
                      <p className="m-0 text-[11px] leading-[1.4] text-[var(--muted)]">
                        No affixes
                      </p>
                    ) : (
                      <ul className="m-0 grid list-none gap-[7px] p-0">
                        {affixes.map((affix, index) => (
                          <li
                            className="grid gap-0.5 text-[11px] leading-[1.4] text-[#b7c8d4]"
                            key={`${affix.id}-${index}`}
                          >
                            <strong className="text-[12px] text-[#d7f9fc]">
                              {formatRewardAffixName(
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
            <div className="grid grid-cols-2 gap-2.5 max-[640px]:grid-cols-1">
              <label className="grid gap-1.5 text-[12px] text-[#b7c8d4]">
                <span>Weapon to keep</span>
                <select
                  className={`min-w-0 rounded-lg p-2.5 font-[inherit] ${loadoutStyles.forgeSelect}`}
                  aria-label="Weapon to keep"
                  value={firstWeaponId}
                  onChange={(event) =>
                    onFirstWeaponChange(event.currentTarget.value)
                  }
                >
                  <option value="">Select a weapon copy</option>
                  {forgeableSources.map((source) => (
                    <option key={source.id} value={source.id}>
                      {source.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1.5 text-[12px] text-[#b7c8d4]">
                <span>Matching copy to consume</span>
                <select
                  className={`min-w-0 rounded-lg p-2.5 font-[inherit] ${loadoutStyles.forgeSelect}`}
                  aria-label="Matching weapon to consume"
                  value={secondWeaponId}
                  disabled={!hasFirstWeapon}
                  onChange={(event) =>
                    onSecondWeaponChange(event.currentTarget.value)
                  }
                >
                  <option value="">Select matching copy</option>
                  {compatibleSources.map((source) => (
                    <option key={source.id} value={source.id}>
                      {source.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className={`flex flex-wrap gap-2 pt-3 ${styles.deliveryPanel}`}>
              <button
                className={`${controls.pauseButton} px-3 py-2 max-[640px]:flex-[1_1_130px]`}
                type="button"
                disabled={!hasFirstWeapon || !hasSecondWeapon}
                onClick={onFuse}
              >
                Fuse · Keep first weapon
              </button>
              <button
                className={`${controls.pauseButton} px-3 py-2 max-[640px]:flex-[1_1_130px]`}
                type="button"
                disabled={!hasFirstWeapon || !hasSecondWeapon}
                onClick={onPrepareReforge}
              >
                Reforge into a new type
              </button>
            </div>
          </>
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
            onClick={onClose}
          >
            Cancel
          </button>
        </div>
      </section>
    </div>
  );
}
