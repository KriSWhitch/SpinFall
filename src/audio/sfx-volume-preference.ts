export const DEFAULT_SFX_VOLUME = 100;
export const SFX_VOLUME_STORAGE_KEY = "spinfall.sfx-volume";

export interface SfxVolumeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

type StorageProvider = () => SfxVolumeStorage | null;
type StorageErrorHandler = (error: unknown) => void;

let currentSfxVolume = DEFAULT_SFX_VOLUME;
let hasLoadedSfxVolume = false;
const sfxVolumeListeners = new Set<() => void>();

export function isValidSfxVolume(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 100
  );
}

export function subscribeToSfxVolumePreference(
  listener: () => void,
): () => void {
  sfxVolumeListeners.add(listener);
  if (!hasLoadedSfxVolume) {
    currentSfxVolume = loadSfxVolumePreference();
    hasLoadedSfxVolume = true;
  }
  return () => sfxVolumeListeners.delete(listener);
}

export function getSfxVolumePreferenceSnapshot(): number {
  return currentSfxVolume;
}

export function getServerSfxVolumePreferenceSnapshot(): number {
  return DEFAULT_SFX_VOLUME;
}

export function updateSfxVolumePreference(volume: number): void {
  if (!isValidSfxVolume(volume)) {
    throw new RangeError("SFX volume must be an integer between 0 and 100.");
  }

  currentSfxVolume = volume;
  hasLoadedSfxVolume = true;
  saveSfxVolumePreference(volume);
  for (const listener of sfxVolumeListeners) {
    listener();
  }
}

export function loadSfxVolumePreference(
  getStorage: StorageProvider = getBrowserStorage,
  onError: StorageErrorHandler = (error) => {
    console.error("Could not read the saved SFX volume.", error);
  },
): number {
  try {
    const storedValue = getStorage()?.getItem(SFX_VOLUME_STORAGE_KEY);
    if (storedValue === undefined || storedValue === null) {
      return DEFAULT_SFX_VOLUME;
    }

    if (!/^(0|[1-9]\d{0,2})$/.test(storedValue)) {
      console.warn("Ignoring an invalid saved SFX volume.", storedValue);
      return DEFAULT_SFX_VOLUME;
    }
    const volume = Number(storedValue);
    if (!isValidSfxVolume(volume)) {
      console.warn("Ignoring an invalid saved SFX volume.", storedValue);
      return DEFAULT_SFX_VOLUME;
    }
    return volume;
  } catch (error) {
    onError(error);
    return DEFAULT_SFX_VOLUME;
  }
}

export function saveSfxVolumePreference(
  volume: number,
  getStorage: StorageProvider = getBrowserStorage,
  onError: StorageErrorHandler = (error) => {
    console.error("Could not save the SFX volume.", error);
  },
): boolean {
  if (!isValidSfxVolume(volume)) {
    throw new RangeError("SFX volume must be an integer between 0 and 100.");
  }

  try {
    const storage = getStorage();
    if (!storage) {
      return false;
    }
    storage.setItem(SFX_VOLUME_STORAGE_KEY, String(volume));
    return true;
  } catch (error) {
    onError(error);
    return false;
  }
}

function getBrowserStorage(): SfxVolumeStorage | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage;
}
