/**
 * Persisted user settings (theme, contrast, units, voice, etc.). Zustand with
 * localStorage persistence. Applying theme to <html> lives in a hook so the
 * store stays framework-agnostic and portable.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'dark' | 'light';
export type MapProviderId = 'google' | 'osm';

export interface SettingsState {
  theme: ThemeMode;
  highContrast: boolean;
  voiceGuidance: boolean;
  keepScreenOn: boolean;
  mapProvider: MapProviderId;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setHighContrast: (on: boolean) => void;
  setVoiceGuidance: (on: boolean) => void;
  setKeepScreenOn: (on: boolean) => void;
  setMapProvider: (provider: MapProviderId) => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'dark',
      highContrast: false,
      voiceGuidance: true,
      keepScreenOn: true,
      mapProvider: 'google',
      setTheme: (theme): void => set({ theme }),
      toggleTheme: (): void =>
        set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      setHighContrast: (highContrast): void => set({ highContrast }),
      setVoiceGuidance: (voiceGuidance): void => set({ voiceGuidance }),
      setKeepScreenOn: (keepScreenOn): void => set({ keepScreenOn }),
      setMapProvider: (mapProvider): void => set({ mapProvider }),
    }),
    { name: 'drivetrack.settings' },
  ),
);
