import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  ProceduralSfxPlayer,
} from "../../src/audio/procedural-sfx";
import { WEAPON_FIRE_PROFILES } from "../../src/audio/procedural-sfx.constants";
import type { SfxAudioContext } from "../../src/audio/procedural-sfx.types";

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
  const noiseSources: AudioBufferSourceNode[] = [];
  const noiseFilters: BiquadFilterNode[] = [];
  const noiseGains: GainNode[] = [];
  const noiseSamples: Float32Array[] = [];
  let gainNodeCount = 0;
  const createGainNode = (): GainNode =>
    ({
      gain: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    }) as unknown as GainNode;
  let currentTime = 5;
  const context = {
    get currentTime() {
      return currentTime;
    },
    destination: {} as AudioNode,
    sampleRate: 48_000,
    state,
    createBiquadFilter: vi.fn(() => {
      const filter = {
        type: "lowpass" as BiquadFilterType,
        frequency: { setValueAtTime: vi.fn() },
        connect: vi.fn(),
      } as unknown as BiquadFilterNode;
      noiseFilters.push(filter);
      return filter;
    }),
    createBuffer: vi.fn((_channels: number, length: number) => {
      const samples = new Float32Array(length);
      noiseSamples.push(samples);
      return {
        getChannelData: vi.fn(() => samples),
      } as unknown as AudioBuffer;
    }),
    createBufferSource: vi.fn(() => {
      const source = {
        buffer: null,
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      } as unknown as AudioBufferSourceNode;
      noiseSources.push(source);
      return source;
    }),
    createOscillator: vi.fn(() => oscillator),
    createGain: vi.fn(() => {
      if (gainNodeCount++ === 0) {
        return gain;
      }
      const noiseGain = createGainNode();
      noiseGains.push(noiseGain);
      return noiseGain;
    }),
    resume: vi.fn(() => Promise.resolve()),
    close: vi.fn(() => Promise.resolve()),
  } as unknown as SfxAudioContext;

  return {
    context,
    oscillator,
    gain,
    noiseSources,
    noiseFilters,
    noiseGains,
    noiseSamples,
    setCurrentTime: (time: number) => {
      currentTime = time;
    },
  };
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

  it("creates and resumes its context synchronously when activated", () => {
    const audio = createAudioContext();
    const createContext = vi.fn(() => audio.context);
    const player = new ProceduralSfxPlayer(createContext);

    expect(player.activate()).toBe(true);

    expect(createContext).toHaveBeenCalledOnce();
    expect(audio.context.resume).toHaveBeenCalledOnce();
  });

  it.each([
    {
      weaponType: "gatling",
      waveform: "square",
      startFrequency: 320,
      endFrequency: 90,
      durationSeconds: 0.045,
      gain: 0.055,
    },
    {
      weaponType: "scatter",
      waveform: "triangle",
      startFrequency: 135,
      endFrequency: 50,
      durationSeconds: 0.11,
      gain: 0.055,
    },
    {
      weaponType: "railgun",
      waveform: "sawtooth",
      startFrequency: 1_100,
      endFrequency: 120,
      durationSeconds: 0.18,
      gain: 0.075,
    },
    {
      weaponType: "tesla",
      waveform: "triangle",
      startFrequency: 1_900,
      endFrequency: 280,
      durationSeconds: 0.11,
      gain: 0.045,
    },
  ] as const)(
    "uses the distinct $weaponType firing profile with volume scaling",
    ({
      weaponType,
      waveform,
      startFrequency,
      endFrequency,
      durationSeconds,
      gain,
    }) => {
      const audio = createAudioContext("running");
      const player = new ProceduralSfxPlayer(() => audio.context);

      player.play({ type: "weapon-fire", weaponType }, 50);

      expect(audio.oscillator.type).toBe(waveform);
      expect(audio.oscillator.frequency.setValueAtTime).toHaveBeenCalledWith(
        startFrequency,
        5,
      );
      expect(
        audio.oscillator.frequency.exponentialRampToValueAtTime,
      ).toHaveBeenCalledWith(endFrequency, 5 + durationSeconds);
      expect(audio.gain.gain.exponentialRampToValueAtTime).toHaveBeenNthCalledWith(
        1,
        gain * 0.5,
        5.008,
      );
      expect(audio.oscillator.stop).toHaveBeenCalledWith(
        5 + durationSeconds,
      );
    },
  );

  it.each(["scatter", "tesla"] as const)(
    "synthesizes filtered procedural noise layers for %s",
    (weaponType) => {
      const audio = createAudioContext("running");
      const player = new ProceduralSfxPlayer(() => audio.context);
      const layers = WEAPON_FIRE_PROFILES[weaponType].noiseLayers ?? [];
      vi.spyOn(Math, "random").mockReturnValue(0.75);

      player.play({ type: "weapon-fire", weaponType }, 50);

      expect(audio.context.createBuffer).toHaveBeenCalledTimes(layers.length);
      expect(
        audio.noiseSamples.some((samples) =>
          samples.some((sample) => sample === 0.5),
        ),
      ).toBe(true);
      expect(audio.noiseSources).toHaveLength(layers.length);
      expect(audio.noiseFilters).toHaveLength(layers.length);
      expect(audio.noiseGains).toHaveLength(layers.length);
      layers.forEach((layer, index) => {
        const startTime = 5 + layer.delaySeconds;
        const endTime = startTime + layer.durationSeconds;
        const source = audio.noiseSources[index];
        const filter = audio.noiseFilters[index];
        const gain = audio.noiseGains[index];

        expect(filter?.type).toBe(layer.filterType);
        expect(filter?.frequency.setValueAtTime).toHaveBeenCalledWith(
          layer.filterFrequency,
          startTime,
        );
        expect(source?.start).toHaveBeenCalledWith(startTime);
        expect(source?.stop).toHaveBeenCalledWith(endTime);
        expect(gain?.gain.exponentialRampToValueAtTime).toHaveBeenNthCalledWith(
          1,
          layer.gain * 0.5,
          startTime + 0.002,
        );
        expect(gain?.gain.exponentialRampToValueAtTime).toHaveBeenNthCalledWith(
          2,
          0.0001,
          endTime,
        );
      });
    },
  );

  it("rate-limits each weapon independently", () => {
    const audio = createAudioContext("running");
    const player = new ProceduralSfxPlayer(() => audio.context);

    player.play({ type: "weapon-fire", weaponType: "gatling" });
    audio.setCurrentTime(5.01);
    player.play({ type: "weapon-fire", weaponType: "gatling" });
    player.play({ type: "weapon-fire", weaponType: "scatter" });
    player.play({ type: "weapon-fire", weaponType: "tesla" });
    audio.setCurrentTime(5.1);
    player.play({ type: "weapon-fire", weaponType: "gatling" });

    expect(audio.context.createOscillator).toHaveBeenCalledTimes(4);
  });

  it("reports a denied resume without throwing into gameplay", async () => {
    const error = new Error("Audio playback was denied.");
    const audio = createAudioContext();
    audio.context.resume = vi.fn(() => Promise.reject(error));
    const onError = vi.fn();
    const player = new ProceduralSfxPlayer(() => audio.context, onError);

    expect(() => player.activate()).not.toThrow();
    await Promise.resolve();

    expect(onError).toHaveBeenCalledWith(error);
  });

  it("reports synchronous resume failures without interrupting the caller", () => {
    const error = new Error("Audio context could not resume.");
    const audio = createAudioContext();
    audio.context.resume = vi.fn(() => {
      throw error;
    });
    const onError = vi.fn();
    const player = new ProceduralSfxPlayer(() => audio.context, onError);

    expect(() => player.activate()).not.toThrow();
    expect(onError).toHaveBeenCalledWith(error);
  });

  it("creates no audible nodes at zero volume", () => {
    const audio = createAudioContext("running");
    const player = new ProceduralSfxPlayer(() => audio.context);

    player.play({ type: "weapon-fire", weaponType: "gatling" }, 0);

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
