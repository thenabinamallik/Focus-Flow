import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { AppSettings, DEFAULT_SETTINGS } from '@/types/settings';

interface SettingsContextType {
  settings: AppSettings;
  updateSettings: (settings: Partial<AppSettings>) => void;
  requestNotificationPermission: () => Promise<boolean>;
  exportData: () => void;
  importData: (data: string) => boolean;
  clearAllData: () => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const STORAGE_KEY = 'habitflow_settings';

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  // Load settings and apply theme on mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(stored) });
      } catch {
        // Use default
      }
    }
  }, []);

  // Apply theme changes
  useEffect(() => {
    const root = document.documentElement;
    
    if (settings.theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.classList.toggle('dark', prefersDark);
    } else {
      root.classList.toggle('dark', settings.theme === 'dark');
    }
  }, [settings.theme]);

  // Listen for system theme changes
  useEffect(() => {
    if (settings.theme !== 'system') return;

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => {
      document.documentElement.classList.toggle('dark', e.matches);
    };

    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, [settings.theme]);

  // Save settings to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings]);

  const updateSettings = (newSettings: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  const requestNotificationPermission = async (): Promise<boolean> => {
    if (!('Notification' in window)) {
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    const permission = await Notification.requestPermission();
    return permission === 'granted';
  };

  const exportData = () => {
    const data = {
      habits: localStorage.getItem('habitflow_habits'),
      gamification: localStorage.getItem('habitflow_gamification'),
      journal: localStorage.getItem('habitflow_journal'),
      journalTags: localStorage.getItem('habitflow_journal_tags'),
      timerSessions: localStorage.getItem('habitflow_timer_sessions'),
      timerSettings: localStorage.getItem('habitflow_timer_settings'),
      settings: localStorage.getItem(STORAGE_KEY),
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `habitflow-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importData = (dataString: string): boolean => {
    try {
      const data = JSON.parse(dataString);
      
      if (data.habits) localStorage.setItem('habitflow_habits', data.habits);
      if (data.gamification) localStorage.setItem('habitflow_gamification', data.gamification);
      if (data.journal) localStorage.setItem('habitflow_journal', data.journal);
      if (data.journalTags) localStorage.setItem('habitflow_journal_tags', data.journalTags);
      if (data.timerSessions) localStorage.setItem('habitflow_timer_sessions', data.timerSessions);
      if (data.timerSettings) localStorage.setItem('habitflow_timer_settings', data.timerSettings);
      if (data.settings) localStorage.setItem(STORAGE_KEY, data.settings);

      window.location.reload();
      return true;
    } catch {
      return false;
    }
  };

  const clearAllData = () => {
    const keys = [
      'habitflow_habits',
      'habitflow_gamification',
      'habitflow_journal',
      'habitflow_journal_tags',
      'habitflow_timer_sessions',
      'habitflow_timer_settings',
      'habitflow_settings',
      'habitflow_last_reset',
    ];
    keys.forEach((key) => localStorage.removeItem(key));
    window.location.reload();
  };

  return (
    <SettingsContext.Provider
      value={{
        settings,
        updateSettings,
        requestNotificationPermission,
        exportData,
        importData,
        clearAllData,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
