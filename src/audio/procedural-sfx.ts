import type {
  ArenaAudioCue,
  AttackingWeaponType,
} from "../game/engine/game-ui-bridge.types";
import {
  NON_WEAPON_CUE_PROFILES,
  WEAPON_FIRE_MIN_INTERVAL_SECONDS,
  WEAPON_FIRE_PROFILES,
} from "./procedural-sfx.constants";
import { createBrowserAudioContext } from "./procedural-sfx.helpers";
import type {
  AudioContextFactory,
  AudioErrorHandler,
  SfxCueProfile,
  SfxAudioContext,
  SfxNoiseLayerProfile,
} from "./procedural-sfx.types";

export class ProceduralSfxPlayer {
  private context: SfxAudioContext | null = null;
  private readonly lastWeaponFireAt: Record<AttackingWeaponType, number> = {
    gatling: Number.NEGATIVE_INFINITY,
    scatter: Number.NEGATIVE_INFINITY,
    railgun: Number.NEGATIVE_INFINITY,
    tesla: Number.NEGATIVE_INFINITY,
  };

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

    this.resumeContext(context);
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
    this.resumeContext(context);
    if (volumePercent === 0) {
      return;
    }

    const now = context.currentTime;
    let profile: SfxCueProfile;
    if (typeof cue === "string") {
      profile = NON_WEAPON_CUE_PROFILES[cue];
    } else {
      if (
        now - this.lastWeaponFireAt[cue.weaponType] <
        WEAPON_FIRE_MIN_INTERVAL_SECONDS
      ) {
        return;
      }
      this.lastWeaponFireAt[cue.weaponType] = now;
      profile = WEAPON_FIRE_PROFILES[cue.weaponType];
    }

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
      for (const layer of profile.noiseLayers ?? []) {
        this.playNoiseLayer(context, layer, now, volumePercent / 100);
      }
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

  private resumeContext(context: SfxAudioContext): void {
    if (context.state !== "suspended") {
      return;
    }

    try {
      void context.resume().catch(this.onError);
    } catch (error) {
      this.onError(error);
    }
  }

  private playNoiseLayer(
    context: SfxAudioContext,
    layer: SfxNoiseLayerProfile,
    now: number,
    volumeScale: number,
  ): void {
    const startTime = now + layer.delaySeconds;
    const endTime = startTime + layer.durationSeconds;
    const bufferLength = Math.max(
      1,
      Math.ceil(context.sampleRate * layer.durationSeconds),
    );
    const buffer = context.createBuffer(
      1,
      bufferLength,
      context.sampleRate,
    );
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) {
      samples[index] = Math.random() * 2 - 1;
    }

    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = buffer;
    filter.type = layer.filterType;
    filter.frequency.setValueAtTime(layer.filterFrequency, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(
      layer.gain * volumeScale,
      startTime + 0.002,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, endTime);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(context.destination);
    source.start(startTime);
    source.stop(endTime);
  }
}
