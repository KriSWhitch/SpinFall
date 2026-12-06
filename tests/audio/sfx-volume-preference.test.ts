import { describe, expect, it, vi } from "vitest";

import {
  DEFAULT_SFX_VOLUME,
  SFX_VOLUME_STORAGE_KEY,
  loadSfxVolumePreference,
  saveSfxVolumePreference,
  getSfxVolumePreferenceSnapshot,
  subscribeToSfxVolumePreference,
  updateSfxVolumePreference,
} from "../../src/audio/sfx-volume-preference";

describe("SFX volume preference", () => {
  it("restores and saves a validated volume", () => {
    let storedValue: string | null = "37";
    const storage = {
      getItem: vi.fn(() => storedValue),
      setItem: vi.fn((_key: string, value: string) => {
        storedValue = value;
      }),
    };
    const getStorage = () => storage;

    expect(loadSfxVolumePreference(getStorage)).toBe(37);
    expect(saveSfxVolumePreference(0, getStorage)).toBe(true);
    expect(storage.setItem).toHaveBeenCalledWith(SFX_VOLUME_STORAGE_KEY, "0");
    expect(loadSfxVolumePreference(getStorage)).toBe(0);
  });

  it.each(["-1", "101", "50.5", "", " 30", "1e2", "not-a-number"])(
    "uses the default for invalid saved value %s",
    (storedValue) => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

      expect(
        loadSfxVolumePreference(() => ({
          getItem: () => storedValue,
          setItem: () => {},
        })),
      ).toBe(DEFAULT_SFX_VOLUME);
      expect(warn).toHaveBeenCalledOnce();
    },
  );

  it("uses the default and keeps working when storage is unavailable", () => {
    const onError = vi.fn();

    expect(loadSfxVolumePreference(() => null, onError)).toBe(
      DEFAULT_SFX_VOLUME,
    );
    expect(saveSfxVolumePreference(64, () => null, onError)).toBe(false);
    expect(onError).not.toHaveBeenCalled();
  });

  it("uses the default when no preference has been saved", () => {
    expect(
      loadSfxVolumePreference(() => ({
        getItem: () => null,
        setItem: () => {},
      })),
    ).toBe(DEFAULT_SFX_VOLUME);
  });

  it("uses the default without accessing storage during server rendering", () => {
    expect(loadSfxVolumePreference()).toBe(DEFAULT_SFX_VOLUME);
  });

  it("updates the in-memory volume immediately and notifies subscribers", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToSfxVolumePreference(listener);

    updateSfxVolumePreference(42);

    expect(getSfxVolumePreferenceSnapshot()).toBe(42);
    expect(listener).toHaveBeenCalledOnce();
    unsubscribe();
    updateSfxVolumePreference(DEFAULT_SFX_VOLUME);
  });

  it("falls back when browser storage access throws", () => {
    const error = new Error("Storage is blocked");
    const onError = vi.fn();
    const getStorage = () => {
      throw error;
    };

    expect(loadSfxVolumePreference(getStorage, onError)).toBe(
      DEFAULT_SFX_VOLUME,
    );
    expect(saveSfxVolumePreference(64, getStorage, onError)).toBe(false);
    expect(onError).toHaveBeenCalledTimes(2);
    expect(onError).toHaveBeenCalledWith(error);
  });

  it.each([-1, 101, 2.5, Number.NaN])(
    "rejects invalid volume writes (%s)",
    (volume) => {
      expect(() => saveSfxVolumePreference(volume, () => null)).toThrow(
        RangeError,
      );
    },
  );
});
