import type { ArenaAudioCue } from "../game/engine/game-ui-bridge";

export interface SfxAudioContext {
  readonly currentTime: number;
  readonly destination: AudioNode;
  readonly state: AudioContextState;
  createGain(): GainNode;
  createOscillator(): OscillatorNode;
  resume(): Promise<void>;
  close(): Promise<void>;
}

type AudioContextFactory = () => SfxAudioContext | null;
type AudioErrorHandler = (error: unknown) => void;

const CUE_PROFILES: Record<
  ArenaAudioCue,
  {
    readonly startFrequency: number;
    readonly endFrequency: number;
    readonly durationSeconds: number;
    readonly gain: number;
    readonly waveform: OscillatorType;
  }
> = {
  "run-start": {
    startFrequency: 440,
    endFrequency: 660,
    durationSeconds: 0.14,
    gain: 0.12,
    waveform: "sine",
  },
  "weapon-fire": {
    startFrequency: 220,
    endFrequency: 150,
    durationSeconds: 0.055,
    gain: 0.07,
    waveform: "triangle",
  },
  "core-damaged": {
    startFrequency: 130,
    endFrequency: 65,
    durationSeconds: 0.2,
    gain: 0.18,
    waveform: "sawtooth",
  },
  "reward-collected": {
    startFrequency: 660,
    endFrequency: 880,
    durationSeconds: 0.16,
    gain: 0.13,
    waveform: "sine",
  },
  "level-up": {
    startFrequency: 520,
    endFrequency: 1040,
    durationSeconds: 0.28,
    gain: 0.15,
    waveform: "sine",
  },
  "run-won": {
    startFrequency: 440,
    endFrequency: 880,
    durationSeconds: 0.38,
    gain: 0.16,
    waveform: "sine",
  },
  "run-defeated": {
    startFrequency: 330,
    endFrequency: 110,
    durationSeconds: 0.38,
    gain: 0.16,
    waveform: "triangle",
  },
};

const WEAPON_FIRE_MIN_INTERVAL_SECONDS = 0.075;

export class ProceduralSfxPlayer {
  private context: SfxAudioContext | null = null;
  private lastWeaponFireAt = Number.NEGATIVE_INFINITY;

  constructor(
    private readonly createContext: AudioContextFactory =
      createBrowserAudioContext,
    private readonly onError: AudioErrorHandler = (error) => {
      console.error("Procedural sound effect playback failed.", error);
    },
  ) {}

  activate(): boolean {
    const context = this.getContext();
    if (!context) {
      return false;
    }

    if (context.state === "suspended") {
      void context.resume().catch(this.onError);
    }
    return true;
  }

  play(cue: ArenaAudioCue, volumePercent = 100): void {
    if (
      !Number.isFinite(volumePercent) ||
      volumePercent < 0 ||
      volumePercent > 100
    ) {
      throw new RangeError("SFX volume must be between 0 and 100.");
    }

    const context = this.getContext();
    if (!context) {
      return;
    }
    if (context.state === "suspended") {
      void context.resume().catch(this.onError);
    }
    if (volumePercent === 0) {
      return;
    }

    const now = context.currentTime;
    if (
      cue === "weapon-fire" &&
      now - this.lastWeaponFireAt < WEAPON_FIRE_MIN_INTERVAL_SECONDS
    ) {
      return;
    }
    if (cue === "weapon-fire") {
      this.lastWeaponFireAt = now;
    }

    const profile = CUE_PROFILES[cue];
    try {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const endTime = now + profile.durationSeconds;

      oscillator.type = profile.waveform;
      oscillator.frequency.setValueAtTime(profile.startFrequency, now);
      oscillator.frequency.exponentialRampToValueAtTime(
        profile.endFrequency,
        endTime,
      );
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(
        profile.gain * (volumePercent / 100),
        now + 0.008,
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, endTime);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(now);
      oscillator.stop(endTime);
    } catch (error) {
      this.onError(error);
    }
  }

  dispose(): void {
    const context = this.context;
    this.context = null;
    if (context && context.state !== "closed") {
      void context.close().catch(this.onError);
    }
  }

  private getContext(): SfxAudioContext | null {
    if (this.context) {
      return this.context;
    }

    try {
      this.context = this.createContext();
    } catch (error) {
      this.onError(error);
    }
    return this.context;
  }
}

function createBrowserAudioContext(): SfxAudioContext | null {
  if (typeof window === "undefined" || typeof window.AudioContext !== "function") {
    return null;
  }

  return new window.AudioContext();
}
