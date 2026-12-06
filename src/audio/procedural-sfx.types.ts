export interface SfxAudioContext {
  readonly currentTime: number;
  readonly destination: AudioNode;
  readonly sampleRate: number;
  readonly state: AudioContextState;
  createBiquadFilter(): BiquadFilterNode;
  createBuffer(
    numberOfChannels: number,
    length: number,
    sampleRate: number,
  ): AudioBuffer;
  createBufferSource(): AudioBufferSourceNode;
  createGain(): GainNode;
  createOscillator(): OscillatorNode;
  resume(): Promise<void>;
  close(): Promise<void>;
}

export interface SfxCueProfile {
  readonly startFrequency: number;
  readonly endFrequency: number;
  readonly durationSeconds: number;
  readonly gain: number;
  readonly waveform: OscillatorType;
  readonly noiseLayers?: readonly SfxNoiseLayerProfile[];
}

export interface SfxNoiseLayerProfile {
  readonly delaySeconds: number;
  readonly durationSeconds: number;
  readonly gain: number;
  readonly filterType: BiquadFilterType;
  readonly filterFrequency: number;
}

export type AudioContextFactory = () => SfxAudioContext | null;
export type AudioErrorHandler = (error: unknown) => void;
