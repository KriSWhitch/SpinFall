interface VisibilityChangeTarget extends EventTarget {
  readonly visibilityState: DocumentVisibilityState;
}

export function attachVisibilityPause(
  target: VisibilityChangeTarget,
  pauseRun: () => void,
): () => void {
  const onVisibilityChange = (): void => {
    if (target.visibilityState === "hidden") {
      pauseRun();
    }
  };

  target.addEventListener("visibilitychange", onVisibilityChange);
  return () => {
    target.removeEventListener("visibilitychange", onVisibilityChange);
  };
}
