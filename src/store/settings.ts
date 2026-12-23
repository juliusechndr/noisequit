import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark' | 'system';

interface SettingsState {
  theme: ThemeMode;
  onboarded: boolean;
  displayName: string;
  activePlanId: number | null;
  setTheme: (theme: ThemeMode) => void;
  setDisplayName: (name: string) => void;
  finishOnboarding: (planId: number) => void;
  setActivePlanId: (id: number | null) => void;
  resetAll: () => void;
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'system',
      onboarded: false,
      displayName: '',
      activePlanId: null,
      setTheme: (theme) => set({ theme }),
      setDisplayName: (displayName) => set({ displayName }),
      finishOnboarding: (planId) => set({ onboarded: true, activePlanId: planId }),
      setActivePlanId: (activePlanId) => set({ activePlanId }),
      resetAll: () =>
        set({ theme: 'system', onboarded: false, displayName: '', activePlanId: null }),
    }),
    // persisted under the original pre-rename key so existing settings
    // (onboarding flag, theme, display name) survive the Noisequit rename
    { name: 'fa-settings' }
  )
);
