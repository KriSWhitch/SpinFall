import type { SfxAudioContext } from "./procedural-sfx.types";

export function createBrowserAudioContext(): SfxAudioContext | null {
  if (
    typeof window === "undefined" ||
    typeof window.AudioContext !== "function"
  ) {
    return null;
  }

  return new window.AudioContext();
}
