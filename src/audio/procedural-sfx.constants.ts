import type {
  ArenaAudioCue,
  AttackingWeaponType,
  WeaponFireAudioCue,
} from "../game/engine/game-ui-bridge.types";
import type { SfxCueProfile } from "./procedural-sfx.types";

export const NON_WEAPON_CUE_PROFILES: Record<
  Exclude<ArenaAudioCue, WeaponFireAudioCue>,
  SfxCueProfile
> = {
  "run-start": {
    startFrequency: 440,
    endFrequency: 660,
    durationSeconds: 0.14,
    gain: 0.12,
    waveform: "sine",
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

export const WEAPON_FIRE_PROFILES: Record<
  AttackingWeaponType,
  SfxCueProfile
> = {
  gatling: {
    startFrequency: 320,
    endFrequency: 90,
    durationSeconds: 0.045,
    gain: 0.055,
    waveform: "square",
  },
  scatter: {
    startFrequency: 135,
    endFrequency: 50,
    durationSeconds: 0.11,
    gain: 0.055,
    waveform: "triangle",
    noiseLayers: [
      {
        delaySeconds: 0,
        durationSeconds: 0.048,
        gain: 0.12,
        filterType: "bandpass",
        filterFrequency: 1_100,
      },
    ],
  },
  railgun: {
    startFrequency: 1_100,
    endFrequency: 120,
    durationSeconds: 0.18,
    gain: 0.075,
    waveform: "sawtooth",
  },
  tesla: {
    startFrequency: 1_900,
    endFrequency: 280,
    durationSeconds: 0.11,
    gain: 0.045,
    waveform: "triangle",
    noiseLayers: [
      {
        delaySeconds: 0,
        durationSeconds: 0.018,
        gain: 0.075,
        filterType: "highpass",
        filterFrequency: 2_300,
      },
      {
        delaySeconds: 0.027,
        durationSeconds: 0.016,
        gain: 0.06,
        filterType: "highpass",
        filterFrequency: 1_800,
      },
      {
        delaySeconds: 0.058,
        durationSeconds: 0.023,
        gain: 0.07,
        filterType: "highpass",
        filterFrequency: 2_600,
      },
    ],
  },
};

export const WEAPON_FIRE_MIN_INTERVAL_SECONDS = 0.075;
