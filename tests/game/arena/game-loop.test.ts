import { describe, expect, it } from "vitest";

import { GameLoop } from "../../../src/game/arena/game-loop";
import type { FrameScheduler } from "../../../src/game/arena/game-loop.types";
import { RunState } from "../../../src/game/engine/run-state";

class ManualFrameScheduler implements FrameScheduler {
  private nextHandle = 0;
  private readonly callbacks = new Map<
    number,
    (timestampMs: number) => void
  >();

  request(callback: (timestampMs: number) => void): number {
    const handle = ++this.nextHandle;
    this.callbacks.set(handle, callback);
    return handle;
  }

  cancel(handle: number): void {
    this.callbacks.delete(handle);
  }

  step(timestampMs: number): void {
    const frame = this.callbacks.entries().next().value;
    if (!frame) {
      throw new Error("No animation frame is scheduled.");
    }

    const [handle, callback] = frame;
    this.callbacks.delete(handle);
    callback(timestampMs);
  }

  get pendingFrameCount(): number {
    return this.callbacks.size;
  }
}

describe("GameLoop", () => {
  it("does not advance simulation time while paused", () => {
    const runState = new RunState();
    const scheduler = new ManualFrameScheduler();
    let updateCount = 0;
    const loop = new GameLoop({
      runState,
      update: () => {
        updateCount += 1;
      },
      render: () => {},
      scheduler,
    });

    runState.start();
    loop.start();
    scheduler.step(0);
    scheduler.step(16);
    runState.pause();
    scheduler.step(32);

    expect(runState.elapsedMs).toBe(16);
    expect(updateCount).toBe(2);

    runState.resume();
    scheduler.step(48);

    expect(runState.elapsedMs).toBe(32);
    expect(updateCount).toBe(3);
    loop.stop();
  });

  it("clamps large frame deltas", () => {
    const runState = new RunState();
    const scheduler = new ManualFrameScheduler();
    const loop = new GameLoop({
      runState,
      update: () => {},
      render: () => {},
      scheduler,
      maxDeltaMs: 50,
    });

    runState.start();
    loop.start();
    scheduler.step(0);
    scheduler.step(1000);

    expect(runState.elapsedMs).toBe(50);
    loop.stop();
  });

  it("cancels the pending frame and cleans registered input handlers on stop", () => {
    const runState = new RunState();
    const scheduler = new ManualFrameScheduler();
    let cleanupCount = 0;
    const loop = new GameLoop({
      runState,
      update: () => {},
      render: () => {},
      scheduler,
    });

    runState.start();
    loop.addCleanup(() => {
      cleanupCount += 1;
    });
    loop.start();
    loop.stop();
    loop.stop();

    expect(scheduler.pendingFrameCount).toBe(0);
    expect(cleanupCount).toBe(1);
    expect(loop.start()).toBe(false);
  });

  it("stops scheduling frames after the run ends", () => {
    const runState = new RunState();
    const scheduler = new ManualFrameScheduler();
    const loop = new GameLoop({
      runState,
      update: () => {},
      render: () => {},
      scheduler,
    });

    runState.start();
    loop.start();
    scheduler.step(0);
    runState.end();
    scheduler.step(16);

    expect(scheduler.pendingFrameCount).toBe(0);
  });
});
