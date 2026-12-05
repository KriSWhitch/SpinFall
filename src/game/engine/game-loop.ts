import { RunState } from "./run-state";

export interface FrameScheduler {
  request(callback: (timestampMs: number) => void): number;
  cancel(handle: number): void;
}

export interface GameLoopOptions {
  runState: RunState;
  update: (deltaMs: number) => void;
  render: () => void;
  scheduler?: FrameScheduler;
  maxDeltaMs?: number;
}

const browserFrameScheduler: FrameScheduler = {
  request: (callback) => requestAnimationFrame(callback),
  cancel: (handle) => cancelAnimationFrame(handle),
};

export class GameLoop {
  private readonly runState: RunState;
  private readonly update: (deltaMs: number) => void;
  private readonly render: () => void;
  private readonly scheduler: FrameScheduler;
  private readonly maxDeltaMs: number;
  private readonly cleanupCallbacks = new Set<() => void>();
  private frameHandle: number | null = null;
  private previousTimestamp: number | null = null;
  private isRunning = false;
  private isDisposed = false;

  constructor(options: GameLoopOptions) {
    this.runState = options.runState;
    this.update = options.update;
    this.render = options.render;
    this.scheduler = options.scheduler ?? browserFrameScheduler;
    this.maxDeltaMs = options.maxDeltaMs ?? 100;

    if (!Number.isFinite(this.maxDeltaMs) || this.maxDeltaMs <= 0) {
      throw new RangeError("Maximum frame delta must be a positive finite number.");
    }
  }

  start(): boolean {
    if (
      this.isDisposed ||
      this.isRunning ||
      this.runState.phase === "ended"
    ) {
      return false;
    }

    this.isRunning = true;
    this.previousTimestamp = null;
    this.scheduleNextFrame();
    return true;
  }

  addCleanup(callback: () => void): void {
    if (this.isDisposed) {
      callback();
      return;
    }

    this.cleanupCallbacks.add(callback);
  }

  stop(): void {
    if (this.isDisposed) {
      return;
    }

    this.isDisposed = true;
    this.isRunning = false;

    if (this.frameHandle !== null) {
      this.scheduler.cancel(this.frameHandle);
      this.frameHandle = null;
    }

    this.previousTimestamp = null;

    for (const callback of this.cleanupCallbacks) {
      callback();
    }

    this.cleanupCallbacks.clear();
  }

  private readonly onFrame = (timestampMs: number): void => {
    this.frameHandle = null;

    if (!this.isRunning || this.isDisposed) {
      return;
    }

    if (this.hasEnded()) {
      this.stop();
      return;
    }

    if (!Number.isFinite(timestampMs)) {
      throw new RangeError("Animation frame timestamp must be finite.");
    }

    const rawDeltaMs =
      this.previousTimestamp === null
        ? 0
        : Math.max(0, timestampMs - this.previousTimestamp);
    const deltaMs = Math.min(rawDeltaMs, this.maxDeltaMs);
    this.previousTimestamp = timestampMs;

    if (this.runState.phase === "running") {
      this.runState.advanceTime(deltaMs);
      this.update(deltaMs);
    }

    this.render();

    if (this.hasEnded()) {
      this.stop();
      return;
    }

    this.scheduleNextFrame();
  };

  private scheduleNextFrame(): void {
    this.frameHandle = this.scheduler.request(this.onFrame);
  }

  private hasEnded(): boolean {
    return this.runState.phase === "ended";
  }
}
