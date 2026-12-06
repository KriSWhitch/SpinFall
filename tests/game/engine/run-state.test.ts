import { describe, expect, it } from "vitest";

import { RunState } from "../../../src/game/engine/run-state";

describe("RunState", () => {
  it("starts a run and advances elapsed game time", () => {
    const run = new RunState();

    expect(run.phase).toBe("ready");
    expect(run.start()).toBe(true);
    run.advanceTime(125);

    expect(run.phase).toBe("running");
    expect(run.elapsedMs).toBe(125);
    expect(run.start()).toBe(false);
  });

  it("pauses and resumes without counting paused time", () => {
    const run = new RunState();
    run.start();
    run.advanceTime(40);

    expect(run.pause()).toBe(true);
    run.advanceTime(500);
    expect(run.elapsedMs).toBe(40);

    expect(run.resume()).toBe(true);
    run.advanceTime(60);
    expect(run.elapsedMs).toBe(100);
  });

  it("ends a run and prevents further time advancement or resuming", () => {
    const run = new RunState();
    run.start();
    run.advanceTime(100);

    expect(run.end()).toBe(true);
    run.advanceTime(500);

    expect(run.phase).toBe("ended");
    expect(run.elapsedMs).toBe(100);
    expect(run.resume()).toBe(false);
    expect(run.end()).toBe(false);
  });

  it("restarts an ended run with a fresh timer", () => {
    const run = new RunState();
    run.start();
    run.advanceTime(1_250);
    run.end();

    expect(run.restart()).toBe(true);
    expect(run.phase).toBe("running");
    expect(run.elapsedMs).toBe(0);
    run.advanceTime(75);
    expect(run.elapsedMs).toBe(75);
    expect(run.restart()).toBe(false);
  });

  it("restarts a paused run without carrying over paused elapsed time", () => {
    const run = new RunState();
    run.start();
    run.advanceTime(1_250);
    run.pause();

    expect(run.restart()).toBe(true);
    expect(run.phase).toBe("running");
    expect(run.elapsedMs).toBe(0);
    run.advanceTime(75);
    expect(run.elapsedMs).toBe(75);
  });

  it("rejects invalid time deltas", () => {
    const run = new RunState();

    expect(() => run.advanceTime(-1)).toThrow(RangeError);
    expect(() => run.advanceTime(Number.NaN)).toThrow(RangeError);
  });
});
