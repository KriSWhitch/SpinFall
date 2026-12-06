import type { RunState } from "../engine/run-state";

export interface FrameScheduler {
  request(callback: (timestampMs: number) => void): number;
  cancel(handle: number): void;
}

export interface GameLoopOptions {
  runState: RunState;
  update: (deltaMs: number) => void;
  render: () => void;
  scheduler: FrameScheduler;
  maxDeltaMs?: number;
}
