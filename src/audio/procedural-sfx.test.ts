import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  ProceduralSfxPlayer,
  type SfxAudioContext,
} from "./procedural-sfx";

function createAudioContext(state: AudioContextState = "suspended") {
  const oscillator = {
    type: "sine" as OscillatorType,
    frequency: {
      setValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  } as unknown as OscillatorNode;
  const gain = {
    gain: {
      setValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
    connect: vi.fn(),
  } as unknown as GainNode;
  const context = {
    currentTime: 5,
    destination: {} as AudioNode,
    state,
    createOscillator: vi.fn(() => oscillator),
    createGain: vi.fn(() => gain),
    resume: vi.fn(() => Promise.resolve()),
    close: vi.fn(() => Promise.resolve()),
  } as unknown as SfxAudioContext;

  return { context, oscillator, gain };
}

describe("ProceduralSfxPlayer", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("initializes lazily and synthesizes a volume-scaled cue", () => {
    const audio = createAudioContext();
    const createContext = vi.fn(() => audio.context);
    const player = new ProceduralSfxPlayer(createContext);

    expect(createContext).not.toHaveBeenCalled();

    player.play("reward-collected", 50);

    expect(createContext).toHaveBeenCalledOnce();
    expect(audio.context.resume).toHaveBeenCalledOnce();
    expect(audio.context.createOscillator).toHaveBeenCalledOnce();
    expect(audio.oscillator.frequency.setValueAtTime).toHaveBeenCalledWith(
      660,
      5,
    );
    expect(audio.gain.gain.exponentialRampToValueAtTime).toHaveBeenCalledWith(
      0.065,
      5.008,
    );
    expect(audio.oscillator.start).toHaveBeenCalledWith(5);
    expect(audio.oscillator.stop).toHaveBeenCalledWith(5.16);
  });

  it("creates no audible nodes at zero volume", () => {
    const audio = createAudioContext("running");
    const player = new ProceduralSfxPlayer(() => audio.context);

    player.play("weapon-fire", 0);

    expect(audio.context.createOscillator).not.toHaveBeenCalled();
  });

  it("keeps unavailable audio from blocking gameplay", () => {
    const player = new ProceduralSfxPlayer(() => null);

    expect(() => player.play("run-start")).not.toThrow();
    expect(player.activate()).toBe(false);
  });

  it("does not access browser audio APIs during server-side initialization", () => {
    const player = new ProceduralSfxPlayer();

    expect(player.activate()).toBe(false);
  });

  it("rejects invalid volume values", () => {
    const player = new ProceduralSfxPlayer(() => null);

    expect(() => player.play("run-start", Number.NaN)).toThrow(RangeError);
    expect(() => player.play("run-start", 101)).toThrow(RangeError);
  });

  it("reports initialization errors and continues without a context", () => {
    const error = new Error("Audio is unavailable");
    const onError = vi.fn();
    const player = new ProceduralSfxPlayer(
      () => {
        throw error;
      },
      onError,
    );

    expect(() => player.play("run-start")).not.toThrow();
    expect(onError).toHaveBeenCalledWith(error);
  });

  it("closes its context when disposed", () => {
    const audio = createAudioContext("running");
    const player = new ProceduralSfxPlayer(() => audio.context);
    player.activate();

    player.dispose();

    expect(audio.context.close).toHaveBeenCalledOnce();
  });
});
