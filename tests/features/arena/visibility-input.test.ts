import { describe, expect, it, vi } from "vitest";

import { ArenaSession } from "../../../src/game/arena/arena-session";
import { attachVisibilityPause } from "../../../src/features/arena/visibility-input";

class FakeVisibilityTarget extends EventTarget {
  visibilityState: DocumentVisibilityState = "visible";

  setVisibilityState(visibilityState: DocumentVisibilityState): void {
    this.visibilityState = visibilityState;
    this.dispatchEvent(new Event("visibilitychange"));
  }
}

describe("attachVisibilityPause", () => {
  it("pauses an active run when hidden and leaves it paused on return", () => {
    const target = new FakeVisibilityTarget();
    const session = new ArenaSession();
    session.start();
    session.runState.advanceTime(250);
    const detach = attachVisibilityPause(target, () => {
      if (session.runState.phase === "running") {
        session.pause();
      }
    });

    target.setVisibilityState("hidden");
    session.runState.advanceTime(3_000);
    target.setVisibilityState("visible");

    expect(session.runState.phase).toBe("paused");
    expect(session.runState.elapsedMs).toBe(250);
    expect(session.resume()).toBe(true);
    session.runState.advanceTime(10);
    expect(session.runState.elapsedMs).toBe(260);

    detach();
  });

  it("removes the visibility listener during cleanup", () => {
    const target = new FakeVisibilityTarget();
    const pauseRun = vi.fn();
    const detach = attachVisibilityPause(target, pauseRun);

    target.setVisibilityState("visible");
    expect(pauseRun).not.toHaveBeenCalled();

    target.setVisibilityState("hidden");
    expect(pauseRun).toHaveBeenCalledTimes(1);

    detach();
    target.setVisibilityState("hidden");
    expect(pauseRun).toHaveBeenCalledTimes(1);
  });
});
