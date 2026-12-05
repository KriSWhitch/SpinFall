export type RunPhase = "ready" | "running" | "paused" | "ended";

export class RunState {
  private phaseValue: RunPhase = "ready";
  private elapsedMilliseconds = 0;

  get phase(): RunPhase {
    return this.phaseValue;
  }

  get elapsedMs(): number {
    return this.elapsedMilliseconds;
  }

  start(): boolean {
    if (this.phaseValue !== "ready") {
      return false;
    }

    this.phaseValue = "running";
    return true;
  }

  pause(): boolean {
    if (this.phaseValue !== "running") {
      return false;
    }

    this.phaseValue = "paused";
    return true;
  }

  resume(): boolean {
    if (this.phaseValue !== "paused") {
      return false;
    }

    this.phaseValue = "running";
    return true;
  }

  end(): boolean {
    if (this.phaseValue !== "running" && this.phaseValue !== "paused") {
      return false;
    }

    this.phaseValue = "ended";
    return true;
  }

  restart(): boolean {
    if (this.phaseValue !== "paused" && this.phaseValue !== "ended") {
      return false;
    }

    this.elapsedMilliseconds = 0;
    this.phaseValue = "running";
    return true;
  }

  advanceTime(deltaMs: number): void {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) {
      throw new RangeError("Game-time delta must be a finite, non-negative number.");
    }

    if (this.phaseValue === "running") {
      this.elapsedMilliseconds += deltaMs;
    }
  }
}
