import type { VisibilityChangeTarget } from "./visibility-input.types";

export function attachVisibilityPause(
  visibilityTarget: VisibilityChangeTarget,
  pauseRun: () => void,
): () => void {
  const onVisibilityChange = (): void => {
    if (visibilityTarget.visibilityState === "hidden") {
      pauseRun();
    }
  };

  visibilityTarget.addEventListener("visibilitychange", onVisibilityChange);
  return () => {
    visibilityTarget.removeEventListener("visibilitychange", onVisibilityChange);
  };
}
