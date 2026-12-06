import styles from "./settings.module.css";
import type { SfxVolumeControlProps } from "./sfx-volume-control.types";

export function SfxVolumeControl({
  volume,
  onChange,
}: SfxVolumeControlProps) {
  return (
    <label className="grid gap-2 text-[12px] text-[#b7c8d4]">
      <span className="flex justify-between gap-3">
        <span>SFX volume</span>
        <output className="font-mono text-[#d7f9fc]">{volume}%</output>
      </span>
      <input
        aria-label="SFX volume"
        className={`m-0 min-h-11 w-full ${styles.volumeInput}`}
        autoFocus
        type="range"
        min={0}
        max={100}
        step={1}
        value={volume}
        onChange={(event) => onChange(Number(event.currentTarget.value))}
      />
    </label>
  );
}
