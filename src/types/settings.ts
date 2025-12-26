export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  notificationsEnabled: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  cloudSyncEnabled: boolean;
  journalTags: string[];
  dataExportFormat: 'json' | 'csv';
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  notificationsEnabled: true,
  soundEnabled: true,
  soundVolume: 0.5,
  cloudSyncEnabled: false,
  journalTags: ['#wins', '#struggles', '#motivation', '#gratitude', '#goals', '#reflection', '#learning', '#health'],
  dataExportFormat: 'json',
};
