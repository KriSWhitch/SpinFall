import type { ArenaLoadoutDragSource } from "./drag-source.types";

export function parseArenaLoadoutDragSource(
  transferValue: string,
): ArenaLoadoutDragSource | null {
  const match = /^(stash|slot):(\d+)$/.exec(transferValue);
  if (!match) {
    return null;
  }

  const index = Number(match[2]);
  const maxIndex = match[1] === "stash" ? 9 : 5;
  if (!Number.isInteger(index) || index < 0 || index > maxIndex) {
    return null;
  }
  return match[1] === "stash"
    ? { type: "stash", index }
    : { type: "slot", index };
}
